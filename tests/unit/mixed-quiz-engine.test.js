import { describe, it, expect, vi } from 'vitest'

vi.mock('../../src/core/deck-loader', () => ({ getPaoSceneImagesSync: () => ({}) }))
vi.mock('../../src/core/spaced-repetition', () => ({ sortPoolByReviewUrgency: (p) => p, updateReviewState: () => {} }))
vi.mock('../../src/data/cast', () => ({ CAST_PROMPTS: {} }))
vi.mock('../../src/data/stack-fundamentals', () => ({ STACKFUND_PROMPTS: {} }))

const { createMixedQuizEngine, createQuizEngine } = await import('../../src/core/quiz-engine.js')

const deckOf = (prefix) => Object.fromEntries(Array.from({ length: 8 }, (_, i) => [String(i), `${prefix}${i}`]))

describe('createMixedQuizEngine', () => {
  it('needs two decks', () => {
    expect(() => createMixedQuizEngine({ a: deckOf('A') })).toThrow()
  })

  it('switches deck every question, takes options from the same deck, and keeps per-deck stats', () => {
    const eng = createMixedQuizEngine({ a: deckOf('A'), b: deckOf('B'), c: deckOf('C') })
    const seen = new Set()
    let prev = ''
    for (let i = 0; i < 30; i += 1) {
      const { deck, options, currentAnswer } = eng.state
      expect(deck).not.toBe(prev)
      expect(options).toHaveLength(6)
      expect(options.every((o) => o[0] === deck.toUpperCase())).toBe(true)
      expect(options).toContain(currentAnswer)
      expect(eng.answer(i % 3 === 0 ? 'wrong' : currentAnswer)).toBe(i % 3 !== 0)
      seen.add(deck)
      prev = deck
      eng.next()
    }
    expect(seen.size).toBe(3)
    expect(eng.state.score).toEqual({ correct: 20, wrong: 10 })
    const perDeck = Object.values(eng.state.byDeck).map((s) => s.score.correct + s.score.wrong)
    expect(perDeck.reduce((a, b) => a + b)).toBe(30)
  })
})

describe('createQuizEngine nearMiss', () => {
  it('offers the numerically closest keys as wrong options', () => {
    const data = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(i), `W${i}`]))
    const eng = createQuizEngine('major', data, { nearMiss: true })
    for (let i = 0; i < 20; i += 1) {
      const n = Number(eng.state.currentNum)
      const wrongs = eng.state.options.filter((o) => o !== eng.state.currentAnswer).map((o) => Number(o.slice(1)))
      expect(wrongs).toHaveLength(5)
      expect(Math.max(...wrongs.map((w) => Math.abs(w - n)))).toBeLessThanOrEqual(5)
      eng.answer(eng.state.currentAnswer)
      eng.next()
    }
  })
})
