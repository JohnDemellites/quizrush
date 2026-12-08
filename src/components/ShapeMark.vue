<template>
  <svg v-if="name === 'triangle'" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,6 60,58 4,58" fill="currentColor" />
  </svg>
  <svg v-else-if="name === 'diamond'" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,4 60,32 32,60 4,32" fill="currentColor" />
  </svg>
  <svg v-else-if="name === 'circle'" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="26" fill="currentColor" />
  </svg>
  <svg v-else viewBox="0 0 64 64" aria-hidden="true">
    <rect x="8" y="8" width="48" height="48" fill="currentColor" />
  </svg>
</template>

<script setup>
defineProps({
  name: { type: String, required: true },
})
</script>
