/**
 * Coordinate Compression — map sparse or large values to compact ranks.
 *
 * Preserves relative ordering and equality of duplicates, but NOT numerical
 * distances. Pure module: does not mutate inputs; independent of React.
 *
 * Representation note: values use JavaScript `number`. Exact integer equality
 * and ranking are guaranteed only for `Number.isSafeInteger` values. Integers
 * outside `Number.MIN_SAFE_INTEGER`…`Number.MAX_SAFE_INTEGER` can lose precision
 * and must not be treated as exact coordinates in this module.
 */

/** Immutable result of compressing an array with forward and reverse maps. */
export type CompressionMapping = {
  /** Original values (copied; never aliased to the caller's array). */
  readonly original: readonly number[]
  /** Sorted unique coordinates in ascending order. */
  readonly sortedUnique: readonly number[]
  /** Exact value → zero-based compressed index. */
  readonly valueToIndex: ReadonlyMap<number, number>
  /** Original values rewritten as compact indices. */
  readonly compressed: readonly number[]
}

export const COORDINATE_COMPRESSION_DEFAULT = [
  1_000_000_000, -50, 500, 1_000_000_000, 7,
] as const

/** Expected compression of COORDINATE_COMPRESSION_DEFAULT (zero-based). */
export const COORDINATE_COMPRESSION_DEFAULT_RESULT = [3, 0, 2, 3, 1] as const

export const COORDINATE_COMPRESSION_DUPLICATES = [5, 1, 5, 3, 1] as const

export const COORDINATE_COMPRESSION_NEGATIVES = [-100, 0, 50, -100, 7] as const

export const COORDINATE_COMPRESSION_SORTED = [1, 2, 2, 4, 8] as const

export const COORDINATE_COMPRESSION_REVERSE = [9, 4, 1, 4] as const

export const COORDINATE_COMPRESSION_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson example',
    values: COORDINATE_COMPRESSION_DEFAULT,
  },
  {
    id: 'duplicates',
    label: 'Duplicates',
    values: COORDINATE_COMPRESSION_DUPLICATES,
  },
  {
    id: 'negatives',
    label: 'With negatives',
    values: COORDINATE_COMPRESSION_NEGATIVES,
  },
  {
    id: 'already-sorted',
    label: 'Already sorted',
    values: COORDINATE_COMPRESSION_SORTED,
  },
  {
    id: 'reverse-sorted',
    label: 'Reverse sorted',
    values: COORDINATE_COMPRESSION_REVERSE,
  },
] as const

/**
 * True when every value is a finite number (visualization / soft check).
 * Exact ranking for integers still requires safe integers — see docs above.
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

/**
 * True when every value is a safe integer — required for exact integer ranks.
 */
export function assertSafeIntegers(
  values: readonly number[],
): { ok: true } | { ok: false; error: string } {
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    if (!Number.isSafeInteger(value)) {
      return {
        ok: false,
        error: `Value at index ${i} is outside the safe integer range (or not an integer). Use BigInt for larger exact integers.`,
      }
    }
  }
  return { ok: true }
}

/**
 * Collect unique values, sort ascending, drop duplicates.
 * Does not mutate `values`.
 */
export function uniqueSorted(values: readonly number[]): number[] {
  if (values.length === 0) {
    return []
  }
  const sorted = [...values].sort((a, b) => a - b)
  const unique: number[] = []
  for (const value of sorted) {
    if (unique.length === 0 || unique[unique.length - 1] !== value) {
      unique.push(value)
    }
  }
  return unique
}

/**
 * Build value → zero-based index map from sorted unique coordinates.
 */
export function buildValueToIndexMap(
  sortedUnique: readonly number[],
): Map<number, number> {
  const map = new Map<number, number>()
  for (let i = 0; i < sortedUnique.length; i += 1) {
    map.set(sortedUnique[i]!, i)
  }
  return map
}

/**
 * Compress values to zero-based ranks while preserving order and duplicates.
 * Empty input → empty output. Does not mutate `values`.
 */
export function compress(values: readonly number[]): number[] {
  return compressWithMapping(values).compressed.slice()
}

/**
 * Compress and return forward/reverse mapping data.
 * Does not mutate `values`.
 */
export function compressWithMapping(
  values: readonly number[],
): CompressionMapping {
  const original = [...values]
  const sortedUnique = uniqueSorted(original)
  const valueToIndex = buildValueToIndexMap(sortedUnique)
  const compressed = original.map((value) => valueToIndex.get(value)!)
  return {
    original,
    sortedUnique,
    valueToIndex,
    compressed,
  }
}

/**
 * Exact lookup: compressed index for `value`, or `null` if unseen.
 */
export function getCompressedIndex(
  mapping: CompressionMapping,
  value: number,
): number | null {
  const index = mapping.valueToIndex.get(value)
  return index === undefined ? null : index
}

/**
 * Reverse mapping: original coordinate for a compressed index, or `null`
 * when the index is out of range.
 */
export function restoreValue(
  mapping: CompressionMapping,
  index: number,
): number | null {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= mapping.sortedUnique.length
  ) {
    return null
  }
  return mapping.sortedUnique[index]!
}

/**
 * First index `i` in a sorted ascending array where `sortedValues[i] >= target`.
 * Returns `sortedValues.length` when every element is strictly less than target.
 */
export function lowerBound(
  sortedValues: readonly number[],
  target: number,
): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! < target) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return lo
}

/**
 * First index `i` in a sorted ascending array where `sortedValues[i] > target`.
 * Returns `sortedValues.length` when every element is less than or equal to target.
 */
export function upperBound(
  sortedValues: readonly number[],
  target: number,
): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! <= target) {
      lo = mid + 1
    } else {
      hi = mid
    }
  }
  return lo
}

/**
 * Look up a compressed index via binary search on sorted unique values.
 * Returns `null` when the target is not present (exact match required).
 */
export function getCompressedIndexBinarySearch(
  sortedUnique: readonly number[],
  value: number,
): number | null {
  const index = lowerBound(sortedUnique, value)
  if (index >= sortedUnique.length || sortedUnique[index] !== value) {
    return null
  }
  return index
}

export function formatCompressionSummary(mapping: CompressionMapping): string {
  if (mapping.original.length === 0) {
    return 'empty compression'
  }
  return `compress([${mapping.original.join(', ')}]) → [${mapping.compressed.join(', ')}]`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores an immutable mapping; methods do not mutate caller arrays.
 */
export class CoordinateCompression {
  private mapping: CompressionMapping

  constructor(values: readonly number[] = []) {
    this.mapping = compressWithMapping(values)
  }

  compress(values: readonly number[]): number[] {
    this.mapping = compressWithMapping(values)
    return this.mapping.compressed.slice()
  }

  compressWithMapping(values: readonly number[]): CompressionMapping {
    this.mapping = compressWithMapping(values)
    return this.getMapping()
  }

  getCompressedIndex(value: number): number | null {
    return getCompressedIndex(this.mapping, value)
  }

  restoreValue(index: number): number | null {
    return restoreValue(this.mapping, index)
  }

  getMapping(): CompressionMapping {
    return {
      original: this.mapping.original.slice(),
      sortedUnique: this.mapping.sortedUnique.slice(),
      valueToIndex: new Map(this.mapping.valueToIndex),
      compressed: this.mapping.compressed.slice(),
    }
  }

  get sortedUnique(): readonly number[] {
    return this.mapping.sortedUnique
  }

  get compressed(): readonly number[] {
    return this.mapping.compressed
  }
}
