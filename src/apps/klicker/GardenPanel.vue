<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { perClick, perSecond, RUSH_CLICKS } from './engine.js'
import { stages, stageIndex, seasonOf } from './garden.js'
import { format } from './format.js'

const props = defineProps({
  state: { type: Object, required: true },
  butterfly: Boolean,
  click: { type: Function, required: true },
})
defineEmits(['butterfly'])

const MAX_FLOATS = 12
const floats = ref([]) // aufsteigende „+5“
const pressed = ref(false)
const timers = new Set()
let floatId = 0

const index = computed(() => stageIndex(props.state.earned))
const stage = computed(() => stages[index.value])
const next = computed(() => stages[index.value + 1])
const growth = computed(() => {
  if (!next.value) return 100
  const { from } = stage.value
  return Math.min(100, ((props.state.earned - from) / (next.value.from - from)) * 100)
})
const season = computed(() => seasonOf(props.state.season))
const hasRush = computed(() => props.state.skills.includes('schwung'))

function later(fn, ms) {
  const t = setTimeout(() => {
    timers.delete(t)
    fn()
  }, ms)
  timers.add(t)
}

function onClick() {
  const { amount, crit } = props.click()
  const id = ++floatId
  floats.value = [
    ...floats.value.slice(1 - MAX_FLOATS),
    { id, crit, text: `+${format(amount)}`, x: 25 + Math.random() * 50 },
  ]
  later(() => (floats.value = floats.value.filter((f) => f.id !== id)), 1100)
  pressed.value = true
  later(() => (pressed.value = false), 120)
}

onUnmounted(() => timers.forEach(clearTimeout))
</script>

<template>
  <section class="garden-panel">
    <p class="place">{{ season.icon }} {{ season.name }} · {{ stage.name }}</p>
    <p class="points"><strong>{{ format(state.points) }}</strong> Punkte</p>
    <p class="rates">
      +{{ format(perClick(state)) }} pro Klick<br />
      +{{ format(perSecond(state)) }} pro Sekunde
    </p>

    <div class="plot">
      <!-- gedrückt gehaltene Taste soll nicht dauerklicken -->
      <button
        class="plant"
        :class="{ pressed, sunny: state.sunLeft > 0, rush: state.rushLeft > 0 }"
        :aria-label="`${stage.name} anklicken und Punkte sammeln`"
        @click="onClick"
        @keydown="(e) => e.repeat && e.preventDefault()"
      >
        <span class="plant-icon" :style="{ '--grow': 0.75 + index * 0.05 }" aria-hidden="true">{{ stage.icon }}</span>
      </button>
      <span
        v-for="f in floats"
        :key="f.id"
        class="float"
        :class="{ crit: f.crit }"
        :style="{ left: `${f.x}%` }"
        aria-hidden="true"
      >{{ f.crit ? '🎯 ' : '' }}{{ f.text }}</span>
      <Transition name="visit">
        <button v-if="butterfly" class="butterfly" aria-label="Schmetterling anklicken" @click="$emit('butterfly')">
          <span aria-hidden="true">🦋</span>
        </button>
      </Transition>
    </div>

    <div class="info">
      <p v-if="state.rushLeft > 0" class="buff">🔥 Schwung: Klicks × 5 ({{ Math.ceil(state.rushLeft) }})</p>
      <p v-else-if="state.sunLeft > 0" class="buff">☀️ Sonnenschein: alles × 2 ({{ Math.ceil(state.sunLeft) }})</p>
      <template v-else-if="next">
        <p>Wächst zu: {{ next.icon }} {{ next.name }}</p>
      </template>
      <p v-else>Dein Garten ist ausgewachsen 🎉</p>
      <div class="bar" role="progressbar" aria-label="Wachstum" :aria-valuenow="Math.round(growth)" aria-valuemin="0" aria-valuemax="100">
        <span :style="{ width: `${growth}%` }" />
      </div>
      <div v-if="hasRush" class="bar rush-bar" title="Schwung">
        <span :style="{ width: `${state.rushLeft > 0 ? 100 : (state.rushMeter / RUSH_CLICKS) * 100}%` }" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.garden-panel {
  --plant: clamp(130px, calc(100vh - 21rem), 260px);
  padding: 1rem;
  text-align: center;
  background: linear-gradient(var(--season-light), var(--season));
  border: 3px solid var(--border);
  border-radius: 24px;
}
p { margin: 0; }
.place { font-size: 1.05rem; font-weight: 600; color: #54473d; }
.points { font-size: 1.1rem; line-height: 1.2; }
.points strong {
  display: block;
  font-size: 2.6rem;
  line-height: 1.15;
  color: #245a40;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.rates { margin-top: 0.3rem; font-size: 1.05rem; line-height: 1.35; }

.plot {
  position: relative;
  width: min(100%, calc(var(--plant) + 5rem));
  margin: 0.8rem auto 1rem;
}
.plant {
  display: grid;
  place-items: center;
  width: var(--plant);
  height: var(--plant);
  margin: 0 auto;
  padding: 0;
  border: 6px solid var(--accent);
  border-radius: 50%;
  background: radial-gradient(circle at 50% 35%, #fff, var(--accent-light));
  box-shadow: 0 9px 0 var(--card-back);
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  transition: transform 0.08s, box-shadow 0.08s;
}
.plant:hover { background: radial-gradient(circle at 50% 35%, #fff, #cfe8d8); }
.plant.pressed,
.plant:active { transform: translateY(7px) scale(0.98); box-shadow: 0 2px 0 var(--card-back); }
.plant.sunny { border-color: #e0a100; box-shadow: 0 9px 0 #b98400, 0 0 0 8px rgba(255, 208, 70, 0.45); }
.plant.rush { border-color: #d9622b; box-shadow: 0 9px 0 #a9471b, 0 0 0 8px rgba(240, 130, 60, 0.4); }
.plant-icon { font-size: calc(var(--plant) * 0.6 * var(--grow)); line-height: 1; }

.float {
  position: absolute;
  top: 30%;
  transform: translateX(-50%);
  font-size: 1.5rem;
  font-weight: 800;
  color: #245a40;
  text-shadow: 0 0 4px #fff, 0 0 4px #fff, 0 0 4px #fff;
  white-space: nowrap;
  pointer-events: none;
  animation: rise 1.1s ease-out forwards;
}
.float.crit { font-size: 2rem; color: #b3400a; }
@keyframes rise {
  from { opacity: 1; margin-top: 0; }
  to { opacity: 0; margin-top: -3.4rem; }
}

.butterfly {
  position: absolute;
  top: -0.6rem;
  right: 0;
  width: 4.4rem;
  height: 4.4rem;
  padding: 0;
  border: 4px solid #e0a100;
  border-radius: 50%;
  background: #fffaf0;
  font-size: 2.4rem;
  line-height: 1;
  cursor: pointer;
}
.butterfly span { display: block; animation: flutter 1.6s ease-in-out infinite; }
@keyframes flutter {
  50% { transform: scaleX(0.72) translateY(-2px); }
}
.visit-enter-active,
.visit-leave-active { transition: opacity 0.6s, transform 0.6s; }
.visit-enter-from,
.visit-leave-to { opacity: 0; transform: translate(2rem, -2rem); }

.info { font-size: 1rem; line-height: 1.4; }
.buff { font-weight: 700; color: #8a3a00; }
.bar {
  height: 0.8rem;
  margin-top: 0.3rem;
  overflow: hidden;
  border: 2px solid rgba(43, 36, 32, 0.35);
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.8);
}
.bar span { display: block; height: 100%; background: var(--accent); transition: width 0.2s linear; }
.rush-bar span { background: #d9622b; }

@media (max-height: 760px) {
  .garden-panel { padding: 0.5rem 0.8rem 0.6rem; --plant: clamp(110px, calc(100vh - 13.6rem), 260px); }
  .place { font-size: 0.95rem; line-height: 1.3; }
  .points strong { display: inline; font-size: 1.75rem; }
  .points { font-size: 0.95rem; }
  .rates { font-size: 0.95rem; margin-top: 0.1rem; line-height: 1.25; }
  .plot { margin: 0.4rem auto 0.8rem; }
  .butterfly { width: 3.6rem; height: 3.6rem; font-size: 2rem; }
  .info { font-size: 0.9rem; }
}
@media (prefers-reduced-motion: reduce) {
  .butterfly span { animation: none; }
  .float { animation-name: fade; }
  @keyframes fade { to { opacity: 0; } }
}
</style>
