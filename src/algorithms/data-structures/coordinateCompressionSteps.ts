/**
 * Step generator for Coordinate Compression visualization.
 *
 * Each step embeds immutable snapshot fields so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  compressWithMapping,
  getCompressedIndex,
  lowerBound,
  restoreValue,
  uniqueSorted,
  upperBound,
  type CompressionMapping,
} from './coordinateCompression'

export type CoordinateCompressionOperation =
  | 'compress'
  | 'lower-bound'
  | 'upper-bound'
  | 'restore'
  | 'clear'

export type CoordinateCompressionPhase =
  | 'initialize'
  | 'collect'
  | 'sort'
  | 'dedupe'
  | 'assign-index'
  | 'map-value'
  | 'reverse-map'
  | 'bound-search'
  | 'inspect'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: CoordinateCompressionPhase
  operation: CoordinateCompressionOperation
  originalJson: string
  sortedUniqueJson: string
  compressedJson: string
  mappingPairsJson: string
  currentOriginalIndex: number | null
  currentUniqueIndex: number | null
  currentValue: number | null
  currentCompressedIndex: number | null
  highlightOriginalIndices: string
  highlightUniqueIndices: string
  duplicateOfIndex: number | null
  boundTarget: number | null
  boundResult: number | null
  reverseIndex: number | null
  reverseValue: number | null
  message: string
  success: boolean | null
}

export function serializeNumberList(values: readonly number[]): string {
  return JSON.stringify(values)
}

export function parseNumberList(raw: string | null | undefined): number[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const values: number[] = []
    for (const item of parsed) {
      if (typeof item === 'number' && Number.isFinite(item)) {
        values.push(item)
      }
    }
    return values
  } catch {
    return []
  }
}

export function serializeMappingPairs(
  sortedUnique: readonly number[],
): string {
  return JSON.stringify(
    sortedUnique.map((value, index) => [value, index]),
  )
}

export function parseMappingPairs(
  raw: string | null | undefined,
): { value: number; index: number }[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const pairs: { value: number; index: number }[] = []
    for (const item of parsed) {
      if (
        Array.isArray(item) &&
        item.length === 2 &&
        typeof item[0] === 'number' &&
        typeof item[1] === 'number'
      ) {
        pairs.push({ value: item[0], index: item[1] })
      }
    }
    return pairs
  } catch {
    return []
  }
}

function encodeIndexList(indices: readonly number[]): string {
  return indices.join(',')
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    originalJson: fields.originalJson,
    sortedUniqueJson: fields.sortedUniqueJson,
    compressedJson: fields.compressedJson,
    mappingPairsJson: fields.mappingPairsJson,
    currentOriginalIndex: fields.currentOriginalIndex,
    currentUniqueIndex: fields.currentUniqueIndex,
    currentValue: fields.currentValue,
    currentCompressedIndex: fields.currentCompressedIndex,
    highlightOriginalIndices: fields.highlightOriginalIndices,
    highlightUniqueIndices: fields.highlightUniqueIndices,
    duplicateOfIndex: fields.duplicateOfIndex,
    boundTarget: fields.boundTarget,
    boundResult: fields.boundResult,
    reverseIndex: fields.reverseIndex,
    reverseValue: fields.reverseValue,
    message: fields.message,
    success: fields.success,
  }
}

function emptyMapping(): CompressionMapping {
  return {
    original: [],
    sortedUnique: [],
    valueToIndex: new Map(),
    compressed: [],
  }
}

function baseFields(
  operation: CoordinateCompressionOperation,
  mapping: CompressionMapping,
  overrides: Partial<StepMetaFields> & {
    phase: CoordinateCompressionPhase
    message: string
  },
): StepMetaFields {
  return {
    phase: overrides.phase,
    operation,
    originalJson: serializeNumberList(mapping.original),
    sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
    compressedJson: serializeNumberList(mapping.compressed),
    mappingPairsJson: serializeMappingPairs(mapping.sortedUnique),
    currentOriginalIndex: overrides.currentOriginalIndex ?? null,
    currentUniqueIndex: overrides.currentUniqueIndex ?? null,
    currentValue: overrides.currentValue ?? null,
    currentCompressedIndex: overrides.currentCompressedIndex ?? null,
    highlightOriginalIndices: overrides.highlightOriginalIndices ?? '',
    highlightUniqueIndices: overrides.highlightUniqueIndices ?? '',
    duplicateOfIndex: overrides.duplicateOfIndex ?? null,
    boundTarget: overrides.boundTarget ?? null,
    boundResult: overrides.boundResult ?? null,
    reverseIndex: overrides.reverseIndex ?? null,
    reverseValue: overrides.reverseValue ?? null,
    message: overrides.message,
    success: overrides.success ?? null,
  }
}

function pushStep(
  steps: VisualizationStep[],
  id: string,
  title: string,
  explanation: string,
  array: readonly number[],
  fields: StepMetaFields,
  options?: {
    detail?: string
    highlighted?: readonly number[]
    active?: readonly number[]
    found?: readonly number[]
    compared?: readonly number[]
  },
): void {
  steps.push({
    id,
    title,
    explanation,
    detail: options?.detail,
    array: [...array],
    highlighted: options?.highlighted,
    active: options?.active,
    found: options?.found,
    compared: options?.compared,
    meta: meta(fields),
  })
}

export type BuildCoordinateCompressionStepsOptions =
  | { operation: 'clear' }
  | {
      operation: 'compress'
      values: readonly number[]
    }
  | {
      operation: 'lower-bound' | 'upper-bound'
      values: readonly number[]
      target: number
    }
  | {
      operation: 'restore'
      values: readonly number[]
      index: number
    }

/**
 * Build an educational VisualizationStep sequence for coordinate compression.
 */
export function buildCoordinateCompressionSteps(
  options: BuildCoordinateCompressionStepsOptions,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []

  if (options.operation === 'clear') {
    const mapping = emptyMapping()
    pushStep(
      steps,
      'cc-clear',
      'Cleared',
      'Cleared the compression playground — enter an array to compress again.',
      [],
      baseFields('clear', mapping, {
        phase: 'complete',
        message: 'cleared',
        success: true,
      }),
    )
    return steps
  }

  const values = options.values
  const mapping = compressWithMapping(values)
  const operation = options.operation

  if (values.length === 0) {
    pushStep(
      steps,
      'cc-empty',
      'Empty input',
      'An empty array has no coordinates to compress. Sorted unique = [], compressed = [].',
      [],
      baseFields(operation, mapping, {
        phase: 'complete',
        message: 'empty',
        success: true,
      }),
    )
    return steps
  }

  // --- Shared compression narrative ---
  pushStep(
    steps,
    'cc-init',
    'Original values',
    `Start with the original array ${formatArray(values)}. Compression will rewrite each value as a compact rank while keeping order and duplicates.`,
    values,
    baseFields(operation, { ...mapping, sortedUnique: [], compressed: [] }, {
      phase: 'initialize',
      message: 'show original',
      originalJson: serializeNumberList(values),
      sortedUniqueJson: '[]',
      compressedJson: '[]',
      mappingPairsJson: '[]',
    }),
    { highlighted: values.map((_, i) => i) },
  )

  const collected = [...values]
  pushStep(
    steps,
    'cc-collect',
    'Collect all values',
    `Collect every coordinate: ${formatArray(collected)}. We need the full offline set before assigning ranks.`,
    values,
    baseFields(operation, { ...mapping, sortedUnique: [], compressed: [] }, {
      phase: 'collect',
      message: 'collect',
      sortedUniqueJson: '[]',
      compressedJson: '[]',
      mappingPairsJson: '[]',
      highlightOriginalIndices: encodeIndexList(values.map((_, i) => i)),
    }),
    { highlighted: values.map((_, i) => i) },
  )

  const sortedAll = [...values].sort((a, b) => a - b)
  pushStep(
    steps,
    'cc-sort',
    'Sort ascending',
    `Sort a copy ascending: ${formatArray(sortedAll)}. Sorting costs O(n log n) and dominates total compression time.`,
    values,
    baseFields(operation, { ...mapping, sortedUnique: sortedAll, compressed: [] }, {
      phase: 'sort',
      message: 'sorted copy',
      sortedUniqueJson: serializeNumberList(sortedAll),
      compressedJson: '[]',
      mappingPairsJson: '[]',
      highlightUniqueIndices: encodeIndexList(sortedAll.map((_, i) => i)),
    }),
  )

  const unique: number[] = []
  for (let i = 0; i < sortedAll.length; i += 1) {
    const value = sortedAll[i]!
    const isDuplicate = unique.length > 0 && unique[unique.length - 1] === value
    if (!isDuplicate) {
      unique.push(value)
    }
    pushStep(
      steps,
      `cc-dedupe-${i}`,
      isDuplicate ? 'Skip duplicate' : 'Keep unique value',
      isDuplicate
        ? `${value} already appears in the unique list — duplicates share one compressed index later.`
        : `Keep ${value} as unique coordinate #${unique.length - 1}. Unique so far: ${formatArray(unique)}.`,
      values,
      baseFields(operation, {
        ...mapping,
        sortedUnique: [...unique],
        compressed: [],
      }, {
        phase: 'dedupe',
        message: isDuplicate ? 'duplicate skipped' : 'unique kept',
        sortedUniqueJson: serializeNumberList(unique),
        compressedJson: '[]',
        mappingPairsJson: serializeMappingPairs(unique),
        currentUniqueIndex: isDuplicate ? unique.length - 1 : unique.length - 1,
        currentValue: value,
        highlightUniqueIndices: encodeIndexList(
          isDuplicate
            ? [Math.max(0, unique.length - 1)]
            : [unique.length - 1],
        ),
        duplicateOfIndex: isDuplicate ? unique.length - 1 : null,
      }),
      {
        active: isDuplicate ? undefined : [unique.length - 1],
        compared: [i],
      },
    )
  }

  const finalUnique = uniqueSorted(values)
  for (let i = 0; i < finalUnique.length; i += 1) {
    const value = finalUnique[i]!
    pushStep(
      steps,
      `cc-assign-${i}`,
      `Assign index ${i}`,
      `Map value ${value} → compressed index ${i} (zero-based). Distance between values is intentionally discarded.`,
      values,
      baseFields(operation, {
        ...mapping,
        sortedUnique: finalUnique,
        compressed: [],
      }, {
        phase: 'assign-index',
        message: `${value} → ${i}`,
        sortedUniqueJson: serializeNumberList(finalUnique),
        compressedJson: '[]',
        mappingPairsJson: serializeMappingPairs(finalUnique.slice(0, i + 1)),
        currentUniqueIndex: i,
        currentValue: value,
        currentCompressedIndex: i,
        highlightUniqueIndices: encodeIndexList([i]),
      }),
      { active: [i], found: [i] },
    )
  }

  const partialCompressed: (number | null)[] = values.map(() => null)
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    const rank = mapping.valueToIndex.get(value)!
    partialCompressed[i] = rank

    const duplicateIndices = values
      .map((v, idx) => (v === value ? idx : -1))
      .filter((idx) => idx !== -1 && idx !== i)

    pushStep(
      steps,
      `cc-map-${i}`,
      `Compress position ${i}`,
      `Original[${i}] = ${value} maps to ${rank}.${
        duplicateIndices.length > 0
          ? ` Other occurrences of ${value} also receive index ${rank}.`
          : ''
      } Partial compressed: [${partialCompressed
        .map((v) => (v === null ? '_' : String(v)))
        .join(', ')}].`,
      values,
      baseFields(operation, {
        ...mapping,
        compressed: partialCompressed.map((v) => (v === null ? -1 : v)),
      }, {
        phase: 'map-value',
        message: `original[${i}] → ${rank}`,
        compressedJson: serializeNumberList(
          partialCompressed.map((v) => (v === null ? -1 : v)),
        ),
        currentOriginalIndex: i,
        currentUniqueIndex: rank,
        currentValue: value,
        currentCompressedIndex: rank,
        highlightOriginalIndices: encodeIndexList([i, ...duplicateIndices]),
        highlightUniqueIndices: encodeIndexList([rank]),
        duplicateOfIndex: duplicateIndices[0] ?? null,
      }),
      {
        active: [i],
        highlighted: duplicateIndices,
        found: [rank],
      },
    )
  }

  pushStep(
    steps,
    'cc-compress-done',
    'Compressed array ready',
    `Finished: ${formatArray(values)} → ${formatArray(mapping.compressed)}. Sorted unique: ${formatArray(mapping.sortedUnique)}.`,
    values,
    baseFields(operation, mapping, {
      phase: operation === 'compress' ? 'complete' : 'inspect',
      message: formatArray(mapping.compressed),
      success: true,
      highlightOriginalIndices: encodeIndexList(values.map((_, i) => i)),
      highlightUniqueIndices: encodeIndexList(
        mapping.sortedUnique.map((_, i) => i),
      ),
    }),
    { found: mapping.compressed.map((_, i) => i) },
  )

  if (operation === 'compress') {
    // Reverse-mapping walkthrough for the first few unique ranks
    const showCount = Math.min(mapping.sortedUnique.length, 4)
    for (let i = 0; i < showCount; i += 1) {
      const restored = restoreValue(mapping, i)
      pushStep(
        steps,
        `cc-reverse-${i}`,
        `Restore index ${i}`,
        `Reverse map: compressed index ${i} → original value ${restored}. Keep sortedUnique (or the Map inverse) to restore.`,
        values,
        baseFields(operation, mapping, {
          phase: 'reverse-map',
          message: `${i} → ${restored}`,
          currentUniqueIndex: i,
          currentCompressedIndex: i,
          currentValue: restored,
          reverseIndex: i,
          reverseValue: restored,
          highlightUniqueIndices: encodeIndexList([i]),
          success: true,
        }),
        { found: [i] },
      )
    }

    pushStep(
      steps,
      'cc-complete',
      'Compression complete',
      `Ordering and equality are preserved; distances are not. Example: ranks of ${mapping.sortedUnique[0]} and ${mapping.sortedUnique[mapping.sortedUnique.length - 1]} differ by ${mapping.sortedUnique.length - 1}, not by their numeric gap.`,
      values,
      baseFields(operation, mapping, {
        phase: 'complete',
        message: 'done',
        success: true,
      }),
    )
    return steps
  }

  if (operation === 'restore') {
    const index = options.index
    const restored = restoreValue(mapping, index)
    if (restored === null) {
      pushStep(
        steps,
        'cc-restore-invalid',
        'Invalid reverse index',
        `Index ${index} is out of range for ${mapping.sortedUnique.length} unique coordinate(s).`,
        values,
        baseFields(operation, mapping, {
          phase: 'invalid',
          message: 'out of range',
          reverseIndex: index,
          reverseValue: null,
          success: false,
        }),
      )
      return steps
    }

    pushStep(
      steps,
      'cc-restore',
      'Restore original value',
      `restoreValue(${index}) → ${restored}. Exact Map lookup is O(1) average; here we index sortedUnique directly.`,
      values,
      baseFields(operation, mapping, {
        phase: 'reverse-map',
        message: `${index} → ${restored}`,
        reverseIndex: index,
        reverseValue: restored,
        currentUniqueIndex: index,
        currentCompressedIndex: index,
        currentValue: restored,
        highlightUniqueIndices: encodeIndexList([index]),
        success: true,
      }),
      { found: [index] },
    )

    pushStep(
      steps,
      'cc-restore-done',
      'Reverse mapping done',
      `Compressed index ${index} restores to ${restored}. getCompressedIndex(${restored}) → ${getCompressedIndex(mapping, restored)}.`,
      values,
      baseFields(operation, mapping, {
        phase: 'complete',
        message: String(restored),
        reverseIndex: index,
        reverseValue: restored,
        success: true,
      }),
    )
    return steps
  }

  // lower-bound / upper-bound
  const target = options.target
  const isLower = operation === 'lower-bound'
  const result = isLower
    ? lowerBound(mapping.sortedUnique, target)
    : upperBound(mapping.sortedUnique, target)

  pushStep(
    steps,
    'cc-bound-intro',
    isLower ? 'Lower bound' : 'Upper bound',
    isLower
      ? `lowerBound finds the first position in sorted unique values where value ≥ ${target}.`
      : `upperBound finds the first position in sorted unique values where value > ${target}.`,
    values,
    baseFields(operation, mapping, {
      phase: 'bound-search',
      message: 'start search',
      boundTarget: target,
      boundResult: null,
      highlightUniqueIndices: encodeIndexList(
        mapping.sortedUnique.map((_, i) => i),
      ),
    }),
  )

  // Educational binary-search frames
  let lo = 0
  let hi = mapping.sortedUnique.length
  let stepIndex = 0
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    const midValue = mapping.sortedUnique[mid]!
    const goRight = isLower ? midValue < target : midValue <= target
    pushStep(
      steps,
      `cc-bound-${stepIndex}`,
      `Probe mid = ${mid}`,
      `sortedUnique[${mid}] = ${midValue}. ${
        goRight
          ? `Too small for the bound — search right of mid (lo = ${mid + 1}).`
          : `Candidate or too large — search left including mid (hi = ${mid}).`
      }`,
      values,
      baseFields(operation, mapping, {
        phase: 'bound-search',
        message: `lo=${lo} mid=${mid} hi=${hi}`,
        boundTarget: target,
        boundResult: null,
        currentUniqueIndex: mid,
        currentValue: midValue,
        highlightUniqueIndices: encodeIndexList(
          Array.from({ length: hi - lo }, (_, i) => lo + i),
        ),
      }),
      { active: [mid], compared: [mid] },
    )
    if (goRight) {
      lo = mid + 1
    } else {
      hi = mid
    }
    stepIndex += 1
  }

  const atEnd = result >= mapping.sortedUnique.length
  pushStep(
    steps,
    'cc-bound-result',
    isLower ? 'Lower bound result' : 'Upper bound result',
    atEnd
      ? `${isLower ? 'lowerBound' : 'upperBound'}(${target}) = ${result} (past the end — no qualifying coordinate).`
      : `${isLower ? 'lowerBound' : 'upperBound'}(${target}) = ${result} → sortedUnique[${result}] = ${mapping.sortedUnique[result]}.`,
    values,
    baseFields(operation, mapping, {
      phase: 'complete',
      message: String(result),
      boundTarget: target,
      boundResult: result,
      currentUniqueIndex: atEnd ? null : result,
      currentValue: atEnd ? null : mapping.sortedUnique[result]!,
      highlightUniqueIndices: atEnd ? '' : encodeIndexList([result]),
      success: true,
    }),
    atEnd ? undefined : { found: [result] },
  )

  return steps
}
