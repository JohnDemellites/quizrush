import assert from 'assert'
import {
  APPROACH_MS,
  CHEST_MS,
  createGame,
  hostAdvance,
  joinGame,
  normalizeQuiz,
  present,
  scorePoints,
  startGame,
  submitAnswer,
  tick,
} from './logic.js'

assert.strictEqual(scorePoints(0, 20000), 1000)
assert.strictEqual(scorePoints(20000, 20000), 500)
assert.ok(scorePoints(1000, 20000) > scorePoints(15000, 20000))

assert.throws(() => normalizeQuiz({ title: '  ', questions: [] }), /title/)

const quiz = normalizeQuiz({
  title: '  Capitals ',
  questions: [
    {
      text: 'Capital of France?',
      timeLimit: 20,
      choices: [
        { id: 'a', text: 'Paris' },
        { id: 'b', text: 'Lyon' },
        { id: 'c', text: '' },
      ],
      correctChoiceId: 'a',
    },
    {
      text: '2 + 2',
      timeLimit: 10,
      choices: [
        { id: 'a', text: '3' },
        { id: 'b', text: '4' },
      ],
      correctChoiceId: 'b',
    },
  ],
})

const game = createGame({ code: 'QUIZ1', hostToken: 'host', ...quiz })
assert.throws(() => joinGame(game, { nickname: 'A', playerToken: 'p1' }, 0), /2 characters/)
joinGame(game, { nickname: 'Ada', playerToken: 'p1' }, 1)
assert.throws(() => joinGame(game, { nickname: 'ada', playerToken: 'p2' }, 2), /taken/)
joinGame(game, { nickname: 'Bea', playerToken: 'p2' }, 2)

startGame(game, 1000)
assert.strictEqual(game.phase, 'question')
assert.strictEqual(game.questionIndex, 0)

const q1 = 1000

const hidden = present(game, { role: 'player', playerToken: 'p1' }, q1)
assert.strictEqual(hidden.question.correctChoiceId, null)

submitAnswer(game, 'p1', 'a', q1)
const answered = present(game, { role: 'player', playerToken: 'p1' }, q1)
assert.strictEqual(answered.you.correctCount, 1)
assert.strictEqual(answered.you.walking, false)
submitAnswer(game, 'p2', 'b', q1 + 5000)
assert.strictEqual(game.phase, 'question')
tick(game, q1 + 5000)
assert.strictEqual(game.phase, 'reveal')
assert.strictEqual(game.players[0].score, 1000)
assert.strictEqual(game.players[1].score, 0)

const shown = present(game, { role: 'player', playerToken: 'p1' }, q1 + 5000)
assert.strictEqual(shown.question.correctChoiceId, 'a')
assert.strictEqual(shown.you.lastPoints, 1000)
assert.strictEqual(shown.players.find((player) => player.nickname === 'Bea').score, 0)

tick(game, q1 + 5000 + 4999)
assert.strictEqual(game.phase, 'reveal')
tick(game, q1 + 5000 + 5000)
assert.strictEqual(game.phase, 'approach')
assert.strictEqual(game.questionIndex, 1)
const adaWalk = present(game, { role: 'player', playerToken: 'p1' }, q1 + 10000)
const beaWalk = present(game, { role: 'player', playerToken: 'p2' }, q1 + 10000)
assert.strictEqual(adaWalk.question, null)
assert.strictEqual(adaWalk.you.walking, true)
assert.strictEqual(adaWalk.you.correctCount, 1)
assert.strictEqual(beaWalk.you.walking, false)
assert.strictEqual(beaWalk.you.correctCount, 0)

const q2 = q1 + 10000 + APPROACH_MS
tick(game, q2)
assert.strictEqual(game.phase, 'question')

hostAdvance(game, q2)
assert.strictEqual(game.phase, 'reveal')
hostAdvance(game, q2)
assert.strictEqual(game.phase, 'chest')
assert.strictEqual(present(game, { role: 'player', playerToken: 'p1' }, q2).question, null)
tick(game, q2 + CHEST_MS - 1)
assert.strictEqual(game.phase, 'chest')
tick(game, q2 + CHEST_MS)
assert.strictEqual(game.phase, 'ended')

const ended = present(game, { role: 'player', playerToken: 'p1' }, q2 + CHEST_MS)
assert.strictEqual(ended.players[0].nickname, 'Ada')
assert.strictEqual(ended.players[0].correctCount, 1)
assert.strictEqual(ended.players[1].correctCount, 0)
assert.strictEqual(ended.you.rank, 1)
assert.strictEqual(ended.you.correctCount, 1)

console.log('logic ok')
