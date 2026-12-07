/**
 * Fenwick Tree (Binary Indexed Tree) — pure data-structure module.
 *
 * Supports prefix sums, point updates, and range sums in O(log n) using
 * `lowbit(i) = i & -i` navigation on a one-based internal array. Public APIs
 * use zero-based indices. Mutating helpers return immutable snapshots so
 * visualization history stays scrub-safe. Independent of React.
 */

/** Immutable Fenwick Tree snapshot. */
export type FenwickTreeSnapshot = {
  /** Zero-based original values (length n). */
  readonly values: readonly number[]
  /**
   * One-based BIT array of length n + 1.
   * Index 0 is unused padding so `tree[i]` matches textbook one-based indexing.
   */
  readonly tree: readonly number[]
}

export type PrefixSumResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  /** One-based BIT indices visited during the walk. */
  readonly visited: readonly number[]
}

export type RangeSumResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  readonly leftPrefix: PrefixSumResult | null
  readonly rightPrefix: PrefixSumResult | null
}

export type UpdateResult = {
  readonly ok: boolean
  readonly snapshot: FenwickTreeSnapshot
  readonly error: string | null
  /** One-based BIT indices updated. */
  readonly visited: readonly number[]
  readonly delta: number | null
}

export const FENWICK_TREE_DEFAULT_ARRAY = [2, 1, 3, 4, 5, 2, 1, 6] as const

export const FENWICK_TREE_DEFAULT_PREFIX_INDEX = 4

export const FENWICK_TREE_DEFAULT_LEFT = 1

export const FENWICK_TREE_DEFAULT_RIGHT = 4

export const FENWICK_TREE_WITH_NEGATIVES = [-3, 5, -1, 8, 0, -4] as const

export const FENWICK_TREE_WITH_DUPLICATES = [3, 3, 7, 1, 7, 2] as const

export const FENWICK_TREE_ALL_ZEROS = [0, 0, 0, 0, 0] as const

export const FENWICK_TREE_SINGLE = [42] as const

export const FENWICK_TREE_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [2, 1, 3, 4, 5, 2, 1, 6]',
    values: FENWICK_TREE_DEFAULT_ARRAY,
  },
  {
    id: 'negatives',
    label: 'Negatives [-3, 5, -1, 8, 0, -4]',
    values: FENWICK_TREE_WITH_NEGATIVES,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [3, 3, 7, 1, 7, 2]',
    values: FENWICK_TREE_WITH_DUPLICATES,
  },
  {
    id: 'zeros',
    label: 'All zeros [0, 0, 0, 0, 0]',
    values: FENWICK_TREE_ALL_ZEROS,
  },
  {
    id: 'single',
    label: 'Single element [42]',
    values: FENWICK_TREE_SINGLE,
  },
  {
    id: 'empty',
    label: 'Empty array',
    values: [] as const,
  },
] as const

/** Least significant set bit: `i & -i` (one-based positive integer). */
export function lowbit(i: number): number {
  return i & -i
}

/** Binary string for a non-negative integer (no leading zeros except for 0). */
export function toBinary(value: number): string {
  if (!Number.isInteger(value) || value < 0) {
    return String(value)
  }
  return value.toString(2)
}

/**
 * Inclusive one-based interval stored at BIT position `i`.
 * Position `i` covers `[i - lowbit(i) + 1, i]`.
 */
export function coveredInterval(
  i: number,
): { left: number; right: number } | null {
  if (!Number.isInteger(i) || i <= 0) {
    return null
  }
  const bit = lowbit(i)
  return { left: i - bit + 1, right: i }
}

/** Zero-based inclusive interval covered by one-based BIT index `i`. */
export function coveredIntervalZeroBased(
  i: number,
): { left: number; right: number } | null {
  const interval = coveredInterval(i)
  if (!interval) {
    return null
  }
  return { left: interval.left - 1, right: interval.right - 1 }
}

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(
  snapshot: FenwickTreeSnapshot,
): FenwickTreeSnapshot {
  return {
    values: [...snapshot.values],
    tree: [...snapshot.tree],
  }
}

/** Empty Fenwick Tree. */
export function clear(): FenwickTreeSnapshot {
  return {
    values: [],
    tree: [0],
  }
}

export function getValues(snapshot: FenwickTreeSnapshot): readonly number[] {
  return snapshot.values
}

/** BIT array including unused index 0. */
export function getTreeArray(snapshot: FenwickTreeSnapshot): readonly number[] {
  return snapshot.tree
}

/** BIT values for positions 1..n (drops the unused pad). */
export function getTreeValues(snapshot: FenwickTreeSnapshot): readonly number[] {
  return snapshot.tree.slice(1)
}

export function isEmpty(snapshot: FenwickTreeSnapshot): boolean {
  return snapshot.values.length === 0
}

export function size(snapshot: FenwickTreeSnapshot): number {
  return snapshot.values.length
}

export function isValidIndex(
  values: readonly number[],
  index: number,
): boolean {
  return (
    Number.isInteger(index) && index >= 0 && index < values.length
  )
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

/** Brute-force prefix sum of values[0..index] inclusive (zero-based). */
export function naivePrefixSum(
  values: readonly number[],
  index: number,
): number {
  if (!isValidIndex(values, index)) {
    return 0
  }
  let sum = 0
  for (let i = 0; i <= index; i += 1) {
    sum += values[i]!
  }
  return sum
}

/** Brute-force inclusive range sum on [left, right] (zero-based). */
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

/**
 * Linear O(n) Fenwick construction.
 * Seed `tree[i] = values[i - 1]`, then propagate each position to its parent
 * `i + lowbit(i)` once — each edge is touched a constant number of times.
 */
export function build(values: readonly number[]): FenwickTreeSnapshot {
  const copied = [...values]
  const n = copied.length
  const tree = new Array<number>(n + 1).fill(0)

  for (let i = 1; i <= n; i += 1) {
    tree[i] = copied[i - 1]!
  }

  for (let i = 1; i <= n; i += 1) {
    const parent = i + lowbit(i)
    if (parent <= n) {
      tree[parent]! += tree[i]!
    }
  }

  return {
    values: copied,
    tree,
  }
}

/**
 * Prefix sum of values[0..index] inclusive using zero-based public index.
 * Internally walks one-based indices with `i -= lowbit(i)`.
 */
export function prefixSum(
  snapshot: FenwickTreeSnapshot,
  index: number,
): PrefixSumResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Fenwick Tree.',
      visited: [],
    }
  }

  if (!isValidIndex(snapshot.values, index)) {
    return {
      ok: false,
      value: null,
      error: `Invalid prefix index ${index} for array length ${snapshot.values.length}.`,
      visited: [],
    }
  }

  let i = index + 1
  let sum = 0
  const visited: number[] = []

  while (i > 0) {
    visited.push(i)
    sum += snapshot.tree[i]!
    i -= lowbit(i)
  }

  return {
    ok: true,
    value: sum,
    error: null,
    visited,
  }
}

/**
 * Inclusive range sum on [left, right] (zero-based):
 * `prefixSum(right) - prefixSum(left - 1)`, with left = 0 meaning only the
 * right prefix (subtract nothing).
 */
export function rangeSum(
  snapshot: FenwickTreeSnapshot,
  left: number,
  right: number,
): RangeSumResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Fenwick Tree.',
      leftPrefix: null,
      rightPrefix: null,
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      leftPrefix: null,
      rightPrefix: null,
    }
  }

  const rightPrefix = prefixSum(snapshot, right)
  if (!rightPrefix.ok || rightPrefix.value === null) {
    return {
      ok: false,
      value: null,
      error: rightPrefix.error,
      leftPrefix: null,
      rightPrefix,
    }
  }

  if (left === 0) {
    return {
      ok: true,
      value: rightPrefix.value,
      error: null,
      leftPrefix: null,
      rightPrefix,
    }
  }

  const leftPrefix = prefixSum(snapshot, left - 1)
  if (!leftPrefix.ok || leftPrefix.value === null) {
    return {
      ok: false,
      value: null,
      error: leftPrefix.error,
      leftPrefix,
      rightPrefix,
    }
  }

  return {
    ok: true,
    value: rightPrefix.value - leftPrefix.value,
    error: null,
    leftPrefix,
    rightPrefix,
  }
}

/**
 * Point update: add `delta` to values[index] (zero-based).
 * Propagates with `i += lowbit(i)` on the one-based BIT.
 */
export function update(
  snapshot: FenwickTreeSnapshot,
  index: number,
  delta: number,
): UpdateResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Cannot update an empty Fenwick Tree.',
      visited: [],
      delta: null,
    }
  }

  if (!isValidIndex(snapshot.values, index)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: `Invalid index ${index} for array length ${snapshot.values.length}.`,
      visited: [],
      delta: null,
    }
  }

  if (!Number.isFinite(delta)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Delta must be a finite number.',
      visited: [],
      delta: null,
    }
  }

  if (delta === 0) {
    return {
      ok: true,
      snapshot: cloneSnapshot(snapshot),
      error: null,
      visited: [],
      delta: 0,
    }
  }

  const nextValues = [...snapshot.values]
  nextValues[index] = nextValues[index]! + delta
  const nextTree = [...snapshot.tree]
  const n = nextValues.length
  let i = index + 1
  const visited: number[] = []

  while (i <= n) {
    visited.push(i)
    nextTree[i] = nextTree[i]! + delta
    i += lowbit(i)
  }

  return {
    ok: true,
    snapshot: {
      values: nextValues,
      tree: nextTree,
    },
    error: null,
    visited,
    delta,
  }
}

/**
 * Set values[index] to `value` by computing the delta from the previous value.
 */
export function set(
  snapshot: FenwickTreeSnapshot,
  index: number,
  value: number,
): UpdateResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Cannot set a value on an empty Fenwick Tree.',
      visited: [],
      delta: null,
    }
  }

  if (!isValidIndex(snapshot.values, index)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: `Invalid index ${index} for array length ${snapshot.values.length}.`,
      visited: [],
      delta: null,
    }
  }

  if (!Number.isFinite(value)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Value must be a finite number.',
      visited: [],
      delta: null,
    }
  }

  const previous = snapshot.values[index]!
  const delta = value - previous
  return update(snapshot, index, delta)
}

export function formatTreeSummary(snapshot: FenwickTreeSnapshot): string {
  if (snapshot.values.length === 0) {
    return 'empty Fenwick Tree'
  }
  return `Fenwick n=${snapshot.values.length} bit=[${getTreeValues(snapshot).join(', ')}]`
}

/**
 * Count inversions with a Fenwick frequency tree over compressed ranks.
 * An inversion is a pair (i, j) with i < j and values[i] > values[j].
 */
export function countInversions(values: readonly number[]): number {
  if (values.length <= 1) {
    return 0
  }

  const sortedUnique = [...new Set(values)].sort((a, b) => a - b)
  const rank = new Map<number, number>()
  for (let i = 0; i < sortedUnique.length; i += 1) {
    rank.set(sortedUnique[i]!, i)
  }

  let snapshot = build(new Array<number>(sortedUnique.length).fill(0))
  let inversions = 0

  for (let i = values.length - 1; i >= 0; i -= 1) {
    const r = rank.get(values[i]!)!
    if (r > 0) {
      const smaller = prefixSum(snapshot, r - 1)
      inversions += smaller.value ?? 0
    }
    const add = update(snapshot, r, 1)
    snapshot = add.snapshot
  }

  return inversions
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores immutable snapshots; methods do not share mutable history.
 */
export class FenwickTree {
  private snapshot: FenwickTreeSnapshot

  constructor(sizeOrValues?: number | readonly number[]) {
    if (typeof sizeOrValues === 'number') {
      if (!Number.isInteger(sizeOrValues) || sizeOrValues < 0) {
        this.snapshot = clear()
        return
      }
      this.snapshot = build(new Array<number>(sizeOrValues).fill(0))
      return
    }
    if (Array.isArray(sizeOrValues)) {
      this.snapshot = build(sizeOrValues)
      return
    }
    this.snapshot = clear()
  }

  build(values: readonly number[]): FenwickTreeSnapshot {
    this.snapshot = build(values)
    return this.getTreeSnapshot()
  }

  update(index: number, delta: number): FenwickTreeSnapshot {
    const result = update(this.snapshot, index, delta)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getTreeSnapshot()
  }

  set(index: number, value: number): FenwickTreeSnapshot {
    const result = set(this.snapshot, index, value)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getTreeSnapshot()
  }

  prefixSum(index: number): PrefixSumResult {
    return prefixSum(this.snapshot, index)
  }

  rangeSum(left: number, right: number): RangeSumResult {
    return rangeSum(this.snapshot, left, right)
  }

  getValues(): readonly number[] {
    return [...this.snapshot.values]
  }

  getTreeArray(): readonly number[] {
    return [...this.snapshot.tree]
  }

  getTreeSnapshot(): FenwickTreeSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  clear(): void {
    this.snapshot = clear()
  }
}
