<script setup>
// Konfetti über das ganze Fenster. Einfach einblenden (v-if), wenn etwas geschafft ist:
// Es regnet ein paar Sekunden und hört von selbst auf. Klicks gehen durch.
import { ref, onMounted, onUnmounted } from 'vue'

const COLORS = ['#e0a100', '#2f6f4f', '#d9622b', '#c62828', '#1f5fa8', '#8e4fa8', '#f28fb0']
const RAIN_SECONDS = 3.5

const canvas = ref(null)
let frame = 0

onMounted(() => {
  const el = canvas.value
  const ctx = el.getContext('2d')
  // Wer am Computer Bewegungen reduziert hat, bekommt wenige, ruhige Schnipsel
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const random = (min, max) => min + Math.random() * (max - min)
  let width
  let height

  function resize() {
    const scale = window.devicePixelRatio || 1
    width = window.innerWidth
    height = window.innerHeight
    el.width = width * scale
    el.height = height * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }
  resize()

  const count = calm ? 40 : Math.min(260, Math.round(width / 6))
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random(), // Anteil der Fensterbreite
    y: -20,
    delay: random(0, RAIN_SECONDS),
    size: random(9, 17),
    speed: random(170, 330) * (calm ? 0.5 : 1),
    sway: random(10, 45),
    phase: random(0, Math.PI * 2),
    spin: calm ? 0 : random(-5, 5),
    round: Math.random() < 0.25,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }))

  let start
  let last
  function draw(now) {
    start ??= now
    const seconds = (now - start) / 1000
    const step = Math.min(0.05, (now - (last ?? now)) / 1000)
    last = now
    if (window.innerWidth !== width || window.innerHeight !== height) resize()
    ctx.clearRect(0, 0, width, height)

    let falling = false
    for (const p of pieces) {
      if (p.y > height + 20) continue
      falling = true
      if (seconds < p.delay) continue
      p.y += p.speed * step
      const t = seconds - p.delay
      ctx.save()
      ctx.translate(p.x * width + Math.sin(t * 2 + p.phase) * p.sway, p.y)
      ctx.rotate(p.phase + t * p.spin)
      ctx.fillStyle = p.color
      if (p.round) {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Schnipsel „flattert“, indem er schmaler und wieder breiter wird
        const flat = p.spin ? Math.abs(Math.cos(t * 4 + p.phase)) * 0.8 + 0.2 : 1
        ctx.fillRect(-p.size / 2, (-p.size * 0.6 * flat) / 2, p.size, p.size * 0.6 * flat)
      }
      ctx.restore()
    }
    if (falling) frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
})

onUnmounted(() => cancelAnimationFrame(frame))
</script>

<template>
  <Teleport to="body">
    <canvas ref="canvas" class="confetti" aria-hidden="true" />
  </Teleport>
</template>

<style scoped>
.confetti {
  position: fixed;
  inset: 0;
  z-index: 100;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
