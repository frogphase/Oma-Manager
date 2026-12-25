// Gemeinsamer Zugang zu den Schnittstellen von Wikipedia und Wikisource (beide MediaWiki)
const CLIENT = 'OmasEcke/0.2 (https://frogphase.github.io/Oma-Manager/)'
const TIMEOUT_MS = 15000

export function createApi(host) {
  const cache = new Map()
  return async function api(params, signal) {
    const query = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })
    const url = `https://${host}/w/api.php?${query}`
    if (cache.has(url)) return cache.get(url)

    const timeout = AbortSignal.timeout(TIMEOUT_MS)
    const response = await fetch(url, {
      headers: { 'Api-User-Agent': CLIENT }, // die Betreiber bitten Programme, sich vorzustellen
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!response.ok) throw new Error(`${host} antwortet mit ${response.status}`)
    const data = await response.json()
    if (data.error) throw new Error(data.error.info)
    if (cache.size > 100) cache.clear()
    cache.set(url, data)
    return data
  }
}

// Seiten einer Trefferliste in der Reihenfolge der Suche
export const pagesOf = (data) => [...(data.query?.pages ?? [])].sort((a, b) => a.index - b.index)

export function unique(hits) {
  const seen = new Set()
  return hits.filter((h) => !seen.has(h.key) && seen.add(h.key))
}
