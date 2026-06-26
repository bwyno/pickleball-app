/**
 * Unit tests for helper utilities.
 * @module tests/helpers.test
 */

import { describe, it, expect } from 'vitest'
import {
  formatDuration,
  winPercentage,
  capitalize,
  deepClone,
} from '@/shared/utils/helpers'

describe('formatDuration', () => {
  it('should format seconds only', () => {
    expect(formatDuration(30000)).toBe('30s')
  })

  it('should format minutes and seconds', () => {
    expect(formatDuration(330000)).toBe('5m 30s')
  })
})

describe('winPercentage', () => {
  it('should calculate percentage', () => {
    expect(winPercentage(3, 4)).toBe(75)
  })

  it('should return 0 for no games', () => {
    expect(winPercentage(0, 0)).toBe(0)
  })
})

describe('capitalize', () => {
  it('should capitalize first letter', () => {
    expect(capitalize('beginner')).toBe('Beginner')
  })
})

describe('deepClone', () => {
  it('should create independent copy', () => {
    const original = { a: 1, b: { c: 2 } }
    const clone = deepClone(original)
    clone.b.c = 99
    expect(original.b.c).toBe(2)
  })
})
