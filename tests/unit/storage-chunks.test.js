import { describe, it, expect } from 'vitest'
import { splitChunks } from '../../src/core/storage'

describe('splitChunks', () => {
  it('rejoins to the original and never splits an emoji', () => {
    const text = 'ab🔥cd🔥'.repeat(50)
    const parts = splitChunks(text, 7)
    expect(parts.join('')).toBe(text)
    expect(parts.every((p) => p.length <= 7 && !/[\ud800-\udbff]$/.test(p))).toBe(true)
    expect(splitChunks('', 7)).toEqual([''])
  })
})
