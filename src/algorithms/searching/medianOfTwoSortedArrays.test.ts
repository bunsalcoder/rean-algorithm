import { describe, expect, it } from 'vitest'
import {
  compareMedianApproaches,
  findMedianOfTwoSortedArrays,
  isSortedNonDecreasing,
  leftPartitionSize,
  medianByBinarySearchPartition,
  medianByBruteForce,
  medianByFullMerge,
  medianByMerge,
  medianFromValidPartition,
  MEDIAN_DEFAULT_A,
  MEDIAN_DEFAULT_B,
  MEDIAN_DUPLICATES_A,
  MEDIAN_DUPLICATES_B,
  MEDIAN_EVEN_A,
  MEDIAN_EVEN_B,
  MEDIAN_NEGATIVES_A,
  MEDIAN_NEGATIVES_B,
  MedianOfTwoSortedArraysError,
  partitionBoundaries,
} from './medianOfTwoSortedArrays'
import { buildMedianOfTwoSortedArraysSteps } from './medianOfTwoSortedArraysSteps'

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(MedianOfTwoSortedArraysError)
}

function randomSortedArray(size: number, seed: number): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  const values = Array.from({ length: size }, () => (next() % 41) - 20)
  return values.sort((left, right) => left - right)
}

const APPROACHES = [
  medianByBruteForce,
  medianByMerge,
  medianByFullMerge,
  medianByBinarySearchPartition,
  findMedianOfTwoSortedArrays,
] as const

function expectAllAgree(a: readonly number[], b: readonly number[], expected: number) {
  for (const approach of APPROACHES) {
    expect(approach(a, b)).toBe(expected)
  }
}

describe('validation contract', () => {
  it('rejects two empty arrays', () => {
    expectInvalid(() => findMedianOfTwoSortedArrays([], []))
    expectInvalid(() => medianByBruteForce([], []))
    expectInvalid(() => medianByMerge([], []))
  })

  it('rejects unsorted input', () => {
    expect(isSortedNonDecreasing([1, 3, 2])).toBe(false)
    expectInvalid(() => findMedianOfTwoSortedArrays([1, 3, 2], [4]))
    expectInvalid(() => findMedianOfTwoSortedArrays([1, 2], [5, 4]))
  })

  it('rejects non-finite values', () => {
    expectInvalid(() => findMedianOfTwoSortedArrays([1, Number.NaN], [2]))
    expectInvalid(() => findMedianOfTwoSortedArrays([1], [Number.POSITIVE_INFINITY]))
  })
})

describe('median examples and edge cases', () => {
  it('solves the odd lesson example', () => {
    expectAllAgree(MEDIAN_DEFAULT_A, MEDIAN_DEFAULT_B, 2)
  })

  it('solves the even lesson example', () => {
    expectAllAgree(MEDIAN_EVEN_A, MEDIAN_EVEN_B, 2.5)
  })

  it('handles one empty array', () => {
    expectAllAgree([], [1, 2, 3], 2)
    expectAllAgree([4, 5, 6, 7], [], 5.5)
  })

  it('handles a single element in each array', () => {
    expectAllAgree([1], [2], 1.5)
    expectAllAgree([5], [5], 5)
  })

  it('handles odd and even combined lengths', () => {
    expectAllAgree([1, 2, 3], [4, 5], 3)
    expectAllAgree([1, 2], [3, 4, 5, 6], 3.5)
  })

  it('handles duplicate values', () => {
    expectAllAgree(MEDIAN_DUPLICATES_A, MEDIAN_DUPLICATES_B, 2)
    expectAllAgree([2, 2, 2], [2, 2], 2)
  })

  it('handles negative and mixed values', () => {
    expectAllAgree(MEDIAN_NEGATIVES_A, MEDIAN_NEGATIVES_B, -3)
    expectAllAgree([-5, -1], [0, 2, 4], 0)
  })

  it('handles arrays of very different sizes', () => {
    expectAllAgree([1], [2, 3, 4, 5, 6, 7, 8], 4.5)
    expectAllAgree([1, 2, 3, 4, 5, 6, 7], [100], 4.5)
  })

  it('handles one array entirely smaller than the other', () => {
    expectAllAgree([1, 2, 3], [10, 11, 12], 6.5)
    expectAllAgree([20, 21], [1, 2, 3, 4], 3.5)
  })

  it('handles identical arrays', () => {
    expectAllAgree([1, 3, 5], [1, 3, 5], 3)
  })
})

describe('immutability and agreement', () => {
  it('does not mutate either original array', () => {
    const a = [1, 3]
    const b = [2]
    const aCopy = [...a]
    const bCopy = [...b]
    medianByBruteForce(a, b)
    medianByMerge(a, b)
    medianByFullMerge(a, b)
    medianByBinarySearchPartition(a, b)
    expect(a).toEqual(aCopy)
    expect(b).toEqual(bCopy)
  })

  it('returns identical medians from all approaches', () => {
    const cases: Array<[number[], number[]]> = [
      [[1, 3], [2]],
      [[1, 2], [3, 4]],
      [[], [1]],
      [[8], []],
      [[1, 2, 2], [2, 3]],
      [[-3, -1], [-2, 0, 5]],
    ]
    for (const [a, b] of cases) {
      const comparison = compareMedianApproaches(a, b)
      expect(comparison.agree).toBe(true)
      expect(comparison.bruteForce.median).toBe(medianByFullMerge(a, b))
    }
  })
})

describe('binary-search partition details', () => {
  it('uses half = floor((m+n+1)/2)', () => {
    expect(leftPartitionSize(2, 1)).toBe(2)
    expect(leftPartitionSize(2, 2)).toBe(2)
    expect(leftPartitionSize(0, 3)).toBe(2)
  })

  it('computes the four boundary values, including sentinels', () => {
    const partition = partitionBoundaries([1, 3], [2], 1, true)
    expect(partition.i).toBe(1)
    expect(partition.j).toBe(1)
    expect(partition.leftA).toBe(1)
    expect(partition.rightA).toBe(3)
    expect(partition.leftB).toBe(2)
    expect(partition.rightB).toBe(Number.POSITIVE_INFINITY)
    expect(partition.valid).toBe(true)
    expect(
      medianFromValidPartition(
        3,
        partition.leftA,
        partition.rightA,
        partition.leftB,
        partition.rightB,
      ),
    ).toBe(2)
  })

  it('marks an invalid partition when leftA is greater than rightB', () => {
    const partition = partitionBoundaries([1, 3], [2], 2, true)
    expect(partition.i).toBe(2)
    expect(partition.j).toBe(0)
    expect(partition.leftA).toBe(3)
    expect(partition.rightA).toBe(Number.POSITIVE_INFINITY)
    expect(partition.leftB).toBe(Number.NEGATIVE_INFINITY)
    expect(partition.rightB).toBe(2)
    expect(partition.valid).toBe(false)
  })
})

describe('randomized agreement', () => {
  it('matches binary search against partial merge on random sorted arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const m = seed % 8
      const n = (seed * 3) % 9
      if (m + n === 0) {
        continue
      }
      const a = randomSortedArray(m, seed)
      const b = randomSortedArray(n, seed + 99)
      expect(medianByBinarySearchPartition(a, b)).toBe(medianByMerge(a, b))
      expect(medianByBinarySearchPartition(a, b)).toBe(medianByBruteForce(a, b))
    }
  })
})

describe('visualization steps', () => {
  it('builds binary-search steps that end with the lesson median', () => {
    const steps = buildMedianOfTwoSortedArraysSteps({
      approach: 'binary-search',
      a: [1, 3],
      b: [2],
    })
    expect(steps.length).toBeGreaterThan(2)
    expect(steps.at(-1)?.meta?.median).toBe(2)
    expect(steps.some((step) => step.meta?.valid === true)).toBe(true)
  })

  it('returns an invalid step for unsorted input', () => {
    const steps = buildMedianOfTwoSortedArraysSteps({
      approach: 'binary-search',
      a: [3, 1],
      b: [2],
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })
})
