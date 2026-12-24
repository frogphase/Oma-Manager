<script setup>
import { computed } from 'vue'
import { groups, achievements } from './achievements.js'
import { format } from './format.js'

const props = defineProps({ state: { type: Object, required: true } })

const view = (a) => {
  const done = props.state.achieved.includes(a.id)
  const value = Math.min(a.value(props.state), a.goal)
  return { ...a, done, percent: done ? 100 : (value / a.goal) * 100, value }
}
const sections = computed(() =>
  groups.map((g) => {
    const items = g.items.map(view)
    return { name: g.name, items, done: items.filter((a) => a.done).length }
  }),
)
const doneCount = computed(() => props.state.achieved.length)

// Die drei Erfolge, die am nächsten dran sind
const upNext = computed(() =>
  sections.value
    .flatMap((s) => s.items)
    .filter((a) => !a.done)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 3),
)
</script>

<template>
  <div>
    <p class="summary"><strong>{{ doneCount }} von {{ achievements.length }}</strong> Erfolgen geschafft. Jeder bringt einen Stern ⭐ für dein Können.</p>

    <template v-if="upNext.length">
      <h3>Als Nächstes</h3>
      <ul class="next">
        <li v-for="a in upNext" :key="a.id">
          <span class="icon" aria-hidden="true">{{ a.icon }}</span>
          <div>
            <strong>{{ a.name }}</strong>
            <span>{{ a.text }}</span>
            <div class="bar"><span :style="{ width: `${a.percent}%` }" /></div>
          </div>
          <span v-if="a.goal > 1" class="count">{{ format(a.value) }}<br />von {{ format(a.goal) }}</span>
        </li>
      </ul>
    </template>
    <p v-else class="all-done">🎉 Du hast alle Erfolge geschafft. Großartig!</p>

    <section v-for="s in sections" :key="s.name">
      <h3>{{ s.name }} <small>{{ s.done }} von {{ s.items.length }}</small></h3>
      <ul class="medals">
        <li v-for="a in s.items" :key="a.id" :class="{ done: a.done }">
          <span class="icon" aria-hidden="true">{{ a.icon }}</span>
          <div>
            <strong>{{ a.name }}<template v-if="a.done"> <span class="tick">✓</span></template></strong>
            <span>{{ a.text }}</span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.summary { margin: 0 0 0.6rem; font-size: 1.05rem; line-height: 1.4; }
h3 { margin: 1.1rem 0 0.5rem; font-size: 1.25rem; line-height: 1.3; }
h3 small { font-size: 0.95rem; font-weight: 400; color: var(--muted); }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.5rem; }
.medals { grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr)); }
li {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.5rem 0.8rem;
  border: 3px solid var(--border);
  border-radius: 16px;
  background: var(--card);
  line-height: 1.25;
}
li > div { flex: 1; min-width: 0; display: flex; flex-direction: column; }
li strong { font-size: 1.05rem; overflow-wrap: anywhere; hyphens: auto; }
li > div > span { font-size: 0.95rem; color: var(--muted); }
.icon { font-size: 2.1rem; line-height: 1; }
.medals li:not(.done) { background: #f4efe6; }
.medals li:not(.done) .icon { filter: grayscale(1); opacity: 0.45; }
.medals li.done { border-color: #e0a100; background: #fff8e0; }
.tick { margin-left: 0.2rem; color: var(--accent); }
.next li { border-color: var(--accent); }
.bar { height: 0.7rem; margin-top: 0.3rem; overflow: hidden; border-radius: 1rem; background: #e6ddcf; }
.bar span { display: block; height: 100%; background: var(--accent); }
.count { font-size: 0.9rem; text-align: right; white-space: nowrap; }
.all-done { font-size: 1.2rem; font-weight: 700; }
@media (max-height: 760px) {
  .medals li { gap: 0.5rem; padding: 0.35rem 0.6rem; }
  .medals .icon { font-size: 1.7rem; }
  .medals strong { font-size: 0.95rem; }
  .medals li > div > span { font-size: 0.85rem; }
}
</style>
