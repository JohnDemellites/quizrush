<template>
  <section class="board">
    <header class="board-bar">
      <p class="board-brand">QuizRush</p>
      <p class="board-meta">{{ state.questionIndex + 1 }} / {{ state.questionCount }}</p>
      <p class="board-score" v-if="state.you">{{ state.you.score }}</p>
      <p class="board-clock">{{ seconds }}</p>
    </header>
    <div class="timer-track" aria-hidden="true">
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
    <footer v-if="state.role === 'host'" class="host-bar">
      <p>{{ state.answerCount }} of {{ state.playerCount }} answered</p>
      <button type="button" class="btn solid" @click="$emit('advance')">
        {{ state.phase === 'reveal' ? 'Continue' : 'End question' }}
      </button>
    </footer>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import ShapeMark from './ShapeMark.vue'

const props = defineProps({
  state: { type: Object, required: true },
  seconds: { type: Number, required: true },
  fraction: { type: Number, required: true },
})

defineEmits(['answer', 'advance'])

const shapes = ['triangle', 'diamond', 'circle', 'square']
const tones = ['coral', 'cobalt', 'sun', 'pine']

const canAnswer = computed(
  () => props.state.role === 'player' && props.state.phase === 'question' && !props.state.you?.answered
)

const verdict = computed(() => {
  if (props.state.phase !== 'reveal' || !props.state.you?.answered) return ''
  return props.state.you.lastCorrect ? `+${props.state.you.lastPoints}` : 'No points this round'
})

function mark(choice) {
  const { state } = props
  if (state.phase !== 'reveal') {
    return state.you?.choiceId === choice.id ? 'picked' : ''
  }
  if (choice.id === state.question.correctChoiceId) return 'right'
  if (state.you?.choiceId === choice.id) return 'wrong'
  return 'dim'
}
</script>
