/**
 * Square Root Decomposition — pure data-structure module.
 *
 * Divides an array into blocks of size ≈ √n, stores per-block aggregates
 * (sum and minimum), and answers inclusive range queries by combining
 * partial-element scans with full-block lookups. Point updates refresh the
 * affected block. Mutating helpers return immutable snapshots so visualization
 * history stays scrub-safe. Independent of React.
 */

/** Immutable Square Root Decomposition snapshot. */
export type SqrtDecompositionSnapshot = {
  /** Zero-based original values (length n). */
  readonly values: readonly number[]
  /** Block length B (positive integer when n > 0). */
  readonly blockSize: number
  /** Per-block sums; length ≈ ceil(n / B). */
  readonly blockSums: readonly number[]
  /** Per-block minima; length matches blockSums. */
  readonly blockMins: readonly number[]
}

export type QueryKind = 'sum' | 'min'

export type RangeContribution =
  | {
      readonly kind: 'element'
      readonly index: number
      readonly value: number
    }
  | {
      readonly kind: 'block'
      readonly block: number
      readonly left: number
      readonly right: number
      readonly value: number
    }

export type RangeQueryResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  readonly kind: QueryKind
  /** Ordered contributions that form the answer. */
  readonly contributions: readonly RangeContribution[]
  /** Zero-based indices scanned element-by-element (partial blocks). */
  readonly partialIndices: readonly number[]
  /** Block ids fully covered by the query. */
  readonly fullBlocks: readonly number[]
}

export type UpdateResult = {
  readonly ok: boolean
  readonly snapshot: SqrtDecompositionSnapshot
  readonly error: string | null
  readonly index: number | null
  readonly previousValue: number | null
  readonly newValue: number | null
  readonly delta: number | null
  readonly block: number | null
  readonly previousBlockSum: number | null
  readonly previousBlockMin: number | null
}

export const SQRT_DECOMPOSITION_DEFAULT_ARRAY = [
  2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1,
] as const

export const SQRT_DECOMPOSITION_DEFAULT_LEFT = 2

export const SQRT_DECOMPOSITION_DEFAULT_RIGHT = 9

export const SQRT_DECOMPOSITION_DEFAULT_UPDATE_INDEX = 4

export const SQRT_DECOMPOSITION_DEFAULT_UPDATE_VALUE = 10

export const SQRT_DECOMPOSITION_INCREASING = [
  1, 2, 3, 4, 5, 6, 7, 8, 9,
] as const

export const SQRT_DECOMPOSITION_WITH_NEGATIVES = [
  -3, 5, -1, 8, 0, -4, 2, -7,
] as const

export const SQRT_DECOMPOSITION_WITH_DUPLICATES = [
  3, 3, 7, 1, 7, 2, 3, 1,
] as const

export const SQRT_DECOMPOSITION_LARGER = [
  5, 1, 8, 3, 9, 2, 7, 4, 6, 0, 11, -2, 13, 4, 1, 8,
] as const

export const SQRT_DECOMPOSITION_SINGLE = [42] as const

export const SQRT_DECOMPOSITION_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1]',
    values: SQRT_DECOMPOSITION_DEFAULT_ARRAY,
  },
  {
    id: 'negatives',
    label: 'Negatives [-3, 5, -1, 8, 0, -4, 2, -7]',
    values: SQRT_DECOMPOSITION_WITH_NEGATIVES,
  },
  {
    id: 'increasing',
    label: 'Increasing [1..9]',
    values: SQRT_DECOMPOSITION_INCREASING,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [3, 3, 7, 1, 7, 2, 3, 1]',
    values: SQRT_DECOMPOSITION_WITH_DUPLICATES,
  },
  {
    id: 'larger',
    label: 'Larger (16 values)',
    values: SQRT_DECOMPOSITION_LARGER,
  },
  {
    id: 'single',
    label: 'Single element [42]',
    values: SQRT_DECOMPOSITION_SINGLE,
  },
  {
    id: 'empty',
    label: 'Empty array',
    values: [] as const,
  },
] as const

/** Default block size ≈ √n (at least 1 when n > 0). */
export function defaultBlockSize(n: number): number {
  if (!Number.isInteger(n) || n <= 0) {
    return 1
  }
  return Math.max(1, Math.floor(Math.sqrt(n)))
}

/** Number of blocks for length n and block size B. */
export function blockCount(n: number, blockSize: number): number {
  if (n <= 0 || blockSize <= 0) {
    return 0
  }
  return Math.ceil(n / blockSize)
}

/** Zero-based block id containing index i. */
export function blockIndex(index: number, blockSize: number): number {
  if (blockSize <= 0) {
    return 0
  }
  return Math.floor(index / blockSize)
}

/** Inclusive zero-based interval covered by a block. */
export function blockBounds(
  block: number,
  blockSize: number,
  n: number,
): { left: number; right: number } {
  const left = block * blockSize
  const right = Math.min(n - 1, left + blockSize - 1)
  return { left, right }
}

/**
 * Normalize a requested block size.
 * Falls back to √n when omitted, non-finite, or non-positive.
 */
export function resolveBlockSize(
  n: number,
  requested?: number | null,
): number {
  if (n <= 0) {
    return 1
  }
  if (
    requested === undefined ||
    requested === null ||
    !Number.isFinite(requested) ||
    !Number.isInteger(requested) ||
    requested <= 0
  ) {
    return defaultBlockSize(n)
  }
  return requested
}

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(
  snapshot: SqrtDecompositionSnapshot,
): SqrtDecompositionSnapshot {
  return {
    values: [...snapshot.values],
    blockSize: snapshot.blockSize,
    blockSums: [...snapshot.blockSums],
    blockMins: [...snapshot.blockMins],
  }
}

/** Empty decomposition. */
export function clear(): SqrtDecompositionSnapshot {
  return {
    values: [],
    blockSize: 1,
    blockSums: [],
    blockMins: [],
  }
}

export function getValues(
  snapshot: SqrtDecompositionSnapshot,
): readonly number[] {
  return snapshot.values
}

export function getBlockSize(snapshot: SqrtDecompositionSnapshot): number {
  return snapshot.blockSize
}

export function getBlockAggregates(snapshot: SqrtDecompositionSnapshot): {
  readonly sums: readonly number[]
  readonly mins: readonly number[]
} {
  return {
    sums: snapshot.blockSums,
    mins: snapshot.blockMins,
  }
}

export function getSnapshot(
  snapshot: SqrtDecompositionSnapshot,
): SqrtDecompositionSnapshot {
  return cloneSnapshot(snapshot)
}

export function isEmpty(snapshot: SqrtDecompositionSnapshot): boolean {
  return snapshot.values.length === 0
}

export function size(snapshot: SqrtDecompositionSnapshot): number {
  return snapshot.values.length
}

export function isValidIndex(
  values: readonly number[],
  index: number,
): boolean {
  return Number.isInteger(index) && index >= 0 && index < values.length
}

export function isValidRange(
  values: readonly number[],
  left: number,
  right: number,
): boolean {
  if (values.length === 0) {
    return false
  }
  if (!Number.isInteger(left) || !Number.isInteger(right)) {
    return false
  }
  return left >= 0 && right < values.length && left <= right
}

/** Brute-force inclusive range sum. */
export function naiveRangeSum(
  values: readonly number[],
  left: number,
  right: number,
): number {
  if (!isValidRange(values, left, right)) {
    return 0
  }
  let sum = 0
  for (let i = left; i <= right; i += 1) {
    sum += values[i]!
  }
  return sum
}

/** Brute-force inclusive range minimum. */
export function naiveRangeMin(
  values: readonly number[],
  left: number,
  right: number,
): number {
  if (!isValidRange(values, left, right)) {
    return Number.POSITIVE_INFINITY
  }
  let min = values[left]!
  for (let i = left + 1; i <= right; i += 1) {
    min = Math.min(min, values[i]!)
  }
  return min
}

function recomputeBlockAggregates(
  values: readonly number[],
  blockSize: number,
): { sums: number[]; mins: number[] } {
  const n = values.length
  const count = blockCount(n, blockSize)
  const sums: number[] = []
  const mins: number[] = []

  for (let b = 0; b < count; b += 1) {
    const { left, right } = blockBounds(b, blockSize, n)
    let sum = 0
    let min = values[left]!
    for (let i = left; i <= right; i += 1) {
      const value = values[i]!
      sum += value
      if (value < min) {
        min = value
      }
    }
    sums.push(sum)
    mins.push(min)
  }

  return { sums, mins }
}

/**
 * Build block aggregates for `values`.
 * When `blockSize` is omitted or invalid, uses floor(√n).
 */
export function build(
  values: readonly number[],
  blockSize?: number | null,
): SqrtDecompositionSnapshot {
  const copied = [...values]
  const n = copied.length
  if (n === 0) {
    return clear()
  }

  const B = resolveBlockSize(n, blockSize)
  const aggregates = recomputeBlockAggregates(copied, B)

  return {
    values: copied,
    blockSize: B,
    blockSums: aggregates.sums,
    blockMins: aggregates.mins,
  }
}

/**
 * Rebuild with a new block size while keeping the same values.
 */
export function withBlockSize(
  snapshot: SqrtDecompositionSnapshot,
  blockSize?: number | null,
): SqrtDecompositionSnapshot {
  return build(snapshot.values, blockSize)
}

/**
 * Inclusive range sum on [left, right] (zero-based).
 *
 * Processing order:
 * 1. Scan leftover elements at the start until a block boundary.
 * 2. Add precomputed sums for completely covered blocks (O(1) each).
 * 3. Scan leftover elements in the trailing partial block.
 */
export function rangeSum(
  snapshot: SqrtDecompositionSnapshot,
  left: number,
  right: number,
): RangeQueryResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Square Root Decomposition.',
      kind: 'sum',
      contributions: [],
      partialIndices: [],
      fullBlocks: [],
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      kind: 'sum',
      contributions: [],
      partialIndices: [],
      fullBlocks: [],
    }
  }

  const { values, blockSize, blockSums } = snapshot
  const n = values.length
  const contributions: RangeContribution[] = []
  const partialIndices: number[] = []
  const fullBlocks: number[] = []
  let sum = 0
  let i = left

  while (i <= right && i % blockSize !== 0) {
    const value = values[i]!
    contributions.push({ kind: 'element', index: i, value })
    partialIndices.push(i)
    sum += value
    i += 1
  }

  while (i + blockSize - 1 <= right) {
    const block = blockIndex(i, blockSize)
    const bounds = blockBounds(block, blockSize, n)
    const value = blockSums[block]!
    contributions.push({
      kind: 'block',
      block,
      left: bounds.left,
      right: bounds.right,
      value,
    })
    fullBlocks.push(block)
    sum += value
    i += blockSize
  }

  while (i <= right) {
    const value = values[i]!
    contributions.push({ kind: 'element', index: i, value })
    partialIndices.push(i)
    sum += value
    i += 1
  }

  return {
    ok: true,
    value: sum,
    error: null,
    kind: 'sum',
    contributions,
    partialIndices,
    fullBlocks,
  }
}

/**
 * Inclusive range minimum on [left, right] (zero-based).
 * Same three-way structure as rangeSum, using block minima for full blocks.
 */
export function rangeMin(
  snapshot: SqrtDecompositionSnapshot,
  left: number,
  right: number,
): RangeQueryResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Square Root Decomposition.',
      kind: 'min',
      contributions: [],
      partialIndices: [],
      fullBlocks: [],
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      kind: 'min',
      contributions: [],
      partialIndices: [],
      fullBlocks: [],
    }
  }

  const { values, blockSize, blockMins } = snapshot
  const n = values.length
  const contributions: RangeContribution[] = []
  const partialIndices: number[] = []
  const fullBlocks: number[] = []
  let min = Number.POSITIVE_INFINITY
  let i = left

  while (i <= right && i % blockSize !== 0) {
    const value = values[i]!
    contributions.push({ kind: 'element', index: i, value })
    partialIndices.push(i)
    min = Math.min(min, value)
    i += 1
  }

  while (i + blockSize - 1 <= right) {
    const block = blockIndex(i, blockSize)
    const bounds = blockBounds(block, blockSize, n)
    const value = blockMins[block]!
    contributions.push({
      kind: 'block',
      block,
      left: bounds.left,
      right: bounds.right,
      value,
    })
    fullBlocks.push(block)
    min = Math.min(min, value)
    i += blockSize
  }

  while (i <= right) {
    const value = values[i]!
    contributions.push({ kind: 'element', index: i, value })
    partialIndices.push(i)
    min = Math.min(min, value)
    i += 1
  }

  return {
    ok: true,
    value: min,
    error: null,
    kind: 'min',
    contributions,
    partialIndices,
    fullBlocks,
  }
}

/**
 * Point update: set values[index] = newValue.
 *
 * Sum aggregate uses a delta (O(1)).
 * Minimum aggregate rescans the affected block (O(B)).
 */
export function update(
  snapshot: SqrtDecompositionSnapshot,
  index: number,
  newValue: number,
): UpdateResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Cannot update an empty Square Root Decomposition.',
      index: null,
      previousValue: null,
      newValue: null,
      delta: null,
      block: null,
      previousBlockSum: null,
      previousBlockMin: null,
    }
  }

  if (!isValidIndex(snapshot.values, index)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: `Invalid index ${index} for array length ${snapshot.values.length}.`,
      index: null,
      previousValue: null,
      newValue: null,
      delta: null,
      block: null,
      previousBlockSum: null,
      previousBlockMin: null,
    }
  }

  if (!Number.isFinite(newValue)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Value must be a finite number.',
      index: null,
      previousValue: null,
      newValue: null,
      delta: null,
      block: null,
      previousBlockSum: null,
      previousBlockMin: null,
    }
  }

  const previousValue = snapshot.values[index]!
  const delta = newValue - previousValue
  const block = blockIndex(index, snapshot.blockSize)
  const previousBlockSum = snapshot.blockSums[block]!
  const previousBlockMin = snapshot.blockMins[block]!

  if (delta === 0) {
    return {
      ok: true,
      snapshot: cloneSnapshot(snapshot),
      error: null,
      index,
      previousValue,
      newValue,
      delta: 0,
      block,
      previousBlockSum,
      previousBlockMin,
    }
  }

  const nextValues = [...snapshot.values]
  nextValues[index] = newValue
  const nextSums = [...snapshot.blockSums]
  const nextMins = [...snapshot.blockMins]

  // O(1) sum refresh via delta.
  nextSums[block] = previousBlockSum + delta

  // O(B) minimum refresh — must rescan the block.
  const bounds = blockBounds(block, snapshot.blockSize, nextValues.length)
  let min = nextValues[bounds.left]!
  for (let i = bounds.left + 1; i <= bounds.right; i += 1) {
    min = Math.min(min, nextValues[i]!)
  }
  nextMins[block] = min

  return {
    ok: true,
    snapshot: {
      values: nextValues,
      blockSize: snapshot.blockSize,
      blockSums: nextSums,
      blockMins: nextMins,
    },
    error: null,
    index,
    previousValue,
    newValue,
    delta,
    block,
    previousBlockSum,
    previousBlockMin,
  }
}

/**
 * Analytical work estimate for a range query with block size B.
 * Counts partial elements scanned plus full blocks touched — not a wall-clock
 * benchmark.
 */
export function estimateQueryWork(
  n: number,
  blockSize: number,
  left: number,
  right: number,
): {
  readonly blockSize: number
  readonly blockCount: number
  readonly partialElements: number
  readonly fullBlocks: number
  readonly totalWork: number
} | null {
  if (
    !Number.isInteger(n) ||
    n <= 0 ||
    !Number.isInteger(blockSize) ||
    blockSize <= 0 ||
    !Number.isInteger(left) ||
    !Number.isInteger(right) ||
    left < 0 ||
    right >= n ||
    left > right
  ) {
    return null
  }

  let i = left
  let partialElements = 0
  let fullBlocks = 0

  while (i <= right && i % blockSize !== 0) {
    partialElements += 1
    i += 1
  }
  while (i + blockSize - 1 <= right) {
    fullBlocks += 1
    i += blockSize
  }
  while (i <= right) {
    partialElements += 1
    i += 1
  }

  return {
    blockSize,
    blockCount: blockCount(n, blockSize),
    partialElements,
    fullBlocks,
    totalWork: partialElements + fullBlocks,
  }
}

/** Compare a few block sizes for the same query — educational only. */
export function compareBlockSizes(
  n: number,
  left: number,
  right: number,
  candidates?: readonly number[],
): readonly NonNullable<ReturnType<typeof estimateQueryWork>>[] {
  const sizes =
    candidates && candidates.length > 0
      ? candidates
      : [
          1,
          Math.max(1, Math.floor(Math.sqrt(n) / 2)),
          defaultBlockSize(n),
          Math.max(1, defaultBlockSize(n) * 2),
          Math.max(1, n),
        ]

  const unique = [...new Set(sizes.filter((b) => Number.isInteger(b) && b > 0))]
  const results: NonNullable<ReturnType<typeof estimateQueryWork>>[] = []
  for (const blockSize of unique) {
    const estimate = estimateQueryWork(n, blockSize, left, right)
    if (estimate) {
      results.push(estimate)
    }
  }
  return results
}

export function formatDecompositionSummary(
  snapshot: SqrtDecompositionSnapshot,
): string {
  if (snapshot.values.length === 0) {
    return 'empty Square Root Decomposition'
  }
  return `√decomp n=${snapshot.values.length} B=${snapshot.blockSize} blocks=${snapshot.blockSums.length} sums=[${snapshot.blockSums.join(', ')}] mins=[${snapshot.blockMins.join(', ')}]`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores immutable snapshots; methods do not share mutable history.
 */
export class SqrtDecomposition {
  private snapshot: SqrtDecompositionSnapshot

  constructor(
    values?: readonly number[],
    blockSize?: number | null,
  ) {
    if (Array.isArray(values)) {
      this.snapshot = build(values, blockSize)
      return
    }
    this.snapshot = clear()
  }

  build(
    values: readonly number[],
    blockSize?: number | null,
  ): SqrtDecompositionSnapshot {
    this.snapshot = build(values, blockSize)
    return this.getSnapshot()
  }

  rangeSum(left: number, right: number): RangeQueryResult {
    return rangeSum(this.snapshot, left, right)
  }

  rangeMin(left: number, right: number): RangeQueryResult {
    return rangeMin(this.snapshot, left, right)
  }

  update(index: number, newValue: number): SqrtDecompositionSnapshot {
    const result = update(this.snapshot, index, newValue)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getSnapshot()
  }

  getValues(): readonly number[] {
    return [...this.snapshot.values]
  }

  getBlockSize(): number {
    return this.snapshot.blockSize
  }

  getBlockAggregates(): {
    readonly sums: readonly number[]
    readonly mins: readonly number[]
  } {
    return {
      sums: [...this.snapshot.blockSums],
      mins: [...this.snapshot.blockMins],
    }
  }

  getSnapshot(): SqrtDecompositionSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  clear(): void {
    this.snapshot = clear()
  }
}
