<script setup>
defineProps({ blocks: { type: Array, required: true } })
</script>

<template>
  <template v-for="(b, i) in blocks" :key="i">
    <h4 v-if="b.type === 'heading'">{{ b.text }}</h4>
    <ul v-else-if="b.type === 'list'">
      <li v-for="(item, j) in b.items" :key="j">{{ item }}</li>
    </ul>
    <p v-else>{{ b.text }}</p>
  </template>
</template>

<style scoped>
p { margin: 0 0 0.9em; overflow-wrap: break-word; }
h4 { margin: 1.1em 0 0.3em; font-size: 1.05em; line-height: 1.3; }
ul { margin: 0 0 0.9em; padding-left: 1.3em; }
li { margin-bottom: 0.25em; }
</style>
