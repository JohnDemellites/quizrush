<template>
  <main class="sheet">
    <header class="sheet-head">
      <router-link class="brand-link" to="/"><BrandLogo /></router-link>
      <label class="title-field">
        <span>Quiz title</span>
        <input v-model="title" maxlength="80" placeholder="Harbor trail" />
      </label>
    </header>

    <section v-if="saved.length" class="saved-list">
      <div class="saved-head">
        <h2>Saved quizzes</h2>
        <button v-if="savedId" type="button" class="text-btn" @click="startNew">New quiz</button>
      </div>
      <ul>
        <li v-for="quiz in saved" :key="quiz.id">
          <button
            type="button"
            class="saved-open"
            :class="{ on: quiz.id === savedId }"
            @click="openSaved(quiz.id)"
          >
            {{ quiz.title }}
          </button>
          <button type="button" class="text-btn" @click="removeSaved(quiz.id)">Remove</button>
        </li>
      </ul>
    </section>

    <nav class="q-index" aria-label="Questions">
      <button
        v-for="(question, index) in questions"
        :key="index"
        type="button"
        :class="{ on: index === current }"
        @click="current = index"
      >
        {{ index + 1 }}
      </button>
      <button type="button" @click="addQuestion">Add</button>
    </nav>

    <form class="editor" @submit.prevent="publish">
      <div class="editor-top">
        <h1>Question {{ current + 1 }}</h1>
        <button v-if="questions.length > 1" type="button" class="text-btn" @click="removeQuestion">
          Remove question
        </button>
      </div>

      <label class="block">
        <span>Prompt</span>
        <textarea v-model="active.text" rows="3" maxlength="200" placeholder="Ask something the room can race."></textarea>
      </label>

      <label class="block time">
        <span>Time limit</span>
        <input v-model.number="active.timeLimit" type="range" min="5" max="120" step="5" />
        <strong>{{ active.timeLimit }}s</strong>
      </label>

      <fieldset>
        <legend>Choices</legend>
        <div v-for="choice in active.choices" :key="choice.id" class="choice-row">
          <button
            type="button"
            class="mark"
            :class="{ on: active.correctChoiceId === choice.id }"
            @click="active.correctChoiceId = choice.id"
          >
            {{ active.correctChoiceId === choice.id ? 'Correct' : 'Mark' }}
          </button>
          <input v-model="choice.text" maxlength="80" placeholder="Answer" />
          <button
            v-if="active.choices.length > 2"
            type="button"
            class="text-btn"
            @click="removeChoice(choice.id)"
          >
            Remove
          </button>
        </div>
        <button v-if="active.choices.length < 4" type="button" class="text-btn" @click="addChoice">
          Add a choice
        </button>
      </fieldset>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else-if="savedNote" class="hint">{{ savedNote }}</p>
      <div class="editor-actions">
        <button type="button" class="btn" @click="save">Save quiz</button>
        <button class="btn solid" type="submit" :disabled="busy">
          {{ busy ? 'Creating link…' : 'Create and get link' }}
        </button>
      </div>
    </form>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '../components/BrandLogo.vue'
import { saveHostToken } from '../socket'
import { deleteQuiz, listQuizzes, saveQuiz } from '../savedQuizzes'

const router = useRouter()
const route = useRoute()
const title = ref('')
const current = ref(0)
const error = ref('')
const busy = ref(false)
const saved = ref([])
const savedId = ref('')
const savedNote = ref('')
let seq = 1

function choice() {
  seq += 1
  return { id: `c${Date.now().toString(36)}${seq}`, text: '' }
}

function blankQuestion() {
  const choices = [choice(), choice(), choice(), choice()]
  return { text: '', timeLimit: 20, choices, correctChoiceId: choices[0].id }
}

const questions = ref([blankQuestion()])
const active = computed(() => questions.value[current.value])

function refreshSaved() {
  saved.value = listQuizzes()
}

const newQuizKey = 'quizrush:new-quiz'

function quizSnapshot() {
  return {
    id: savedId.value,
    title: title.value,
    questions: questions.value.map((question) => ({
      text: question.text,
      timeLimit: Number(question.timeLimit) || 20,
      choices: question.choices.map((item) => ({ id: item.id, text: item.text })),
      correctChoiceId: question.correctChoiceId,
    })),
  }
}

function editorHasProgress() {
  if (title.value.trim()) return true
  if (questions.value.length > 1) return true
  return questions.value.some((question) =>
    question.text.trim()
    || question.timeLimit !== 20
    || question.choices.some((item) => item.text.trim())
  )
}

function rememberNewQuiz() {
  if (savedId.value) return
  if (!editorHasProgress()) {
    sessionStorage.removeItem(newQuizKey)
    return
  }
  const draft = quizSnapshot()
  draft.id = ''
  sessionStorage.setItem(newQuizKey, JSON.stringify(draft))
}

function readNewQuiz() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(newQuizKey) || 'null')
    if (!draft || !Array.isArray(draft.questions) || draft.questions.length < 1) return null
    return draft
  } catch {
    return null
  }
}

function showQuiz(quiz) {
  title.value = quiz.title || ''
  questions.value = quiz.questions.map((question) => ({
    text: question.text,
    timeLimit: question.timeLimit,
    choices: question.choices.map((item) => ({ id: item.id, text: item.text })),
    correctChoiceId: question.correctChoiceId,
  }))
  current.value = 0
}

function openSaved(id) {
  if (id === savedId.value) return
  const quiz = listQuizzes().find((item) => item.id === id)
  if (!quiz) return
  rememberNewQuiz()
  savedId.value = quiz.id
  showQuiz(quiz)
  error.value = ''
  savedNote.value = ''
  router.replace({ query: { quiz: id } })
}

function save() {
  error.value = ''
  savedNote.value = ''
  if (!title.value.trim()) {
    error.value = 'Add a quiz title.'
    return null
  }
  const wasNew = !savedId.value
  const stored = saveQuiz(quizSnapshot())
  if (wasNew) sessionStorage.removeItem(newQuizKey)
  savedId.value = stored.id
  refreshSaved()
  savedNote.value = 'Saved. You can open it again to edit or host it.'
  router.replace({ query: { quiz: stored.id } })
  return stored
}

function startNew() {
  const draft = readNewQuiz()
  savedId.value = ''
  error.value = ''
  savedNote.value = ''
  if (draft) showQuiz(draft)
  else {
    title.value = ''
    questions.value = [blankQuestion()]
    current.value = 0
  }
  router.replace({ query: {} })
}

function removeSaved(id) {
  deleteQuiz(id)
  if (savedId.value === id) {
    savedId.value = ''
    router.replace({ query: {} })
  }
  refreshSaved()
}

function addQuestion() {
  questions.value.push(blankQuestion())
  current.value = questions.value.length - 1
}

function removeQuestion() {
  questions.value.splice(current.value, 1)
  current.value = Math.max(0, current.value - 1)
}

function addChoice() {
  active.value.choices.push(choice())
}

function removeChoice(id) {
  const question = active.value
  question.choices = question.choices.filter((item) => item.id !== id)
  if (!question.choices.some((item) => item.id === question.correctChoiceId)) {
    question.correctChoiceId = question.choices[0].id
  }
}

async function publish() {
  error.value = ''
  const payload = {
    title: title.value,
    questions: questions.value.map((question) => ({
      text: question.text,
      timeLimit: Number(question.timeLimit),
      choices: question.choices.filter((item) => item.text.trim()),
      correctChoiceId: question.correctChoiceId,
    })),
  }

  for (const [index, question] of payload.questions.entries()) {
    if (!question.choices.some((item) => item.id === question.correctChoiceId)) {
      current.value = index
      error.value = `Question ${index + 1} needs a correct answer that isn't blank.`
      return
    }
  }

  save()
  if (error.value) return

  busy.value = true
  try {
    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Could not create the quiz.')
    saveHostToken(data.code, data.hostToken)
    router.push(`/host/${data.code}`)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}

onMounted(() => {
  refreshSaved()
  const id = String(route.query.quiz || '')
  if (id) openSaved(id)
})
</script>
