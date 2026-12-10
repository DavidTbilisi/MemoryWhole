import { describe, it, expect } from 'vitest'
import { ladderFromStats, automaticityFromStats } from '../../src/core/automaticity.js'

const session = (attempts, correct) => ({ attempts, correct })
const drill = (correct, wrong) => ({ correct, wrong, accuracy: (correct / (correct + wrong)) * 100 })

describe('automaticityFromStats', () => {
  it('has no level without answers', () => {
    expect(automaticityFromStats([], []).level).toBe(null)
  })
  it('stays below gate 4 with too few answers or <80%', () => {
    expect(automaticityFromStats([session(10, 10)], []).level).toBe(3)
    expect(automaticityFromStats([session(50, 35)], []).level).toBe(3)
  })
  it('reaches L4 at 80% over 20+ answers', () => {
    expect(automaticityFromStats([session(25, 20)], []).level).toBe(4)
  })
  it('needs a 90% drill of 10+ answers for L5, judged on the latest qualifying drill', () => {
    const quiz = [session(100, 95)]
    expect(automaticityFromStats(quiz, [drill(5, 0)]).level).toBe(4)
    expect(automaticityFromStats(quiz, [drill(18, 2)]).level).toBe(5)
    expect(automaticityFromStats(quiz, [drill(14, 6), drill(20, 0)]).level).toBe(4)
  })
  it('only counts the last 100 answers', () => {
    expect(automaticityFromStats([session(100, 50), session(100, 100)], []).level).toBe(3)
  })
  it('needs 90% on 10+ of the deck\'s questions in a mixed session for L6', () => {
    const quiz = [session(100, 95)]
    const drills = [drill(19, 1)]
    expect(automaticityFromStats(quiz, drills, []).level).toBe(5)
    expect(automaticityFromStats(quiz, drills, [drill(6, 0)]).level).toBe(5)
    expect(automaticityFromStats(quiz, drills, [drill(17, 3)]).level).toBe(5)
    expect(automaticityFromStats(quiz, drills, [drill(10, 1)]).level).toBe(6)
  })
  it('needs 90% over a completed pressure run for L7', () => {
    const base = [[session(100, 95)], [drill(19, 1)], [drill(10, 1)]]
    const run = (correct, wrong, completed) => ({ ...drill(correct, wrong), completed })
    expect(automaticityFromStats(...base, []).level).toBe(6)
    expect(automaticityFromStats(...base, [run(20, 0, false)]).level).toBe(6)
    expect(automaticityFromStats(...base, [run(44, 6, true)]).level).toBe(6)
    expect(automaticityFromStats(...base, [run(20, 0, false), run(46, 4, true)]).level).toBe(7)
  })
  it('builds a 10-rung ladder with passed / next / locked / outside', () => {
    const rows = ladderFromStats([session(100, 95)], [drill(19, 1)], [], [])
    expect(rows).toHaveLength(10)
    expect(rows.map((r) => r.status)).toEqual([
      'outside', 'outside', 'outside', 'outside', 'passed', 'passed', 'next', 'locked', 'outside', 'outside',
    ])
    expect(rows[5].evidence).toBe('Last speed drill 95% (20 answers)')
    expect(rows[7].evidence).toBe('No pressure run yet')
    expect(ladderFromStats([], [], [], []).every((r) => r.status !== 'passed')).toBe(true)
  })
})
