<template>
  <main v-if="playing" class="play-wrap">
    <PlayBoard :state="state" :seconds="seconds" :fraction="fraction" @answer="answer" />
  </main>

  <main v-else-if="state?.phase === 'ended'" class="sheet narrow">
    <p>Tallying scores…</p>
  </main>

  <main v-else class="sheet narrow">
    <router-link class="brand-link" to="/"><BrandLogo /></router-link>

    <form v-if="!code" class="stack" @submit.prevent="goToCode">
      <h1>Join the hunt</h1>
      <p class="lede">Enter the code from the host’s map.</p>
      <label class="block">
        <span>Game code</span>
        <input v-model="typed" class="code-input" maxlength="5" autocomplete="off" />
      </label>
      <button class="btn solid" type="submit">Continue</button>
    </form>

    <form v-else-if="step === 'nick'" class="stack" @submit.prevent="join">
      <p class="kicker">{{ previewTitle }}</p>
      <h1>Pick a nickname</h1>
      <p class="lede">It shows on the rankings. The hunt starts when the host says go.</p>
      <label class="block">
        <span>Nickname</span>
        <input v-model="nickname" maxlength="16" autocomplete="off" />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn solid" type="submit" :disabled="busy">Enter lobby</button>
    </form>

    <section v-else-if="step === 'lobby'" class="stack">
      <p class="kicker">{{ state?.title || previewTitle }}</p>
      <h1>You’re in, {{ state?.you?.nickname || nickname }}</h1>
      <p class="lede">Waiting for the host to start the trail.</p>
      <ul class="roster">
        <li v-for="player in state?.players || []" :key="player.nickname">{{ player.nickname }}</li>
      </ul>
    </section>

    <p v-else-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else>Connecting…</p>
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '../components/BrandLogo.vue'
import PlayBoard from '../components/PlayBoard.vue'
import { useClock } from '../clock'
import { getSocket, newToken, playerToken, savePlayerToken } from '../socket'

const route = useRoute()
const router = useRouter()
const socket = getSocket()

const typed = ref('')
const nickname = ref('')
const previewTitle = ref('')
const state = ref(null)
const error = ref('')
const busy = ref(false)
const step = ref('boot')

const code = computed(() => String(route.params.code || '').toUpperCase())
const { seconds, fraction } = useClock(state)
const playing = computed(
  () => state.value && ['approach', 'question', 'reveal', 'chest'].includes(state.value.phase)
)

function onGame(next) {
  if (next.code !== code.value) return
  if (next.phase === 'ended') {
    router.replace(`/results/${next.code}`)
    return
  }
  state.value = next
  step.value = next.phase === 'lobby' ? 'lobby' : step.value
}

function goToCode() {
  const next = typed.value.trim().toUpperCase()
  if (next.length < 4) {
    error.value = 'Enter the game code.'
    return
  }
  router.push(`/join/${next}`)
}

function ensureToken() {
  let token = playerToken(code.value)
  if (!token) {
    token = newToken()
    savePlayerToken(code.value, token)
  }
  return token
}

function connect() {
  if (!code.value) {
    step.value = 'code'
    return
  }
  error.value = ''
  state.value = null
  step.value = 'boot'
  const token = playerToken(code.value)
  if (token) {
    socket.emit('player:watch', { code: code.value, playerToken: token }, (result) => {
      if (result?.ok) return
      preview()
    })
    return
  }
  preview()
}

function preview() {
  socket.emit('game:preview', { code: code.value }, (result) => {
    if (!result?.ok) {
      error.value = result?.error || 'No game found with that code.'
      step.value = 'error'
      return
    }
    if (result.phase !== 'lobby') {
      error.value = 'This game has already started.'
      step.value = 'error'
      return
    }
    previewTitle.value = result.title
    step.value = 'nick'
  })
}

function join() {
  busy.value = true
  error.value = ''
  const token = ensureToken()
  socket.emit(
    'player:join',
    { code: code.value, nickname: nickname.value, playerToken: token },
    (result) => {
      busy.value = false
      if (!result?.ok) error.value = result?.error || 'Could not join.'
    }
  )
}

function answer(choiceId) {
  socket.emit('player:answer', { code: code.value, choiceId }, (result) => {
    if (!result?.ok) error.value = result?.error || 'Answer not counted.'
  })
}

onMounted(() => {
  socket.on('game', onGame)
  connect()
})

onUnmounted(() => socket.off('game', onGame))

watch(code, () => connect())

watch(state, (next) => {
  if (next?.phase === 'ended') router.replace(`/results/${next.code}`)
})
</script>
