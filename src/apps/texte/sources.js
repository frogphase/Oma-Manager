// Gedichte und Lieder im Wortlaut, aus zwei freien Quellen:
//  s: Wikisource – gemeinfreie Originaltexte, stark bei Gedichten
//  w: Wikipedia  – Artikel über Volks-, Kinder-, Kirchen- und Weihnachtslieder, die den Text enthalten
// Neuere Lieder sind urheberrechtlich geschützt und stehen in keiner der beiden.
import { createApi, pagesOf, unique } from '../../lookup/api.js'
import { parseHtml, removeJunk, collectPoems, collectLoose, toParts, toStanzas, dropTitle } from './verses.js'
import { fits, isLine } from './match.js'

const wikisource = createApi('de.wikisource.org')
const wikipedia = createApi('de.wikipedia.org')

const SONGS = ['Lied', 'Volkslied', 'Kirchenlied', 'Weihnachtslied', 'Studentenlied', 'Nationalhymne', 'Tafellied']
const POEMS = ['Gedicht', 'Ballade', 'Sonett', 'Epigramm', 'Kinderlyrik', 'Mundartgedicht', 'Gedicht (vertont)']
const WIKIPEDIA_SONGS = [
  'Volkslied', 'Weihnachtslied', 'Kinderlied', 'Wiegenlied', 'Kunstlied', 'Studentenlied', 'Wanderlied', 'Adventslied',
  'Martinslied', 'Nationalhymne', 'Kirchenlied (katholisch)', 'Kirchenlied (protestantisch)', 'Ökumenisches Kirchenlied (AÖL)',
]
const inCategory = (names) => `incategory:"${names.join('|')}"`
const IN_WIKISOURCE = inCategory([...POEMS, ...SONGS])
const IN_WIKIPEDIA = `insource:poem ${inCategory(WIKIPEDIA_SONGS)}`

// NS-Kampflied, in Deutschland verboten – gehört nicht in Omas Trefferliste
const BLOCKED = /horst.wessel/i
const PAGE_SIZE = 10

// Sonderzeichen der Suchsprache entfernen und Füllwörter weglassen („Liedtext Stille Nacht“)
export function cleanTerm(text) {
  const plain = text.replace(/["„“”:|~*?\\!()[\]{}<>/^+=]/g, ' ').replace(/(^|\s)-+/g, ' ').replace(/\s+/g, ' ').trim()
  const short = plain
    // „Weihnachtsgedicht“ steht in keinem Gedicht, „Weihnacht“ schon
    .replace(/(\p{L}{4,}?)s?gedichte?(?=\s|$)/giu, '$1')
    .replace(/^(ein )?gedicht (über|zum|zur|zu) ((den|die|das|der|dem) )?/i, '')
    .replace(/^(die |das |alle )?(gedichte|balladen|lieder|liedtexte|texte) (von|aus|über|zu|zum|zur) /i, '')
    .replace(/(^|\s)(liedtexte?|songtexte?|lyrics|volltext|text|vollständig(er|e|es)?|komplett(er|e|es)?|ganzer|gedichte?)(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return short || plain
}

const plainWiki = (text) =>
  text
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '')
    // Vorlagen von innen nach außen entfernen, sie können verschachtelt sein
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\{\{[^\n]*|\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/<[^>]+>|'{2,}/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// Kopfdaten einer Wikisource-Seite: |AUTOR=[[Friedrich Schiller]]
function field(wikitext, name) {
  const match = wikitext.match(new RegExp(`\\|[ \\t]*${name}[ \\t]*=[ \\t]*([^\\n]*)`))
  return match ? plainWiki(match[1]) : ''
}

function firstVerse(wikitext, title) {
  const poem = wikitext.match(/<poem[^>]*>([\s\S]*?)(<\/poem>|$)/)?.[1]
  if (!poem) return ''
  const all = poem.split('\n').map(plainWiki)
  const start = all.findIndex((l) => l.length > 3)
  if (start === -1) return ''
  const same = (l) => l.toLowerCase().replace(/[^\p{L}]/gu, '') === title.toLowerCase().replace(/ \(.*/, '').replace(/[^\p{L}]/gu, '')
  // Erste Zeile überspringen, wenn sie nur die Überschrift ist (danach folgt eine Leerzeile)
  const isTitle = same(all[start]) && !all[start + 1]
  return (all.slice(isTitle ? start + 1 : start).find((l) => l.length > 3) ?? '').replace(/[,;:]$/, '')
}

const year = (text) => text.match(/\b1[0-9]{3}\b/)?.[0] ?? ''

const SOURCE_PROPS = {
  action: 'query',
  prop: 'revisions|categories',
  rvprop: 'content',
  rvslots: 'main',
  rvsection: '0',
  clcategories: [...POEMS, ...SONGS].map((c) => `Kategorie:${c}`).join('|'),
  cllimit: 'max',
}

function sourceHits(data) {
  return pagesOf(data)
    .filter((p) => p.categories?.length && !BLOCKED.test(p.title))
    .map((p) => {
      const text = p.revisions?.[0]?.slots?.main?.content ?? ''
      const song = p.categories.some((c) => SONGS.includes(c.title.replace(/^[^:]+:/, '')))
      const author = field(text, 'AUTOR')
      return {
        key: `s:${p.title}`,
        title: p.title,
        icon: song ? '🎵' : '📜',
        description: [
          `${song ? 'Lied' : 'Gedicht'}${author ? ` von ${author}` : ''}`,
          year(field(text, 'ERSCHEINUNGSJAHR')) || year(field(text, 'ENTSTEHUNGSJAHR')),
        ].filter(Boolean).join(', '),
        preview: firstVerse(text, p.title),
      }
    })
}

function songHits(data) {
  return pagesOf(data)
    .filter((p) => !/^Liste /.test(p.title) && !BLOCKED.test(p.title))
    .map((p) => ({ key: `w:${p.title}`, title: p.title, icon: '🎵', description: p.description || 'Lied', preview: '' }))
}

const NEXT = { gsrlimit: String(PAGE_SIZE), gsrinfo: 'suggestion' }

const findSource = (query, offset, signal) =>
  wikisource({ ...SOURCE_PROPS, ...NEXT, generator: 'search', gsrsearch: query, gsroffset: String(offset) }, signal)
const findSongs = (query, offset, signal) =>
  wikipedia({ action: 'query', prop: 'description', ...NEXT, generator: 'search', gsrsearch: query, gsroffset: String(offset) }, signal)

// Treffer, deren Titel genau oder am Anfang passt, nach vorn
function rank(hits, term) {
  const norm = (t) => t.toLowerCase().replace(/ \([^)]*\)$/, '').replace(/^(der|die|das|ein|eine) /, '').replace(/[^\p{L}\p{N}]/gu, '')
  const wanted = norm(term)
  const score = (h) => (norm(h.title) === wanted ? 0 : norm(h.title).startsWith(wanted) ? 1 : 2)
  return hits.map((h, i) => [score(h), i, h]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2])
}

// Abwechselnd aus beiden Quellen, damit keine die andere verdrängt
const mix = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean)

// Beide Quellen gleichzeitig fragen
async function ask(query, offset, signal) {
  const [s, w] = await Promise.all([
    findSource(`${query} ${IN_WIKISOURCE}`, offset, signal),
    findSongs(`${query} ${IN_WIKIPEDIA}`, offset, signal),
  ])
  return { s, w, hits: mix(sourceHits(s), songHits(w)), open: Boolean(s.continue || w.continue) }
}

// Texte, in denen die gesuchten Wörter zusammen in einer Zeile stehen („Wer reitet so spät“)
const askLine = async (term, signal) => (isLine(term) ? (await ask(`"${term}"~2`, 0, signal)).hits : [])

// Vorschläge beim Tippen: letztes Wort darf unvollständig sein
export async function suggest(text, signal) {
  const term = cleanTerm(text)
  if (term.length < 2) return { hits: [] }
  const { hits } = await ask(`${term}*`, 0, signal)
  return { hits: rank(hits.filter((h) => fits(h, term, true)), term).slice(0, 6) }
}

export async function search(text, signal) {
  const term = cleanTerm(text)
  const nextPage = (offset) => async (sig) => {
    const { hits, open } = await ask(term, offset, sig)
    return { hits, more: open ? nextPage(offset + PAGE_SIZE) : null }
  }

  const [first, line] = await Promise.all([ask(term, 0, signal), askLine(term, signal)])
  const good = [...first.hits.filter((h) => fits(h, term)), ...line]
  if (good.length) {
    // Erst was wirklich passt, danach Texte, in denen die Wörter nur vorkommen
    return { hits: unique([...rank(good, term), ...first.hits]), more: first.open ? nextPage(PAGE_SIZE) : null }
  }

  // Tippfehler? Vorschlag der Suche nehmen und Titel suchen, die ähnlich anfangen
  const fixes = [first.s, first.w].map((d) => d.query?.searchinfo?.suggestion)
  const words = term.split(' ').filter((w) => w.length > 3)
  const [s, w, alike, some] = await Promise.all([
    fixes[0] ? findSource(fixes[0], 0, signal) : {},
    fixes[1] ? findSongs(fixes[1], 0, signal) : {},
    wikisource({ ...SOURCE_PROPS, generator: 'prefixsearch', gpssearch: term, gpslimit: '10' }, signal),
    // Ein Wort zu viel oder falsch erinnert: Treffer mit möglichst vielen der Wörter
    words.length > 1 ? ask(`(${words.join(' OR ')})`, 0, signal) : { hits: [] },
  ])
  const hits = [...sourceHits(alike), ...mix(sourceHits(s), songHits(w)), ...some.hits]
  // Bleibt nichts Passendes, lieber ehrlich „nicht gefunden“ als irgendwelche Gedichte
  return { hits: rank(unique(hits.filter((h) => fits(h, term))), term), more: null }
}

// ---------- Lesen ----------

const parsePage = (api, title, signal) =>
  api({ action: 'parse', page: title, prop: 'text|displaytitle', disableeditsection: '1', disabletoc: '1', redirects: '1' }, signal)

const pageUrl = (host, title) => `https://${host}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`

export async function load(key, signal) {
  const title = key.slice(2)
  if (BLOCKED.test(title)) return null
  if (key.startsWith('s:')) return loadSource(title, signal)
  if (key.startsWith('w:')) return loadSong(title, signal)
  return null
}

async function parseOrNull(api, title, signal) {
  try {
    return (await parsePage(api, title, signal)).parse
  } catch (error) {
    if (/doesn't exist|nicht vorhanden|existiert nicht/i.test(error.message)) return null
    throw error
  }
}

async function loadSource(name, signal) {
  const page = await parseOrNull(wikisource, name, signal)
  if (!page) return null
  return { ...readSource(page.text, page.title), key: `s:${page.title}` }
}

export function readSource(html, name) {
  const root = parseHtml(html)
  const text = (id) => {
    const value = root.querySelector(id)?.textContent.replace(/\s+/g, ' ').trim() ?? ''
    return value.includes('{{{') ? '' : value
  }
  const title = text('#ws-title') || name
  const author = text('#ws-author')
  const published = year(text('#ws-year'))
  removeJunk(root)

  let parts = toParts(collectPoems(root), [title, name])
  if (!parts.length) {
    const stanzas = dropTitle(collectLoose(root), [title, name])
    if (stanzas.length) parts = [{ heading: '', stanzas }]
  }
  parts = dropSignature(parts, author)
  return {
    source: 'Wikisource',
    title,
    author,
    published,
    parts,
    versions: [],
    links: parts.length ? [] : innerLinks(root),
    url: pageUrl('de.wikisource.org', name),
    history: historyUrl('de.wikisource.org', name),
    article: null,
  }
}

// „Schiller.“ unter dem Gedicht weglassen, der Name steht schon oben
function dropSignature(parts, author) {
  const last = parts.at(-1)
  const end = last?.stanzas.at(-1)
  const plain = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, '')
  if (!author || last?.stanzas.length < 2 || end?.length !== 1) return parts
  if (![plain(author), plain(author.split(' ').at(-1))].includes(plain(end[0]))) return parts
  return [...parts.slice(0, -1), { ...last, stanzas: last.stanzas.slice(0, -1) }]
}

const historyUrl = (host, title) => `https://${host}/w/index.php?${new URLSearchParams({ title, action: 'history' })}`

// Seite, die nur auf einzelne Texte verweist (z. B. verschiedene Fassungen)
function innerLinks(root) {
  const links = [...root.querySelectorAll('a[title]')]
    .filter((a) => a.getAttribute('href')?.startsWith('/wiki/') && !/^[^\s:]+:/.test(a.title))
    .map((a) => ({ key: `s:${a.title}`, title: a.title }))
  return unique(links).slice(0, 60)
}

async function loadSong(name, signal) {
  const page = await parseOrNull(wikipedia, name, signal)
  if (!page) return null
  return { ...readSong(page.text, page.title), key: `w:${page.title}` }
}

const TEXT_HEADING = /text|strophe|wortlaut|gedicht|^lied$|original|fassung/i
const OTHER_HEADING = /geschichte|entstehung|parodie|umdichtung|übersetz|überliefer|rezeption|interpretation|deutung|literatur|kritik|varianten der melodie/i

// Zusammengehörige Kästen zu Fassungen bündeln
function groupVersions(poems) {
  const versions = []
  for (const p of poems) {
    const known = p.table && versions.find((v) => v.table === p.table && v.column === p.column)
    if (known) known.stanzas.push(...p.stanzas)
    else versions.push({ ...p, stanzas: [...p.stanzas] })
  }
  // Jede Strophe in einem eigenen Kasten: zusammen ergeben sie das Lied
  const section = versions.filter((v) => v.section === versions[0].section && !v.table)
  if (section.length > 2 && section.every((v) => v.stanzas.length === 1)) {
    return [{ ...section[0], stanzas: section.flatMap((v) => v.stanzas) }, ...versions.filter((v) => !section.includes(v))]
  }
  return versions
}

export function readSong(html, name) {
  const root = removeJunk(parseHtml(html))
  const all = collectPoems(root)
    .map((p) => ({ ...p, stanzas: dropTitle(toStanzas(p.lines), [name]) }))
    .filter((p) => p.stanzas.length)
  const inText = all.filter((p) => TEXT_HEADING.test(p.heading) && !OTHER_HEADING.test(p.heading))
  const size = (p) => p.stanzas.flat().length

  let versions = []
  if (inText.length) versions = groupVersions(inText)
  else if (all.length) versions = [[...all].sort((a, b) => size(b) - size(a))[0]]
  // Heute gesungene Fassung vor dem historischen Original zeigen
  const current = versions.findIndex((v) => /gebräuchlich|heutig|modern/i.test(v.label))
  const [main] = versions.splice(Math.max(0, current), 1)
  return {
    source: 'Wikipedia',
    title: name.replace(/ \((Lied|Volkslied|Kirchenlied|Weihnachtslied|Kinderlied)\)$/, ''),
    author: '',
    published: '',
    parts: main ? [{ heading: '', stanzas: main.stanzas }] : [],
    versions,
    links: [],
    url: pageUrl('de.wikipedia.org', name),
    history: historyUrl('de.wikipedia.org', name),
    article: name,
  }
}
