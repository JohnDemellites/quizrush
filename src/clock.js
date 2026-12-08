import { computed, onUnmounted, ref, watch } from 'vue'

export function useClock(state) {
  const now = ref(Date.now())
  let offset = 0
  let frame = 0

  function loop() {
    now.value = Date.now() + offset
    frame = requestAnimationFrame(loop)
  }

  frame = requestAnimationFrame(loop)

  watch(
    state,
    (next) => {
      if (next?.serverNow) offset = next.serverNow - Date.now()
    },
    { immediate: true }
  )

  onUnmounted(() => cancelAnimationFrame(frame))

  const remainingMs = computed(() => {
    const current = state.value
    if (!current || current.phase !== 'question') return 0
    return Math.max(0, current.endsAt - now.value)
  })

  const seconds = computed(() => Math.ceil(remainingMs.value / 1000))

  const fraction = computed(() => {
    const current = state.value
    if (!current?.question || current.phase !== 'question') return 0
    const total = current.question.timeLimit * 1000
    return Math.max(0, Math.min(1, remainingMs.value / total))
  })

  return { seconds, fraction }
}
