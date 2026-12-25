import { createRouter, createWebHashHistory } from 'vue-router'
import Overview from './views/Overview.vue'
import { apps, areas } from './apps.js'

const overview = (path, area) => ({
  path,
  name: areas[area].route,
  component: Overview,
  props: { area },
  meta: { area, title: areas[area].title },
})

// Hash-Routing (#/memory), damit es auf GitHub Pages ohne Server-Konfiguration läuft
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    overview('/', 'spiele'),
    overview('/suche', 'suche'),
    ...apps.map((app) => ({
      path: `/${app.id}`,
      name: app.id,
      component: app.component,
      meta: { area: app.area, title: app.title },
    })),
    // Alte Adresse des Lexikons: Omas Lesezeichen soll weiter funktionieren
    { path: '/nachschlagen', redirect: (to) => ({ name: 'lexikon', query: to.query }) },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.afterEach((to) => {
  document.title = to.meta.title
})

export default router
