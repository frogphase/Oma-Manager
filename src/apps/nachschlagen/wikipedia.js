// Zugriff auf die deutsche Wikipedia und Aufbereitung der Texte.
// Es wird nur reiner Text übernommen, nie fremdes HTML in die Seite eingesetzt.
const API = 'https://de.wikipedia.org/w/api.php'
const CLIENT = 'OmasEcke/0.1 (https://frogphase.github.io/Oma-Manager/)'
const TIMEOUT_MS = 15000

// Abschnitte, die zum Lesen nichts beitragen
const SKIP = /^(literatur|weblinks?|einzelnachweise|siehe auch|anmerkungen|fußnoten|quellen|belege|nachweise)\b/i

const cache = new Map()

async function api(params, signal) {
  const query = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })
  const url = `${API}?${query}`
  if (cache.has(url)) return cache.get(url)

  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const response = await fetch(url, {
    headers: { 'Api-User-Agent': CLIENT }, // Wikipedia bittet Programme, sich vorzustellen
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok) throw new Error(`Wikipedia antwortet mit ${response.status}`)
  const data = await response.json()
  if (data.error) throw new Error(data.error.info)
  if (cache.size > 100) cache.clear()
  cache.set(url, data)
  return data
}

const HIT_PROPS = {
  action: 'query',
  prop: 'description|pageimages|pageprops',
  ppprop: 'disambiguation',
  piprop: 'thumbnail|name',
  pithumbsize: '240',
}

function toHits(data) {
  return (data.query?.pages ?? [])
    .sort((a, b) => a.index - b.index)
    .map((p) => ({
      title: p.title,
      description: p.pageprops?.disambiguation !== undefined
        ? 'Das Wort hat mehrere Bedeutungen'
        : (p.description ?? ''),
      image: p.thumbnail?.source ?? null,
      file: p.pageimage ?? null,
    }))
}

// Vorschläge beim Tippen: Artikel, die so anfangen (kleine Tippfehler sind erlaubt)
export async function suggest(term, signal) {
  return toHits(await api({ ...HIT_PROPS, generator: 'prefixsearch', gpssearch: term, gpslimit: '6' }, signal))
}

const fullText = (term, signal) =>
  api({ ...HIT_PROPS, generator: 'search', gsrsearch: term, gsrlimit: '8', gsrinfo: 'suggestion' }, signal)

// Richtige Suche: passende Titel zuerst, dann Artikel, in denen die Wörter vorkommen
export async function search(term, signal) {
  const [titles, first] = await Promise.all([suggest(term, signal), fullText(term, signal)])
  let texts = toHits(first)
  const better = first.query?.searchinfo?.suggestion
  if (!texts.length && better) texts = toHits(await fullText(better, signal))
  const seen = new Set()
  return [...titles, ...texts]
    .filter((h) => !seen.has(h.title) && seen.add(h.title))
    .slice(0, 8)
}

// Artikel laden. Liefert null, wenn es ihn nicht gibt.
export async function loadArticle(title, signal) {
  const data = await api(
    {
      action: 'query',
      titles: title,
      redirects: '1',
      prop: 'extracts|pageimages|info|pageprops|description',
      explaintext: '1',
      exsectionformat: 'wiki',
      inprop: 'url',
      ppprop: 'disambiguation',
      piprop: 'thumbnail|name',
      pithumbsize: '500',
    },
    signal,
  )
  const page = data.query?.pages?.[0]
  if (!page || page.missing || page.invalid) return null

  const article = {
    title: page.title,
    description: page.description ?? '',
    url: page.canonicalurl,
    image: page.thumbnail ?? null,
    file: page.pageimage ?? null,
    meanings: null,
    intro: [],
    sections: [],
  }
  if (page.pageprops?.disambiguation !== undefined) {
    article.meanings = await loadMeanings(page.title, signal)
    article.description = ''
    article.image = null
  } else {
    Object.assign(article, splitArticle(page.extract ?? ''))
  }
  return article
}

// Seite mit mehreren Bedeutungen („Bank“): die Liste als Auswahl aufbereiten
async function loadMeanings(title, signal) {
  const data = await api(
    { action: 'parse', page: title, prop: 'text', disableeditsection: '1', disabletoc: '1', redirects: '1' },
    signal,
  )
  return parseMeanings(data.parse.text)
}

export function parseMeanings(html) {
  // DOMParser führt nichts aus und lädt nichts nach; übernommen wird nur der Text
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const meanings = []
  for (const item of doc.querySelectorAll('li')) {
    const link = [...item.querySelectorAll('a[title]')].find(
      (a) =>
        a.closest('li') === item &&
        a.getAttribute('href')?.startsWith('/wiki/') &&
        !/^(Datei|Wikipedia|Hilfe|Spezial|Portal|Kategorie):/.test(a.title),
    )
    if (!link) continue
    const copy = item.cloneNode(true)
    copy.querySelectorAll('ul, ol, sup, style').forEach((el) => el.remove())
    meanings.push({ title: link.title, text: copy.textContent.replace(/\s+/g, ' ').trim() })
  }
  return meanings
}

// „{\displaystyle …}“ samt verschachtelter Klammern entfernen
function stripFormulas(text) {
  let result = text
  let start
  while ((start = result.indexOf('{\\displaystyle')) !== -1) {
    let depth = 0
    let end = start
    for (; end < result.length; end++) {
      if (result[end] === '{') depth++
      if (result[end] === '}' && --depth === 0) break
    }
    result = result.slice(0, start) + result.slice(end + 1)
  }
  return result
}

const IPA = /\[[^\]]*[ˈˌːəɪʊɛɔʁʃʒŋɐøœʏχ̯̩][^\]]*\]/

function clean(line) {
  return line
    // Lautschrift: in Klammern samt Beiwort wie „deutsch“ weglassen, sonst nur sie selbst
    .replace(/\([^()]*\)/g, (group) =>
      IPA.test(group) ? `(${group.slice(1, -1).split(/[,;]/).filter((part) => !IPA.test(part)).join(',').trim()})` : group,
    )
    .replace(new RegExp(`\\s*${IPA.source}`, 'g'), '')
    .replace(/\(\s*[,;]\s*/g, '(')
    .replace(/\(\s*\)/g, '') // leere Klammern, wo im Original Lautschrift steht
    .replace(/ {2,}/g, ' ')
    .replace(/ ([,.;])/g, '$1')
    .trim()
}

// Zeilen in Blöcke wandeln: Absatz, Aufzählung oder Zwischenüberschrift
function toBlocks(lines) {
  const blocks = []
  for (const raw of lines) {
    const heading = raw.match(/^={3,}\s*(.+?)\s*={3,}$/)
    if (heading) {
      // Überschrift ohne Inhalt (z. B. nur eine Tabelle im Original) entfällt
      if (blocks.at(-1)?.type === 'heading') blocks.pop()
      blocks.push({ type: 'heading', text: heading[1] })
      continue
    }
    if (/^\s/.test(raw)) continue // eingerückte Reste von Formeln
    const text = clean(raw)
    if (!text) continue
    if (/[.!?:;…“"]$|[.!?]\)$/.test(text)) blocks.push({ type: 'text', text })
    else if (blocks.at(-1)?.type === 'list') blocks.at(-1).items.push(text)
    else blocks.push({ type: 'list', items: [text] })
  }
  if (blocks.at(-1)?.type === 'heading') blocks.pop()
  // Absatz endet mit Doppelpunkt, aber die Tabelle oder Grafik dazu fehlt hier
  blocks.forEach((b, i) => {
    if (b.type === 'text' && b.text.endsWith(':') && (!blocks[i + 1] || blocks[i + 1].type === 'heading')) {
      b.text = `${b.text.slice(0, -1)} (siehe Original-Artikel).`
    }
  })
  return blocks
}

export function splitArticle(extract) {
  const parts = [{ title: '', lines: [] }]
  for (const line of stripFormulas(extract).split('\n')) {
    const heading = line.match(/^==\s*([^=].*?)\s*==$/)
    if (heading) parts.push({ title: heading[1], lines: [] })
    else parts.at(-1).lines.push(line)
  }
  const [intro, ...rest] = parts
  return {
    intro: toBlocks(intro.lines),
    sections: rest
      .filter((s) => !SKIP.test(s.title))
      .map((s) => ({ title: s.title, blocks: toBlocks(s.lines) }))
      .filter((s) => s.blocks.length),
  }
}

export const filePage = (file) => `https://de.wikipedia.org/wiki/Datei:${encodeURIComponent(file.replace(/ /g, '_'))}`

// Urheber und Lizenz zu Bildern: { dateiname: { author, license, licenseUrl, page } }
export async function loadCredits(files, signal) {
  const data = await api(
    {
      action: 'query',
      titles: files.map((f) => `Datei:${f}`).join('|'),
      prop: 'imageinfo',
      iiprop: 'extmetadata|url',
      iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl',
    },
    signal,
  )
  const key = (name) => name.replace(/_/g, ' ')
  const found = new Map(
    (data.query?.pages ?? []).map((p) => [key(p.title.replace(/^[^:]+:/, '')), p.imageinfo?.[0]]),
  )
  return files.map((file) => {
    const info = found.get(key(file))
    const meta = info?.extmetadata ?? {}
    const license = meta.LicenseShortName?.value ?? ''
    return {
      file,
      author: plain(meta.Attribution?.value || meta.Artist?.value || '') || 'Urheber siehe Bildseite',
      license: /^public domain$/i.test(license) ? 'gemeinfrei' : license,
      licenseUrl: /^https?:\/\//.test(meta.LicenseUrl?.value ?? '') ? meta.LicenseUrl.value : null,
      page: info?.descriptionurl ?? filePage(file),
    }
  })
}

function plain(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('div, style, table').forEach((el) => el.remove())
  const text = doc.body.textContent.replace(/\s+/g, ' ').trim()
  return text.length > 140 ? `${text.slice(0, 140)}…` : text
}
