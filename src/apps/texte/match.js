// Passt ein Treffer wirklich zur Suche? Die Quellen liefern auch Gedichte, in denen die Wörter
// nur irgendwo verstreut vorkommen. Für Oma ist das kein Treffer, sondern verwirrend.
const FILLER = new Set(
  'der die das den dem des ein eine einer eines einem einen und oder von vom aus in im ins am an ans auf zu zum zur bei beim es ist lied lieder gedicht ballade'.split(' '),
)

const fold = (text) =>
  text.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)

// Beugungsendungen weg: „Hügeln“ und „Hügel“, „blauen“ und „blaue“ sollen gleich sein
const stem = (word) => word.replace(/(?<=^.{4,})(ern|en|er|es|em|e|n|s)$/, '')

// Höchstens so viele Buchstaben verschieden?
function similar(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return false
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length] <= limit
}

function sameWord(wanted, token) {
  const a = stem(wanted)
  const b = stem(token)
  if (a === b) return true
  if (a.length >= 4 && token.startsWith(a)) return true
  if (a.length >= 5 && token.includes(a)) return true
  return a.length >= 5 && similar(a, b, a.length >= 8 ? 2 : 1)
}

const contentWords = (text) => {
  const all = fold(text)
  const words = all.filter((w) => !FILLER.has(w))
  return words.length ? words : all
}

// Das letzte Wort ist vielleicht nicht zu Ende getippt, beim Tippen (typing) auch ganz kurz
export function fits(hit, term, typing = false) {
  const wanted = contentWords(term)
  const known = fold(`${hit.title} ${hit.description} ${hit.preview}`)
  const last = wanted.at(-1)
  const found = (w) => known.some((k) => sameWord(w, k) || (w === last && (typing || w.length >= 3) && k.startsWith(w)))
  // Alles Gesuchte steht in Titel, Dichter, Beschreibung oder Anfangszeile
  if (wanted.every(found)) return true
  // Oder umgekehrt: Der ganze Titel kommt in der Suche vor („knecht ruprecht weihnachten“).
  // Titel aus einem Wort („Sehnsucht“) sagen zu wenig, außer es fehlt nur ein falscher Dichter
  const title = contentWords(hit.title.replace(/ \([^)]*\)$/, ''))
  const enough = title.length > 1 || (title[0]?.length >= 7 && wanted.length <= 2)
  return enough && title.every((t) => wanted.some((w) => sameWord(w, t)))
}

// Eine ganze Zeile aus dem Text? Kürzere Wortfolgen kommen auch zufällig vor
export const isLine = (term) => fold(term).length >= 4
