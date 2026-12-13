<template>
  <svg v-if="name === 'star'" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,4 39,24 60,24 43,36 50,58 32,46 14,58 21,36 4,24 25,24" fill="currentColor" />
  </svg>
  <svg v-else-if="name === 'heart'" viewBox="0 0 64 64" aria-hidden="true">
    <path
      d="M32 56C14 42 6 32 6 22 6 13 13 6 22 6c5 0 9 3 10 8 1-5 5-8 10-8 9 0 16 7 16 16 0 10-8 20-26 34z"
      fill="currentColor"
    />
  </svg>
  <svg v-else-if="name === 'hexagon'" viewBox="0 0 64 64" aria-hidden="true">
    <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="currentColor" />
  </svg>
  <svg v-else viewBox="0 0 64 64" aria-hidden="true">
    <path d="M10 8h44l-2 22c-1 12-9 20-20 26C21 50 13 42 12 30z" fill="currentColor" />
  </svg>
</template>

<script setup>
defineProps({
  name: { type: String, required: true },
})
</script>
