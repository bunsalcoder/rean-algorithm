/**
 * Sparse Table — pure data-structure module.
 *
 * Static range aggregate structure for idempotent merges (min / max / gcd).
 * Precomputes power-of-two intervals in O(n log n), then answers inclusive
 * queries in O(1) via two overlapping intervals of length 2^k.
 * The structure is static: changing values requires a full rebuild.
 * Mutating helpers return immutable snapshots so visualization history stays
 * scrub-safe. Independent of React.
 */

export type SparseTableKind = 'min' | 'max' | 'gcd'

/** Immutable Sparse Table snapshot. */
export type SparseTableSnapshot = {
  /** Zero-based original values (length n). */
  readonly values: readonly number[]
  readonly kind: SparseTableKind
  /**
   * `table[k][i]` = aggregate of `[i, i + 2^k - 1]`.
   * Level `k` only stores starts where the full power-of-two interval fits.
   */
  readonly table: readonly (readonly number[])[]
  /**
   * Precomputed `floor(log2(i))` for `i = 0..n`.
   * `logs[0]` and `logs[1]` are 0; for `i >= 2`, `logs[i] = logs[⌊i/2⌋] + 1`.
   */
  readonly logs: readonly number[]
}

export type QueryResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  /** `k = floor(log2(right - left + 1))`. */
  readonly k: number | null
  /** First overlapping interval `[left, left + 2^k - 1]`. */
  readonly intervalA: { left: number; right: number } | null
  /** Second overlapping interval `[right - 2^k + 1, right]`. */
  readonly intervalB: { left: number; right: number } | null
}

export const SPARSE_TABLE_DEFAULT_ARRAY = [4, 6, 1, 5, 7, 3, 2, 8] as const

export const SPARSE_TABLE_DEFAULT_LEFT = 1

export const SPARSE_TABLE_DEFAULT_RIGHT = 5

export const SPARSE_TABLE_INCREASING = [1, 2, 3, 4, 5, 6, 7, 8] as const

export const SPARSE_TABLE_DECREASING = [8, 7, 6, 5, 4, 3, 2, 1] as const

export const SPARSE_TABLE_WITH_NEGATIVES = [-3, 5, -1, 8, 0, -4] as const

export const SPARSE_TABLE_WITH_DUPLICATES = [3, 3, 7, 1, 7, 2] as const

export const SPARSE_TABLE_SINGLE = [42] as const

export const SPARSE_TABLE_GCD_FRIENDLY = [12, 18, 24, 30, 36, 42] as const

export const SPARSE_TABLE_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [4, 6, 1, 5, 7, 3, 2, 8]',
    values: SPARSE_TABLE_DEFAULT_ARRAY,
  },
  {
    id: 'increasing',
    label: 'Increasing [1, 2, 3, 4, 5, 6, 7, 8]',
    values: SPARSE_TABLE_INCREASING,
  },
  {
    id: 'decreasing',
    label: 'Decreasing [8, 7, 6, 5, 4, 3, 2, 1]',
    values: SPARSE_TABLE_DECREASING,
  },
  {
    id: 'negatives',
    label: 'Negatives [-3, 5, -1, 8, 0, -4]',
    values: SPARSE_TABLE_WITH_NEGATIVES,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [3, 3, 7, 1, 7, 2]',
    values: SPARSE_TABLE_WITH_DUPLICATES,
  },
  {
    id: 'gcd-friendly',
    label: 'GCD-friendly [12, 18, 24, 30, 36, 42]',
    values: SPARSE_TABLE_GCD_FRIENDLY,
  },
  {
    id: 'single',
    label: 'Single element [42]',
    values: SPARSE_TABLE_SINGLE,
  },
  {
    id: 'empty',
    label: 'Empty array',
    values: [] as const,
  },
] as const

/**
 * Greatest common divisor via Euclidean algorithm.
 * Negatives are normalized with Math.abs; gcd(0, 0) = 0.
 */
export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const next = x % y
    x = y
    y = next
  }
  return x
}

/** Neutral / identity value for a merge kind (used by naive scans). */
export function identityFor(kind: SparseTableKind): number {
  switch (kind) {
    case 'min':
      return Number.POSITIVE_INFINITY
    case 'max':
      return Number.NEGATIVE_INFINITY
    case 'gcd':
      return 0
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

/** Merge two aggregates according to kind. */
export function mergeValues(
  kind: SparseTableKind,
  left: number,
  right: number,
): number {
  switch (kind) {
    case 'min':
      return Math.min(left, right)
    case 'max':
      return Math.max(left, right)
    case 'gcd':
      return gcd(left, right)
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function kindLabel(kind: SparseTableKind): string {
  switch (kind) {
    case 'min':
      return 'Range Minimum'
    case 'max':
      return 'Range Maximum'
    case 'gcd':
      return 'Range GCD'
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function mergeSymbol(kind: SparseTableKind): string {
  switch (kind) {
    case 'min':
      return 'min'
    case 'max':
      return 'max'
    case 'gcd':
      return 'gcd'
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function formatAggregate(value: number): string {
  if (!Number.isFinite(value)) {
    return value > 0 ? '+∞' : '−∞'
  }
  return String(value)
}

/**
 * Floor of binary logarithm for a positive integer length.
 * Returns 0 for length ≤ 1.
 */
export function floorLog2(length: number): number {
  if (!Number.isInteger(length) || length <= 1) {
    return 0
  }
  let result = 0
  let value = length
  while (value > 1) {
    value >>= 1
    result += 1
  }
  return result
}

/**
 * Precompute `logs[i] = floor(log2(i))` for `i = 0..n`.
 * Recurrence: `logs[i] = logs[⌊i / 2⌋] + 1` for `i >= 2`.
 */
export function buildLogTable(n: number): number[] {
  const logs = new Array<number>(n + 1).fill(0)
  for (let i = 2; i <= n; i += 1) {
    logs[i] = logs[Math.floor(i / 2)]! + 1
  }
  return logs
}

/** Number of Sparse Table levels for length `n`: `floor(log2(n)) + 1`. */
export function levelCount(n: number): number {
  if (n <= 0) {
    return 0
  }
  return floorLog2(n) + 1
}

/** Inclusive interval covered by `table[k][i]`. */
export function intervalForCell(
  k: number,
  i: number,
): { left: number; right: number } {
  const length = 1 << k
  return { left: i, right: i + length - 1 }
}

/**
 * Two overlapping power-of-two intervals covering inclusive `[left, right]`.
 * Returns null when the range is invalid for length `n`.
 */
export function queryIntervals(
  n: number,
  left: number,
  right: number,
  logs: readonly number[],
): {
  k: number
  intervalA: { left: number; right: number }
  intervalB: { left: number; right: number }
} | null {
  if (n <= 0 || left < 0 || right >= n || left > right) {
    return null
  }
  const length = right - left + 1
  const k = logs[length] ?? floorLog2(length)
  const span = 1 << k
  return {
    k,
    intervalA: { left, right: left + span - 1 },
    intervalB: { left: right - span + 1, right },
  }
}

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(
  snapshot: SparseTableSnapshot,
): SparseTableSnapshot {
  return {
    values: [...snapshot.values],
    kind: snapshot.kind,
    table: snapshot.table.map((row) => [...row]),
    logs: [...snapshot.logs],
  }
}

/** Empty Sparse Table for the given kind. */
export function clear(kind: SparseTableKind = 'min'): SparseTableSnapshot {
  return {
    values: [],
    kind,
    table: [],
    logs: [0],
  }
}

export function getValues(snapshot: SparseTableSnapshot): readonly number[] {
  return snapshot.values
}

export function getTable(
  snapshot: SparseTableSnapshot,
): readonly (readonly number[])[] {
  return snapshot.table
}

export function getLogs(snapshot: SparseTableSnapshot): readonly number[] {
  return snapshot.logs
}

export function getLevels(snapshot: SparseTableSnapshot): number {
  return snapshot.table.length
}

export function isEmpty(snapshot: SparseTableSnapshot): boolean {
  return snapshot.values.length === 0
}

export function size(snapshot: SparseTableSnapshot): number {
  return snapshot.values.length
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

/** Brute-force reference for tests and correctness checks. */
export function naiveRangeQuery(
  values: readonly number[],
  left: number,
  right: number,
  kind: SparseTableKind,
): number {
  if (!isValidRange(values, left, right)) {
    return identityFor(kind)
  }
  let result = identityFor(kind)
  for (let i = left; i <= right; i += 1) {
    result = mergeValues(kind, result, values[i]!)
  }
  return result
}

/**
 * Build a Sparse Table over `values` for the given idempotent aggregate.
 * Empty input yields an empty snapshot. Indices are zero-based.
 * Incomplete power-of-two intervals near the end are omitted from each level.
 */
export function build(
  values: readonly number[],
  kind: SparseTableKind = 'min',
): SparseTableSnapshot {
  const copied = [...values]
  const n = copied.length
  if (n === 0) {
    return clear(kind)
  }

  const logs = buildLogTable(n)
  const levels = levelCount(n)
  const table: number[][] = new Array(levels)

  table[0] = [...copied]

  for (let k = 1; k < levels; k += 1) {
    const span = 1 << k
    const half = 1 << (k - 1)
    const rowLength = n - span + 1
    const row = new Array<number>(Math.max(0, rowLength))
    const prev = table[k - 1]!
    for (let i = 0; i < rowLength; i += 1) {
      row[i] = mergeValues(kind, prev[i]!, prev[i + half]!)
    }
    table[k] = row
  }

  return {
    values: copied,
    kind,
    table,
    logs,
  }
}

/**
 * Inclusive O(1) range query on `[left, right]` using two overlapping
 * intervals of length `2^k`. Invalid ranges return ok: false without throwing.
 *
 * Sum is intentionally unsupported: ordinary addition is not idempotent, so
 * overlapping intervals would double-count.
 */
export function query(
  snapshot: SparseTableSnapshot,
  left: number,
  right: number,
): QueryResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Sparse Table.',
      k: null,
      intervalA: null,
      intervalB: null,
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      k: null,
      intervalA: null,
      intervalB: null,
    }
  }

  const intervals = queryIntervals(
    snapshot.values.length,
    left,
    right,
    snapshot.logs,
  )
  if (!intervals) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      k: null,
      intervalA: null,
      intervalB: null,
    }
  }

  const { k, intervalA, intervalB } = intervals
  const row = snapshot.table[k]
  if (!row) {
    return {
      ok: false,
      value: null,
      error: `Missing Sparse Table level k=${k}.`,
      k,
      intervalA,
      intervalB,
    }
  }

  const leftValue = row[intervalA.left]
  const rightValue = row[intervalB.left]
  if (leftValue === undefined || rightValue === undefined) {
    return {
      ok: false,
      value: null,
      error: `Sparse Table cell missing for query [${left}, ${right}] at k=${k}.`,
      k,
      intervalA,
      intervalB,
    }
  }

  return {
    ok: true,
    value: mergeValues(snapshot.kind, leftValue, rightValue),
    error: null,
    k,
    intervalA,
    intervalB,
  }
}

/**
 * Rebuild with a different aggregate kind while keeping the same values.
 * Sparse Tables are static — changing the merge requires a full rebuild.
 */
export function withKind(
  snapshot: SparseTableSnapshot,
  kind: SparseTableKind,
): SparseTableSnapshot {
  if (snapshot.kind === kind) {
    return cloneSnapshot(snapshot)
  }
  return build(snapshot.values, kind)
}

export function formatTableSummary(snapshot: SparseTableSnapshot): string {
  if (snapshot.values.length === 0) {
    return `empty ${kindLabel(snapshot.kind)} Sparse Table`
  }
  return `${kindLabel(snapshot.kind)} n=${snapshot.values.length} levels=${getLevels(snapshot)}`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores immutable snapshots; methods do not share mutable history.
 * Point/range updates are intentionally unavailable — rebuild after changes.
 */
export class SparseTable {
  private snapshot: SparseTableSnapshot

  constructor(kind: SparseTableKind = 'min') {
    this.snapshot = clear(kind)
  }

  build(values: readonly number[]): SparseTableSnapshot {
    this.snapshot = build(values, this.snapshot.kind)
    return this.getTableSnapshot()
  }

  query(left: number, right: number): QueryResult {
    return query(this.snapshot, left, right)
  }

  getTable(): readonly (readonly number[])[] {
    return this.snapshot.table.map((row) => [...row])
  }

  getLogs(): readonly number[] {
    return [...this.snapshot.logs]
  }

  getLevels(): number {
    return getLevels(this.snapshot)
  }

  getTableSnapshot(): SparseTableSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  getValues(): readonly number[] {
    return [...this.snapshot.values]
  }

  clear(): void {
    this.snapshot = clear(this.snapshot.kind)
  }

  get kind(): SparseTableKind {
    return this.snapshot.kind
  }

  setKind(kind: SparseTableKind): void {
    this.snapshot = build(this.snapshot.values, kind)
  }
}
