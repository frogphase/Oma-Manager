// Verbindet die Spiellogik (engine.js) mit der Oberfläche:
// Zeitgeber, Speichern, Schmetterlinge und Meldungen
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import * as engine from './engine.js'
import { format, formatDuration } from './format.js'
import { stages, seasonOf, stageIndex } from './garden.js'

const STORAGE_KEY = 'oma-manager.klicker'
const TOAST_MS = 6000

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null // kaputter Spielstand – einfach neu anfangen
  }
}

export function useKlicker() {
  const state = reactive(engine.restore(load()))
  const butterfly = ref(false)
  const toasts = ref([])
  let toastId = 0
  let butterflyIn = 40 // der erste kommt etwas früher
  let lastTick = 0
  let lastCheck = 0
  let timers = []
  const toastTimers = new Set()

  function toast(icon, title, text) {
    const id = ++toastId
    toasts.value = [...toasts.value.slice(-2), { id, icon, title, text }]
    const timer = setTimeout(() => {
      toastTimers.delete(timer)
      dismiss(id)
    }, TOAST_MS)
    toastTimers.add(timer)
  }
  function dismiss(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastSeen: Date.now() }))
    } catch {
      /* Speichern nicht möglich – Spiel läuft trotzdem */
    }
  }

  function check() {
    engine.noteTime(state, new Date().getHours())
    const fresh = engine.collectAchievements(state)
    if (fresh.length > 2) {
      toast('🏆', `${fresh.length} Erfolge geschafft!`, `Dafür gibt es ${fresh.length} Sterne ⭐`)
    } else {
      for (const a of fresh) toast(a.icon, a.name, 'Erfolg geschafft: 1 Stern ⭐')
    }
    if (fresh.length) save()
  }

  function goneFor(seconds) {
    const result = engine.returnAfter(state, seconds)
    if (result && result.amount >= 1) {
      toast('🏠', 'Schön, dass du wieder da bist!', `Deine Helfer haben ${format(result.amount)} Punkte gesammelt (${formatDuration(result.seconds)}).`)
    }
  }

  function tick() {
    const now = Date.now()
    const seconds = Math.max(0, (now - lastTick) / 1000)
    lastTick = now
    const stageBefore = stageIndex(state.earned)

    if (seconds > 60) goneFor(seconds) // Laptop war zugeklappt
    else engine.advance(state, seconds)

    butterflyIn -= Math.min(seconds, 1)
    if (butterflyIn <= 0) {
      butterfly.value = !butterfly.value
      butterflyIn = butterfly.value ? engine.butterflyStay(state) : engine.butterflyPause(state)
    }
    announceStage(stageBefore)
    if (now - lastCheck > 1000) {
      lastCheck = now
      check()
    }
  }

  function announceStage(before) {
    const after = stageIndex(state.earned)
    if (after > before) toast(stages[after].icon, 'Deine Pflanze ist gewachsen!', `Jetzt: ${stages[after].name}`)
  }

  function click() {
    const before = stageIndex(state.earned)
    const result = engine.click(state)
    announceStage(before)
    return result
  }

  function catchButterfly() {
    if (!butterfly.value) return
    butterfly.value = false
    butterflyIn = engine.butterflyPause(state)
    const { points, sun } = engine.catchButterfly(state)
    const parts = []
    if (points) parts.push(`+${format(points)} Punkte`)
    if (sun) parts.push(`${sun} Sekunden Sonnenschein: alles zählt doppelt`)
    toast('🦋', 'Der Schmetterling bringt dir etwas mit', parts.join(' und '))
  }

  function act(fn) {
    return (...args) => {
      const result = fn(state, ...args)
      if (result) {
        check()
        save()
      }
      return result
    }
  }

  function nextSeason() {
    const seeds = engine.nextSeason(state)
    if (!seeds) return
    const season = seasonOf(state.season)
    toast(season.icon, `Es ist ${season.name}!`, `Du startest mit ${format(seeds)} neuen Samen.`)
    check()
    save()
  }

  function reset() {
    Object.assign(state, engine.newState())
    butterfly.value = false
    butterflyIn = 40
    toasts.value = []
    save()
  }

  const onHide = () => document.visibilityState === 'hidden' && save()

  onMounted(() => {
    if (state.lastSeen) goneFor((Date.now() - state.lastSeen) / 1000)
    lastTick = Date.now()
    timers = [setInterval(tick, 100), setInterval(save, 5000)]
    window.addEventListener('beforeunload', save)
    document.addEventListener('visibilitychange', onHide)
  })

  onUnmounted(() => {
    timers.forEach(clearInterval)
    toastTimers.forEach(clearTimeout)
    window.removeEventListener('beforeunload', save)
    document.removeEventListener('visibilitychange', onHide)
    save()
  })

  return {
    state,
    butterfly,
    toasts,
    dismiss,
    click,
    catchButterfly,
    buy: act(engine.buy),
    learn: act(engine.learn),
    unlearnAll: act((s) => {
      engine.unlearnAll(s)
      return true
    }),
    nextSeason,
    reset,
  }
}
