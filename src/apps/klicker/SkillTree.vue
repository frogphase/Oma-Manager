<script setup>
import { ref, computed } from 'vue'
import { skills, skillById, branches } from './skills.js'
import { skillStatus, starsFree } from './engine.js'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['learn', 'unlearn'])

const stars = computed(() => starsFree(props.state))
const nodes = computed(() => skills.map((s) => ({ ...s, status: skillStatus(props.state, s) })))
const status = computed(() => Object.fromEntries(nodes.value.map((n) => [n.id, n.status])))
const lines = computed(() =>
  skills.flatMap((s) =>
    s.needs.map((id) => ({ from: skillById[id], to: s, on: status.value[id] === 'learned' })),
  ),
)

// Vorausgewählt ist das Nächste, was man lernen kann
const firstUseful = () =>
  (nodes.value.find((n) => n.status === 'ready') ?? nodes.value.find((n) => n.status === 'open') ?? nodes.value[0]).id
const selectedId = ref(firstUseful())
const selected = computed(() => nodes.value.find((n) => n.id === selectedId.value))
const missing = computed(() =>
  new Intl.ListFormat('de').format(
    selected.value.needs.filter((id) => status.value[id] !== 'learned').map((id) => skillById[id].name),
  ),
)
const label = { learned: 'gelernt', ready: 'kann gelernt werden', open: 'Sterne fehlen noch', locked: 'noch gesperrt' }
const starWord = (n) => (n === 1 ? 'Stern' : 'Sterne')
</script>

<template>
  <div>
    <div class="detail" aria-live="polite">
      <span class="detail-icon" aria-hidden="true">{{ selected.icon }}</span>
      <div class="detail-text">
        <strong>{{ selected.name }}</strong>
        <p>{{ selected.text }}</p>
      </div>
      <div class="detail-action">
        <span v-if="selected.status === 'learned'" class="ok">✓ Gelernt</span>
        <button v-else-if="selected.status === 'ready'" class="big-button primary" @click="emit('learn', skillById[selected.id])">
          Lernen<br /><small>kostet {{ selected.cost }} ⭐</small>
        </button>
        <span v-else-if="selected.status === 'open'">Es {{ selected.cost - stars === 1 ? 'fehlt' : 'fehlen' }} noch {{ selected.cost - stars }} ⭐</span>
        <span v-else>Zuerst: {{ missing }}</span>
      </div>
    </div>

    <p class="stars">
      Du hast <strong>{{ stars }} {{ starWord(stars) }} ⭐</strong> frei. Jeder Erfolg bringt einen.
    </p>

    <div class="tree">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line
          v-for="(l, i) in lines"
          :key="i"
          :x1="l.from.x" :y1="l.from.y" :x2="l.to.x" :y2="l.to.y"
          :class="{ on: l.on }"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <span v-for="b in branches" :key="b.id" class="branch" :style="{ left: `${b.x}%` }">{{ b.name }}</span>
      <button
        v-for="n in nodes"
        :key="n.id"
        class="node"
        :class="[n.status, { selected: n.id === selectedId }]"
        :style="{ left: `${n.x}%`, top: `${n.y}%` }"
        :aria-label="`${n.name}, ${label[n.status]}`"
        :aria-pressed="n.id === selectedId"
        @click="selectedId = n.id"
      >
        <span class="node-icon" aria-hidden="true">{{ n.icon }}</span>
        <span class="badge" aria-hidden="true">{{ n.status === 'learned' ? '✓' : n.cost }}</span>
      </button>
    </div>

    <button v-if="state.skills.length" class="big-button redo" @click="emit('unlearn')">
      ↩ Alle Sterne zurückholen und neu verteilen
    </button>
  </div>
</template>

<style scoped>
/* bleibt oben stehen, damit man sie auch beim unteren Teil des Baums sieht */
.detail {
  position: sticky;
  top: 0.4rem;
  z-index: 5;
  box-shadow: 0 4px 10px rgba(60, 40, 10, 0.12);
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-height: 7.4rem;
  padding: 0.6rem 1rem;
  border: 3px solid var(--border);
  border-radius: 18px;
  background: var(--card);
  line-height: 1.3;
}
.detail-icon { font-size: 2.6rem; line-height: 1; }
.detail-text { flex: 1; min-width: 0; }
.detail-text strong { font-size: 1.2rem; }
.detail-text p { margin: 0.1rem 0 0; font-size: 1rem; }
.detail-action { flex: 0 0 8rem; text-align: center; font-size: 0.95rem; color: var(--muted); }
.detail-action .big-button { font-size: 1.15rem; line-height: 1.2; padding: 0.5rem 0.6rem; width: 100%; }
.detail-action small { font-size: 0.85rem; font-weight: 400; }
.ok { color: var(--accent); font-size: 1.1rem; font-weight: 700; }
.stars { margin: 0.6rem 0; font-size: 1rem; }

.tree {
  position: relative;
  height: 25rem;
  border-radius: 18px;
  border: 3px solid var(--border);
  background: linear-gradient(#f6faf4, #e8f0e2);
}
svg { position: absolute; inset: 0; width: 100%; height: 100%; }
line { stroke: #c4bba9; stroke-width: 5; }
line.on { stroke: var(--accent); }
.branch {
  position: absolute;
  top: 20.5%;
  transform: translate(-50%, -50%);
  padding: 0 0.5rem;
  border-radius: 10px;
  background: #f1f6ed;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.4;
}

.node {
  position: absolute;
  width: 3.4rem;
  height: 3.4rem;
  margin: -1.7rem 0 0 -1.7rem;
  padding: 0;
  border: 4px solid #b9ad99;
  border-radius: 50%;
  background: #ece6db;
  cursor: pointer;
}
.node-icon { font-size: 1.6rem; line-height: 1; }
.node.locked .node-icon { opacity: 0.45; filter: grayscale(1); }
.node.open { background: #fff; }
.node.ready { border-color: #e0a100; background: #fff6d6; box-shadow: 0 0 0 5px rgba(224, 161, 0, 0.3); }
.node.learned { border-color: var(--accent); background: var(--accent-light); }
.node.selected { outline: 4px solid var(--text); outline-offset: 2px; }
.badge {
  position: absolute;
  right: -0.5rem;
  bottom: -0.35rem;
  min-width: 1.5rem;
  height: 1.5rem;
  border-radius: 1rem;
  background: #7b6d5f;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.5rem;
}
.ready .badge { background: #966b00; }
.learned .badge { background: var(--accent); }

.redo { margin-top: 0.8rem; font-size: 1rem; padding: 0.4rem 1rem; border-color: var(--border); color: var(--muted); }
</style>
