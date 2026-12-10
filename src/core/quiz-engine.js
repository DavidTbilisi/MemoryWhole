import { getPaoSceneImagesSync } from './deck-loader'
import { CAST_PROMPTS } from '../data/cast'
import { STACKFUND_PROMPTS } from '../data/stack-fundamentals'
import { sortPoolByReviewUrgency, updateReviewState } from './spaced-repetition'

/** Decks where the prompt is prose and the answer is the map value (SRS key = stable id). */
export const PROMPT_DECK_TABLES = {
  cast: CAST_PROMPTS,
  stackfund: STACKFUND_PROMPTS,
}

export function isPromptDeck(deck) {
  return Boolean(PROMPT_DECK_TABLES[deck])
}

function shuffle(items) {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Wrong options: random, or with nearMiss the numerically closest keys (64 → 63, 65, 62…) for interference. */
function pickWrongs(pool, item, nearMiss) {
  const others = pool.filter((p) => p.key !== item.key)
  const target = Number(item.key)
  if (!nearMiss || !Number.isFinite(target)) return shuffle(others).slice(0, 5)
  return [...others]
    .sort((a, b) => {
      const da = Math.abs(Number(a.key) - target)
      const db = Math.abs(Number(b.key) - target)
      return (Number.isFinite(da) ? da : Infinity) - (Number.isFinite(db) ? db : Infinity)
    })
    .slice(0, 5)
}

export function createQuizEngine(deck, dataMap, { nearMiss = false } = {}) {
  let pool = []

  const promptTable = PROMPT_DECK_TABLES[deck]
  if (promptTable) {
    pool = Object.entries(dataMap || {})
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([k, v]) => ({
        key: String(k),
        value: v.trim(),
        prompt: String(promptTable[k] || '').trim() || String(k),
      }))
  } else if (deck === 'pao') {
    pool = Object.entries(dataMap || {})
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([k, v]) => ({
        key: String(k).padStart(3, '0'),
        value: v.trim(),
        images: getPaoSceneImagesSync(k),
      }))
  } else {
    pool = Object.entries(dataMap || {})
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([k, v]) => ({ key: String(k), value: v.trim() }))
  }

  if (pool.length < 6) {
    throw new Error(`Deck '${deck}' needs at least 6 items to run quiz`)
  }

  const state = {
    deck,
    pool: sortPoolByReviewUrgency(shuffle(pool), deck),
    currentIndex: 0,
    currentNum: '—',
    currentPrompt: '',
    currentAnswer: null,
    currentImages: {},
    options: [],
    answered: false,
    feedback: '',
    score: { correct: 0, wrong: 0 },
    numStats: {},
  }

  function loadQuestion() {
    const item = state.pool[state.currentIndex % state.pool.length]
    state.currentNum = item.key
    state.currentPrompt = promptTable ? (item.prompt || '') : ''
    state.currentAnswer = deck === 'pao' ? item : item.value
    state.currentImages = item.images || {}

    const wrongs = pickWrongs(state.pool, item, nearMiss)
    state.options = deck === 'pao' ? shuffle([item, ...wrongs]) : shuffle([item.value, ...wrongs.map((p) => p.value)])

    state.answered = false
    state.feedback = ''
  }

  function answer(opt, responseMs = 0) {
    if (state.answered) return false

    state.answered = true
    const isCorrect = deck === 'pao'
      ? opt?.key === state.currentNum
      : opt === state.currentAnswer

    state.numStats[state.currentNum] = state.numStats[state.currentNum] || { attempts: 0, correct: 0, wrong: 0 }
    state.numStats[state.currentNum].attempts += 1

    if (isCorrect) {
      state.score.correct += 1
      state.numStats[state.currentNum].correct += 1
      state.feedback = 'Correct'
    } else {
      state.score.wrong += 1
      state.numStats[state.currentNum].wrong += 1
      const reveal = deck === 'pao' ? state.currentAnswer?.value || '' : state.currentAnswer
      state.feedback = `Wrong - ${reveal}`

      const itemIdx = state.pool.findIndex((item) => item.key === state.currentNum)
      if (itemIdx >= 0) {
        const [failedItem] = state.pool.splice(itemIdx, 1)
        const insertAt = Math.min(state.currentIndex + 3, state.pool.length)
        state.pool.splice(insertAt, 0, failedItem)
      }
    }

    updateReviewState(state.deck, state.currentNum, { correct: isCorrect, responseMs })
    return isCorrect
  }

  function next() {
    state.currentIndex += 1
    loadQuestion()
  }

  loadQuestion()
  return { state, answer, next }
}

/**
 * Mixed deck: interleaves several decks, a different deck on every question when possible.
 * Each deck keeps its own engine, so options always come from the question's own deck
 * (otherwise the answer format alone would give it away) and per-deck stats stay separate.
 */
export function createMixedQuizEngine(dataByDeck) {
  const engines = Object.entries(dataByDeck || {}).map(([deck, data]) => createQuizEngine(deck, data))
  if (engines.length < 2) throw new Error('Mixed deck needs at least 2 decks')

  const fresh = new Set(engines)
  let cur = null
  const state = {
    deck: '',
    pool: engines.flatMap((e) => e.state.pool),
    currentIndex: 0,
    score: { correct: 0, wrong: 0 },
    numStats: {},
    byDeck: Object.fromEntries(engines.map((e) => [e.state.deck, e.state])),
  }

  function show() {
    const s = cur.state
    Object.assign(state, {
      deck: s.deck,
      currentNum: s.currentNum,
      currentPrompt: s.currentPrompt,
      currentAnswer: s.currentAnswer,
      currentImages: s.currentImages,
      options: s.options,
      answered: s.answered,
      feedback: s.feedback,
      numStats: s.numStats,
    })
  }

  function pickNext() {
    const others = engines.filter((e) => e !== cur)
    cur = others[Math.floor(Math.random() * others.length)]
    // A new engine already loaded its first (most urgent) question.
    if (fresh.has(cur)) fresh.delete(cur)
    else cur.next()
    show()
  }

  function answer(opt, responseMs = 0) {
    const result = cur.answer(opt, responseMs)
    if (typeof result === 'boolean') state.score[result ? 'correct' : 'wrong'] += 1
    show()
    return result
  }

  function next() {
    state.currentIndex += 1
    pickNext()
  }

  pickNext()
  return { state, answer, next }
}
