import { newToken } from './socket'

const KEY = 'quizrush:quizzes'

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function write(quizzes) {
  localStorage.setItem(KEY, JSON.stringify(quizzes))
}

export function listQuizzes() {
  return read().sort((a, b) => b.updatedAt - a.updatedAt)
}

export function saveQuiz(quiz) {
  const all = read()
  const id = quiz.id || newToken()
  const next = {
    id,
    title: String(quiz.title || '').trim().slice(0, 80),
    updatedAt: Date.now(),
    questions: quiz.questions,
  }
  const index = all.findIndex((item) => item.id === id)
  if (index >= 0) all[index] = next
  else all.unshift(next)
  write(all)
  return next
}

export function deleteQuiz(id) {
  write(read().filter((item) => item.id !== id))
}
