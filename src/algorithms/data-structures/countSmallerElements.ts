/**
 * Counting Smaller Elements to the Right — brute force, Merge Sort, and
 * Fenwick Tree + Coordinate Compression.
 *
 * For each index i, result[i] is the number of indices j > i with
 * arr[j] < arr[i] (strictly smaller). Equal values do not count.
 *
 * Pure module: does not mutate inputs; independent of React.
 * Fenwick approach reuses Fenwick Tree + Coordinate Compression APIs.
 * Merge Sort follows the same stable merge rule as `mergeSort` (`<=`),
 * attaching each value to its original index so results map back.
 */

import { compressWithMapping } from './coordinateCompression'
import { build, prefixSum, update } from './fenwickTree'

/** Canonical lesson example: [5, 2, 6, 1] → [2, 1, 1, 0]. */
export const COUNT_SMALLER_DEFAULT = [5, 2, 6, 1] as const

export const COUNT_SMALLER_SORTED = [1, 2, 3] as const

export const COUNT_SMALLER_REVERSED = [3, 2, 1] as const

export const COUNT_SMALLER_EQUALS = [2, 2, 2] as const

export const COUNT_SMALLER_NEGATIVES = [-1, -2, 0] as const

export const COUNT_SMALLER_WITH_ZERO = [0, -2, 0, 4, -1] as const

export const COUNT_SMALLER_MIXED = [4, 1, 4, 0, 2] as const

export const COUNT_SMALLER_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [5, 2, 6, 1]',
    values: COUNT_SMALLER_DEFAULT,
  },
  {
    id: 'sorted',
    label: 'Sorted [1, 2, 3]',
    values: COUNT_SMALLER_SORTED,
  },
  {
    id: 'reversed',
    label: 'Reversed [3, 2, 1]',
    values: COUNT_SMALLER_REVERSED,
  },
  {
    id: 'equals',
    label: 'Equals [2, 2, 2]',
    values: COUNT_SMALLER_EQUALS,
  },
  {
    id: 'negatives',
    label: 'Negatives [-1, -2, 0]',
    values: COUNT_SMALLER_NEGATIVES,
  },
  {
    id: 'zeros',
    label: 'With zeros [0, -2, 0, 4, -1]',
    values: COUNT_SMALLER_WITH_ZERO,
  },
  {
    id: 'mixed',
    label: 'Mixed [4, 1, 4, 0, 2]',
    values: COUNT_SMALLER_MIXED,
  },
] as const

export type CountSmallerApproach = 'brute-force' | 'merge-sort' | 'fenwick'

/** Value paired with the index it occupied in the original array. */
export type IndexedValue = {
  readonly value: number
  readonly index: number
}

/** Side-by-side results from all three approaches. */
export type CountSmallerComparison = {
  readonly bruteForce: readonly number[]
  readonly mergeSort: readonly number[]
  readonly fenwick: readonly number[]
  readonly agree: boolean
}

function clone(values: readonly number[]): number[] {
  return [...values]
}

function arraysEqual(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) {
    return false
  }
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) {
      return false
    }
  }
  return true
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
 * O(n²) nested-loop count of strictly smaller elements to the right.
 * Does not mutate `values`. Extra space is the O(n) result array.
 */
export function countSmallerBruteForce(values: readonly number[]): number[] {
  const result = new Array<number>(values.length).fill(0)
  for (let i = 0; i < values.length; i += 1) {
    let count = 0
    for (let j = i + 1; j < values.length; j += 1) {
      if (values[j]! < values[i]!) {
        count += 1
      }
    }
    result[i] = count
  }
  return result
}

function cloneIndexed(items: readonly IndexedValue[]): IndexedValue[] {
  return items.map((item) => ({ value: item.value, index: item.index }))
}

/**
 * Stable merge of two sorted indexed halves.
 *
 * Take from the right only when `right.value < left.value` (strictly smaller).
 * When taking from the left, add `rightMoved` — the number of right-half
 * elements already placed — because those values are strictly smaller and
 * originally sat to the right of every left-half index in this range.
 *
 * Equals take the left value first (`left.value <= right.value`), matching
 * the project Merge Sort stability rule, so equals are never counted.
 */
function mergeIndexed(
  working: IndexedValue[],
  buffer: IndexedValue[],
  result: number[],
  lo: number,
  mid: number,
  hi: number,
): void {
  let left = lo
  let right = mid + 1
  let write = lo
  let rightMoved = 0

  while (left <= mid && right <= hi) {
    if (working[right]!.value < working[left]!.value) {
      buffer[write] = working[right]!
      right += 1
      rightMoved += 1
    } else {
      result[working[left]!.index] += rightMoved
      buffer[write] = working[left]!
      left += 1
    }
    write += 1
  }

  while (left <= mid) {
    result[working[left]!.index] += rightMoved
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
}

function sortAndCountIndexed(
  working: IndexedValue[],
  buffer: IndexedValue[],
  result: number[],
  lo: number,
  hi: number,
): void {
  if (lo >= hi) {
    return
  }

  const mid = Math.floor((lo + hi) / 2)
  sortAndCountIndexed(working, buffer, result, lo, mid)
  sortAndCountIndexed(working, buffer, result, mid + 1, hi)
  mergeIndexed(working, buffer, result, lo, mid, hi)
}

/**
 * O(n log n) Merge Sort count of strictly smaller elements to the right.
 * Returns a new result array aligned with original indices.
 * Does not mutate `values`. Sorted values match `mergeSort(values)`.
 */
export function countSmallerMergeSort(values: readonly number[]): number[] {
  const n = values.length
  if (n <= 1) {
    return new Array<number>(n).fill(0)
  }

  const working: IndexedValue[] = values.map((value, index) => ({
    value,
    index,
  }))
  const buffer: IndexedValue[] = cloneIndexed(working)
  const result = new Array<number>(n).fill(0)
  sortAndCountIndexed(working, buffer, result, 0, n - 1)
  return result
}

/** Sorted values produced by the indexed Merge Sort (for tests / teaching). */
export function countSmallerMergeSortSorted(
  values: readonly number[],
): number[] {
  if (values.length <= 1) {
    return clone(values)
  }

  const working: IndexedValue[] = values.map((value, index) => ({
    value,
    index,
  }))
  const buffer: IndexedValue[] = cloneIndexed(working)
  const result = new Array<number>(values.length).fill(0)
  sortAndCountIndexed(working, buffer, result, 0, values.length - 1)
  return working.map((item) => item.value)
}

/**
 * O(n log n) Fenwick Tree + coordinate compression.
 * Processes right-to-left: query strictly smaller ranks already seen, then update.
 * Reuses Fenwick Tree and Coordinate Compression modules. Does not mutate `values`.
 */
export function countSmallerFenwick(values: readonly number[]): number[] {
  return countSmallerFenwickExplicit(values)
}

/**
 * Explicit Fenwick walk used by tests/docs — same result as countSmallerFenwick.
 * Uses compressWithMapping + zero-based Fenwick prefixSum/update.
 */
export function countSmallerFenwickExplicit(
  values: readonly number[],
): number[] {
  const n = values.length
  const result = new Array<number>(n).fill(0)
  if (n === 0) {
    return result
  }

  const mapping = compressWithMapping(values)
  const universe = mapping.sortedUnique.length
  let snapshot = build(new Array<number>(universe).fill(0))

  for (let i = n - 1; i >= 0; i -= 1) {
    const rank = mapping.compressed[i]!
    if (rank > 0) {
      const smaller = prefixSum(snapshot, rank - 1)
      result[i] = smaller.value ?? 0
    }
    snapshot = update(snapshot, rank, 1).snapshot
  }

  return result
}

/** Run all three approaches and report whether they agree. */
export function compareCountSmaller(
  values: readonly number[],
): CountSmallerComparison {
  const bruteForce = countSmallerBruteForce(values)
  const mergeSort = countSmallerMergeSort(values)
  const fenwick = countSmallerFenwick(values)
  return {
    bruteForce,
    mergeSort,
    fenwick,
    agree:
      arraysEqual(bruteForce, mergeSort) && arraysEqual(mergeSort, fenwick),
  }
}

/** Dispatch by approach name. */
export function countSmallerByApproach(
  values: readonly number[],
  approach: CountSmallerApproach,
): number[] {
  if (approach === 'brute-force') {
    return countSmallerBruteForce(values)
  }
  if (approach === 'merge-sort') {
    return countSmallerMergeSort(values)
  }
  return countSmallerFenwick(values)
}

export function formatCountSmallerSummary(
  values: readonly number[],
  result: readonly number[],
): string {
  if (values.length === 0) {
    return 'empty → []'
  }
  return `[${values.join(', ')}] → [${result.join(', ')}]`
}

export function formatResultArray(result: readonly (number | null)[]): string {
  return `[${result.map((value) => (value === null ? '—' : String(value))).join(', ')}]`
}
