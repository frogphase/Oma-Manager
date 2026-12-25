// Verse aus dem HTML von Wikisource und Wikipedia herauslösen.
// Ergebnis ist reiner Text: Strophen als Listen von Zeilen.
const JUNK = [
  'style', 'script', 'figure', 'audio', 'sup.reference', '.references', '.references-small', '.mw-editsection',
  '#textdaten', '#GesprochenerText', '#spoken', '.PageNumber', '.zeilennummer', '.ws-noexport', '.noprint',
].join(',')
const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|DL|DD|DT|TABLE|TBODY|TR|TD|TH|BLOCKQUOTE|CENTER)$/

const PAGE_NUMBER = /\[\s*(?:S\.\s*)?[\dIVXLC]{1,5}[a-z]?\s*\]/g

export function parseHtml(html) {
  // DOMParser führt nichts aus und lädt nichts nach
  const root = new DOMParser().parseFromString(html, 'text/html').body
  return root
}

export function removeJunk(root) {
  root.querySelectorAll(JUNK).forEach((el) => el.remove())
  return root
}

// Text eines Elements in Zeilen; '' steht für eine Leerzeile, also ein Strophenende.
// breakAtParagraph: Absätze trennen Strophen (nur außerhalb von .poem richtig)
function toLines(root, breakAtParagraph) {
  const lines = ['']
  const newLine = () => lines.push('')
  const endLine = () => lines.at(-1).trim() && newLine()
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) lines[lines.length - 1] += child.data.replace(/[\n\t ]+/g, ' ')
      else if (child.nodeName === 'BR') newLine()
      else if (child.nodeType === 1) {
        const block = BLOCK.test(child.nodeName)
        if (block) endLine()
        walk(child)
        if (block) {
          endLine()
          if (breakAtParagraph) newLine()
        }
      }
    }
  }
  walk(root)
  // Seitenzahlen des Buchs („[104]“) stehen mitten im Text. Bleibt die Zeile dadurch leer,
  // muss sie ganz weg, denn eine Leerzeile würde als Strophenende gelten.
  return lines.flatMap((line) => {
    const rest = line.replace(PAGE_NUMBER, '')
    return rest !== line && !rest.trim() ? [] : [rest]
  })
}

function toStanzas(lines) {
  const stanzas = []
  let current = []
  for (const line of [...lines, '']) {
    const text = line.replace(/\s+/g, ' ').trim()
    if (text) current.push(text)
    else if (current.length) {
      stanzas.push(current)
      current = []
    }
  }
  return stanzas
}

const indent = (line) => line?.match(/^\s*/)[0].replace(/[^\u00a0\u2000-\u200a\u3000]/g, '').length ?? 0

// Beginnt die Seite mit einer eingerückten Anfangszeile? Nur dann, wenn die Zeile weiter
// eingerückt ist als die folgende; manchmal steht nämlich die ganze Strophe eingerückt.
function startsIndented(lines) {
  const [first, second] = lines.filter((l) => l.trim())
  return indent(first) > indent(second)
}

// Strophenlänge, wenn (fast) alle Strophen gleich lang sind, sonst 0
function usualLength(stanzas) {
  if (stanzas.length < 3) return 0
  const count = new Map()
  for (const s of stanzas) count.set(s.length, (count.get(s.length) ?? 0) + 1)
  const [length, times] = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]
  return times / stanzas.length >= 0.7 ? length : 0
}

// Ein Gedicht, das im Buch über mehrere Seiten läuft, steht in mehreren Kästen.
// Ob am Seitenwechsel eine Strophe endet, verrät eine Leerzeile, die Einrückung oder, bei
// gleich langen Strophen, deren Länge. Ohne solche Hinweise läuft die Strophe weiter.
export function joinPages(pages) {
  const parts = pages.map((lines) => ({ stanzas: toStanzas(lines), indented: startsIndented(lines), gap: !lines[0]?.trim() && !lines[1]?.trim() && lines.length > 2 }))
    .filter((p) => p.stanzas.length)
  const inner = usualLength(parts.flatMap((p) => (p.stanzas.length > 2 ? p.stanzas.slice(1, -1) : [])))
  // Steht irgendwo ein viel längeres Stück ohne Leerzeile, sind die Strophen doch nicht gleich
  // lang („Das Lied von der Glocke“: kurze Meistersprüche, dazwischen lange Betrachtungen)
  const usual = parts.some((p) => p.stanzas.some((s) => s.length > inner * 1.5)) ? 0 : inner
  const result = []
  for (const part of parts) {
    const last = result.at(-1)
    const [first, ...rest] = part.stanzas
    const newStanza = !last || part.indented || part.gap || (usual ? last.length >= usual : false)
    if (newStanza) result.push([...first])
    else last.push(...first)
    result.push(...rest)
  }
  return result
}

const letters = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// Überschrift am Anfang weglassen, wenn sie nur den Titel wiederholt
export function dropTitle(stanzas, titles) {
  const known = titles.filter(Boolean).map((t) => letters(t.replace(/ \([^)]*\)$/, '')))
  const [first, ...rest] = stanzas
  if (first?.length === 1 && rest.length && known.includes(letters(first[0]))) return rest
  return stanzas
}

const headingOf = (el) => el.textContent.replace(/\s+/g, ' ').trim()

// Position einer Zelle in ihrer Zeile, verbundene Zellen mitgezählt
function columnOf(cell) {
  let column = 0
  for (let c = cell.previousElementSibling; c; c = c.previousElementSibling) column += c.colSpan || 1
  return column
}

// Verschiedene Fassungen stehen oft als Tabellenspalten nebeneinander.
// Liefert Tabelle, Spalte und deren Überschrift („Originaltext“, „Gebräuchliche Fassung“)
function placeInTable(el) {
  const cell = el.closest('td, th')
  const table = cell?.closest('table')
  if (!table) return { table: null, column: 0, label: '' }
  const column = columnOf(cell)
  const head = [...table.querySelectorAll('th')].find((th) => th.closest('table') === table && columnOf(th) === column)
  return { table, column, label: head ? headingOf(head) : '' }
}

// Leerzeile zwischen diesem Versblock und dem vorigen: Dort endet eine Strophe.
function gapBefore(el) {
  for (let n = el.previousSibling; n; n = n.previousSibling) {
    if (n.nodeName === 'BR') return true
    if (n.nodeType !== 1) continue
    if (n.matches('.poem') || n.querySelector('.poem')) return false
    if (n.nodeName === 'P' && !n.textContent.trim() && n.querySelector('br')) return true
  }
  return false
}

// Alle Versblöcke der Seite in Reihenfolge, jeweils mit der Überschrift darüber
export function collectPoems(root) {
  const poems = []
  let heading = ''
  let section = 0
  for (const el of root.querySelectorAll('h2, h3, h4, .poem')) {
    if (el.parentElement?.closest('.poem')) continue
    if (/^H\d$/.test(el.nodeName)) {
      heading = headingOf(el)
      section++
    } else poems.push({ heading, section, ...placeInTable(el), lines: [...(gapBefore(el) ? ['', ''] : []), ...toLines(el, false)] })
  }
  return poems
}

// Notlösung für Seiten ohne .poem: Absätze mit Zeilenumbrüchen
export function collectLoose(root) {
  const blocks = [...root.querySelectorAll('p, dd, blockquote, td')].filter(
    (el) => el.querySelectorAll('br').length >= 2 && !el.querySelector('p, table'),
  )
  return toStanzas(blocks.flatMap((el) => [...toLines(el, true), '']))
}

// Abschnitte (Überschrift + Strophen) für Gedichte und ganze Zyklen
export function toParts(poems, titles) {
  const parts = []
  for (const poem of poems) {
    const last = parts.at(-1)
    if (last && last.section === poem.section) last.pages.push(poem.lines)
    else parts.push({ heading: poem.heading, section: poem.section, pages: [poem.lines] })
  }
  return parts
    .map((p) => ({ heading: p.heading, stanzas: dropTitle(joinPages(p.pages), [...titles, p.heading]) }))
    .filter((p) => p.stanzas.length)
}

export { toStanzas }
