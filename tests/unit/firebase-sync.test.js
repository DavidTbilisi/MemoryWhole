import { describe, it, expect, beforeEach, vi } from 'vitest'

const loadUserDataMock = vi.fn()
const saveUserDataMock = vi.fn()
const readJsonMock = vi.fn()
const writeJsonMock = vi.fn()
const notifyStatsUpdatedMock = vi.fn()

vi.mock('../../src/core/firebase-auth', () => ({
  loadUserData: loadUserDataMock,
  saveUserData: saveUserDataMock,
}))

vi.mock('../../src/core/storage', () => ({
  readJson: readJsonMock,
  writeJson: writeJsonMock,
}))

vi.mock('../../src/core/analytics', () => ({
  ANALYTICS_KEY: 'analytics_v1',
  DECK_STATS_KEY: 'deckStats_v1',
  MASTERY_PEAK_KEY: 'masteryPeak_v1',
  MIXED_RECORDS_KEY: 'mixedRecords_v1',
  PRESSURE_RECORDS_KEY: 'pressureRecords_v1',
  SESSION_HISTORY_KEY: 'sessionHistory_v1',
  notifyStatsUpdated: notifyStatsUpdatedMock,
}))

vi.mock('../../src/core/deck-loader', () => ({
  DECK_EDITS_KEY: 'deckEdits_v1',
  DECK_IMAGES_KEY: 'deckImages_v1',
  DECK_ICONS_KEY: 'deckIcons_v1',
  DECK_SAVED_AT_KEY: 'deckSavedAt_v1',
}))

describe('syncCloudForCurrentUser', () => {
  beforeEach(() => {
    loadUserDataMock.mockReset()
    saveUserDataMock.mockReset()
    readJsonMock.mockReset()
    writeJsonMock.mockReset()
    notifyStatsUpdatedMock.mockReset()
    saveUserDataMock.mockResolvedValue(undefined)
  })

  it('keeps local deck edits when cloud has conflicting values', async () => {
    loadUserDataMock
      .mockResolvedValueOnce({ major: { totalAttempts: 1 } })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ major: { '00': 'cloud phrase' }, sem3: { '1': 'cloud only' } })
      .mockResolvedValueOnce({ major: { '00': 'https://cloud-image' } })
      .mockResolvedValueOnce({ major: { '00': '☁️' } })
      .mockResolvedValueOnce({ major: 50, sem3: 2 })

    readJsonMock
      .mockReturnValueOnce({ major: { totalAttempts: 2 } })
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({ major: { '00': 'local phrase' } })
      .mockReturnValueOnce({ major: { '00': 'https://local-image' } })
      .mockReturnValueOnce({ major: { '00': '🔥' } })
      .mockReturnValueOnce({ major: 200 })

    const { syncCloudForCurrentUser } = await import('../../src/core/firebase-sync')
    await syncCloudForCurrentUser()

    const writeMap = new Map(writeJsonMock.mock.calls.map(([key, value]) => [key, value]))
    expect(writeMap.get('deckEdits_v1')).toEqual({
      major: { '00': 'local phrase' },
      sem3: { '1': 'cloud only' },
    })
    expect(writeMap.get('deckImages_v1')).toEqual({
      major: { '00': 'https://local-image' },
    })
    expect(writeMap.get('deckIcons_v1')).toEqual({
      major: { '00': '🔥' },
    })

    const saveMap = new Map(saveUserDataMock.mock.calls.map(([key, value]) => [key, value]))
    expect(saveMap.get('deckEdits')).toEqual({
      major: { '00': 'local phrase' },
      sem3: { '1': 'cloud only' },
    })
    expect(saveMap.get('deckImages')).toEqual({
      major: { '00': 'https://local-image' },
    })
    expect(saveMap.get('deckIcons')).toEqual({
      major: { '00': '🔥' },
    })
  })

  it('preserves explicit local empty deck to prevent cloud resurrection', async () => {
    loadUserDataMock
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ major: { '00': 'cloud phrase' } })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})

    readJsonMock
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({ major: {} })
      .mockReturnValueOnce({})
      .mockReturnValueOnce({})
      .mockReturnValueOnce({ major: 1 })

    const { syncCloudForCurrentUser } = await import('../../src/core/firebase-sync')
    await syncCloudForCurrentUser()

    const writeMap = new Map(writeJsonMock.mock.calls.map(([key, value]) => [key, value]))
    expect(writeMap.get('deckEdits_v1')).toEqual({ major: {} })
  })

  it('aborts without writing anything when a cloud read fails', async () => {
    loadUserDataMock.mockResolvedValue({})
    loadUserDataMock.mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'unavailable' }))
    readJsonMock.mockReturnValue({})

    const { syncCloudForCurrentUser } = await import('../../src/core/firebase-sync')
    await expect(syncCloudForCurrentUser()).rejects.toThrow('offline')
    expect(writeJsonMock).not.toHaveBeenCalled()
    expect(saveUserDataMock).not.toHaveBeenCalled()
  })
})

describe('syncErrorReason', () => {
  it('names the cause in a few words', async () => {
    const { syncErrorReason } = await import('../../src/core/firebase-sync')
    expect(syncErrorReason(new DOMException('full', 'QuotaExceededError'))).toBe('device storage full')
    expect(syncErrorReason({ code: 'permission-denied' })).toBe('permission-denied')
    expect(syncErrorReason({ code: 'firestore/invalid-argument' })).toBe('invalid-argument')
  })
})

describe('mergeHistoryRecords', () => {
  it('keeps runs from both devices once each, newest first', async () => {
    const { mergeHistoryRecords } = await import('../../src/core/firebase-sync')
    const shared = { ts: 1, correct: 9, wrong: 1 }
    const phone = { major: { history: [{ ts: 3, correct: 5, wrong: 0 }, shared] } }
    const desktop = { major: { history: [{ ts: 2, correct: 4, wrong: 1 }, shared] }, pao: { history: [shared] } }
    const merged = mergeHistoryRecords(phone, desktop)
    expect(merged.major.history.map((r) => r.ts)).toEqual([3, 2, 1])
    expect(merged.pao.history).toEqual([shared])
  })
})

describe('mergeSessionHistory', () => {
  it('unions sessions per deck and keeps the newest 20', async () => {
    const { mergeSessionHistory } = await import('../../src/core/firebase-sync')
    const run = (ts) => ({ ts, correct: 8, wrong: 2, attempts: 10 })
    const phone = { major: Array.from({ length: 15 }, (_, i) => run(100 + i)) }
    const desktop = { major: [run(1), run(114)], sem3: [run(5)] }
    const merged = mergeSessionHistory(phone, desktop)
    expect(merged.major).toHaveLength(16)
    expect(merged.major[0].ts).toBe(114)
    expect(merged.major.at(-1).ts).toBe(1)
    expect(merged.sem3).toEqual([run(5)])
    const many = mergeSessionHistory({ d: Array.from({ length: 30 }, (_, i) => run(i)) }, {})
    expect(many.d).toHaveLength(20)
  })
})
