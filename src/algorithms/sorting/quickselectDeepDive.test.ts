import { describe, expect, it } from 'vitest'
import { mergeSort } from './mergeSort'
import { kthBySorting } from './orderStatistics'
import {
  DEFAULT_RANDOM_SEED,
  QUICKSELECT_DEFAULT,
  QUICKSELECT_DUPLICATE_HEAVY,
  QUICKSELECT_DUPLICATES,
  QUICKSELECT_EQUALS,
  QUICKSELECT_NEGATIVES,
  QUICKSELECT_REVERSED,
  QUICKSELECT_SORTED,
  QuickselectError,
  comparePartitionSchemes,
  createSeededRng,
  hoareInvariantHolds,
  hoarePartition,
  kthByScheme,
  kthBySchemeWithStats,
  kthLargestByScheme,
  kthSmallestByScheme,
  lomutoInvariantHolds,
  lomutoMatchesOrderStatistics,
  lomutoPartition,
  quickSelectIndex,
  threeWayInvariantHolds,
  threeWayPartition,
  type PartitionScheme,
  type PivotStrategy,
} from './quickselectDeepDive'
import {
  buildQuickselectDeepDiveSteps,
  expectedDeepDiveAnswer,
} from './quickselectDeepDiveSteps'

const SAMPLE = [...QUICKSELECT_DEFAULT]
const SCHEMES: PartitionScheme[] = ['lomuto', 'hoare', 'three-way']
const STRATEGIES: PivotStrategy[] = ['last', 'first', 'random']

function randomArray(size: number, seed: number): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => (next() % 21) - 10)
}

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(QuickselectError)
}

function sortedCopy(values: readonly number[]): number[] {
  return mergeSort(values)
}

describe('validation', () => {
  it('rejects empty input, invalid k, and invalid target indices', () => {
    expectInvalid(() => kthByScheme([], 1))
    expectInvalid(() => kthByScheme(SAMPLE, 0))
    expectInvalid(() => kthByScheme(SAMPLE, 7))
    expectInvalid(() => quickSelectIndex([], 0))
    expectInvalid(() => quickSelectIndex(SAMPLE, -1))
    expectInvalid(() => quickSelectIndex(SAMPLE, SAMPLE.length))
    expectInvalid(() => quickSelectIndex([1.5, 2], 0))
  })
})

describe('lomutoPartition', () => {
  it('places the pivot so left values are ≤ pivot and right values are > pivot', () => {
    const working = [...SAMPLE]
    const pivotIndex = lomutoPartition(working, 0, working.length - 1)
    expect(pivotIndex).toBe(4)
    expect(working).toEqual([7, 10, 4, 3, 15, 20])
    expect(lomutoInvariantHolds(working, 0, working.length - 1, pivotIndex)).toBe(
      true,
    )
  })

  it('matches the Order Statistics Lomuto implementation', () => {
    expect(lomutoMatchesOrderStatistics(SAMPLE, 0, SAMPLE.length - 1)).toBe(true)
    expect(
      lomutoMatchesOrderStatistics(QUICKSELECT_DUPLICATE_HEAVY, 0, 7),
    ).toBe(true)
  })

  it('handles singleton, two-element, equals, and negatives', () => {
    const single = [9]
    expect(lomutoPartition(single, 0, 0)).toBe(0)

    const pair = [2, 1]
    const pairIndex = lomutoPartition(pair, 0, 1)
    expect(lomutoInvariantHolds(pair, 0, 1, pairIndex)).toBe(true)

    const equals = [...QUICKSELECT_EQUALS]
    const equalsIndex = lomutoPartition(equals, 0, 3)
    expect(equalsIndex).toBe(3)

    const negatives = [...QUICKSELECT_NEGATIVES]
    const negIndex = lomutoPartition(negatives, 0, negatives.length - 1)
    expect(
      lomutoInvariantHolds(negatives, 0, negatives.length - 1, negIndex),
    ).toBe(true)
  })
})

describe('hoarePartition', () => {
  it('returns a boundary rather than assuming the pivot final index', () => {
    const working = [...SAMPLE]
    const pivot = working[0]!
    const boundary = hoarePartition(working, 0, working.length - 1)
    expect(hoareInvariantHolds(working, 0, working.length - 1, boundary, pivot)).toBe(
      true,
    )
    expect(boundary).toBeGreaterThanOrEqual(0)
    expect(boundary).toBeLessThan(working.length - 1)
    const placedPivot = working.indexOf(7)
    expect(placedPivot).not.toBeUndefined()
  })

  it('terminates on duplicates, equals, sorted, and reverse-sorted input', () => {
    const cases = [
      [...QUICKSELECT_DUPLICATES],
      [...QUICKSELECT_EQUALS],
      [...QUICKSELECT_SORTED],
      [...QUICKSELECT_REVERSED],
      [...QUICKSELECT_DUPLICATE_HEAVY],
      [2, 1],
      [1, 2],
      [5, 5],
    ]
    for (const values of cases) {
      const working = [...values]
      const pivot = working[0]!
      const boundary = hoarePartition(working, 0, working.length - 1)
      expect(
        hoareInvariantHolds(working, 0, working.length - 1, boundary, pivot),
      ).toBe(true)
      if (working.length > 1) {
        expect(boundary).toBeLessThan(working.length - 1)
      }
    }
  })
})

describe('threeWayPartition', () => {
  it('builds less, equal, and greater regions', () => {
    const working = [...QUICKSELECT_DUPLICATE_HEAVY]
    const pivot = 5
    const bounds = threeWayPartition(working, 0, working.length - 1, pivot)
    expect(threeWayInvariantHolds(working, 0, working.length - 1, bounds)).toBe(
      true,
    )
    expect(working.slice(bounds.lt, bounds.gt + 1).every((value) => value === 5)).toBe(
      true,
    )
    expect(bounds.gt - bounds.lt + 1).toBe(5)
  })

  it('treats an all-equal range as one equal region', () => {
    const working = [...QUICKSELECT_EQUALS]
    const bounds = threeWayPartition(working, 0, 3, 4)
    expect(bounds).toEqual({ lt: 0, gt: 3, pivot: 4 })
    expect(threeWayInvariantHolds(working, 0, 3, bounds)).toBe(true)
  })
})

describe('Quickselect results', () => {
  it('solves the lesson example for every scheme', () => {
    for (const scheme of SCHEMES) {
      expect(
        kthByScheme(SAMPLE, 3, 'smallest', { scheme, pivotStrategy: 'last' }),
      ).toBe(7)
      expect(
        kthByScheme(SAMPLE, 3, 'largest', { scheme, pivotStrategy: 'last' }),
      ).toBe(10)
    }
  })

  it('handles first, last, singleton, two-element, and extreme ranks', () => {
    for (const scheme of SCHEMES) {
      expect(kthByScheme([42], 1, 'smallest', { scheme })).toBe(42)
      expect(kthByScheme([2, 1], 1, 'smallest', { scheme })).toBe(1)
      expect(kthByScheme([2, 1], 2, 'smallest', { scheme })).toBe(2)
      expect(kthByScheme(SAMPLE, 1, 'smallest', { scheme })).toBe(3)
      expect(kthByScheme(SAMPLE, SAMPLE.length, 'smallest', { scheme })).toBe(20)
      expect(kthByScheme(SAMPLE, 1, 'largest', { scheme })).toBe(20)
    }
  })

  it('handles sorted, reverse-sorted, negatives, duplicates, and equals', () => {
    const inputs = [
      QUICKSELECT_SORTED,
      QUICKSELECT_REVERSED,
      QUICKSELECT_NEGATIVES,
      QUICKSELECT_DUPLICATES,
      QUICKSELECT_EQUALS,
      QUICKSELECT_DUPLICATE_HEAVY,
    ]
    for (const scheme of SCHEMES) {
      for (const strategy of STRATEGIES) {
        const rng = () => 0.37
        for (const input of inputs) {
          const sorted = sortedCopy(input)
          for (let k = 1; k <= input.length; k += 1) {
            expect(
              kthByScheme(input, k, 'smallest', {
                scheme,
                pivotStrategy: strategy,
                rng,
              }),
            ).toBe(sorted[k - 1])
            expect(
              kthByScheme(input, k, 'largest', {
                scheme,
                pivotStrategy: strategy,
                rng,
              }),
            ).toBe(sorted[input.length - k])
          }
        }
      }
    }
  })

  it('selects large safe integers', () => {
    const values = [
      Number.MAX_SAFE_INTEGER,
      Number.MIN_SAFE_INTEGER,
      0,
      42,
    ]
    for (const scheme of SCHEMES) {
      expect(kthSmallestByScheme(values, 1, { scheme })).toBe(
        Number.MIN_SAFE_INTEGER,
      )
      expect(kthLargestByScheme(values, 1, { scheme })).toBe(
        Number.MAX_SAFE_INTEGER,
      )
    }
  })

  it('does not mutate the original input', () => {
    for (const scheme of SCHEMES) {
      const input = [9, 1, 8, 2]
      const copy = [...input]
      kthByScheme(input, 2, 'smallest', { scheme, pivotStrategy: 'last' })
      expect(input).toEqual(copy)
    }
  })

  it('matches sorting-based selection on randomized small arrays', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const size = 1 + (seed % 8)
      const values = randomArray(size, seed * 19)
      for (const scheme of SCHEMES) {
        for (let k = 1; k <= size; k += 1) {
          const expected = kthBySorting(values, k, 'smallest')
          expect(
            kthByScheme(values, k, 'smallest', {
              scheme,
              pivotStrategy: 'last',
            }),
          ).toBe(expected)
          expect(
            kthByScheme(values, k, 'smallest', {
              scheme,
              pivotStrategy: 'random',
              rng: createSeededRng(seed * 13 + k),
            }),
          ).toBe(expected)
        }
      }
    }
  })

  it('keeps randomized selection deterministic with an injected source', () => {
    const first = kthByScheme(SAMPLE, 3, 'smallest', {
      scheme: 'lomuto',
      pivotStrategy: 'random',
      rng: createSeededRng(DEFAULT_RANDOM_SEED),
    })
    const second = kthByScheme(SAMPLE, 3, 'smallest', {
      scheme: 'lomuto',
      pivotStrategy: 'random',
      rng: createSeededRng(DEFAULT_RANDOM_SEED),
    })
    expect(first).toBe(7)
    expect(second).toBe(7)
  })

  it('derives partition and comparison counters from executed operations', () => {
    const lomuto = kthBySchemeWithStats(SAMPLE, 3, 'smallest', {
      scheme: 'lomuto',
      pivotStrategy: 'last',
    })
    const threeWay = kthBySchemeWithStats(QUICKSELECT_EQUALS, 2, 'smallest', {
      scheme: 'three-way',
      pivotStrategy: 'last',
    })
    expect(lomuto.value).toBe(7)
    expect(lomuto.partitions).toBeGreaterThan(0)
    expect(lomuto.comparisons).toBeGreaterThan(0)
    expect(threeWay.value).toBe(4)
    expect(threeWay.partitions).toBe(1)

    const comparison = comparePartitionSchemes(SAMPLE, 3, 'smallest')
    expect(comparison.agree).toBe(true)
    expect(comparison.lomuto.value).toBe(7)
    expect(comparison.hoare.comparisons).toBeGreaterThan(0)
  })
})

describe('visualization steps', () => {
  it('records a completed answer for every scheme', () => {
    for (const scheme of SCHEMES) {
      const steps = buildQuickselectDeepDiveSteps({
        values: SAMPLE,
        k: 3,
        kind: 'smallest',
        scheme,
        pivotStrategy: scheme === 'hoare' ? 'first' : 'last',
      })
      expect(steps.length).toBeGreaterThan(3)
      const last = steps[steps.length - 1]
      expect(last?.meta?.answer).toBe(7)
      expect(last?.meta?.targetIndex).toBe(2)
      expect(last?.meta?.comparisons).toBeGreaterThan(0)
    }
  })

  it('matches sorting on visualization answers', () => {
    const options = {
      values: [...QUICKSELECT_DUPLICATE_HEAVY],
      k: 4,
      kind: 'smallest' as const,
      scheme: 'three-way' as const,
    }
    const steps = buildQuickselectDeepDiveSteps(options)
    expect(steps[steps.length - 1]?.meta?.answer).toBe(
      expectedDeepDiveAnswer(options),
    )
  })

  it('keeps visualization answers aligned with each executed scheme', () => {
    for (const scheme of SCHEMES) {
      const options = {
        values: SAMPLE,
        k: 3,
        kind: 'smallest' as const,
        scheme,
        pivotStrategy: 'random' as const,
        seed: 7,
      }
      const steps = buildQuickselectDeepDiveSteps(options)
      expect(steps[steps.length - 1]?.meta?.answer).toBe(
        kthByScheme(SAMPLE, 3, 'smallest', {
          scheme,
          pivotStrategy: 'random',
          rng: createSeededRng(7),
        }),
      )
    }
  })

  it('returns an invalid visualization step for bad k', () => {
    const steps = buildQuickselectDeepDiveSteps({
      values: SAMPLE,
      k: 0,
      kind: 'smallest',
      scheme: 'lomuto',
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })
})
