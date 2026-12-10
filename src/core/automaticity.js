// Automaticity ladder (levels 0–9) per deck.
// Owner: Neural-OS-Research wiki automaticity-and-reflex-training (numbering: skill-progression-stages).
// The app can only check the gates that have a pass criterion it can observe:
//   L4 Acts correctly slowly    — 80% accuracy untimed  → last-100-answer quiz accuracy
//   L5 Acts correctly under time — 90% under timer      → latest speed drill
//   L6 Acts correctly under variation — 90% in mixed deck → this deck's share of the latest mixed session
//   L7 Acts correctly under pressure — 90% in pressure mode → latest completed pressure run
//      (50 questions = fatigue, 3 s each, near-miss options = noise, no pictures = partial info)
// L8 (transfer) and L9 (teaching) happen outside the app, so the ladder stops at L7.
// Levels 0–3 and 8–9 are about explaining, references, transfer and teaching: not visible here.
import { getDeckDrillRecords, getDeckMixedRecords, getDeckPressureRecords, getDeckSessionHistory, getWindowedAccuracyFromSessions } from './analytics'

// shortcut: minimum sample sizes are not in the wiki; raise them if levels feel too easy to reach.
export const MIN_QUIZ_ANSWERS = 20
export const MIN_DRILL_ANSWERS = 10
export const MIN_MIXED_ANSWERS = 10

export const LEVELS = {
  4: 'Acts correctly slowly',
  5: 'Acts correctly under time',
  6: 'Acts correctly under variation',
  7: 'Acts correctly under pressure',
}

export function automaticityFromStats(sessions = [], drills = [], mixed = [], pressure = []) {
  const quiz = getWindowedAccuracyFromSessions(sessions)
  if (quiz.attempts === 0) {
    return { level: null, label: 'No data yet', next: `L4: ${MIN_QUIZ_ANSWERS}+ answers at 80% accuracy` }
  }
  const quizAcc = quiz.attempts > 0 ? (quiz.correct / quiz.attempts) * 100 : 0
  if (quiz.attempts < MIN_QUIZ_ANSWERS || quizAcc < 80) {
    return {
      level: 3,
      label: 'Below gate 4',
      next: `L4: 80% over your last ${Math.max(MIN_QUIZ_ANSWERS, Math.round(quiz.attempts))} answers (now ${Math.round(quizAcc)}% over ${Math.round(quiz.attempts)})`,
    }
  }
  const drill = drills.find((d) => Number(d.correct || 0) + Number(d.wrong || 0) >= MIN_DRILL_ANSWERS)
  if (!drill || Number(drill.accuracy || 0) < 90) {
    return {
      level: 4,
      label: LEVELS[4],
      next: drill
        ? `L5: 90% in a speed drill (last drill ${Math.round(drill.accuracy)}%)`
        : `L5: 90% in a speed drill of ${MIN_DRILL_ANSWERS}+ answers`,
    }
  }
  const mix = mixed.find((m) => Number(m.correct || 0) + Number(m.wrong || 0) >= MIN_MIXED_ANSWERS)
  if (!mix || Number(mix.accuracy || 0) < 90) {
    return {
      level: 5,
      label: LEVELS[5],
      next: mix
        ? `L6: 90% on this deck in a mixed session (last ${Math.round(mix.accuracy)}%)`
        : `L6: 90% on ${MIN_MIXED_ANSWERS}+ of this deck's questions in a mixed session`,
    }
  }
  const run = pressure.find((r) => r.completed)
  if (!run || Number(run.accuracy || 0) < 90) {
    return {
      level: 6,
      label: LEVELS[6],
      next: run
        ? `L7: 90% over a full pressure run (last ${Math.round(run.accuracy)}%)`
        : 'L7: 90% over a full 50-question pressure run',
    }
  }
  return { level: 7, label: LEVELS[7], next: 'L8: use it correctly in a real situation, outside the app' }
}

export function getDeckAutomaticity(deck) {
  return automaticityFromStats(
    getDeckSessionHistory(deck),
    getDeckDrillRecords(deck).history || [],
    getDeckMixedRecords(deck).history || [],
    getDeckPressureRecords(deck).history || [],
  )
}
