import assert from 'assert'
import {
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

const hidden = present(game, { role: 'player', playerToken: 'p1' }, 1000)
assert.strictEqual(hidden.question.correctChoiceId, null)

submitAnswer(game, 'p1', 'a', 1000)
submitAnswer(game, 'p2', 'b', 6000)
assert.strictEqual(game.phase, 'question')
tick(game, 6000)
assert.strictEqual(game.phase, 'reveal')
assert.strictEqual(game.players[0].score, 1000)
assert.strictEqual(game.players[1].score, 0)

const shown = present(game, { role: 'player', playerToken: 'p1' }, 6000)
assert.strictEqual(shown.question.correctChoiceId, 'a')
assert.strictEqual(shown.you.lastPoints, 1000)
assert.strictEqual(shown.players.find((player) => player.nickname === 'Bea').score, 0)

tick(game, 6000 + 4999)
assert.strictEqual(game.phase, 'reveal')
tick(game, 6000 + 5000)
assert.strictEqual(game.phase, 'question')
assert.strictEqual(game.questionIndex, 1)

hostAdvance(game, 12000)
assert.strictEqual(game.phase, 'reveal')
hostAdvance(game, 12000)
assert.strictEqual(game.phase, 'ended')

const ended = present(game, { role: 'player', playerToken: 'p1' }, 13000)
assert.strictEqual(ended.players[0].nickname, 'Ada')
assert.strictEqual(ended.you.rank, 1)
assert.strictEqual(ended.you.correctCount, 1)

console.log('logic ok')
