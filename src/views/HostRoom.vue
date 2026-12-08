<template>
  <main v-if="!state" class="sheet narrow">
    <p class="brand-link"><BrandLogo /></p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else>Connecting to the room…</p>
  </main>

  <PlayBoard
    v-else-if="playing"
    :state="state"
    :seconds="seconds"
    :fraction="fraction"
    @advance="advance"
  />

  <main v-else-if="state.phase === 'ended'" class="sheet narrow">
    <p>Tallying scores…</p>
  </main>

  <main v-else class="sheet narrow">
    <router-link class="brand-link" to="/"><BrandLogo /></router-link>
    <p class="kicker">{{ state.title }}</p>
    <h1>Share the trail</h1>
    <p class="code">{{ state.code }}</p>
    <p class="link">{{ link }}</p>
    <div class="actions">
      <button type="button" class="btn ghost" @click="copy">{{ copied ? 'Copied' : 'Copy link' }}</button>
      <button type="button" class="btn solid" :disabled="state.playerCount < 1 || starting" @click="start">
        Start game
      </button>
    </div>
    <p v-if="state.playerCount < 1" class="hint">Waiting for the first hunter.</p>
    <p v-else class="hint">{{ state.playerCount }} in the room.</p>
    <ul class="roster">
      <li v-for="player in state.players" :key="player.nickname">{{ player.nickname }}</li>
    </ul>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '../components/BrandLogo.vue'
import PlayBoard from '../components/PlayBoard.vue'
import { useClock } from '../clock'
import { getSocket, hostToken } from '../socket'

const route = useRoute()
const router = useRouter()
const code = String(route.params.code || '').toUpperCase()
const token = hostToken(code)
const socket = getSocket()
const state = ref(null)
const error = ref('')
const copied = ref(false)
const starting = ref(false)

const { seconds, fraction } = useClock(state)
const playing = computed(() =>
  ['approach', 'question', 'reveal', 'chest'].includes(state.value?.phase)
)

const link = computed(() => {
  if (!state.value) return ''
  const host = window.location.hostname
  if ((host === 'localhost' || host === '127.0.0.1') && state.value.lanIp) {
    const port = window.location.port ? `:${window.location.port}` : ''
    return `http://${state.value.lanIp}${port}/join/${state.value.code}`
  }
  return `${window.location.origin}/join/${state.value.code}`
})

function onGame(next) {
  if (next?.phase === 'ended') {
    router.replace(`/results/${next.code}`)
    return
  }
  state.value = next
  error.value = ''
}

onMounted(() => {
  socket.on('game', onGame)
  if (!token) {
    error.value = 'This screen only opens on the device that created the quiz.'
    return
  }
  socket.emit('host:watch', { code, hostToken: token }, (result) => {
    if (!result?.ok) error.value = result?.error || 'Could not open the room.'
  })
})

onUnmounted(() => socket.off('game', onGame))

watch(state, (next) => {
  if (next?.phase === 'ended') router.replace(`/results/${next.code}`)
})

function start() {
  starting.value = true
  socket.emit('host:start', { code, hostToken: token }, (result) => {
    starting.value = false
    if (!result?.ok) error.value = result?.error || 'Could not start.'
  })
}

function advance() {
  socket.emit('host:advance', { code, hostToken: token }, (result) => {
    if (!result?.ok) error.value = result?.error || 'Could not continue.'
  })
}

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  } catch {
    error.value = 'Copy failed. Select the link and copy it manually.'
  }
}
</script>
