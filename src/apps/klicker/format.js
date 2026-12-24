// Zahlen gut lesbar: bis 999.999 ausgeschrieben, darüber „1,23 Mio.“
const UNITS = [
  [1e33, 'Quintd.'], [1e30, 'Quint.'], [1e27, 'Quadrd.'], [1e24, 'Quadr.'],
  [1e21, 'Trd.'], [1e18, 'Trill.'], [1e15, 'Brd.'], [1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.'],
]

export function format(n) {
  for (const [size, unit] of UNITS) {
    if (n >= size) {
      // abrunden, damit nie mehr angezeigt wird, als wirklich da ist
      const value = Math.floor((n / size) * 100) / 100
      return `${value.toLocaleString('de-DE', { maximumFractionDigits: 2 })} ${unit}`
    }
  }
  return Math.floor(n).toLocaleString('de-DE')
}

export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  if (minutes < 1) return 'unter 1 Minute'
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${hours} Std.${rest ? ` ${rest} Min.` : ''}`
}
