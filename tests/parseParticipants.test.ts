/**
 * Unit tests for participant list parsing.
 * @module tests/parseParticipants.test
 */

import { describe, it, expect } from 'vitest'
import {
  extractNameFromLine,
  findDuplicateNames,
  parseParticipantList,
  deduplicatePreviewPlayers,
} from '@/shared/utils/parseParticipants'

const SAMPLE_LIST = `Participants (20)

1. elladayle
2. Fiona
3. Dave
4. Huelar
5. Bryan
6. Christian
7. Charles R. Ausejo Jr
8. Don
9. Meg
10. Raphael
11. Kat
12. mdat (Raphael's +1)
13. Claire_Ker
14. Jaz Siao
15. Jovit Inot
16. Nicole
17. Lindy
18. Carlo
19. Nicola
20. matoy`

describe('extractNameFromLine', () => {
  it('should extract name from numbered line', () => {
    expect(extractNameFromLine('1. elladayle')).toBe('elladayle')
    expect(extractNameFromLine('12) mdat (Raphael\'s +1)')).toBe("mdat (Raphael's +1)")
  })

  it('should ignore header lines', () => {
    expect(extractNameFromLine('Participants (20)')).toBeNull()
    expect(extractNameFromLine('participants (5)')).toBeNull()
  })

  it('should ignore blank lines', () => {
    expect(extractNameFromLine('')).toBeNull()
    expect(extractNameFromLine('   ')).toBeNull()
  })

  it('should preserve plain unnumbered names', () => {
    expect(extractNameFromLine('Fiona')).toBe('Fiona')
  })

  it('should trim whitespace', () => {
    expect(extractNameFromLine('  3.   Dave  ')).toBe('Dave')
  })
})

describe('parseParticipantList', () => {
  it('should parse the full sample list', () => {
    const result = parseParticipantList(SAMPLE_LIST)
    expect(result.players).toHaveLength(20)
    expect(result.players[0].name).toBe('elladayle')
    expect(result.players[11].name).toBe("mdat (Raphael's +1)")
    expect(result.players[6].name).toBe('Charles R. Ausejo Jr')
  })

  it('should flag duplicates', () => {
    const text = `1. Alice
2. Bob
3. alice`
    const result = parseParticipantList(text)
    expect(result.duplicateNames.length).toBeGreaterThan(0)
  })

  it('should handle empty input', () => {
    const result = parseParticipantList('')
    expect(result.players).toHaveLength(0)
  })
})

describe('findDuplicateNames', () => {
  it('should find case-insensitive duplicates', () => {
    expect(findDuplicateNames(['Alice', 'Bob', 'alice'])).toContain('Alice')
    expect(findDuplicateNames(['Alice', 'Bob', 'alice'])).toContain('alice')
  })

  it('should return empty for unique names', () => {
    expect(findDuplicateNames(['Alice', 'Bob'])).toHaveLength(0)
  })
})

describe('deduplicatePreviewPlayers', () => {
  it('should keep first occurrence only', () => {
    const players = [
      { id: '1', name: 'Alice', isDuplicate: false },
      { id: '2', name: 'alice', isDuplicate: true },
      { id: '3', name: 'Bob', isDuplicate: false },
    ]
    const result = deduplicatePreviewPlayers(players)
    expect(result).toHaveLength(2)
    expect(result[0].name).toBe('Alice')
  })
})
