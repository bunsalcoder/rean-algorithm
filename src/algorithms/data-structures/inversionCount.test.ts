import { describe, expect, it } from 'vitest'
import { mergeSort } from '../sorting/mergeSort'
import { countInversions as fenwickTreeCountInversions } from './fenwickTree'
import {
  assertSafeIntegers,
  compareInversionCounts,
  countInversionsBruteForce,
  countInversionsByApproach,
  countInversionsFenwick,
  countInversionsFenwickExplicit,
  countInversionsMergeSort,
  INVERSION_COUNT_DEFAULT,
  INVERSION_COUNT_DUPLICATES,
  INVERSION_COUNT_NEGATIVES,
  INVERSION_COUNT_REVERSED,
  INVERSION_COUNT_SORTED,
  INVERSION_COUNT_WITH_ZERO,
} from './inversionCount'
import { buildInversionCountSteps } from './inversionCountSteps'

const SAMPLE = INVERSION_COUNT_DEFAULT

function randomArray(size: number, seed: number): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => (next() % 21) - 10)
}

describe('countInversionsBruteForce', () => {
  it('handles empty and single-element arrays', () => {
    expect(countInversionsBruteForce([])).toBe(0)
    expect(countInversionsBruteForce([42])).toBe(0)
  })

  it('counts the lesson example and edge cases', () => {
    expect(countInversionsBruteForce(SAMPLE)).toBe(3)
    expect(countInversionsBruteForce(INVERSION_COUNT_REVERSED)).toBe(10)
    expect(countInversionsBruteForce(INVERSION_COUNT_SORTED)).toBe(0)
    expect(countInversionsBruteForce([3, 1, 2])).toBe(2)
  })

  it('does not count equal values as inversions', () => {
    expect(countInversionsBruteForce([2, 2, 2])).toBe(0)
    expect(countInversionsBruteForce([3, 1, 3, 2, 1])).toBe(6)
  })

  it('handles negatives, zero, and mixed signs', () => {
    expect(countInversionsBruteForce(INVERSION_COUNT_NEGATIVES)).toBe(
      countInversionsBruteForce([-1, 5, -3, 0, 2]),
    )
    expect(countInversionsBruteForce(INVERSION_COUNT_WITH_ZERO)).toBe(
      countInversionsMergeSort(INVERSION_COUNT_WITH_ZERO).count,
    )
    expect(countInversionsBruteForce([-5, -1, -3])).toBe(1)
  })

  it('does not mutate the input', () => {
    const input = [4, 3, 2, 1]
    const copy = [...input]
    countInversionsBruteForce(input)
    expect(input).toEqual(copy)
  })
})

describe('countInversionsMergeSort', () => {
  it('returns sorted output and correct counts', () => {
    const result = countInversionsMergeSort(SAMPLE)
    expect(result.count).toBe(3)
    expect(result.sorted).toEqual([1, 2, 3, 4, 5])
    expect(result.sorted).toEqual(mergeSort(SAMPLE))
  })

  it('matches brute force on classic cases', () => {
    expect(countInversionsMergeSort(INVERSION_COUNT_REVERSED).count).toBe(10)
    expect(countInversionsMergeSort(INVERSION_COUNT_SORTED).count).toBe(0)
    expect(countInversionsMergeSort([]).count).toBe(0)
    expect(countInversionsMergeSort([7]).sorted).toEqual([7])
  })

  it('is stable with duplicates (equals are not inversions)', () => {
    const result = countInversionsMergeSort(INVERSION_COUNT_DUPLICATES)
    expect(result.count).toBe(countInversionsBruteForce(INVERSION_COUNT_DUPLICATES))
    expect(result.sorted).toEqual(mergeSort(INVERSION_COUNT_DUPLICATES))
  })

  it('does not mutate the input', () => {
    const input = [5, 1, 4, 2]
    const copy = [...input]
    const result = countInversionsMergeSort(input)
    expect(input).toEqual(copy)
    expect(result.sorted).not.toBe(input)
  })
})

describe('countInversionsFenwick', () => {
  it('matches the Fenwick Tree helper and explicit walk', () => {
    expect(countInversionsFenwick(SAMPLE)).toBe(3)
    expect(countInversionsFenwick(SAMPLE)).toBe(fenwickTreeCountInversions(SAMPLE))
    expect(countInversionsFenwickExplicit(SAMPLE)).toBe(3)
  })

  it('handles duplicates with strictly-smaller queries', () => {
    expect(countInversionsFenwick([2, 2, 2])).toBe(0)
    expect(countInversionsFenwick(INVERSION_COUNT_DUPLICATES)).toBe(
      countInversionsBruteForce(INVERSION_COUNT_DUPLICATES),
    )
  })

  it('handles negatives, zero, and large safe integers', () => {
    expect(countInversionsFenwick(INVERSION_COUNT_NEGATIVES)).toBe(
      countInversionsBruteForce(INVERSION_COUNT_NEGATIVES),
    )
    expect(countInversionsFenwick(INVERSION_COUNT_WITH_ZERO)).toBe(
      countInversionsBruteForce(INVERSION_COUNT_WITH_ZERO),
    )
    const large = [1_000_000_000, -50, 500, 1_000_000_000, 7]
    expect(assertSafeIntegers(large).ok).toBe(true)
    expect(countInversionsFenwick(large)).toBe(countInversionsBruteForce(large))
  })

  it('does not mutate the input', () => {
    const input = [9, 4, 1, 4]
    const copy = [...input]
    countInversionsFenwick(input)
    countInversionsFenwickExplicit(input)
    expect(input).toEqual(copy)
  })
})

describe('consistency across approaches', () => {
  it('agrees on lesson fixtures', () => {
    for (const values of [
      SAMPLE,
      INVERSION_COUNT_REVERSED,
      INVERSION_COUNT_SORTED,
      INVERSION_COUNT_DUPLICATES,
      INVERSION_COUNT_NEGATIVES,
      INVERSION_COUNT_WITH_ZERO,
      [3, 1, 2],
      [],
      [0],
    ]) {
      const comparison = compareInversionCounts(values)
      expect(comparison.agree).toBe(true)
      expect(countInversionsByApproach(values, 'brute-force')).toBe(
        comparison.bruteForce,
      )
      expect(countInversionsByApproach(values, 'merge-sort')).toBe(
        comparison.mergeSort,
      )
      expect(countInversionsByApproach(values, 'fenwick')).toBe(
        comparison.fenwick,
      )
    }
  })

  it('matches brute force on randomized small arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const values = randomArray(8, seed * 97)
      const expected = countInversionsBruteForce(values)
      expect(countInversionsMergeSort(values).count).toBe(expected)
      expect(countInversionsFenwick(values)).toBe(expected)
      expect(countInversionsFenwickExplicit(values)).toBe(expected)
    }
  })

  it('handles arrays with many inversions and with none', () => {
    const many = [8, 7, 6, 5, 4, 3, 2, 1]
    expect(countInversionsBruteForce(many)).toBe(28)
    expect(compareInversionCounts(many).agree).toBe(true)

    const none = [1, 1, 2, 2, 3, 3]
    expect(countInversionsBruteForce(none)).toBe(0)
    expect(compareInversionCounts(none).agree).toBe(true)
  })
})

describe('buildInversionCountSteps', () => {
  it('ends with matching counts for each approach', () => {
    for (const approach of ['brute-force', 'merge-sort', 'fenwick'] as const) {
      const steps = buildInversionCountSteps({ approach, values: SAMPLE })
      expect(steps.length).toBeGreaterThan(2)
      const last = steps[steps.length - 1]!
      expect(last.meta?.inversionCount).toBe(3)
      expect(last.meta?.phase).toBe('complete')
    }
  })

  it('explains multi-inversion merge contributions', () => {
    const steps = buildInversionCountSteps({
      approach: 'merge-sort',
      values: [2, 4, 1],
    })
    const takeRight = steps.find(
      (step) =>
        step.meta?.phase === 'merge-take' &&
        typeof step.meta.contribution === 'number' &&
        step.meta.contribution > 1,
    )
    expect(takeRight).toBeDefined()
    expect(takeRight?.explanation).toMatch(/mid/)
  })

  it('shows Fenwick compression and right-to-left processing', () => {
    const steps = buildInversionCountSteps({
      approach: 'fenwick',
      values: SAMPLE,
    })
    expect(steps.some((step) => step.meta?.phase === 'compress')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'fenwick-query')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'fenwick-update')).toBe(true)
  })

  it('preserves original array in merge-sort completion meta', () => {
    const input = [4, 1, 3]
    const steps = buildInversionCountSteps({
      approach: 'merge-sort',
      values: input,
    })
    const last = steps[steps.length - 1]!
    expect(last.meta?.originalJson).toBe(JSON.stringify(input))
    expect(last.array).toEqual([1, 3, 4])
    expect(input).toEqual([4, 1, 3])
  })
})
