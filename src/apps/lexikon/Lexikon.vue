<script setup>
import SearchPage from '../../lookup/SearchPage.vue'
import ArticleView from './ArticleView.vue'
import ImageCredit from './ImageCredit.vue'
import { suggest, search, loadArticle } from './wikipedia.js'

const source = { suggest, search, load: loadArticle }
const imageFiles = (hits) => hits.filter((h) => h.image && h.file).map((h) => h.file)
</script>

<template>
  <SearchPage label="Was möchtest du nachschlagen?" placeholder="zum Beispiel: Igel" :source="source">
    <template #reader="{ item, open }">
      <ArticleView :key="item.title" :article="item" @open="open" />
    </template>
    <template #after="{ hits }">
      <ImageCredit v-if="imageFiles(hits).length" :key="imageFiles(hits).join()" :files="imageFiles(hits)" />
    </template>
  </SearchPage>
</template>
