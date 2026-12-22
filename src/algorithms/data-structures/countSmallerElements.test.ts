import { describe, expect, it } from 'vitest'
import { mergeSort } from '../sorting/mergeSort'
import {
  assertSafeIntegers,
  compareCountSmaller,
  countSmallerBruteForce,
  countSmallerByApproach,
  countSmallerFenwick,
  countSmallerFenwickExplicit,
  countSmallerMergeSort,
  countSmallerMergeSortSorted,
  COUNT_SMALLER_DEFAULT,
  COUNT_SMALLER_EQUALS,
  COUNT_SMALLER_MIXED,
  COUNT_SMALLER_NEGATIVES,
  COUNT_SMALLER_REVERSED,
  COUNT_SMALLER_SORTED,
  COUNT_SMALLER_WITH_ZERO,
} from './countSmallerElements'
import { buildCountSmallerSteps } from './countSmallerElementsSteps'

const SAMPLE = COUNT_SMALLER_DEFAULT
const SAMPLE_RESULT = [2, 1, 1, 0]

function randomArray(size: number, seed: number): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => (next() % 21) - 10)
}

describe('countSmallerBruteForce', () => {
  it('handles empty and single-element arrays', () => {
    expect(countSmallerBruteForce([])).toEqual([])
    expect(countSmallerBruteForce([42])).toEqual([0])
  })

  it('solves the lesson example and classic cases', () => {
    expect(countSmallerBruteForce(SAMPLE)).toEqual(SAMPLE_RESULT)
    expect(countSmallerBruteForce(COUNT_SMALLER_SORTED)).toEqual([0, 0, 0])
    expect(countSmallerBruteForce(COUNT_SMALLER_REVERSED)).toEqual([2, 1, 0])
    expect(countSmallerBruteForce(COUNT_SMALLER_EQUALS)).toEqual([0, 0, 0])
    expect(countSmallerBruteForce(COUNT_SMALLER_NEGATIVES)).toEqual([1, 0, 0])
  })

  it('does not count equal values', () => {
    expect(countSmallerBruteForce([2, 2, 2])).toEqual([0, 0, 0])
    expect(countSmallerBruteForce([3, 1, 3, 2, 1])).toEqual([3, 0, 2, 1, 0])
  })

  it('handles negatives, zero, and mixed signs', () => {
    expect(countSmallerBruteForce(COUNT_SMALLER_WITH_ZERO)).toEqual(
      countSmallerMergeSort(COUNT_SMALLER_WITH_ZERO),
    )
    expect(countSmallerBruteForce([-5, -1, -3])).toEqual([0, 1, 0])
    expect(countSmallerBruteForce([0, -1, 0])).toEqual([1, 0, 0])
  })

  it('maps counts back to original indices', () => {
    expect(countSmallerBruteForce([5, 2, 6, 1])[0]).toBe(2)
    expect(countSmallerBruteForce([5, 2, 6, 1])[2]).toBe(1)
    expect(countSmallerBruteForce(COUNT_SMALLER_MIXED)).toEqual([3, 1, 2, 0, 0])
  })

  it('does not mutate the input', () => {
    const input = [4, 3, 2, 1]
    const copy = [...input]
    countSmallerBruteForce(input)
    expect(input).toEqual(copy)
  })
})

describe('countSmallerMergeSort', () => {
  it('returns the lesson result and preserves original-index mapping', () => {
    expect(countSmallerMergeSort(SAMPLE)).toEqual(SAMPLE_RESULT)
    expect(countSmallerMergeSortSorted(SAMPLE)).toEqual(mergeSort(SAMPLE))
  })

  it('matches brute force on classic cases', () => {
    expect(countSmallerMergeSort(COUNT_SMALLER_REVERSED)).toEqual([2, 1, 0])
    expect(countSmallerMergeSort(COUNT_SMALLER_SORTED)).toEqual([0, 0, 0])
    expect(countSmallerMergeSort([])).toEqual([])
    expect(countSmallerMergeSort([7])).toEqual([0])
  })

  it('is stable with duplicates (equals are not counted as smaller)', () => {
    expect(countSmallerMergeSort(COUNT_SMALLER_EQUALS)).toEqual([0, 0, 0])
    expect(countSmallerMergeSort([3, 1, 3, 2, 1])).toEqual(
      countSmallerBruteForce([3, 1, 3, 2, 1]),
    )
    expect(countSmallerMergeSortSorted([4, 2, 4, 1, 2])).toEqual(
      mergeSort([4, 2, 4, 1, 2]),
    )
  })

  it('does not mutate the input', () => {
    const input = [5, 1, 4, 2]
    const copy = [...input]
    const result = countSmallerMergeSort(input)
    expect(input).toEqual(copy)
    expect(result).not.toBe(input)
  })
})

describe('countSmallerFenwick', () => {
  it('matches the explicit Fenwick walk', () => {
    expect(countSmallerFenwick(SAMPLE)).toEqual(SAMPLE_RESULT)
    expect(countSmallerFenwickExplicit(SAMPLE)).toEqual(SAMPLE_RESULT)
  })

  it('handles duplicates with strictly-smaller queries', () => {
    expect(countSmallerFenwick([2, 2, 2])).toEqual([0, 0, 0])
    expect(countSmallerFenwick([3, 1, 3, 2, 1])).toEqual(
      countSmallerBruteForce([3, 1, 3, 2, 1]),
    )
  })

  it('handles negatives, zero, and large safe integers', () => {
    expect(countSmallerFenwick(COUNT_SMALLER_NEGATIVES)).toEqual([1, 0, 0])
    expect(countSmallerFenwick(COUNT_SMALLER_WITH_ZERO)).toEqual(
      countSmallerBruteForce(COUNT_SMALLER_WITH_ZERO),
    )
    const large = [1_000_000_000, -50, 500, 1_000_000_000, 7]
    expect(assertSafeIntegers(large).ok).toBe(true)
    expect(countSmallerFenwick(large)).toEqual(countSmallerBruteForce(large))
  })

  it('does not mutate the input', () => {
    const input = [9, 4, 1, 4]
    const copy = [...input]
    countSmallerFenwick(input)
    countSmallerFenwickExplicit(input)
    expect(input).toEqual(copy)
  })
})

describe('consistency across approaches', () => {
  it('agrees on lesson fixtures', () => {
    for (const values of [
      SAMPLE,
      COUNT_SMALLER_REVERSED,
      COUNT_SMALLER_SORTED,
      COUNT_SMALLER_EQUALS,
      COUNT_SMALLER_NEGATIVES,
      COUNT_SMALLER_WITH_ZERO,
      COUNT_SMALLER_MIXED,
      [3, 1, 2],
      [],
      [0],
    ]) {
      const comparison = compareCountSmaller(values)
      expect(comparison.agree).toBe(true)
      expect(countSmallerByApproach(values, 'brute-force')).toEqual(
        comparison.bruteForce,
      )
      expect(countSmallerByApproach(values, 'merge-sort')).toEqual(
        comparison.mergeSort,
      )
      expect(countSmallerByApproach(values, 'fenwick')).toEqual(
        comparison.fenwick,
      )
    }
  })

  it('matches brute force on randomized small arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const values = randomArray(8, seed * 97)
      const expected = countSmallerBruteForce(values)
      expect(countSmallerMergeSort(values)).toEqual(expected)
      expect(countSmallerFenwick(values)).toEqual(expected)
      expect(countSmallerFenwickExplicit(values)).toEqual(expected)
    }
  })

  it('handles reverse-sorted arrays and all-equal arrays', () => {
    const many = [8, 7, 6, 5, 4, 3, 2, 1]
    expect(countSmallerBruteForce(many)).toEqual([7, 6, 5, 4, 3, 2, 1, 0])
    expect(compareCountSmaller(many).agree).toBe(true)

    const none = [1, 1, 2, 2, 3, 3]
    expect(countSmallerBruteForce(none)).toEqual([0, 0, 0, 0, 0, 0])
    expect(compareCountSmaller(none).agree).toBe(true)
  })
})

describe('buildCountSmallerSteps', () => {
  it('ends with matching results for each approach', () => {
    for (const approach of ['brute-force', 'merge-sort', 'fenwick'] as const) {
      const steps = buildCountSmallerSteps({ approach, values: SAMPLE })
      expect(steps.length).toBeGreaterThan(2)
      const last = steps[steps.length - 1]!
      expect(last.meta?.resultJson).toBe(JSON.stringify(SAMPLE_RESULT))
      expect(last.meta?.phase).toBe('complete')
    }
  })

  it('shows brute-force right-side comparisons', () => {
    const steps = buildCountSmallerSteps({
      approach: 'brute-force',
      values: SAMPLE,
    })
    expect(steps.some((step) => step.meta?.phase === 'compare-right')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'smaller-found')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'store-count')).toBe(true)
  })

  it('preserves original indices in the Merge Sort visualization', () => {
    const steps = buildCountSmallerSteps({
      approach: 'merge-sort',
      values: SAMPLE,
    })
    expect(steps.some((step) => step.meta?.phase === 'divide')).toBe(true)
    expect(
      steps.some(
        (step) =>
          typeof step.meta?.indexedJson === 'string' &&
          step.meta.indexedJson.includes('"index"'),
      ),
    ).toBe(true)
    const takeLeft = steps.find(
      (step) =>
        step.meta?.phase === 'merge-take' &&
        typeof step.meta.contribution === 'number' &&
        step.meta.contribution > 0,
    )
    expect(takeLeft).toBeDefined()
    const last = steps[steps.length - 1]!
    expect(last.meta?.originalJson).toBe(JSON.stringify(SAMPLE))
    expect(SAMPLE).toEqual([5, 2, 6, 1])
  })

  it('shows Fenwick compression, prefix queries, and updates', () => {
    const steps = buildCountSmallerSteps({
      approach: 'fenwick',
      values: SAMPLE,
    })
    expect(steps.some((step) => step.meta?.phase === 'compress')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'fenwick-query')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'fenwick-update')).toBe(
      true,
    )
  })
})
