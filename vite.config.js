import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Relative base + Hash-Routing: läuft auf GitHub Pages unter /Oma-Manager/ und lokal
export default defineConfig({
  plugins: [vue()],
  base: './',
})
