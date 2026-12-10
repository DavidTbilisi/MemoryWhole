import {
  ANALYTICS_KEY,
  DECK_STATS_KEY,
  MASTERY_PEAK_KEY,
  MIXED_RECORDS_KEY,
  PRESSURE_RECORDS_KEY,
  SESSION_HISTORY_KEY,
  notifyStatsUpdated,
} from './analytics'
import {
  DECK_EDITS_KEY,
  DECK_IMAGES_KEY,
  DECK_ICONS_KEY,
  DECK_SAVED_AT_KEY,
} from './deck-loader'
import { readJson, writeJson } from './storage'
import {
  loadUserData,
  saveUserData,
} from './firebase-auth'

const ACTIVITY_LOG_KEY = 'activityLog_v1'
const DRILL_RECORDS_KEY = 'drillRecords_v1'

function sumAttemptsInDeckStats(deckStats) {
  return Object.values(deckStats || {}).reduce((acc, item) => acc + Number(item?.attempts || 0), 0)
}

function mergeAnalytics(localAnalytics, cloudAnalytics) {
  const merged = {}
  const decks = new Set([...Object.keys(localAnalytics || {}), ...Object.keys(cloudAnalytics || {})])

  for (const deck of decks) {
    const localDeck = localAnalytics?.[deck] || {}
    const cloudDeck = cloudAnalytics?.[deck] || {}
    const localAttempts = Number(localDeck.totalAttempts || 0)
    const cloudAttempts = Number(cloudDeck.totalAttempts || 0)
    merged[deck] = cloudAttempts >= localAttempts ? cloudDeck : localDeck
  }

  return merged
}

function mergeDeckStats(localDeckStats, cloudDeckStats) {
  const merged = {}
  const decks = new Set([...Object.keys(localDeckStats || {}), ...Object.keys(cloudDeckStats || {})])

  for (const deck of decks) {
    const localDeck = localDeckStats?.[deck] || {}
    const cloudDeck = cloudDeckStats?.[deck] || {}
    const localAttempts = sumAttemptsInDeckStats(localDeck)
    const cloudAttempts = sumAttemptsInDeckStats(cloudDeck)
    merged[deck] = cloudAttempts >= localAttempts ? cloudDeck : localDeck
  }

  return merged
}

function mergeMasteryPeaks(localPeaks, cloudPeaks) {
  const merged = {}
  const decks = new Set([...Object.keys(localPeaks || {}), ...Object.keys(cloudPeaks || {})])

  for (const deck of decks) {
    merged[deck] = Math.max(Number(localPeaks?.[deck] || 0), Number(cloudPeaks?.[deck] || 0))
  }

  return merged
}

function mergeActivityLog(localLog, cloudLog) {
  const merged = { ...(cloudLog || {}) }
  const local = localLog || {}

  for (const [date, day] of Object.entries(local)) {
    const cloudDay = merged[date] || {}
    merged[date] = {
      drills: Math.max(Number(cloudDay.drills || 0), Number(day?.drills || 0)),
      sessions: Math.max(Number(cloudDay.sessions || 0), Number(day?.sessions || 0)),
      attempts: Math.max(Number(cloudDay.attempts || 0), Number(day?.attempts || 0)),
    }
  }

  return merged
}

function mergeDrillRecords(localRecords, cloudRecords) {
  const merged = {}
  const decks = new Set([...Object.keys(localRecords || {}), ...Object.keys(cloudRecords || {})])

  for (const deck of decks) {
    const localDeck = localRecords?.[deck] || {}
    const cloudDeck = cloudRecords?.[deck] || {}
    const localDrills = Number(localDeck.totalDrills || 0)
    const cloudDrills = Number(cloudDeck.totalDrills || 0)
    merged[deck] = cloudDrills >= localDrills ? cloudDeck : localDeck
  }

  return merged
}

// Runs from both devices, each once, newest first: devices add runs independently, so neither side wins.
function unionRuns(cloudRuns, localRuns, limit) {
  const runs = new Map()
  for (const run of [...(cloudRuns || []), ...(localRuns || [])]) runs.set(`${run.ts}:${run.correct}:${run.wrong}`, run)
  return [...runs.values()].sort((a, b) => Number(b.ts) - Number(a.ts)).slice(0, limit)
}

function eachDeck(local, cloud, fn) {
  const merged = {}
  for (const deck of new Set([...Object.keys(local || {}), ...Object.keys(cloud || {})])) merged[deck] = fn(local?.[deck], cloud?.[deck])
  return merged
}

// Mixed/pressure records: { deck: { history: [run] } }, newest 100 kept (as recorded in analytics.js).
export function mergeHistoryRecords(localRecords, cloudRecords) {
  return eachDeck(localRecords, cloudRecords, (l, c) => ({ history: unionRuns(c?.history, l?.history, 100) }))
}

// Session history: { deck: [session] }, newest 20 kept (as recordSession does).
export function mergeSessionHistory(localHistory, cloudHistory) {
  return eachDeck(localHistory, cloudHistory, (l, c) => unionRuns(c, l, 20))
}

function mergeDeckOverrideMaps(localOverrides, cloudOverrides, localTs, cloudTs) {
  const merged = {}
  const local = localOverrides || {}
  const cloud = cloudOverrides || {}
  const decks = new Set([...Object.keys(local), ...Object.keys(cloud)])

  for (const deck of decks) {
    const localSavedAt = Number(localTs?.[deck] || 0)
    const cloudSavedAt = Number(cloudTs?.[deck] || 0)
    // Cloud wins when its timestamp is strictly newer; otherwise keep local
    merged[deck] = cloudSavedAt > localSavedAt ? (cloud[deck] || {}) : (local[deck] || {})
  }

  return merged
}

function mergeSavedAtTimestamps(localTs, cloudTs) {
  const merged = {}
  const decks = new Set([...Object.keys(localTs || {}), ...Object.keys(cloudTs || {})])
  for (const deck of decks) {
    merged[deck] = Math.max(Number(localTs?.[deck] || 0), Number(cloudTs?.[deck] || 0))
  }
  return merged
}

// Short, human reason for a failed sync, shown next to "Sync failed".
export function syncErrorReason(err) {
  if (err?.name === 'QuotaExceededError') return 'device storage full'
  if (err?.code) return String(err.code).replace(/^firestore\//, '')
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  return String(err?.message || err || 'unknown error').slice(0, 60)
}

export async function syncCloudForCurrentUser() {
  const [
    cloudAnalytics,
    cloudDeckStats,
    cloudMasteryPeak,
    cloudActivityLog,
    cloudDrillRecords,
    cloudDeckEdits,
    cloudDeckImages,
    cloudDeckIcons,
    cloudDeckSavedAt,
    cloudMixedRecords,
    cloudPressureRecords,
    cloudSessionHistory,
  ] = await Promise.all([
    loadUserData('analytics'),
    loadUserData('deckStats'),
    loadUserData('masteryPeak'),
    loadUserData('activityLog'),
    loadUserData('drillRecords'),
    loadUserData('deckEdits'),
    loadUserData('deckImages'),
    loadUserData('deckIcons'),
    loadUserData('deckSavedAt'),
    loadUserData('mixedRecords'),
    loadUserData('pressureRecords'),
    loadUserData('sessionHistory'),
  ])

  const localAnalytics = readJson(ANALYTICS_KEY, {})
  const localDeckStats = readJson(DECK_STATS_KEY, {})
  const localMasteryPeak = readJson(MASTERY_PEAK_KEY, {})
  const localActivityLog = readJson(ACTIVITY_LOG_KEY, {})
  const localDrillRecords = readJson(DRILL_RECORDS_KEY, {})
  const localDeckEdits = readJson(DECK_EDITS_KEY, {})
  const localDeckImages = readJson(DECK_IMAGES_KEY, {})
  const localDeckIcons = readJson(DECK_ICONS_KEY, {})
  const localDeckSavedAt = readJson(DECK_SAVED_AT_KEY, {})
  const mergedMixedRecords = mergeHistoryRecords(readJson(MIXED_RECORDS_KEY, {}), cloudMixedRecords || {})
  const mergedPressureRecords = mergeHistoryRecords(readJson(PRESSURE_RECORDS_KEY, {}), cloudPressureRecords || {})
  const mergedSessionHistory = mergeSessionHistory(readJson(SESSION_HISTORY_KEY, {}), cloudSessionHistory || {})

  const mergedDeckSavedAt = mergeSavedAtTimestamps(localDeckSavedAt, cloudDeckSavedAt || {})

  const mergedAnalytics = mergeAnalytics(localAnalytics, cloudAnalytics || {})
  const mergedDeckStats = mergeDeckStats(localDeckStats, cloudDeckStats || {})
  const mergedMasteryPeak = mergeMasteryPeaks(localMasteryPeak, cloudMasteryPeak || {})
  const mergedActivityLog = mergeActivityLog(localActivityLog, cloudActivityLog || {})
  const mergedDrillRecords = mergeDrillRecords(localDrillRecords, cloudDrillRecords || {})
  const mergedDeckEdits = mergeDeckOverrideMaps(localDeckEdits, cloudDeckEdits || {}, localDeckSavedAt, cloudDeckSavedAt || {})
  const mergedDeckImages = mergeDeckOverrideMaps(localDeckImages, cloudDeckImages || {}, localDeckSavedAt, cloudDeckSavedAt || {})
  const mergedDeckIcons = mergeDeckOverrideMaps(localDeckIcons, cloudDeckIcons || {}, localDeckSavedAt, cloudDeckSavedAt || {})

  writeJson(ANALYTICS_KEY, mergedAnalytics)
  writeJson(DECK_STATS_KEY, mergedDeckStats)
  writeJson(MASTERY_PEAK_KEY, mergedMasteryPeak)
  writeJson(ACTIVITY_LOG_KEY, mergedActivityLog)
  writeJson(DRILL_RECORDS_KEY, mergedDrillRecords)
  writeJson(DECK_EDITS_KEY, mergedDeckEdits)
  writeJson(DECK_IMAGES_KEY, mergedDeckImages)
  writeJson(DECK_ICONS_KEY, mergedDeckIcons)
  writeJson(DECK_SAVED_AT_KEY, mergedDeckSavedAt)
  writeJson(MIXED_RECORDS_KEY, mergedMixedRecords)
  writeJson(PRESSURE_RECORDS_KEY, mergedPressureRecords)
  writeJson(SESSION_HISTORY_KEY, mergedSessionHistory)

  notifyStatsUpdated()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('mnemonic-deck-updated'))
  }

  await Promise.all([
    saveUserData('analytics', mergedAnalytics),
    saveUserData('deckStats', mergedDeckStats),
    saveUserData('masteryPeak', mergedMasteryPeak),
    saveUserData('activityLog', mergedActivityLog),
    saveUserData('drillRecords', mergedDrillRecords),
    saveUserData('deckEdits', mergedDeckEdits),
    saveUserData('deckImages', mergedDeckImages),
    saveUserData('deckIcons', mergedDeckIcons),
    saveUserData('deckSavedAt', mergedDeckSavedAt),
    saveUserData('mixedRecords', mergedMixedRecords),
    saveUserData('pressureRecords', mergedPressureRecords),
    saveUserData('sessionHistory', mergedSessionHistory),
  ])

  return {
    analyticsDecks: Object.keys(mergedAnalytics).length,
    deckStatsDecks: Object.keys(mergedDeckStats).length,
    activityDays: Object.keys(mergedActivityLog).length,
  }
}
