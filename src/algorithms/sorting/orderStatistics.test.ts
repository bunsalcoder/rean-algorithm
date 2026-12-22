import { describe, expect, it } from 'vitest'
import { mergeSort } from './mergeSort'
import {
  compareOrderApproaches,
  kthByBoundedHeap,
  kthByFrequency,
  kthByFrequencyArray,
  kthByFrequencyMap,
  kthByHeapExtract,
  kthByQuickselect,
  kthBySorting,
  kthLargest,
  kthSmallest,
  lomutoPartition,
  ORDER_STATISTICS_DEFAULT,
  ORDER_STATISTICS_DUPLICATES,
  ORDER_STATISTICS_EQUALS,
  ORDER_STATISTICS_NEGATIVES,
  ORDER_STATISTICS_REVERSED,
  ORDER_STATISTICS_SORTED,
  OrderStatisticsError,
  targetIndex,
} from './orderStatistics'
import {
  buildOrderStatisticsSteps,
  previewLomutoPartition,
} from './orderStatisticsSteps'

const SAMPLE = [...ORDER_STATISTICS_DEFAULT]

function randomArray(size: number, seed: number): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => (next() % 21) - 10)
}

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(OrderStatisticsError)
}

describe('targetIndex and validation', () => {
  it('maps 1-based ranks to 0-based sorted indices', () => {
    expect(targetIndex(6, 1, 'smallest')).toBe(0)
    expect(targetIndex(6, 3, 'smallest')).toBe(2)
    expect(targetIndex(6, 6, 'smallest')).toBe(5)
    expect(targetIndex(6, 1, 'largest')).toBe(5)
    expect(targetIndex(6, 2, 'largest')).toBe(4)
    expect(targetIndex(6, 3, 'largest')).toBe(3)
  })

  it('rejects empty input, k = 0, and k greater than n', () => {
    expectInvalid(() => kthBySorting([], 1))
    expectInvalid(() => kthBySorting(SAMPLE, 0))
    expectInvalid(() => kthBySorting(SAMPLE, 7))
    expectInvalid(() => kthByQuickselect(SAMPLE, 0))
    expectInvalid(() => kthByHeapExtract(SAMPLE, 99))
    expectInvalid(() => kthByBoundedHeap(SAMPLE, -1))
    expectInvalid(() => kthByFrequency(SAMPLE, 0))
  })
})

describe('kthBySorting', () => {
  it('solves the lesson example for kth smallest and kth largest', () => {
    expect(kthBySorting(SAMPLE, 1, 'smallest')).toBe(3)
    expect(kthBySorting(SAMPLE, 3, 'smallest')).toBe(7)
    expect(kthBySorting(SAMPLE, 4, 'smallest')).toBe(10)
    expect(kthBySorting(SAMPLE, 2, 'largest')).toBe(15)
    expect(kthBySorting(SAMPLE, 1, 'largest')).toBe(20)
    expect(kthBySorting(SAMPLE, 3, 'largest')).toBe(10)
  })

  it('handles k = 1, k = n, duplicates, negatives, equals, and order', () => {
    expect(kthBySorting([42], 1, 'smallest')).toBe(42)
    expect(kthBySorting(SAMPLE, 1, 'smallest')).toBe(3)
    expect(kthBySorting(SAMPLE, SAMPLE.length, 'smallest')).toBe(20)
    expect(kthBySorting(ORDER_STATISTICS_DUPLICATES, 2, 'smallest')).toBe(2)
    expect(kthBySorting(ORDER_STATISTICS_DUPLICATES, 3, 'smallest')).toBe(5)
    expect(kthBySorting(ORDER_STATISTICS_NEGATIVES, 2, 'smallest')).toBe(-3)
    expect(kthBySorting(ORDER_STATISTICS_EQUALS, 3, 'smallest')).toBe(4)
    expect(kthBySorting(ORDER_STATISTICS_SORTED, 4, 'smallest')).toBe(4)
    expect(kthBySorting(ORDER_STATISTICS_REVERSED, 2, 'largest')).toBe(5)
  })

  it('does not mutate the original input', () => {
    const input = [7, 10, 4, 3, 20, 15]
    const copy = [...input]
    kthBySorting(input, 3, 'smallest')
    expect(input).toEqual(copy)
  })
})

describe('lomutoPartition and Quickselect', () => {
  it('places the pivot so left values are ≤ pivot and right values are > pivot', () => {
    const working = [7, 10, 4, 3, 20, 15]
    const pivotIndex = lomutoPartition(working, 0, working.length - 1)
    const pivot = working[pivotIndex]!
    expect(pivot).toBe(15)
    expect(pivotIndex).toBe(4)
    for (let i = 0; i < pivotIndex; i += 1) {
      expect(working[i]!).toBeLessThanOrEqual(pivot)
    }
    for (let i = pivotIndex + 1; i < working.length; i += 1) {
      expect(working[i]!).toBeGreaterThan(pivot)
    }
  })

  it('keeps visualization partitions consistent with Lomuto', () => {
    const preview = previewLomutoPartition(SAMPLE, 0, SAMPLE.length - 1)
    const working = [...SAMPLE]
    const pivotIndex = lomutoPartition(working, 0, working.length - 1)
    expect(preview.pivotIndex).toBe(pivotIndex)
    expect(preview.array).toEqual(working)
  })

  it('matches sorting for last-element and randomized pivots', () => {
    expect(
      kthByQuickselect(SAMPLE, 3, 'smallest', { pivotStrategy: 'last' }),
    ).toBe(7)
    expect(
      kthByQuickselect(SAMPLE, 3, 'largest', { pivotStrategy: 'last' }),
    ).toBe(10)
    expect(
      kthByQuickselect(SAMPLE, 3, 'smallest', {
        pivotStrategy: 'random',
        rng: () => 0.42,
      }),
    ).toBe(7)
  })

  it('handles duplicates without requiring a full sort of the answer path', () => {
    expect(kthSmallest(ORDER_STATISTICS_DUPLICATES, 2)).toBe(2)
    expect(kthSmallest(ORDER_STATISTICS_DUPLICATES, 3)).toBe(5)
    expect(kthLargest([5, 5, 5, 1], 2)).toBe(5)
  })

  it('does not mutate the original input', () => {
    const input = [9, 1, 8, 2]
    const copy = [...input]
    kthByQuickselect(input, 2, 'smallest', { pivotStrategy: 'last' })
    expect(input).toEqual(copy)
  })
})

describe('heap approaches', () => {
  it('extracts k times from a min-heap or max-heap', () => {
    expect(kthByHeapExtract(SAMPLE, 3, 'smallest')).toBe(7)
    expect(kthByHeapExtract(SAMPLE, 3, 'largest')).toBe(10)
    expect(kthByHeapExtract(SAMPLE, 1, 'smallest')).toBe(3)
    expect(kthByHeapExtract(SAMPLE, SAMPLE.length, 'largest')).toBe(3)
  })

  it('uses a bounded heap of size k', () => {
    expect(kthByBoundedHeap(SAMPLE, 3, 'smallest')).toBe(7)
    expect(kthByBoundedHeap(SAMPLE, 3, 'largest')).toBe(10)
    expect(kthByBoundedHeap(ORDER_STATISTICS_DUPLICATES, 2, 'smallest')).toBe(2)
  })

  it('does not mutate the original input', () => {
    const input = [4, 1, 7, 3]
    const copy = [...input]
    kthByHeapExtract(input, 2, 'smallest')
    kthByBoundedHeap(input, 2, 'largest')
    expect(input).toEqual(copy)
  })
})

describe('frequency approaches', () => {
  it('selects by cumulative frequency, including negatives', () => {
    expect(kthByFrequencyMap(SAMPLE, 3, 'smallest')).toBe(7)
    expect(kthByFrequencyArray(SAMPLE, 3, 'largest')).toBe(10)
    expect(kthByFrequency(ORDER_STATISTICS_NEGATIVES, 1, 'smallest')).toBe(-5)
    expect(kthByFrequency(ORDER_STATISTICS_DUPLICATES, 2, 'smallest')).toBe(2)
  })

  it('does not mutate the original input', () => {
    const input = [-2, 4, -2, 0]
    const copy = [...input]
    kthByFrequency(input, 2, 'smallest')
    expect(input).toEqual(copy)
  })
})

describe('agreement, consistency, and visualization', () => {
  it('keeps kth smallest and kth largest consistent with a full sort', () => {
    const sorted = mergeSort(SAMPLE)
    for (let k = 1; k <= SAMPLE.length; k += 1) {
      expect(kthSmallest(SAMPLE, k)).toBe(sorted[k - 1])
      expect(kthLargest(SAMPLE, k)).toBe(sorted[SAMPLE.length - k])
    }
  })

  it('makes every supported approach agree on the lesson example', () => {
    const smallest = compareOrderApproaches(SAMPLE, 3, 'smallest')
    const largest = compareOrderApproaches(SAMPLE, 3, 'largest')
    expect(smallest).toMatchObject({
      sorting: 7,
      quickselect: 7,
      heapExtract: 7,
      heapBounded: 7,
      frequency: 7,
      agree: true,
    })
    expect(largest.agree).toBe(true)
    expect(largest.sorting).toBe(10)
  })

  it('compares Quickselect and heap results against sorting on random arrays', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const size = 1 + (seed % 8)
      const values = randomArray(size, seed * 17)
      for (let k = 1; k <= size; k += 1) {
        const sorted = mergeSort(values)
        const smallest = sorted[k - 1]!
        const largest = sorted[size - k]!
        expect(kthByQuickselect(values, k, 'smallest', { pivotStrategy: 'last' })).toBe(
          smallest,
        )
        expect(
          kthByQuickselect(values, k, 'smallest', {
            pivotStrategy: 'random',
            rng: () => ((seed * 13 + k) % 100) / 100,
          }),
        ).toBe(smallest)
        expect(kthByHeapExtract(values, k, 'smallest')).toBe(smallest)
        expect(kthByBoundedHeap(values, k, 'largest')).toBe(largest)
        expect(kthByFrequency(values, k, 'largest')).toBe(largest)
        expect(compareOrderApproaches(values, k, 'smallest').agree).toBe(true)
      }
    }
  })

  it('records a completed Quickselect answer in the visualization steps', () => {
    const steps = buildOrderStatisticsSteps({
      approach: 'quickselect',
      values: SAMPLE,
      k: 3,
      kind: 'smallest',
    })
    expect(steps.length).toBeGreaterThan(3)
    expect(steps[0]?.array).toEqual(SAMPLE)
    const last = steps[steps.length - 1]
    expect(last?.meta?.answer).toBe(7)
    expect(last?.meta?.targetIndex).toBe(2)
  })

  it('returns an invalid visualization step for bad k', () => {
    const steps = buildOrderStatisticsSteps({
      approach: 'sorting',
      values: SAMPLE,
      k: 0,
      kind: 'smallest',
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })
})
