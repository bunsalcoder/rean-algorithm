/**
 * Quickselect partition strategies.
 *
 * Implements Lomuto, Hoare, and three-way partitioning, plus iterative
 * Quickselect that narrows the search interval according to each scheme's
 * contract. Public APIs copy the input so the original array is never mutated.
 *
 * Randomized pivots use an injectable RNG so tests stay deterministic.
 */

import {
  assertIntegerArray,
  assertValidK,
  lomutoPartition as orderStatisticsLomuto,
  rankLabel,
  targetIndex,
  type OrderKind,
} from './orderStatistics'

export type { OrderKind }

export type PartitionScheme = 'lomuto' | 'hoare' | 'three-way'

export type PivotStrategy = 'last' | 'first' | 'random'

export type QuickselectOptions = {
  scheme?: PartitionScheme
  pivotStrategy?: PivotStrategy
  rng?: () => number
}

export type QuickselectStats = {
  value: number
  k: number
  kind: OrderKind
  n: number
  targetIndex: number
  scheme: PartitionScheme
  pivotStrategy: PivotStrategy
  partitions: number
  comparisons: number
  swaps: number
}

export type ThreeWayBounds = {
  /** First index of the equal-to-pivot region. */
  lt: number
  /** Last index of the equal-to-pivot region. */
  gt: number
  pivot: number
}

export type OperationCounters = {
  comparisons: number
  swaps: number
}

export const QUICKSELECT_DEFAULT = [7, 10, 4, 3, 20, 15] as const
export const QUICKSELECT_DEFAULT_K = 3
export const QUICKSELECT_DUPLICATES = [2, 2, 5, 8] as const
export const QUICKSELECT_NEGATIVES = [-5, -1, -3, 0, 2] as const
export const QUICKSELECT_EQUALS = [4, 4, 4, 4] as const
export const QUICKSELECT_SORTED = [1, 2, 3, 4, 5, 6] as const
export const QUICKSELECT_REVERSED = [6, 5, 4, 3, 2, 1] as const
export const QUICKSELECT_DUPLICATE_HEAVY = [5, 5, 2, 5, 8, 5, 5, 1] as const

export const QUICKSELECT_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [7, 10, 4, 3, 20, 15]',
    values: QUICKSELECT_DEFAULT,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [2, 2, 5, 8]',
    values: QUICKSELECT_DUPLICATES,
  },
  {
    id: 'duplicate-heavy',
    label: 'Many 5s [5, 5, 2, 5, 8, 5, 5, 1]',
    values: QUICKSELECT_DUPLICATE_HEAVY,
  },
  {
    id: 'negatives',
    label: 'Negatives [-5, -1, -3, 0, 2]',
    values: QUICKSELECT_NEGATIVES,
  },
  {
    id: 'equals',
    label: 'All equal [4, 4, 4, 4]',
    values: QUICKSELECT_EQUALS,
  },
  {
    id: 'sorted',
    label: 'Sorted [1, 2, 3, 4, 5, 6]',
    values: QUICKSELECT_SORTED,
  },
  {
    id: 'reversed',
    label: 'Reversed [6, 5, 4, 3, 2, 1]',
    values: QUICKSELECT_REVERSED,
  },
] as const

export const DEFAULT_RANDOM_SEED = 42

/** Safety cap so a buggy Hoare loop cannot hang tests or the playground. */
export const HOARE_ITERATION_LIMIT = 10_000

export class QuickselectError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuickselectError'
  }
}

function clone(array: readonly number[]): number[] {
  return [...array]
}

function swap(
  array: number[],
  a: number,
  b: number,
  counters?: OperationCounters,
) {
  if (a === b) {
    return
  }
  ;[array[a], array[b]] = [array[b]!, array[a]!]
  if (counters) {
    counters.swaps += 1
  }
}

export function createEmptyCounters(): OperationCounters {
  return { comparisons: 0, swaps: 0 }
}

/**
 * Linear congruential generator. Returns values in [0, 1).
 * Used by tests and the playground so randomized pivots stay reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

export function defaultPivotStrategy(scheme: PartitionScheme): PivotStrategy {
  return scheme === 'hoare' ? 'first' : 'last'
}

function clampIndex(index: number, low: number, high: number): number {
  return Math.min(Math.max(index, low), high)
}

export function choosePivotIndex(
  low: number,
  high: number,
  strategy: PivotStrategy,
  rng: () => number,
): number {
  if (low === high) {
    return low
  }
  if (strategy === 'first') {
    return low
  }
  if (strategy === 'last') {
    return high
  }
  const span = high - low + 1
  const sample = rng()
  const unit = Number.isFinite(sample) ? sample : 0
  const offset = Math.floor(unit * span)
  return low + clampIndex(offset, 0, span - 1)
}

function wrapValidation<T>(fn: () => T): T {
  try {
    return fn()
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Invalid Quickselect input.'
    throw new QuickselectError(message)
  }
}

export function assertQuickselectInput(
  array: readonly number[],
  k: number,
): void {
  wrapValidation(() => {
    assertIntegerArray(array)
    assertValidK(array.length, k)
  })
}

export function assertTargetIndex(n: number, index: number): void {
  if (n <= 0) {
    throw new QuickselectError(
      'Cannot select an order statistic from an empty array.',
    )
  }
  if (!Number.isInteger(index) || index < 0 || index >= n) {
    throw new QuickselectError(
      `Target index must be between 0 and ${n - 1} inclusive.`,
    )
  }
}

/**
 * Lomuto partition using the last element as pivot.
 * Values ≤ pivot move left; values > pivot stay right.
 * Mutates `array` and returns the pivot’s final index.
 */
export function lomutoPartition(
  array: number[],
  low: number,
  high: number,
  counters?: OperationCounters,
): number {
  if (low > high) {
    throw new QuickselectError('Lomuto partition requires low ≤ high.')
  }
  if (low === high) {
    return low
  }

  const pivot = array[high]!
  let i = low - 1

  for (let j = low; j < high; j += 1) {
    if (counters) {
      counters.comparisons += 1
    }
    if (array[j]! <= pivot) {
      i += 1
      swap(array, i, j, counters)
    }
  }

  swap(array, i + 1, high, counters)
  return i + 1
}

/**
 * Hoare partition using the first element as pivot.
 * Returns a split index j, not necessarily the pivot’s final position.
 * Afterward, [low..j] values are ≤ pivot and [j+1..high] values are ≥ pivot.
 * Mutates `array`.
 */
export function hoarePartition(
  array: number[],
  low: number,
  high: number,
  counters?: OperationCounters,
): number {
  if (low > high) {
    throw new QuickselectError('Hoare partition requires low ≤ high.')
  }
  if (low === high) {
    return low
  }

  const pivot = array[low]!
  let i = low - 1
  let j = high + 1
  let iterations = 0

  while (true) {
    iterations += 1
    if (iterations > HOARE_ITERATION_LIMIT) {
      throw new QuickselectError(
        'Hoare partition exceeded the iteration limit; pointers failed to progress.',
      )
    }

    do {
      i += 1
      if (i <= high) {
        if (counters) {
          counters.comparisons += 1
        }
      }
    } while (i <= high && array[i]! < pivot)

    do {
      j -= 1
      if (j >= low) {
        if (counters) {
          counters.comparisons += 1
        }
      }
    } while (j >= low && array[j]! > pivot)

    if (i >= j) {
      return j
    }
    swap(array, i, j, counters)
  }
}

/**
 * Dutch National Flag three-way partition around `pivot`.
 * Regions after return:
 * - [low..lt-1]  values < pivot
 * - [lt..gt]     values = pivot
 * - [gt+1..high] values > pivot
 * Mutates `array`.
 */
export function threeWayPartition(
  array: number[],
  low: number,
  high: number,
  pivot: number,
  counters?: OperationCounters,
): ThreeWayBounds {
  if (low > high) {
    throw new QuickselectError('Three-way partition requires low ≤ high.')
  }

  let lt = low
  let i = low
  let gt = high

  while (i <= gt) {
    if (counters) {
      counters.comparisons += 1
    }
    const value = array[i]!
    if (value < pivot) {
      swap(array, lt, i, counters)
      lt += 1
      i += 1
    } else if (value > pivot) {
      swap(array, i, gt, counters)
      gt -= 1
    } else {
      i += 1
    }
  }

  return { lt, gt, pivot }
}

export function lomutoInvariantHolds(
  array: readonly number[],
  low: number,
  high: number,
  pivotIndex: number,
): boolean {
  if (pivotIndex < low || pivotIndex > high) {
    return false
  }
  const pivot = array[pivotIndex]!
  for (let i = low; i < pivotIndex; i += 1) {
    if (array[i]! > pivot) {
      return false
    }
  }
  for (let i = pivotIndex + 1; i <= high; i += 1) {
    if (array[i]! <= pivot) {
      return false
    }
  }
  return true
}

export function hoareInvariantHolds(
  array: readonly number[],
  low: number,
  high: number,
  boundary: number,
  pivot: number,
): boolean {
  if (boundary < low || boundary > high) {
    return false
  }
  for (let i = low; i <= boundary; i += 1) {
    if (array[i]! > pivot) {
      return false
    }
  }
  for (let i = boundary + 1; i <= high; i += 1) {
    if (array[i]! < pivot) {
      return false
    }
  }
  return true
}

export function threeWayInvariantHolds(
  array: readonly number[],
  low: number,
  high: number,
  bounds: ThreeWayBounds,
): boolean {
  if (bounds.lt < low || bounds.gt > high || bounds.lt > bounds.gt + 1) {
    return false
  }
  for (let i = low; i < bounds.lt; i += 1) {
    if (array[i]! >= bounds.pivot) {
      return false
    }
  }
  for (let i = bounds.lt; i <= bounds.gt; i += 1) {
    if (array[i]! !== bounds.pivot) {
      return false
    }
  }
  for (let i = bounds.gt + 1; i <= high; i += 1) {
    if (array[i]! <= bounds.pivot) {
      return false
    }
  }
  return true
}

function placePivotForScheme(
  array: number[],
  low: number,
  high: number,
  scheme: PartitionScheme,
  strategy: PivotStrategy,
  rng: () => number,
  counters?: OperationCounters,
): number {
  const pivotIndex = choosePivotIndex(low, high, strategy, rng)
  if (scheme === 'lomuto') {
    swap(array, pivotIndex, high, counters)
    return high
  }
  if (scheme === 'hoare') {
    swap(array, pivotIndex, low, counters)
    return low
  }
  return pivotIndex
}

function resolveScheme(options: QuickselectOptions): PartitionScheme {
  return options.scheme ?? 'lomuto'
}

function resolvePivotStrategy(
  scheme: PartitionScheme,
  options: QuickselectOptions,
): PivotStrategy {
  return options.pivotStrategy ?? defaultPivotStrategy(scheme)
}

function resolveRng(options: QuickselectOptions): () => number {
  return options.rng ?? Math.random
}

/**
 * Iterative Quickselect on a working copy.
 * Average O(n); worst-case O(n²). Auxiliary O(1) besides the copy.
 */
export function quickSelectIndex(
  array: readonly number[],
  index: number,
  options: QuickselectOptions = {},
): number {
  wrapValidation(() => assertIntegerArray(array))
  assertTargetIndex(array.length, index)

  const working = clone(array)
  const scheme = resolveScheme(options)
  const strategy = resolvePivotStrategy(scheme, options)
  const rng = resolveRng(options)
  let low = 0
  let high = working.length - 1

  while (low < high) {
    const placed = placePivotForScheme(
      working,
      low,
      high,
      scheme,
      strategy,
      rng,
    )

    if (scheme === 'lomuto') {
      const pivotIndex = lomutoPartition(working, low, high)
      if (pivotIndex === index) {
        return working[pivotIndex]!
      }
      if (pivotIndex < index) {
        low = pivotIndex + 1
      } else {
        high = pivotIndex - 1
      }
      continue
    }

    if (scheme === 'hoare') {
      const boundary = hoarePartition(working, low, high)
      if (boundary < low || boundary >= high) {
        throw new QuickselectError(
          'Hoare partition did not shrink the search interval.',
        )
      }
      if (index <= boundary) {
        high = boundary
      } else {
        low = boundary + 1
      }
      continue
    }

    const pivot = working[placed]!
    const bounds = threeWayPartition(working, low, high, pivot)
    if (index < bounds.lt) {
      high = bounds.lt - 1
    } else if (index > bounds.gt) {
      low = bounds.gt + 1
    } else {
      return pivot
    }
  }

  return working[low]!
}

export function quickSelectWithStats(
  array: readonly number[],
  index: number,
  options: QuickselectOptions = {},
): Omit<QuickselectStats, 'k' | 'kind' | 'targetIndex'> & {
  targetIndex: number
} {
  wrapValidation(() => assertIntegerArray(array))
  assertTargetIndex(array.length, index)

  const working = clone(array)
  const scheme = resolveScheme(options)
  const strategy = resolvePivotStrategy(scheme, options)
  const rng = resolveRng(options)
  const counters = createEmptyCounters()
  let partitions = 0
  let low = 0
  let high = working.length - 1

  while (low < high) {
    partitions += 1
    const placed = placePivotForScheme(
      working,
      low,
      high,
      scheme,
      strategy,
      rng,
      counters,
    )

    if (scheme === 'lomuto') {
      const pivotIndex = lomutoPartition(working, low, high, counters)
      if (pivotIndex === index) {
        return {
          value: working[pivotIndex]!,
          n: array.length,
          targetIndex: index,
          scheme,
          pivotStrategy: strategy,
          partitions,
          comparisons: counters.comparisons,
          swaps: counters.swaps,
        }
      }
      if (pivotIndex < index) {
        low = pivotIndex + 1
      } else {
        high = pivotIndex - 1
      }
      continue
    }

    if (scheme === 'hoare') {
      const boundary = hoarePartition(working, low, high, counters)
      if (boundary < low || boundary >= high) {
        throw new QuickselectError(
          'Hoare partition did not shrink the search interval.',
        )
      }
      if (index <= boundary) {
        high = boundary
      } else {
        low = boundary + 1
      }
      continue
    }

    const pivot = working[placed]!
    const bounds = threeWayPartition(working, low, high, pivot, counters)
    if (index < bounds.lt) {
      high = bounds.lt - 1
    } else if (index > bounds.gt) {
      low = bounds.gt + 1
    } else {
      return {
        value: pivot,
        n: array.length,
        targetIndex: index,
        scheme,
        pivotStrategy: strategy,
        partitions,
        comparisons: counters.comparisons,
        swaps: counters.swaps,
      }
    }
  }

  return {
    value: working[low]!,
    n: array.length,
    targetIndex: index,
    scheme,
    pivotStrategy: strategy,
    partitions,
    comparisons: counters.comparisons,
    swaps: counters.swaps,
  }
}

export function kthByScheme(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
  options: QuickselectOptions = {},
): number {
  assertQuickselectInput(array, k)
  const index = wrapValidation(() => targetIndex(array.length, k, kind))
  return quickSelectIndex(array, index, options)
}

export function kthBySchemeWithStats(
  array: readonly number[],
  k: number,
  kind: OrderKind = 'smallest',
  options: QuickselectOptions = {},
): QuickselectStats {
  assertQuickselectInput(array, k)
  const index = wrapValidation(() => targetIndex(array.length, k, kind))
  const result = quickSelectWithStats(array, index, options)
  return {
    ...result,
    k,
    kind,
    targetIndex: index,
  }
}

export function kthSmallestByScheme(
  array: readonly number[],
  k: number,
  options: QuickselectOptions = {},
): number {
  return kthByScheme(array, k, 'smallest', options)
}

export function kthLargestByScheme(
  array: readonly number[],
  k: number,
  options: QuickselectOptions = {},
): number {
  return kthByScheme(array, k, 'largest', options)
}

export function comparePartitionSchemes(
  array: readonly number[],
  k: number,
  kind: OrderKind,
  pivotStrategy?: PivotStrategy,
  seed: number = DEFAULT_RANDOM_SEED,
): {
  lomuto: QuickselectStats
  hoare: QuickselectStats
  threeWay: QuickselectStats
  agree: boolean
} {
  const lomuto = kthBySchemeWithStats(array, k, kind, {
    scheme: 'lomuto',
    pivotStrategy: pivotStrategy ?? defaultPivotStrategy('lomuto'),
    rng: createSeededRng(seed),
  })
  const hoare = kthBySchemeWithStats(array, k, kind, {
    scheme: 'hoare',
    pivotStrategy: pivotStrategy ?? defaultPivotStrategy('hoare'),
    rng: createSeededRng(seed),
  })
  const threeWay = kthBySchemeWithStats(array, k, kind, {
    scheme: 'three-way',
    pivotStrategy: pivotStrategy ?? defaultPivotStrategy('three-way'),
    rng: createSeededRng(seed),
  })

  return {
    lomuto,
    hoare,
    threeWay,
    agree: lomuto.value === hoare.value && hoare.value === threeWay.value,
  }
}

/** Confirms the deep-dive Lomuto matches the Order Statistics implementation. */
export function lomutoMatchesOrderStatistics(
  values: readonly number[],
  low: number,
  high: number,
): boolean {
  const left = clone(values)
  const right = clone(values)
  const a = lomutoPartition(left, low, high)
  const b = orderStatisticsLomuto(right, low, high)
  return a === b && left.every((value, index) => value === right[index])
}

export function formatQuickselectSummary(
  array: readonly number[],
  stats: QuickselectStats,
): string {
  return `${rankLabel(stats.k, stats.kind)} of [${array.join(', ')}] = ${stats.value} (sorted index ${stats.targetIndex})`
}

export { rankLabel, targetIndex }
