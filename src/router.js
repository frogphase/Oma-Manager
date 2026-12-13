import { createRouter, createWebHashHistory } from 'vue-router'
import Home from './views/Home.vue'
import { apps } from './apps.js'

// Hash-Routing (#/memory), damit es auf GitHub Pages ohne Server-Konfiguration läuft
export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    ...apps.map((app) => ({
      path: `/${app.id}`,
      name: app.id,
      component: app.component,
      meta: { title: app.title },
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
