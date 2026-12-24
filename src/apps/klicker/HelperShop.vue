<script setup>
import { ref, computed } from 'vue'
import { helpers, nextMilestone } from './helpers.js'
import { price, unitOutput } from './engine.js'
import { format } from './format.js'

const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['buy'])
const amount = ref(1)

// Immer nur zeigen, was bald erreichbar ist – plus ein Geheimnis als Ausblick
const known = computed(() =>
  helpers.filter(
    (h, i) => i < 3 || props.state.owned[h.id] > 0 || props.state.totalEarned >= h.basePrice * 0.4,
  ),
)
const secret = computed(() => known.value.length < helpers.length)

const rows = computed(() =>
  known.value.map((h) => {
    const owned = props.state.owned[h.id]
    const cost = price(props.state, h, amount.value)
    const goal = nextMilestone(owned)
    return {
      helper: h,
      owned,
      cost,
      goal,
      gain: `+${format(unitOutput(props.state, h))} ${h.perClick ? 'pro Klick' : 'pro Sekunde'}`,
      affordable: props.state.points >= cost,
      saved: Math.min(100, (props.state.points / cost) * 100),
    }
  }),
)
</script>

<template>
  <div>
    <div class="amount" role="group" aria-label="Wie viele auf einmal kaufen?">
      <span>Auf einmal kaufen:</span>
      <button v-for="n in [1, 10]" :key="n" :aria-pressed="amount === n" @click="amount = n">{{ n }}</button>
    </div>

    <ul>
      <li v-for="r in rows" :key="r.helper.id">
        <button class="helper" :class="{ affordable: r.affordable }" :disabled="!r.affordable" @click="emit('buy', r.helper, amount)">
          <span class="saved" :style="{ width: `${r.saved}%` }" aria-hidden="true" />
          <span class="icon" aria-hidden="true">{{ r.helper.icon }}</span>
          <span class="text">
            <span class="name">{{ r.helper.name }} <span v-if="r.owned" class="owned">× {{ r.owned }}</span></span>
            <span class="gain">{{ r.gain }}</span>
            <span v-if="r.owned && r.goal" class="goal">Ab {{ r.goal }} Stück doppelt so stark</span>
          </span>
          <span class="price">{{ format(r.cost) }}<small>Punkte</small></span>
        </button>
      </li>
      <li v-if="secret" class="secret"><span aria-hidden="true">❓</span> Der nächste Helfer ist noch geheim</li>
    </ul>
  </div>
</template>

<style scoped>
.amount { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.7rem; font-size: 1rem; }
.amount button {
  min-width: 3.2rem;
  padding: 0.2rem 0.6rem;
  border: 3px solid var(--border);
  border-radius: 12px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.amount button[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-light); color: var(--accent); }

ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
.helper {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 0.9rem;
  width: 100%;
  padding: 0.6rem 1rem;
  border: 3px solid var(--border);
  border-radius: 18px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  line-height: 1.3;
  text-align: left;
}
.helper.affordable { border-color: var(--accent); background: var(--accent-light); cursor: pointer; box-shadow: 0 4px 0 var(--border); }
.helper.affordable:hover { background: #cfe8d8; }
.helper.affordable:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--border); }
/* Balken unten: wie viel schon zusammengespart ist */
.saved { position: absolute; left: 0; bottom: 0; height: 6px; background: var(--accent); opacity: 0.55; }
.affordable .saved { display: none; }
.icon { font-size: 2.5rem; line-height: 1; }
.helper:not(.affordable) .icon { opacity: 0.6; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.name { font-size: 1.25rem; font-weight: 700; }
.owned { color: var(--accent); white-space: nowrap; }
.gain { font-size: 1rem; }
.goal { font-size: 0.9rem; color: var(--muted); }
.price { display: flex; flex-direction: column; align-items: flex-end; font-size: 1.25rem; font-weight: 700; line-height: 1.15; white-space: nowrap; }
.price small { font-size: 0.85rem; font-weight: 400; color: var(--muted); }
.secret {
  padding: 0.7rem 1rem;
  border: 3px dashed var(--border);
  border-radius: 18px;
  color: var(--muted);
  font-size: 1.05rem;
}
.secret span { margin-right: 0.6rem; }
</style>
