<script setup>
import { ref, computed } from 'vue'
import { useKlicker } from './useKlicker.js'
import { seedsReady, skillStatus } from './engine.js'
import { skills } from './skills.js'
import { seasonOf } from './garden.js'
import GardenPanel from './GardenPanel.vue'
import HelperShop from './HelperShop.vue'
import SkillTree from './SkillTree.vue'
import AchievementList from './AchievementList.vue'
import SeasonPanel from './SeasonPanel.vue'

const game = useKlicker()
const { state, butterfly, toasts } = game

const tab = ref('helfer')
const season = computed(() => seasonOf(state.season))
const readySkills = computed(() => skills.filter((s) => skillStatus(state, s) === 'ready').length)

// Punkt am Reiter: hier gibt es gerade etwas zu tun
const tabs = computed(() => [
  { id: 'helfer', icon: '🧤', name: 'Helfer' },
  { id: 'koennen', icon: '🌳', name: 'Können', hint: readySkills.value > 0 ? 'Du kannst etwas lernen' : '' },
  { id: 'erfolge', icon: '🏆', name: 'Erfolge' },
  { id: 'jahreszeit', icon: season.value.icon, name: 'Jahreszeit', hint: seedsReady(state) > 0 ? 'Eine neue Jahreszeit ist möglich' : '' },
])

function changeSeason() {
  game.nextSeason()
  tab.value = 'helfer'
}
function reset() {
  game.reset()
  tab.value = 'helfer'
}
</script>

<template>
  <div class="klicker" :class="season.id">
    <GardenPanel
      class="garden"
      :state="state"
      :butterfly="butterfly"
      :click="game.click"
      @butterfly="game.catchButterfly"
    />

    <section class="side">
      <div class="tabs" role="tablist">
        <button
          v-for="t in tabs"
          :key="t.id"
          class="tab"
          role="tab"
          :aria-selected="tab === t.id"
          :title="t.hint"
          @click="tab = t.id"
        >
          <span class="tab-icon" aria-hidden="true">{{ t.icon }}</span>
          {{ t.name }}
          <span v-if="t.hint" class="dot"><span class="sr-only">{{ t.hint }}</span></span>
        </button>
      </div>

      <HelperShop v-if="tab === 'helfer'" :state="state" @buy="game.buy" />
      <SkillTree v-else-if="tab === 'koennen'" :state="state" @learn="game.learn" @unlearn="game.unlearnAll" />
      <AchievementList v-else-if="tab === 'erfolge'" :state="state" />
      <SeasonPanel v-else :state="state" @next="changeSeason" @reset="reset" />
    </section>

    <TransitionGroup tag="div" name="toast" class="toasts" aria-live="polite">
      <button v-for="t in toasts" :key="t.id" class="toast" title="Schließen" @click="game.dismiss(t.id)">
        <span class="toast-icon" aria-hidden="true">{{ t.icon }}</span>
        <span><strong>{{ t.title }}</strong><br />{{ t.text }}</span>
      </button>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.klicker {
  --season: #f3d9e4;
  --season-light: #fdf3f7;
  display: grid;
  grid-template-columns: minmax(300px, 5fr) 8fr;
  gap: 1.5rem;
  align-items: start;
}
.klicker.sommer { --season: #ffe08a; --season-light: #fffae6; }
.klicker.herbst { --season: #f2c08e; --season-light: #fdf1e3; }
.klicker.winter { --season: #bcd9ec; --season-light: #f0f7fc; }

/* Der Garten bleibt sichtbar, wenn rechts gescrollt wird */
.garden { position: sticky; top: 0.6rem; }
.side { min-width: 0; }

.tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.4rem;
  margin-bottom: 1rem;
}
.tab {
  position: relative;
  padding: 0.5rem 0.2rem;
  border: 3px solid var(--border);
  border-radius: 14px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
}
.tab:hover { background: var(--accent-light); }
.tab[aria-selected='true'] { background: var(--accent); border-color: var(--accent); color: #fff; }
.tab-icon { display: block; font-size: 1.6rem; }
.dot {
  position: absolute;
  top: -0.45rem;
  right: -0.3rem;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  background: #e0a100;
  border: 3px solid var(--bg);
}
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.toasts {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: min(24rem, calc(100vw - 2rem));
}
.toast {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.6rem 0.9rem;
  border: 3px solid #e0a100;
  border-radius: 16px;
  background: #fffaf0;
  color: var(--text);
  font: inherit;
  font-size: 0.95rem;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(60, 40, 10, 0.2);
}
.toast-icon { font-size: 2rem; line-height: 1; }
.toast-enter-active,
.toast-leave-active { transition: opacity 0.3s, transform 0.3s; }
.toast-enter-from,
.toast-leave-to { opacity: 0; transform: translateY(20px); }

@media (max-height: 760px) {
  .klicker { gap: 1rem; }
  .tabs { margin-bottom: 0.7rem; }
  .tab { padding: 0.3rem 0.2rem; }
  .tab-icon { display: none; }
}
@media (max-width: 800px) {
  .klicker { grid-template-columns: 1fr; }
  .garden { position: static; }
}
</style>
