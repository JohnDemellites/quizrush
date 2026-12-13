const REVEAL_MS = 5000
export const APPROACH_MS = 1800
export const CHEST_MS = 1800

export function normalizeQuiz(body) {
  if (!body || typeof body.title !== 'string' || !body.title.trim()) {
    throw new Error('Add a quiz title.')
  }
  if (!Array.isArray(body.questions) || body.questions.length < 1) {
    throw new Error('Add at least one question.')
  }
  if (body.questions.length > 30) {
    throw new Error('Keep it to 30 questions.')
  }

  const title = body.title.trim().slice(0, 80)
  const questions = body.questions.map((raw, index) => {
    const label = `Question ${index + 1}`
    const text = String(raw?.text || '').trim()
    if (!text) throw new Error(`${label} needs text.`)

    const timeLimit = Number(raw?.timeLimit)
    if (!Number.isFinite(timeLimit) || timeLimit < 5 || timeLimit > 120) {
      throw new Error(`${label} needs a time limit from 5 to 120 seconds.`)
    }

    const choices = (Array.isArray(raw?.choices) ? raw.choices : [])
      .map((choice, choiceIndex) => ({
        id: String(choice?.id || `q${index}-c${choiceIndex}`),
        text: String(choice?.text || '').trim().slice(0, 80),
      }))
      .filter((choice) => choice.text)

    if (choices.length < 2 || choices.length > 4) {
      throw new Error(`${label} needs 2 to 4 choices.`)
    }

    const correctChoiceId = String(raw?.correctChoiceId || '')
    if (!choices.some((choice) => choice.id === correctChoiceId)) {
      throw new Error(`${label} needs a correct answer.`)
    }

    return {
      text: text.slice(0, 200),
      timeLimit: Math.round(timeLimit),
      choices,
      correctChoiceId,
    }
  })

  return { title, questions }
}

export function createGame({ code, hostToken, title, questions }) {
  return {
    code,
    hostToken,
    title,
    questions,
    phase: 'lobby',
    questionIndex: -1,
    questionStartedAt: 0,
    approachEndsAt: 0,
    endsAt: 0,
    revealEndsAt: 0,
    chestEndsAt: 0,
    endedAt: 0,
    players: [],
  }
}

export function cleanCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

export function joinGame(game, { nickname, playerToken }, now) {
  if (!playerToken || typeof playerToken !== 'string') {
    throw new Error('Missing player token.')
  }

  const existing = game.players.find((player) => player.token === playerToken)
  if (existing) return existing

  if (game.phase !== 'lobby') {
    throw new Error('This game has already started.')
  }
  if (game.players.length >= 50) {
    throw new Error('This game is full.')
  }

  const name = String(nickname || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 16)
  if (name.length < 2) throw new Error('Nickname needs at least 2 characters.')
  if (game.players.some((player) => player.nickname.toLowerCase() === name.toLowerCase())) {
    throw new Error('That nickname is taken.')
  }

  const player = {
    token: playerToken,
    nickname: name,
    score: 0,
    reachedAt: now,
    answers: [],
  }
  game.players.push(player)
  return player
}

export function startGame(game, now) {
  if (game.phase !== 'lobby') throw new Error('The game has already started.')
  if (game.players.length < 1) throw new Error('Wait for at least one player.')
  game.questionIndex = 0
  beginQuestion(game, now)
}

export function submitAnswer(game, playerToken, choiceId, now) {
  if (game.phase !== 'question') throw new Error('No question is open.')
  const player = game.players.find((entry) => entry.token === playerToken)
  if (!player) throw new Error('Join the game first.')

  const question = game.questions[game.questionIndex]
  if (player.answers.some((answer) => answer.questionIndex === game.questionIndex)) return

  if (!question.choices.some((choice) => choice.id === choiceId)) {
    throw new Error('Pick one of the choices.')
  }

  const elapsed = Math.max(0, Math.min(now - game.questionStartedAt, question.timeLimit * 1000))
  const correct = choiceId === question.correctChoiceId
  const points = correct ? scorePoints(elapsed, question.timeLimit * 1000) : 0
  player.answers.push({
    questionIndex: game.questionIndex,
    choiceId,
    correct,
    points,
    elapsed,
  })
  if (points > 0) {
    player.score += points
    player.reachedAt = now
  }
}

export function scorePoints(elapsedMs, limitMs) {
  const elapsed = Math.min(Math.max(elapsedMs, 0), limitMs)
  const ratio = 1 - elapsed / limitMs
  return Math.round(500 + 500 * ratio)
}

export function hostAdvance(game, now) {
  if (game.phase === 'approach') game.approachEndsAt = now
  else if (game.phase === 'question') game.endsAt = now
  else if (game.phase === 'reveal') game.revealEndsAt = now
  else if (game.phase === 'chest') game.chestEndsAt = now
  else return false
  return tick(game, now)
}

export function tick(game, now) {
  if (game.phase === 'approach' && now >= game.approachEndsAt) {
    beginQuestion(game, now)
    return true
  }
  if (game.phase === 'question' && (now >= game.endsAt || allAnswered(game))) {
    openReveal(game, now)
    return true
  }
  if (game.phase === 'reveal' && now >= game.revealEndsAt) {
    const next = game.questionIndex + 1
    if (next >= game.questions.length) {
      beginChest(game, now)
    } else {
      beginApproach(game, next, now)
    }
    return true
  }
  if (game.phase === 'chest' && now >= game.chestEndsAt) {
    game.phase = 'ended'
    game.endedAt = now
    return true
  }
  return false
}

function allAnswered(game) {
  if (game.players.length === 0) return false
  return game.players.every((player) =>
    player.answers.some((answer) => answer.questionIndex === game.questionIndex)
  )
}

function beginChest(game, now) {
  game.phase = 'chest'
  game.chestEndsAt = now + CHEST_MS
  game.revealEndsAt = 0
}

function beginApproach(game, index, now) {
  game.phase = 'approach'
  game.questionIndex = index
  game.approachEndsAt = now + APPROACH_MS
  game.questionStartedAt = 0
  game.endsAt = 0
  game.revealEndsAt = 0
}

function beginQuestion(game, now) {
  const question = game.questions[game.questionIndex]
  game.phase = 'question'
  game.questionStartedAt = now
  game.endsAt = now + question.timeLimit * 1000
  game.approachEndsAt = 0
}

function openReveal(game, now) {
  game.phase = 'reveal'
  game.revealEndsAt = now + REVEAL_MS
}

export function rankPlayers(players) {
  return [...players].sort((a, b) => b.score - a.score || a.reachedAt - b.reachedAt)
}

export function present(game, viewer, now) {
  const ranked = rankPlayers(game.players)
  const reveal = game.phase === 'reveal' || game.phase === 'chest' || game.phase === 'ended'
  const asking = game.phase === 'question' || game.phase === 'reveal'
  const question = asking && game.questionIndex >= 0 ? game.questions[game.questionIndex] : null

  const ranks = new Map()
  let rank = 0
  ranked.forEach((player, index) => {
    if (index === 0 || player.score < ranked[index - 1].score) rank = index + 1
    ranks.set(player, rank)
  })

  let you = null
  if (viewer.role === 'player') {
    const player = ranked.find((entry) => entry.token === viewer.playerToken)
    if (player) {
      const answer = player.answers.find((entry) => entry.questionIndex === game.questionIndex)
      const stepIndex = game.phase === 'approach' ? game.questionIndex - 1 : game.questionIndex
      const step = player.answers.find((entry) => entry.questionIndex === stepIndex)
      you = {
        nickname: player.nickname,
        score: player.score,
        rank: ranks.get(player),
        correctCount: player.answers.filter((entry) => entry.correct).length,
        answered: Boolean(answer),
        choiceId: answer ? answer.choiceId : null,
        lastCorrect: answer ? answer.correct : null,
        lastPoints: answer ? answer.points : null,
        walking: (game.phase === 'approach' || game.phase === 'chest') && Boolean(step?.correct),
      }
    }
  }

  return {
    code: game.code,
    title: game.title,
    phase: game.phase,
    questionIndex: game.questionIndex,
    questionCount: game.questions.length,
    endsAt: game.endsAt,
    revealEndsAt: game.revealEndsAt,
    serverNow: now,
    question: question
      ? {
          text: question.text,
          timeLimit: question.timeLimit,
          choices: question.choices.map((choice) => ({ id: choice.id, text: choice.text })),
          correctChoiceId: reveal ? question.correctChoiceId : null,
        }
      : null,
    answerCount: question
      ? game.players.filter((player) =>
          player.answers.some((answer) => answer.questionIndex === game.questionIndex)
        ).length
      : 0,
    playerCount: game.players.length,
    players: ranked.map((player) => ({
      nickname: player.nickname,
      score: player.score,
      rank: ranks.get(player),
      correctCount: player.answers.filter((entry) => entry.correct).length,
    })),
    you,
    role: viewer.role,
  }
}
