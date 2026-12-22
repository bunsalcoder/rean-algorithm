/**
 * Order statistics and selection algorithms.
 *
 * Finds the kth smallest or kth largest value by sorted position
 * (1-based rank). Duplicates occupy consecutive ranks. Public APIs copy
 * the input so the original array is never mutated.
 *
 * Reuses Merge Sort, the Heap module, and Lomuto partitioning from Quick Sort.
 */

import {
  buildHeap,
  createEmpty,
  extract,
  insert,
  peek,
  size,
  type HeapSnapshot,
} from '../data-structures/heap'
import { mergeSort } from './mergeSort'

export type OrderKind = 'smallest' | 'largest'

export type OrderApproach =
  | 'sorting'
  | 'quickselect'
  | 'heap-extract'
  | 'heap-bounded'
  | 'frequency'

export type PivotStrategy = 'last' | 'random'

export type OrderStatisticsOptions = {
  pivotStrategy?: PivotStrategy
  rng?: () => number
}

export type OrderStatisticsResult = {
  value: number
  k: number
  kind: OrderKind
  n: number
  /** Zero-based index in the sorted array. */
  targetIndex: number
  approach: OrderApproach
}

export type OrderStatisticsComparison = {
  sorting: number
  quickselect: number
  heapExtract: number
  heapBounded: number
  frequency: number
  agree: boolean
}

export const ORDER_STATISTICS_DEFAULT = [7, 10, 4, 3, 20, 15] as const
export const ORDER_STATISTICS_DEFAULT_K = 3
export const ORDER_STATISTICS_DUPLICATES = [2, 2, 5, 8] as const
export const ORDER_STATISTICS_NEGATIVES = [-5, -1, -3, 0, 2] as const
export const ORDER_STATISTICS_EQUALS = [4, 4, 4, 4] as const
export const ORDER_STATISTICS_SORTED = [1, 2, 3, 4, 5, 6] as const
export const ORDER_STATISTICS_REVERSED = [6, 5, 4, 3, 2, 1] as const

export const ORDER_STATISTICS_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [7, 10, 4, 3, 20, 15]',
    values: ORDER_STATISTICS_DEFAULT,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [2, 2, 5, 8]',
    values: ORDER_STATISTICS_DUPLICATES,
  },
  {
    id: 'negatives',
    label: 'Negatives [-5, -1, -3, 0, 2]',
    values: ORDER_STATISTICS_NEGATIVES,
  },
  {
    id: 'equals',
    label: 'All equal [4, 4, 4, 4]',
    values: ORDER_STATISTICS_EQUALS,
  },
  {
    id: 'sorted',
    label: 'Sorted [1, 2, 3, 4, 5, 6]',
    values: ORDER_STATISTICS_SORTED,
  },
  {
    id: 'reversed',
    label: 'Reversed [6, 5, 4, 3, 2, 1]',
    values: ORDER_STATISTICS_REVERSED,
  },
] as const

/** Frequency arrays stay practical only for a modest integer range. */
export const FREQUENCY_ARRAY_MAX_RANGE = 10_000

export class OrderStatisticsError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OrderStatisticsError'
  }
}

function clone(array: readonly number[]): number[] {
  return [...array]
}

function swap(array: number[], a: number, b: number) {
  ;[array[a], array[b]] = [array[b], array[a]]
}

export function assertValidK(n: number, k: number): void {
  if (!Number.isInteger(k)) {
    throw new OrderStatisticsError('k must be an integer rank starting at 1.')
  }
  if (n <= 0) {
    throw new OrderStatisticsError(
      'Cannot select an order statistic from an empty array.',
    )
  }
  if (k < 1 || k > n) {
    throw new OrderStatisticsError(
      `k must be between 1 and ${n} inclusive (got ${k}).`,
    )
  }
}

export function assertIntegerArray(array: readonly number[]): void {
  for (const value of array) {
    if (!Number.isInteger(value)) {
      throw new OrderStatisticsError(
        'Order-statistics helpers in this lesson expect integer values.',
      )
    }
  }
}

/**
 * Convert a 1-based rank into a 0-based sorted index.
 * kth smallest → k - 1; kth largest → n - k.
 */
export function targetIndex(n: number, k: number, kind: OrderKind): number {
  assertValidK(n, k)
  return kind === 'smallest' ? k - 1 : n - k
}

export function rankLabel(k: number, kind: OrderKind): string {
  const suffix =
    k % 10 === 1 && k % 100 !== 11
      ? 'st'
      : k % 10 === 2 && k % 100 !== 12
        ? 'nd'
        : k % 10 === 3 && k % 100 !== 13
          ? 'rd'
          : 'th'
  return `${k}${suffix} ${kind}`
}

/**
 * Lomuto partition using the last element as pivot — same rule as Quick Sort.
 * Values ≤ pivot move left; values > pivot stay right.
 * Mutates `array` in place and returns the pivot’s final index.
 */
export function lomutoPartition(
  array: number[],
  low: number,
  high: number,
): number {
  const pivot = array[high]!
  let i = low - 1

  for (let j = low; j < high; j += 1) {
    if (array[j]! <= pivot) {
      i += 1
      swap(array, i, j)
    }
  }

  swap(array, i + 1, high)
  return i + 1
}

function choosePivotIndex(
  low: number,
  high: number,
  strategy: PivotStrategy,
  rng: () => number,
): number {
  if (strategy === 'last' || low === high) {
    return high
  }
  const span = high - low + 1
  const offset = Math.floor(rng() * span)
  return low + Math.min(Math.max(offset, 0), span - 1)
}

/**
 * Iterative Quickselect on a working copy.
 * Average O(n); worst-case O(n²). Auxiliary O(1) besides the copy.
 */
export function quickSelectIndex(
  array: readonly number[],
  index: number,
  options: OrderStatisticsOptions = {},
): number {
  if (array.length === 0) {
    throw new OrderStatisticsError(
      'Cannot select an order statistic from an empty array.',
    )
  }
  if (!Number.isInteger(index) || index < 0 || index >= array.length) {
    throw new OrderStatisticsError(
      `Target index must be between 0 and ${array.length - 1} inclusive.`,
    )
  }

  const working = clone(array)
  const strategy = options.pivotStrategy ?? 'random'
  const rng = options.rng ?? Math.random
  let low = 0
  let high = working.length - 1

  while (low < high) {
    const pivotChoice = choosePivotIndex(low, high, strategy, rng)
    swap(working, pivotChoice, high)
    const pivotIndex = lomutoPartition(working, low, high)

    if (pivotIndex === index) {
      return working[pivotIndex]!
    }
    if (pivotIndex < index) {
      low = pivotIndex + 1
    } else {
      high = pivotIndex - 1
    }
  }

  return working[low]!
}

export function kthBySorting(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  assertIntegerArray(array)
  const index = targetIndex(array.length, k, kind)
  const sorted = mergeSort(array)
  return sorted[index]!
}

export function kthByQuickselect(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
  options: OrderStatisticsOptions = {},
): number {
  assertIntegerArray(array)
  const index = targetIndex(array.length, k, kind)
  return quickSelectIndex(array, index, options)
}

/**
 * Build a full min-heap (kth smallest) or max-heap (kth largest)
 * and extract k times. Time O(n + k log n), extra space O(n).
 */
export function kthByHeapExtract(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  assertIntegerArray(array)
  assertValidK(array.length, k)
  const heapKind = kind === 'smallest' ? 'min' : 'max'
  let heap = buildHeap(array, heapKind)
  let selected: number | undefined

  for (let i = 0; i < k; i += 1) {
    const result = extract(heap)
    if (!result.ok || result.value === undefined) {
      throw new OrderStatisticsError('Heap underflow during extraction.')
    }
    selected = result.value
    heap = result.snapshot
  }

  return selected!
}

/**
 * Bounded heap:
 * - kth smallest: max-heap of size k (root is the current kth smallest)
 * - kth largest: min-heap of size k (root is the current kth largest)
 * Time O(n log k), extra space O(k).
 */
export function kthByBoundedHeap(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  assertIntegerArray(array)
  assertValidK(array.length, k)
  const heapKind = kind === 'smallest' ? 'max' : 'min'
  let heap: HeapSnapshot = createEmpty(heapKind)

  for (const value of array) {
    if (size(heap) < k) {
      heap = insert(heap, value).snapshot
      continue
    }

    const root = peek(heap)
    if (root === undefined) {
      throw new OrderStatisticsError('Bounded heap is unexpectedly empty.')
    }

    const shouldReplace =
      kind === 'smallest' ? value < root : value > root
    if (shouldReplace) {
      heap = extract(heap).snapshot
      heap = insert(heap, value).snapshot
    }
  }

  const answer = peek(heap)
  if (answer === undefined) {
    throw new OrderStatisticsError('Bounded heap produced no candidate.')
  }
  return answer
}

export function valueRange(array: readonly number[]): {
  min: number
  max: number
  range: number
} {
  if (array.length === 0) {
    return { min: 0, max: 0, range: 0 }
  }
  let min = array[0]!
  let max = array[0]!
  for (const value of array) {
    if (value < min) min = value
    if (value > max) max = value
  }
  return { min, max, range: max - min + 1 }
}

export function shouldUseFrequencyArray(array: readonly number[]): boolean {
  if (array.length === 0) {
    return false
  }
  const { range } = valueRange(array)
  return range <= FREQUENCY_ARRAY_MAX_RANGE
}

function selectFromCounts(
  entries: readonly { value: number; count: number }[],
  k: number,
  kind: OrderKind,
): number {
  const ordered =
    kind === 'smallest'
      ? [...entries].sort((a, b) => a.value - b.value)
      : [...entries].sort((a, b) => b.value - a.value)

  let seen = 0
  for (const entry of ordered) {
    seen += entry.count
    if (seen >= k) {
      return entry.value
    }
  }

  throw new OrderStatisticsError('Frequency scan did not reach rank k.')
}

/** Frequency map + sort distinct keys. Handles negatives and sparse ranges. */
export function kthByFrequencyMap(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  assertIntegerArray(array)
  assertValidK(array.length, k)
  const counts = new Map<number, number>()
  for (const value of array) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  const entries = [...counts.entries()].map(([value, count]) => ({
    value,
    count,
  }))
  return selectFromCounts(entries, k, kind)
}

/**
 * Bounded frequency array with an offset so negatives work.
 * Suitable only when max − min + 1 is modest.
 */
export function kthByFrequencyArray(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  assertIntegerArray(array)
  assertValidK(array.length, k)
  const { min, range } = valueRange(array)
  if (range > FREQUENCY_ARRAY_MAX_RANGE) {
    throw new OrderStatisticsError(
      `Value range ${range} is too large for a frequency array; use a Map.`,
    )
  }

  const counts = new Array<number>(range).fill(0)
  for (const value of array) {
    counts[value - min] += 1
  }

  let seen = 0
  if (kind === 'smallest') {
    for (let offset = 0; offset < range; offset += 1) {
      seen += counts[offset]!
      if (seen >= k) {
        return min + offset
      }
    }
  } else {
    for (let offset = range - 1; offset >= 0; offset -= 1) {
      seen += counts[offset]!
      if (seen >= k) {
        return min + offset
      }
    }
  }

  throw new OrderStatisticsError('Frequency array scan did not reach rank k.')
}

export function kthByFrequency(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
): number {
  if (shouldUseFrequencyArray(array)) {
    return kthByFrequencyArray(array, k, kind)
  }
  return kthByFrequencyMap(array, k, kind)
}

export function selectByApproach(
  array: readonly number[],
  k: number,
  kind: OrderKind,
  approach: OrderApproach,
  options: OrderStatisticsOptions = {},
): number {
  switch (approach) {
    case 'sorting':
      return kthBySorting(array, k, kind)
    case 'quickselect':
      return kthByQuickselect(array, k, kind, options)
    case 'heap-extract':
      return kthByHeapExtract(array, k, kind)
    case 'heap-bounded':
      return kthByBoundedHeap(array, k, kind)
    case 'frequency':
      return kthByFrequency(array, k, kind)
    default: {
      const exhaustive: never = approach
      throw new OrderStatisticsError(`Unknown approach: ${String(exhaustive)}`)
    }
  }
}

export function solveOrderStatistic(
  array: readonly number[],
  k: number,
  kind: OrderKind,
  approach: OrderApproach,
  options: OrderStatisticsOptions = {},
): OrderStatisticsResult {
  const value = selectByApproach(array, k, kind, approach, options)
  return {
    value,
    k,
    kind,
    n: array.length,
    targetIndex: targetIndex(array.length, k, kind),
    approach,
  }
}

export function compareOrderApproaches(
  array: readonly number[],
  k: number,
  kind: OrderKind,
): OrderStatisticsComparison {
  const sorting = kthBySorting(array, k, kind)
  const quickselect = kthByQuickselect(array, k, kind, {
    pivotStrategy: 'last',
  })
  const heapExtract = kthByHeapExtract(array, k, kind)
  const heapBounded = kthByBoundedHeap(array, k, kind)
  const frequency = kthByFrequency(array, k, kind)
  const agree =
    sorting === quickselect &&
    sorting === heapExtract &&
    sorting === heapBounded &&
    sorting === frequency

  return {
    sorting,
    quickselect,
    heapExtract,
    heapBounded,
    frequency,
    agree,
  }
}

export function kthSmallest(
  array: readonly number[],
  k: number,
  approach: OrderApproach = 'quickselect',
): number {
  return selectByApproach(array, k, 'smallest', approach, {
    pivotStrategy: 'last',
  })
}

export function kthLargest(
  array: readonly number[],
  k: number,
  approach: OrderApproach = 'quickselect',
): number {
  return selectByApproach(array, k, 'largest', approach, {
    pivotStrategy: 'last',
  })
}

export function formatOrderSummary(
  array: readonly number[],
  result: OrderStatisticsResult,
): string {
  return `${rankLabel(result.k, result.kind)} of [${array.join(', ')}] = ${result.value} (sorted index ${result.targetIndex})`
}

export function trySelectByApproach(
  array: readonly number[],
  k: number,
  kind: OrderKind,
  approach: OrderApproach,
): { ok: true; value: number } | { ok: false; error: string } {
  try {
    return { ok: true, value: selectByApproach(array, k, kind, approach) }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to select that rank.'
    return { ok: false, error: message }
  }
}
