/**
 * Counting Inversions — brute force, Merge Sort, and Fenwick Tree approaches.
 *
 * An inversion is a pair of indices (i, j) with i < j and arr[i] > arr[j].
 * Equal values are not inversions. Pure module: does not mutate inputs;
 * independent of React.
 *
 * Fenwick approach reuses Fenwick Tree + Coordinate Compression APIs.
 */

import { compressWithMapping } from './coordinateCompression'
import {
  build,
  countInversions as fenwickCountInversions,
  prefixSum,
  update,
} from './fenwickTree'

/** Canonical lesson example: three inversions (2,1), (4,1), (4,3). */
export const INVERSION_COUNT_DEFAULT = [2, 4, 1, 3, 5] as const

export const INVERSION_COUNT_REVERSED = [5, 4, 3, 2, 1] as const

export const INVERSION_COUNT_SORTED = [1, 2, 3, 4, 5] as const

export const INVERSION_COUNT_DUPLICATES = [3, 1, 3, 2, 1] as const

export const INVERSION_COUNT_NEGATIVES = [-1, 5, -3, 0, 2] as const

export const INVERSION_COUNT_WITH_ZERO = [0, -2, 0, 4, -1] as const

export const INVERSION_COUNT_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [2, 4, 1, 3, 5]',
    values: INVERSION_COUNT_DEFAULT,
  },
  {
    id: 'reversed',
    label: 'Reversed [5, 4, 3, 2, 1]',
    values: INVERSION_COUNT_REVERSED,
  },
  {
    id: 'sorted',
    label: 'Sorted [1, 2, 3, 4, 5]',
    values: INVERSION_COUNT_SORTED,
  },
  {
    id: 'small',
    label: 'Small [3, 1, 2]',
    values: [3, 1, 2] as const,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [3, 1, 3, 2, 1]',
    values: INVERSION_COUNT_DUPLICATES,
  },
  {
    id: 'negatives',
    label: 'Negatives [-1, 5, -3, 0, 2]',
    values: INVERSION_COUNT_NEGATIVES,
  },
  {
    id: 'zeros',
    label: 'With zeros [0, -2, 0, 4, -1]',
    values: INVERSION_COUNT_WITH_ZERO,
  },
] as const

export type InversionCountApproach =
  | 'brute-force'
  | 'merge-sort'
  | 'fenwick'

/** Merge Sort result: sorted copy plus inversion count. */
export type MergeSortInversionResult = {
  readonly sorted: readonly number[]
  readonly count: number
}

/** Side-by-side counts from all three approaches. */
export type InversionCountComparison = {
  readonly bruteForce: number
  readonly mergeSort: number
  readonly fenwick: number
  readonly agree: boolean
}

function clone(values: readonly number[]): number[] {
  return [...values]
}

/**
 * Soft validation for visualization input.
 * Exact integer ranking (Fenwick) still needs safe integers.
 */
export function assertFiniteNumbers(
  values: readonly number[],
): { ok: true } | { ok: false; error: string } {
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return {
        ok: false,
        error: `Value at index ${i} must be a finite number.`,
      }
    }
  }
  return { ok: true }
}

export function assertSafeIntegers(
  values: readonly number[],
): { ok: true } | { ok: false; error: string } {
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    if (!Number.isSafeInteger(value)) {
      return {
        ok: false,
        error: `Value at index ${i} is outside the safe integer range (or not an integer).`,
      }
    }
  }
  return { ok: true }
}

/**
 * O(n²) nested-loop inversion count.
 * Does not mutate `values`.
 */
export function countInversionsBruteForce(values: readonly number[]): number {
  let count = 0
  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) {
      if (values[i]! > values[j]!) {
        count += 1
      }
    }
  }
  return count
}

/**
 * Merge two sorted halves while counting cross inversions.
 * When taking from the right, every remaining left element forms an inversion.
 * Uses `<=` so equal values are not counted (stable merge).
 *
 * Inclusive indices on the working array: contribution is `mid - leftPointer + 1`.
 */
function mergeAndCount(
  working: number[],
  buffer: number[],
  lo: number,
  mid: number,
  hi: number,
): number {
  let left = lo
  let right = mid + 1
  let write = lo
  let inversions = 0

  while (left <= mid && right <= hi) {
    if (working[left]! <= working[right]!) {
      buffer[write] = working[left]!
      left += 1
    } else {
      // Right value is strictly smaller → inversions with all remaining left values.
      inversions += mid - left + 1
      buffer[write] = working[right]!
      right += 1
    }
    write += 1
  }

  while (left <= mid) {
    buffer[write] = working[left]!
    left += 1
    write += 1
  }

  while (right <= hi) {
    buffer[write] = working[right]!
    right += 1
    write += 1
  }

  for (let i = lo; i <= hi; i += 1) {
    working[i] = buffer[i]!
  }

  return inversions
}

function sortAndCount(
  working: number[],
  buffer: number[],
  lo: number,
  hi: number,
): number {
  if (lo >= hi) {
    return 0
  }

  const mid = Math.floor((lo + hi) / 2)
  let inversions = 0
  inversions += sortAndCount(working, buffer, lo, mid)
  inversions += sortAndCount(working, buffer, mid + 1, hi)
  inversions += mergeAndCount(working, buffer, lo, mid, hi)
  return inversions
}

/**
 * O(n log n) Merge Sort inversion count.
 * Returns a sorted copy and the inversion count. Does not mutate `values`.
 */
export function countInversionsMergeSort(
  values: readonly number[],
): MergeSortInversionResult {
  if (values.length <= 1) {
    return { sorted: clone(values), count: 0 }
  }

  const working = clone(values)
  const buffer = new Array<number>(values.length)
  const count = sortAndCount(working, buffer, 0, values.length - 1)
  return { sorted: working, count }
}

/**
 * O(n log n) Fenwick Tree + coordinate compression.
 * Processes right-to-left: query strictly smaller ranks already seen, then update.
 * Reuses Fenwick Tree and Coordinate Compression modules. Does not mutate `values`.
 */
export function countInversionsFenwick(values: readonly number[]): number {
  return fenwickCountInversions(values)
}

/**
 * Explicit Fenwick walk used by tests/docs — same result as countInversionsFenwick.
 * Uses compressWithMapping + zero-based Fenwick prefixSum/update.
 */
export function countInversionsFenwickExplicit(
  values: readonly number[],
): number {
  if (values.length <= 1) {
    return 0
  }

  const mapping = compressWithMapping(values)
  const universe = mapping.sortedUnique.length
  let snapshot = build(new Array<number>(universe).fill(0))
  let inversions = 0

  for (let i = values.length - 1; i >= 0; i -= 1) {
    const rank = mapping.compressed[i]!
    if (rank > 0) {
      const smaller = prefixSum(snapshot, rank - 1)
      inversions += smaller.value ?? 0
    }
    snapshot = update(snapshot, rank, 1).snapshot
  }

  return inversions
}

/** Run all three approaches and report whether they agree. */
export function compareInversionCounts(
  values: readonly number[],
): InversionCountComparison {
  const bruteForce = countInversionsBruteForce(values)
  const mergeSort = countInversionsMergeSort(values).count
  const fenwick = countInversionsFenwick(values)
  return {
    bruteForce,
    mergeSort,
    fenwick,
    agree: bruteForce === mergeSort && mergeSort === fenwick,
  }
}

/** Dispatch by approach name. */
export function countInversionsByApproach(
  values: readonly number[],
  approach: InversionCountApproach,
): number {
  if (approach === 'brute-force') {
    return countInversionsBruteForce(values)
  }
  if (approach === 'merge-sort') {
    return countInversionsMergeSort(values).count
  }
  return countInversionsFenwick(values)
}

export function formatInversionSummary(
  values: readonly number[],
  count: number,
): string {
  if (values.length === 0) {
    return 'empty → 0 inversions'
  }
  return `[${values.join(', ')}] → ${count} inversion${count === 1 ? '' : 's'}`
}
