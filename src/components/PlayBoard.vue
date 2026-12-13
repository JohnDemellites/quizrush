<template>
  <section class="board" :class="state.phase">
    <header class="board-bar">
      <p class="board-brand"><BrandLogo /></p>
      <div class="board-stats">
        <p class="board-meta">Question {{ state.questionIndex + 1 }} / {{ state.questionCount }}</p>
        <p class="board-score" v-if="state.you">{{ state.you.score }}</p>
        <p class="board-clock" v-if="state.phase === 'question'">{{ seconds }}</p>
      </div>
    </header>

    <div class="map-scroll">
      <div class="trail">
        <img class="trail-map" :src="mapArt" alt="" />
        <div
          class="hunter"
          :class="{ moving: walking }"
          :style="{ left: `${hunterPoint.x}%`, top: `${hunterPoint.y}%` }"
        >
          <HunterMark />
        </div>
      </div>
    </div>

    <div class="play-half">
    <p v-if="trailNote" class="trail-note">{{ trailNote }}</p>
    <div v-if="state.question" class="quest" :key="state.questionIndex">
      <div v-if="state.phase === 'question'" class="timer-track" aria-hidden="true">
        <div class="timer-fill" :style="{ transform: `scaleX(${fraction})` }"></div>
      </div>
      <h1 class="prompt">{{ state.question.text }}</h1>
      <p v-if="verdict" class="verdict">{{ verdict }}</p>
      <div class="choice-grid">
        <button
          v-for="(choice, index) in state.question.choices"
          :key="choice.id"
          type="button"
          class="choice"
          :class="[tones[index], mark(choice)]"
          :disabled="!canAnswer"
          @click="$emit('answer', choice.id)"
        >
          <ShapeMark :name="shapes[index]" />
          <span>{{ choice.text }}</span>
          <em v-if="state.phase === 'reveal' && choice.id === state.question.correctChoiceId">Correct</em>
          <em v-else-if="state.phase === 'reveal' && state.you?.choiceId === choice.id">Your pick</em>
        </button>
      </div>
    </div>

    <footer v-if="state.role === 'host' && state.phase !== 'chest'" class="host-bar">
      <p v-if="state.phase === 'approach'">The question opens when the hunter arrives.</p>
      <p v-else>{{ state.answerCount }} of {{ state.playerCount }} answered</p>
      <button type="button" class="btn solid" @click="$emit('advance')">
        {{ advanceLabel }}
      </button>
    </footer>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BrandLogo from './BrandLogo.vue'
import HunterMark from './HunterMark.vue'
import ShapeMark from './ShapeMark.vue'
import mapArt from '../assets/map.png'
import { pointOnTrail } from '../trail'

const props = defineProps({
  state: { type: Object, required: true },
  seconds: { type: Number, required: true },
  fraction: { type: Number, required: true },
})

defineEmits(['answer', 'advance'])

const shapes = ['star', 'heart', 'hexagon', 'shield']
const tones = ['coral', 'cobalt', 'sun', 'pine']
const pose = ref('start')

const canAnswer = computed(
  () => props.state.role === 'player' && props.state.phase === 'question' && !props.state.you?.answered
)

const verdict = computed(() => {
  if (props.state.phase !== 'reveal' || !props.state.you?.answered) return ''
  return props.state.you.lastCorrect ? `+${props.state.you.lastPoints}` : 'No points this round'
})

const advanceLabel = computed(() => {
  if (props.state.phase === 'approach') return 'Skip the walk'
  if (props.state.phase === 'reveal') return 'Continue'
  return 'End question'
})

const walking = computed(() => {
  if (props.state.you) return Boolean(props.state.you.walking)
  return props.state.phase === 'approach' || props.state.phase === 'chest'
})

const trailNote = computed(() => {
  if (!walking.value) return ''
  const reachedChest = props.state.you
    ? props.state.you.correctCount >= props.state.questionCount
    : props.state.phase === 'chest'
  if (reachedChest) return 'Heading for the chest.'
  if (props.state.you) return 'Heading to the next marker.'
  return `Heading to marker ${props.state.questionIndex + 1}.`
})

const hunterPoint = computed(() => pointOnTrail(progress()))

function progress() {
  if (pose.value === 'chest') return 1
  if (pose.value === 'start' || props.state.questionIndex < 0) return 0
  const count = Math.max(props.state.questionCount, 1)
  const index = typeof pose.value === 'number' ? pose.value : 0
  return index / count
}

function targetPose() {
  const you = props.state.you
  if (!you) {
    if (props.state.phase === 'chest') return 'chest'
    if (props.state.questionIndex < 0) return 'start'
    return props.state.questionIndex
  }
  let steps = you.correctCount || 0
  const stillAnswering = props.state.phase === 'question' || props.state.phase === 'reveal'
  if (stillAnswering && you.lastCorrect) steps -= 1
  steps = Math.max(0, steps)
  if (steps >= props.state.questionCount) return 'chest'
  return steps
}

function mark(choice) {
  const { state } = props
  if (state.phase !== 'reveal') {
    return state.you?.choiceId === choice.id ? 'picked' : ''
  }
  if (choice.id === state.question.correctChoiceId) return 'right'
  if (state.you?.choiceId === choice.id) return 'wrong'
  return 'dim'
}

onMounted(() => {
  document.documentElement.scrollLeft = 0
  document.body.scrollLeft = 0
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      pose.value = targetPose()
    })
  })
})

watch(
  () => [
    props.state.phase,
    props.state.questionIndex,
    props.state.you?.correctCount,
    props.state.you?.lastCorrect,
  ],
  () => {
    pose.value = targetPose()
  }
)
</script>
