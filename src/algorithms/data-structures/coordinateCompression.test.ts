import { describe, expect, it } from 'vitest'
import {
  COORDINATE_COMPRESSION_DEFAULT,
  COORDINATE_COMPRESSION_DEFAULT_RESULT,
  CoordinateCompression,
  assertSafeIntegers,
  compress,
  compressWithMapping,
  getCompressedIndex,
  getCompressedIndexBinarySearch,
  lowerBound,
  restoreValue,
  uniqueSorted,
  upperBound,
} from './coordinateCompression'
import {
  buildCoordinateCompressionSteps,
  parseMappingPairs,
  parseNumberList,
} from './coordinateCompressionSteps'

describe('uniqueSorted', () => {
  it('returns empty for empty input', () => {
    expect(uniqueSorted([])).toEqual([])
  })

  it('handles a single element', () => {
    expect(uniqueSorted([42])).toEqual([42])
  })

  it('sorts and removes duplicates', () => {
    expect(uniqueSorted([1000000000, -50, 500, 1000000000, 7])).toEqual([
      -50, 7, 500, 1000000000,
    ])
  })

  it('does not mutate the input', () => {
    const input = [3, 1, 2]
    const copy = [...input]
    uniqueSorted(input)
    expect(input).toEqual(copy)
  })
})

describe('compress / compressWithMapping', () => {
  it('compresses the lesson example', () => {
    expect(compress(COORDINATE_COMPRESSION_DEFAULT)).toEqual([
      ...COORDINATE_COMPRESSION_DEFAULT_RESULT,
    ])
  })

  it('maps duplicate values to the same index', () => {
    const mapping = compressWithMapping([5, 1, 5, 3, 1])
    expect(mapping.compressed).toEqual([2, 0, 2, 1, 0])
    expect(mapping.sortedUnique).toEqual([1, 3, 5])
    expect(getCompressedIndex(mapping, 5)).toBe(2)
    expect(getCompressedIndex(mapping, 1)).toBe(0)
  })

  it('handles negatives and zero', () => {
    const mapping = compressWithMapping([-100, 0, 50, -100, 7])
    expect(mapping.sortedUnique).toEqual([-100, 0, 7, 50])
    expect(mapping.compressed).toEqual([0, 1, 3, 0, 2])
  })

  it('handles already sorted and reverse-sorted inputs', () => {
    expect(compress([1, 2, 2, 4, 8])).toEqual([0, 1, 1, 2, 3])
    expect(compress([9, 4, 1, 4])).toEqual([2, 1, 0, 1])
  })

  it('preserves relative ordering of distinct values', () => {
    const mapping = compressWithMapping([100, 10, 50])
    expect(mapping.compressed[0]!).toBeGreaterThan(mapping.compressed[1]!)
    expect(mapping.compressed[2]!).toBeGreaterThan(mapping.compressed[1]!)
    expect(mapping.compressed[0]!).toBeGreaterThan(mapping.compressed[2]!)
  })

  it('supports very large safe integers', () => {
    const big = Number.MAX_SAFE_INTEGER
    const mapping = compressWithMapping([big, 0, big - 1, big])
    expect(mapping.sortedUnique).toEqual([0, big - 1, big])
    expect(mapping.compressed).toEqual([2, 0, 1, 2])
  })

  it('returns empty results for empty arrays', () => {
    const mapping = compressWithMapping([])
    expect(mapping.original).toEqual([])
    expect(mapping.sortedUnique).toEqual([])
    expect(mapping.compressed).toEqual([])
    expect(compress([])).toEqual([])
  })

  it('does not mutate the input array', () => {
    const input = [1000000000, -50, 500, 1000000000, 7]
    const frozen = Object.freeze([...input])
    const before = [...input]
    compress(input)
    compressWithMapping(frozen)
    expect(input).toEqual(before)
  })

  it('documents unsafe integer limitation', () => {
    const unsafe = Number.MAX_SAFE_INTEGER + 2
    expect(Number.isSafeInteger(unsafe)).toBe(false)
    expect(assertSafeIntegers([unsafe]).ok).toBe(false)
    expect(assertSafeIntegers([1, 2, 3]).ok).toBe(true)
  })
})

describe('getCompressedIndex / restoreValue', () => {
  const mapping = compressWithMapping(COORDINATE_COMPRESSION_DEFAULT)

  it('looks up exact values and returns null for unknowns', () => {
    expect(getCompressedIndex(mapping, 1000000000)).toBe(3)
    expect(getCompressedIndex(mapping, -50)).toBe(0)
    expect(getCompressedIndex(mapping, 999)).toBeNull()
  })

  it('restores original values and rejects out-of-range indices', () => {
    expect(restoreValue(mapping, 0)).toBe(-50)
    expect(restoreValue(mapping, 3)).toBe(1000000000)
    expect(restoreValue(mapping, -1)).toBeNull()
    expect(restoreValue(mapping, 4)).toBeNull()
    expect(restoreValue(mapping, 1.5)).toBeNull()
  })

  it('round-trips every unique value', () => {
    for (const value of mapping.sortedUnique) {
      const index = getCompressedIndex(mapping, value)
      expect(index).not.toBeNull()
      expect(restoreValue(mapping, index!)).toBe(value)
    }
  })
})

describe('lowerBound / upperBound', () => {
  const sorted = [-50, 7, 500, 1000000000]

  it('finds lower and upper bounds for interior targets', () => {
    expect(lowerBound(sorted, 7)).toBe(1)
    expect(upperBound(sorted, 7)).toBe(2)
    expect(lowerBound(sorted, 8)).toBe(2)
    expect(upperBound(sorted, 8)).toBe(2)
  })

  it('handles targets before the first and after the last element', () => {
    expect(lowerBound(sorted, -100)).toBe(0)
    expect(upperBound(sorted, -100)).toBe(0)
    expect(lowerBound(sorted, 1000000001)).toBe(4)
    expect(upperBound(sorted, 1000000000)).toBe(4)
  })

  it('handles empty arrays', () => {
    expect(lowerBound([], 1)).toBe(0)
    expect(upperBound([], 1)).toBe(0)
  })

  it('supports binary-search exact lookup', () => {
    expect(getCompressedIndexBinarySearch(sorted, 500)).toBe(2)
    expect(getCompressedIndexBinarySearch(sorted, 501)).toBeNull()
  })
})

describe('CoordinateCompression class', () => {
  it('exposes compress, lookup, and restore helpers', () => {
    const cc = new CoordinateCompression()
    expect(cc.compress(COORDINATE_COMPRESSION_DEFAULT)).toEqual([
      ...COORDINATE_COMPRESSION_DEFAULT_RESULT,
    ])
    expect(cc.getCompressedIndex(7)).toBe(1)
    expect(cc.restoreValue(2)).toBe(500)
    expect(cc.getCompressedIndex(12345)).toBeNull()
  })
})

describe('buildCoordinateCompressionSteps', () => {
  it('explains every transformation for the lesson example', () => {
    const steps = buildCoordinateCompressionSteps({
      operation: 'compress',
      values: [...COORDINATE_COMPRESSION_DEFAULT],
    })
    expect(steps.length).toBeGreaterThan(10)
    expect(steps[0]?.meta?.phase).toBe('initialize')
    expect(steps.some((step) => step.meta?.phase === 'dedupe')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'map-value')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'reverse-map')).toBe(true)
    const last = steps[steps.length - 1]!
    expect(last.meta?.phase).toBe('complete')
    expect(parseNumberList(String(last.meta?.compressedJson))).toEqual([
      ...COORDINATE_COMPRESSION_DEFAULT_RESULT,
    ])
  })

  it('builds lower-bound and restore sequences', () => {
    const lower = buildCoordinateCompressionSteps({
      operation: 'lower-bound',
      values: [...COORDINATE_COMPRESSION_DEFAULT],
      target: 8,
    })
    expect(lower.some((step) => step.meta?.boundResult === 2)).toBe(true)

    const restore = buildCoordinateCompressionSteps({
      operation: 'restore',
      values: [...COORDINATE_COMPRESSION_DEFAULT],
      index: 3,
    })
    expect(restore.some((step) => step.meta?.reverseValue === 1000000000)).toBe(
      true,
    )
  })

  it('handles clear and empty inputs', () => {
    expect(
      buildCoordinateCompressionSteps({ operation: 'clear' })[0]?.meta?.phase,
    ).toBe('complete')
    expect(
      buildCoordinateCompressionSteps({ operation: 'compress', values: [] })[0]
        ?.title,
    ).toMatch(/empty/i)
  })

  it('round-trips mapping pair serialization', () => {
    const pairs = parseMappingPairs(
      JSON.stringify([
        [-50, 0],
        [7, 1],
      ]),
    )
    expect(pairs).toEqual([
      { value: -50, index: 0 },
      { value: 7, index: 1 },
    ])
  })
})
