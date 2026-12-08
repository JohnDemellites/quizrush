<template>
  <main class="results-page">
    <div class="map-frame results-banner" aria-hidden="true">
      <div class="portrait-map">
        <img class="trail-map" :src="mapArt" alt="" />
        <HunterMark class="map-figure figure-chest" />
      </div>
    </div>
  <section class="sheet results">
    <router-link class="brand-link" to="/"><BrandLogo /></router-link>
    <p v-if="!state && !error">Loading the standings…</p>
    <p v-else-if="error" class="error" role="alert">{{ error }}</p>
    <template v-else>
      <p class="kicker">{{ state.title }}</p>
      <h1 v-if="state.phase !== 'ended'">Still in progress</h1>
      <h1 v-else>Rankings</h1>
      <p v-if="state.phase !== 'ended'" class="lede">The rankings appear once the hunter reaches the chest.</p>
      <ol v-if="state.phase === 'ended'" class="podium">
        <li v-for="slot in podium" :key="slot.place" :class="['place', `p${slot.place}`, { empty: !slot.player }]">
          <div class="pillar">
            <span class="place-no">{{ slot.place }}</span>
            <p class="who">{{ slot.player ? slot.player.nickname : '—' }}</p>
            <p class="pts">{{ slot.player ? slot.player.score : '—' }}</p>
          </div>
        </li>
      </ol>

      <section v-if="state.phase === 'ended' && state.you" class="mine">
        <h2>Your score</h2>
        <p class="big">{{ state.you.score }}</p>
        <p>
          {{ state.you.nickname }} finished
          {{ rankLabel(state.you.rank) }}
          with {{ state.you.correctCount }} correct
          of {{ state.questionCount }}.
        </p>
      </section>
      <p v-else-if="state.phase === 'ended' && state.role === 'host'" class="hint">You hosted this game.</p>
      <p v-else-if="state.phase === 'ended'" class="hint">Open the results on the device you played on to see your score.</p>
    </template>
  </section>
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getSocket, hostToken, playerToken } from '../socket'
import BrandLogo from '../components/BrandLogo.vue'
import HunterMark from '../components/HunterMark.vue'
import mapArt from '../assets/map.png'

const route = useRoute()
const code = String(route.params.code || '').toUpperCase()
const socket = getSocket()
const state = ref(null)
const error = ref('')

const podium = computed(() => {
  const players = state.value?.players || []
  const order = [2, 1, 3]
  return order.map((place) => ({
    place,
    player: players[place - 1] || null,
  }))
})

function rankLabel(rank) {
  if (rank === 1) return '1st'
  if (rank === 2) return '2nd'
  if (rank === 3) return '3rd'
  return `${rank}th`
}

function onGame(next) {
  if (next.code !== code) return
  state.value = next
}

onMounted(() => {
  socket.on('game', onGame)
  const player = playerToken(code)
  const host = hostToken(code)
  const event = player ? 'player:watch' : host ? 'host:watch' : 'spectate'
  const payload = player
    ? { code, playerToken: player }
    : host
      ? { code, hostToken: host }
      : { code }
  socket.emit(event, payload, (result) => {
    if (!result?.ok) error.value = result?.error || 'Results are not available.'
  })
})

onUnmounted(() => socket.off('game', onGame))
</script>
