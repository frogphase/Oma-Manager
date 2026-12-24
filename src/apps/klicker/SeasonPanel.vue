<script setup>
import { ref, computed } from 'vue'
import { seedsReady } from './engine.js'
import { seasonOf, earnedForSeeds, SEED_BONUS } from './garden.js'
import { format } from './format.js'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['next', 'reset'])

const asking = ref('') // '' | 'next' | 'reset'
const ready = computed(() => seedsReady(props.state))
const upcoming = computed(() => seasonOf(props.state.season + 1))
const target = computed(() => earnedForSeeds(ready.value + 1))
const percent = computed(() => {
  const from = earnedForSeeds(ready.value)
  return Math.min(100, ((props.state.earned - from) / (target.value - from)) * 100)
})
const bonus = (seeds) => `${format(seeds * SEED_BONUS * 100)} %`

const stats = computed(() => [
  ['Punkte insgesamt', format(props.state.totalEarned)],
  ['Punkte in dieser Jahreszeit', format(props.state.earned)],
  ['Klicks', format(props.state.clicks)],
  ['Schmetterlinge begrüßt', format(props.state.butterflies)],
  ['Jahreszeiten gewechselt', format(props.state.season)],
])

function confirmed() {
  emit(asking.value)
  asking.value = ''
}
</script>

<template>
  <div>
    <section class="box">
      <h3>{{ upcoming.icon }} Als Nächstes: {{ upcoming.name }}</h3>
      <p>
        Mit einer neuen Jahreszeit pflanzt du deinen Garten neu. Punkte und Helfer sind dann weg.
        Dafür bekommst du Samen 🌰, und jeder bringt dir <strong>für immer 10 % mehr Punkte</strong>.
        Dein Können und deine Erfolge behältst du.
      </p>

      <p class="seeds">
        <span>Du hast<strong>{{ format(state.seeds) }} 🌰</strong><small>+{{ bonus(state.seeds) }} Punkte</small></span>
        <span class="new">Du bekämst<strong>+{{ format(ready) }} 🌰</strong><small>noch +{{ bonus(ready) }}</small></span>
      </p>

      <div class="bar"><span :style="{ width: `${percent}%` }" /></div>
      <p class="hint">
        {{ ready ? 'Noch ein Samen mehr' : 'Den ersten Samen gibt es' }} bei {{ format(target) }} Punkten in dieser Jahreszeit.
      </p>

      <div v-if="asking === 'next'" class="ask" role="alert">
        <p><strong>Wirklich neu pflanzen?</strong> Du bekommst {{ format(ready) }} Samen. Punkte und Helfer fangen wieder bei null an.</p>
        <button class="big-button primary" @click="confirmed">Ja, neu pflanzen</button>
        <button class="big-button" @click="asking = ''">Nein, zurück</button>
      </div>
      <button v-else class="big-button primary" :disabled="!ready" @click="asking = 'next'">
        {{ upcoming.icon }} {{ upcoming.name }} beginnen
      </button>
    </section>

    <section class="box">
      <h3>📖 Gartenbuch</h3>
      <dl>
        <div v-for="[name, value] in stats" :key="name"><dt>{{ name }}</dt><dd>{{ value }}</dd></div>
      </dl>
    </section>

    <div v-if="asking === 'reset'" class="box ask" role="alert">
      <p><strong>Wirklich alles löschen?</strong> Punkte, Helfer, Können, Erfolge und Samen sind dann weg.</p>
      <button class="big-button danger" @click="confirmed">Ja, alles löschen</button>
      <button class="big-button" @click="asking = ''">Nein, zurück</button>
    </div>
    <button v-else class="big-button quiet" @click="asking = 'reset'">Ganz von vorne anfangen</button>
  </div>
</template>

<style scoped>
.box { margin-bottom: 1rem; padding: 0.9rem 1.1rem; border: 3px solid var(--border); border-radius: 18px; background: var(--card); line-height: 1.4; }
h3 { margin: 0 0 0.4rem; font-size: 1.3rem; line-height: 1.3; }
p { margin: 0 0 0.7rem; font-size: 1.05rem; }
.seeds { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
.seeds > span { padding: 0.5rem; border-radius: 14px; background: #f4efe6; text-align: center; }
.seeds > .new { background: var(--accent-light); }
.seeds strong { display: block; font-size: 1.7rem; line-height: 1.3; }
.seeds small { font-size: 0.95rem; color: var(--muted); }
.bar { height: 0.9rem; overflow: hidden; border-radius: 1rem; background: #e6ddcf; }
.bar span { display: block; height: 100%; background: var(--accent); }
.hint { margin-top: 0.3rem; font-size: 0.95rem; color: var(--muted); }
.big-button { font-size: 1.2rem; padding: 0.5rem 1.2rem; }
.big-button:disabled { opacity: 0.45; cursor: default; }
.ask .big-button { margin: 0 0.6rem 0.4rem 0; }
.ask { border-color: #e0a100; }
.danger { border-color: #c62828; background: #c62828; color: #fff; }
.danger:hover, .danger:focus-visible { background: #a11f1f; }
.quiet { font-size: 1rem; border-color: var(--border); color: var(--muted); }
dl { margin: 0; }
dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0; border-top: 2px solid #efe7da; font-size: 1.05rem; }
dl div:first-child { border-top: none; }
dd { margin: 0; font-weight: 700; text-align: right; }
</style>
