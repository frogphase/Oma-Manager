// Spiellogik ohne Oberfläche: Zustand, Berechnungen und Aktionen.
// So lässt sich das Spiel auch ohne Browser testen und durchrechnen.
import { helpers, milestoneFactor, priceOf } from './helpers.js'
import { skills, skillById } from './skills.js'
import { achievements } from './achievements.js'
import { seedsFor, stageIndex, SEED_BONUS } from './garden.js'

export const RUSH_CLICKS = 50
export const RUSH_SECONDS = 15
const RUSH_FACTOR = 5
const CRIT_EVERY = 20
const CRIT_FACTOR = 10
const SUN_FACTOR = 2
const SUN_SECONDS = 30
const AWAY_MIN_SECONDS = 60

export function newState() {
  return {
    version: 2,
    points: 0,
    earned: 0, // in dieser Jahreszeit
    totalEarned: 0, // insgesamt
    clicks: 0,
    owned: Object.fromEntries(helpers.map((h) => [h.id, 0])),
    skills: [],
    achieved: [],
    seeds: 0,
    season: 0, // wie oft die Jahreszeit gewechselt wurde
    bestStage: 0,
    butterflies: 0,
    rushes: 0,
    returns: 0,
    evening: false,
    morning: false,
    rushMeter: 0,
    rushLeft: 0, // Sekunden
    sunLeft: 0, // Sekunden
    lastSeen: 0,
  }
}

// Gespeicherten Stand übernehmen – auch den der ersten Klicker-Version (points + owned)
export function restore(data) {
  const s = newState()
  if (!data || typeof data !== 'object') return s
  const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0)
  for (const [key, initial] of Object.entries(s)) {
    if (key === 'version') continue
    if (typeof initial === 'number') s[key] = num(data[key])
    if (typeof initial === 'boolean') s[key] = data[key] === true
  }
  for (const h of helpers) s.owned[h.id] = Math.floor(num(data.owned?.[h.id]))
  const known = (list, all) => all.map((x) => x.id).filter((id) => Array.isArray(list) && list.includes(id))
  s.skills = known(data.skills, skills)
  s.achieved = known(data.achieved, achievements)
  if (starsFree(s) < 0) s.skills = []
  s.earned = Math.max(s.earned, s.points)
  s.totalEarned = Math.max(s.totalEarned, s.earned)
  return s
}

const has = (s, id) => s.skills.includes(id)

export function globalFactor(s) {
  return (
    (1 + SEED_BONUS * s.seeds) * (has(s, 'daumen') ? 1.25 : 1) * (has(s, 'paradies') ? 2 : 1)
  )
}

function helperFactor(s) {
  const kinds = helpers.filter((h) => h.perSecond && s.owned[h.id] > 0).length
  return (has(s, 'laune') ? 1.5 : 1) * (has(s, 'team') ? 1 + 0.1 * kinds : 1)
}

// Was bringt ein einzelnes Stück dieses Helfers gerade?
export function unitOutput(s, h) {
  const base = (h.perClick ?? h.perSecond) * milestoneFactor(s.owned[h.id]) * globalFactor(s)
  return base * (h.perClick ? (has(s, 'haende') ? 2 : 1) : helperFactor(s))
}

// Punkte pro Sekunde, ohne Sonnenschein
export function basePerSecond(s) {
  return helpers.reduce((sum, h) => sum + (h.perSecond ? unitOutput(s, h) * s.owned[h.id] : 0), 0)
}

export const perSecond = (s) => basePerSecond(s) * (s.sunLeft > 0 ? SUN_FACTOR : 1)

export function perClick(s) {
  const finger = helpers.find((h) => h.perClick)
  const own = (1 / milestoneFactor(s.owned[finger.id]) + s.owned[finger.id]) * unitOutput(s, finger)
  const team = has(s, 'teamarbeit') ? 0.03 * basePerSecond(s) : 0
  return (own + team) * (s.rushLeft > 0 ? RUSH_FACTOR : 1) * (s.sunLeft > 0 ? SUN_FACTOR : 1)
}

export function gain(s, amount) {
  s.points += amount
  s.earned += amount
  s.totalEarned += amount
  s.bestStage = Math.max(s.bestStage, stageIndex(s.earned))
}

export function click(s) {
  s.clicks++
  const crit = has(s, 'treffer') && s.clicks % CRIT_EVERY === 0
  const amount = perClick(s) * (crit ? CRIT_FACTOR : 1)
  gain(s, amount)
  if (has(s, 'schwung') && s.rushLeft <= 0) {
    s.rushMeter++
    if (s.rushMeter >= RUSH_CLICKS) {
      s.rushMeter = 0
      s.rushLeft = RUSH_SECONDS
      s.rushes++
    }
  }
  return { amount, crit }
}

export function advance(s, seconds) {
  gain(s, perSecond(s) * seconds)
  s.rushLeft = Math.max(0, s.rushLeft - seconds)
  s.sunLeft = Math.max(0, s.sunLeft - seconds)
}

// Zeit, in der das Spiel zu war. Liefert, was dabei zusammengekommen ist (oder null).
export function returnAfter(s, seconds) {
  if (seconds < AWAY_MIN_SECONDS) {
    advance(s, Math.max(0, seconds))
    return null
  }
  const night = has(s, 'nachtschicht')
  const counted = Math.min(seconds, (night ? 16 : 8) * 3600)
  const amount = basePerSecond(s) * counted * (night ? 0.5 : 0.25)
  gain(s, amount)
  s.rushLeft = s.sunLeft = 0
  s.returns++
  return { amount, seconds }
}

export const price = (s, h, amount = 1) =>
  priceOf(h, s.owned[h.id], amount, has(s, 'rabatt') ? 0.85 : 1)

export function buy(s, h, amount = 1) {
  const cost = price(s, h, amount)
  if (s.points < cost) return false
  s.points -= cost
  s.owned[h.id] += amount
  return true
}

// Sterne = Erfolge minus bereits für Fähigkeiten ausgegeben
export const starsFree = (s) =>
  s.achieved.length - s.skills.reduce((sum, id) => sum + skillById[id].cost, 0)

export function skillStatus(s, skill) {
  if (has(s, skill.id)) return 'learned'
  if (!skill.needs.every((id) => has(s, id))) return 'locked'
  return starsFree(s) >= skill.cost ? 'ready' : 'open'
}

export function learn(s, skill) {
  if (skillStatus(s, skill) !== 'ready') return false
  s.skills.push(skill.id)
  return true
}

export function unlearnAll(s) {
  s.skills = []
  s.rushMeter = 0
  s.rushLeft = 0
}

export const butterflyPause = (s) => (45 + Math.random() * 45) * (has(s, 'kleeblatt') ? 0.6 : 1)
export const butterflyStay = (s) => (has(s, 'ruhe') ? 50 : 20)

export function catchButterfly(s) {
  s.butterflies++
  const double = has(s, 'bluete') ? 2 : 1
  const both = has(s, 'fest')
  const sun = Math.random() < 0.4
  const result = { points: 0, sun: 0 }
  if (both || !sun) {
    result.points = Math.max(25, basePerSecond(s) * 60) * double
    gain(s, result.points)
  }
  if (both || sun) {
    result.sun = SUN_SECONDS * double
    s.sunLeft = Math.max(s.sunLeft, result.sun)
  }
  return result
}

export const seedsReady = (s) => seedsFor(s.earned)

// Neue Jahreszeit: Punkte und Helfer weg, Samen dazu. Können und Erfolge bleiben.
export function nextSeason(s) {
  const seeds = seedsReady(s)
  if (seeds < 1) return 0
  s.seeds += seeds
  s.season++
  s.points = 0
  s.earned = 0
  s.rushMeter = 0
  s.rushLeft = 0
  s.sunLeft = 0
  for (const h of helpers) s.owned[h.id] = 0
  return seeds
}

export function noteTime(s, hour) {
  if (hour >= 21) s.evening = true
  if (hour >= 5 && hour < 8) s.morning = true
}

// Neu geschaffte Erfolge eintragen und zurückgeben
export function collectAchievements(s) {
  const fresh = achievements.filter((a) => !s.achieved.includes(a.id) && a.value(s) >= a.goal)
  for (const a of fresh) s.achieved.push(a.id)
  return fresh
}
