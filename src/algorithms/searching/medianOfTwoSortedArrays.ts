/**
 * Median of Two Sorted Arrays.
 *
 * Given two individually sorted arrays, return the median of their combined
 * sorted values. Odd total length uses the middle element. Even total length
 * averages the two middle elements.
 *
 * Approaches:
 * - Brute force: concatenate, sort a copy, then read the median.
 * - Full merge: two-pointer merge of both arrays, then read the median.
 * - Partial merge: two-pointer walk only through the middle rank(s).
 * - Binary search partition: search a cut in the smaller array.
 *
 * Public APIs never mutate the input arrays. Both arrays must already be
 * sorted in non-decreasing order. Either array may be empty, but not both.
 */

import { mergeSort } from '../sorting/mergeSort'

export class MedianOfTwoSortedArraysError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MedianOfTwoSortedArraysError'
  }
}

export type MedianApproach = 'brute-force' | 'merge' | 'binary-search'

export type MedianMergeMode = 'full' | 'partial'

export type MedianRunResult = {
  readonly median: number
  readonly approach: MedianApproach
  readonly mergeMode?: MedianMergeMode
  /** Actual operations performed on this run (copies, comparisons, or partition checks). */
  readonly operations: number
  readonly comparisons: number
  readonly steps: number
  readonly timeComplexity: string
  readonly spaceComplexity: string
  readonly totalLength: number
}

export type MedianComparison = {
  readonly bruteForce: MedianRunResult
  readonly merge: MedianRunResult
  readonly binarySearch: MedianRunResult
  readonly agree: boolean
}

export type PartitionBoundaries = {
  readonly i: number
  readonly j: number
  readonly half: number
  readonly total: number
  readonly leftA: number
  readonly rightA: number
  readonly leftB: number
  readonly rightB: number
  readonly valid: boolean
  readonly searchA: boolean
}

export const MEDIAN_DEFAULT_A = [1, 3] as const
export const MEDIAN_DEFAULT_B = [2] as const
export const MEDIAN_EVEN_A = [1, 2] as const
export const MEDIAN_EVEN_B = [3, 4] as const
export const MEDIAN_EMPTY_A = [] as const
export const MEDIAN_EMPTY_B = [1, 2, 3] as const
export const MEDIAN_DUPLICATES_A = [1, 2, 2] as const
export const MEDIAN_DUPLICATES_B = [2, 3] as const
export const MEDIAN_NEGATIVES_A = [-5, -3] as const
export const MEDIAN_NEGATIVES_B = [-4, -1, 0] as const
export const MEDIAN_DISJOINT_A = [1, 2, 3] as const
export const MEDIAN_DISJOINT_B = [10, 11, 12] as const

export const MEDIAN_ARRAY_PRESETS = [
  {
    id: 'lesson-odd',
    label: 'Odd [1, 3] + [2]',
    a: MEDIAN_DEFAULT_A,
    b: MEDIAN_DEFAULT_B,
  },
  {
    id: 'lesson-even',
    label: 'Even [1, 2] + [3, 4]',
    a: MEDIAN_EVEN_A,
    b: MEDIAN_EVEN_B,
  },
  {
    id: 'empty-a',
    label: 'Empty A + [1, 2, 3]',
    a: MEDIAN_EMPTY_A,
    b: MEDIAN_EMPTY_B,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [1, 2, 2] + [2, 3]',
    a: MEDIAN_DUPLICATES_A,
    b: MEDIAN_DUPLICATES_B,
  },
  {
    id: 'negatives',
    label: 'Negatives [-5, -3] + [-4, -1, 0]',
    a: MEDIAN_NEGATIVES_A,
    b: MEDIAN_NEGATIVES_B,
  },
  {
    id: 'disjoint',
    label: 'A entirely smaller [1, 2, 3] + [10, 11, 12]',
    a: MEDIAN_DISJOINT_A,
    b: MEDIAN_DISJOINT_B,
  },
] as const

export const NEG_INF = Number.NEGATIVE_INFINITY
export const POS_INF = Number.POSITIVE_INFINITY

function clone(values: readonly number[]): number[] {
  return [...values]
}

export function isSortedNonDecreasing(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! < values[i - 1]!) {
      return false
    }
  }
  return true
}

export function assertFiniteArray(
  values: readonly number[],
  label: string,
): void {
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new MedianOfTwoSortedArraysError(
        `${label}[${i}] must be a finite number.`,
      )
    }
  }
}

/**
 * Validation contract:
 * - Both arrays cannot be empty.
 * - Values must be finite numbers.
 * - Each array must already be sorted in non-decreasing order.
 */
export function assertMedianInputs(
  a: readonly number[],
  b: readonly number[],
): void {
  if (a.length === 0 && b.length === 0) {
    throw new MedianOfTwoSortedArraysError(
      'Both arrays are empty. Provide at least one value.',
    )
  }
  assertFiniteArray(a, 'Array A')
  assertFiniteArray(b, 'Array B')
  if (!isSortedNonDecreasing(a)) {
    throw new MedianOfTwoSortedArraysError(
      'Array A must already be sorted in non-decreasing order.',
    )
  }
  if (!isSortedNonDecreasing(b)) {
    throw new MedianOfTwoSortedArraysError(
      'Array B must already be sorted in non-decreasing order.',
    )
  }
}

export function medianOfSorted(sorted: readonly number[]): number {
  const n = sorted.length
  if (n === 0) {
    throw new MedianOfTwoSortedArraysError(
      'Cannot take the median of an empty collection.',
    )
  }
  if (n % 2 === 1) {
    return sorted[Math.floor(n / 2)]!
  }
  const right = n / 2
  return (sorted[right - 1]! + sorted[right]!) / 2
}

export function leftPartitionSize(m: number, n: number): number {
  return Math.floor((m + n + 1) / 2)
}

function valueOrNegInf(array: readonly number[], index: number): number {
  return index < 0 ? NEG_INF : array[index]!
}

function valueOrPosInf(array: readonly number[], index: number): number {
  return index >= array.length ? POS_INF : array[index]!
}

export function partitionBoundaries(
  a: readonly number[],
  b: readonly number[],
  i: number,
  searchA = a.length <= b.length,
): PartitionBoundaries {
  const m = a.length
  const n = b.length
  const total = m + n
  const half = leftPartitionSize(m, n)

  let cutA = i
  let cutB = half - i
  if (!searchA) {
    cutB = i
    cutA = half - i
  }

  const leftA = valueOrNegInf(a, cutA - 1)
  const rightA = valueOrPosInf(a, cutA)
  const leftB = valueOrNegInf(b, cutB - 1)
  const rightB = valueOrPosInf(b, cutB)
  const valid = leftA <= rightB && leftB <= rightA

  return {
    i: cutA,
    j: cutB,
    half,
    total,
    leftA,
    rightA,
    leftB,
    rightB,
    valid,
    searchA,
  }
}

export function medianFromValidPartition(
  total: number,
  leftA: number,
  rightA: number,
  leftB: number,
  rightB: number,
): number {
  const leftMax = Math.max(leftA, leftB)
  if (total % 2 === 1) {
    return leftMax
  }
  return (leftMax + Math.min(rightA, rightB)) / 2
}

function countMergeSortComparisons(values: readonly number[]): {
  sorted: number[]
  comparisons: number
} {
  const copy = clone(values)
  let comparisons = 0

  function sort(lo: number, hi: number) {
    if (hi - lo <= 1) {
      return
    }
    const mid = lo + Math.floor((hi - lo) / 2)
    sort(lo, mid)
    sort(mid, hi)
    const merged: number[] = []
    let i = lo
    let j = mid
    while (i < mid && j < hi) {
      comparisons += 1
      if (copy[i]! <= copy[j]!) {
        merged.push(copy[i]!)
        i += 1
      } else {
        merged.push(copy[j]!)
        j += 1
      }
    }
    while (i < mid) {
      merged.push(copy[i]!)
      i += 1
    }
    while (j < hi) {
      merged.push(copy[j]!)
      j += 1
    }
    for (let k = 0; k < merged.length; k += 1) {
      copy[lo + k] = merged[k]!
    }
  }

  sort(0, copy.length)
  // Keep the public sort result aligned with the project Merge Sort helper.
  const sorted = mergeSort(values)
  return { sorted, comparisons }
}

export function medianByBruteForceWithStats(
  a: readonly number[],
  b: readonly number[],
): MedianRunResult {
  assertMedianInputs(a, b)
  const combined = [...a, ...b]
  const { sorted, comparisons } = countMergeSortComparisons(combined)
  const median = medianOfSorted(sorted)
  return {
    median,
    approach: 'brute-force',
    operations: combined.length + comparisons + sorted.length,
    comparisons,
    steps: 3,
    timeComplexity: 'O((m+n) log(m+n))',
    spaceComplexity: 'O(m+n)',
    totalLength: combined.length,
  }
}

export function medianByBruteForce(
  a: readonly number[],
  b: readonly number[],
): number {
  return medianByBruteForceWithStats(a, b).median
}

function mergeWalk(
  a: readonly number[],
  b: readonly number[],
  limit: number,
  collectAll: boolean,
): {
  merged: number[]
  leftValue: number
  rightValue: number
  comparisons: number
  operations: number
} {
  const merged: number[] = []
  let i = 0
  let j = 0
  let comparisons = 0
  let operations = 0
  let previous = 0
  let current = 0
  const target = Math.max(0, limit)

  while (operations < target && (i < a.length || j < b.length)) {
    previous = current
    let takeA = false
    if (i < a.length && j < b.length) {
      comparisons += 1
      takeA = a[i]! <= b[j]!
    } else {
      takeA = i < a.length
    }
    current = takeA ? a[i]! : b[j]!
    if (takeA) {
      i += 1
    } else {
      j += 1
    }
    operations += 1
    if (collectAll || operations <= target) {
      merged.push(current)
    }
  }

  return {
    merged,
    leftValue: previous,
    rightValue: current,
    comparisons,
    operations,
  }
}

export function medianByFullMergeWithStats(
  a: readonly number[],
  b: readonly number[],
): MedianRunResult {
  assertMedianInputs(a, b)
  const total = a.length + b.length
  const walk = mergeWalk(a, b, total, true)
  const median = medianOfSorted(walk.merged)
  return {
    median,
    approach: 'merge',
    mergeMode: 'full',
    operations: walk.operations,
    comparisons: walk.comparisons,
    steps: walk.operations + 1,
    timeComplexity: 'O(m+n)',
    spaceComplexity: 'O(m+n)',
    totalLength: total,
  }
}

export function medianByPartialMergeWithStats(
  a: readonly number[],
  b: readonly number[],
): MedianRunResult {
  assertMedianInputs(a, b)
  const total = a.length + b.length
  const midRight = Math.floor(total / 2)
  const needed = midRight + 1
  const walk = mergeWalk(a, b, needed, false)
  const median =
    total % 2 === 1
      ? walk.rightValue
      : (walk.leftValue + walk.rightValue) / 2
  return {
    median,
    approach: 'merge',
    mergeMode: 'partial',
    operations: walk.operations,
    comparisons: walk.comparisons,
    steps: walk.operations + 1,
    timeComplexity: 'O(m+n)',
    spaceComplexity: 'O(1)',
    totalLength: total,
  }
}

/** Default merge-based API: partial merge with O(1) auxiliary space. */
export function medianByMerge(
  a: readonly number[],
  b: readonly number[],
): number {
  return medianByPartialMergeWithStats(a, b).median
}

export function medianByFullMerge(
  a: readonly number[],
  b: readonly number[],
): number {
  return medianByFullMergeWithStats(a, b).median
}

export function medianByBinarySearchPartitionWithStats(
  a: readonly number[],
  b: readonly number[],
): MedianRunResult {
  assertMedianInputs(a, b)

  const searchA = a.length <= b.length
  const small = searchA ? a : b
  const large = searchA ? b : a
  const m = small.length
  const n = large.length
  const total = m + n
  const half = leftPartitionSize(m, n)

  let lo = 0
  let hi = m
  let comparisons = 0
  let iterations = 0
  const maxIterations = m + 2

  while (lo <= hi) {
    if (iterations >= maxIterations) {
      throw new MedianOfTwoSortedArraysError(
        'Binary search partition exceeded the safe iteration limit.',
      )
    }
    iterations += 1
    const i = lo + Math.floor((hi - lo) / 2)
    const j = half - i

    const leftA = valueOrNegInf(small, i - 1)
    const rightA = valueOrPosInf(small, i)
    const leftB = valueOrNegInf(large, j - 1)
    const rightB = valueOrPosInf(large, j)
    comparisons += 4

    if (leftA <= rightB && leftB <= rightA) {
      const median = medianFromValidPartition(
        total,
        leftA,
        rightA,
        leftB,
        rightB,
      )
      return {
        median,
        approach: 'binary-search',
        operations: iterations,
        comparisons,
        steps: iterations + 2,
        timeComplexity: 'O(log(min(m,n)))',
        spaceComplexity: 'O(1)',
        totalLength: total,
      }
    }

    if (leftA > rightB) {
      hi = i - 1
    } else {
      lo = i + 1
    }
  }

  throw new MedianOfTwoSortedArraysError(
    'Could not find a valid partition. Check that both arrays are sorted.',
  )
}

export function medianByBinarySearchPartition(
  a: readonly number[],
  b: readonly number[],
): number {
  return medianByBinarySearchPartitionWithStats(a, b).median
}

/** Canonical public API: optimal binary-search partition. */
export function findMedianOfTwoSortedArrays(
  a: readonly number[],
  b: readonly number[],
): number {
  return medianByBinarySearchPartition(a, b)
}

export function medianByApproach(
  a: readonly number[],
  b: readonly number[],
  approach: MedianApproach,
): number {
  if (approach === 'brute-force') {
    return medianByBruteForce(a, b)
  }
  if (approach === 'merge') {
    return medianByMerge(a, b)
  }
  return medianByBinarySearchPartition(a, b)
}

export function medianByApproachWithStats(
  a: readonly number[],
  b: readonly number[],
  approach: MedianApproach,
): MedianRunResult {
  if (approach === 'brute-force') {
    return medianByBruteForceWithStats(a, b)
  }
  if (approach === 'merge') {
    return medianByPartialMergeWithStats(a, b)
  }
  return medianByBinarySearchPartitionWithStats(a, b)
}

export function tryMedianByApproach(
  a: readonly number[],
  b: readonly number[],
  approach: MedianApproach,
): { ok: true; result: MedianRunResult } | { ok: false; error: string } {
  try {
    return { ok: true, result: medianByApproachWithStats(a, b, approach) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid median-of-two-sorted-arrays input.',
    }
  }
}

export function compareMedianApproaches(
  a: readonly number[],
  b: readonly number[],
): MedianComparison {
  const bruteForce = medianByBruteForceWithStats(a, b)
  const merge = medianByPartialMergeWithStats(a, b)
  const binarySearch = medianByBinarySearchPartitionWithStats(a, b)
  const agree =
    bruteForce.median === merge.median && merge.median === binarySearch.median
  return { bruteForce, merge, binarySearch, agree }
}

export function formatMedian(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value)
}

export function formatBoundary(value: number): string {
  if (value === NEG_INF) {
    return '−∞'
  }
  if (value === POS_INF) {
    return '+∞'
  }
  return String(value)
}
