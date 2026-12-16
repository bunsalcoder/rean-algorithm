/**
 * Step generators for Counting Inversions visualizations.
 *
 * Supports brute-force, Merge Sort, and Fenwick Tree + compression approaches.
 * Each step embeds immutable snapshot fields for scrub-safe playback.
 * Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import { compressWithMapping } from './coordinateCompression'
import {
  build,
  getTreeValues,
  prefixSum,
  update,
  type FenwickTreeSnapshot,
} from './fenwickTree'
import { serializeFenwickSnapshot } from './fenwickTreeSteps'
import {
  countInversionsBruteForce,
  countInversionsFenwick,
  countInversionsMergeSort,
  type InversionCountApproach,
} from './inversionCount'

export type InversionCountPhase =
  | 'initialize'
  | 'compare-pair'
  | 'inversion-found'
  | 'divide'
  | 'merge'
  | 'merge-compare'
  | 'merge-take'
  | 'compress'
  | 'fenwick-query'
  | 'fenwick-update'
  | 'complete'
  | 'invalid'

export type InversionCountStepOptions = {
  approach: InversionCountApproach
  values: readonly number[]
}

function clone(values: readonly number[]): number[] {
  return [...values]
}

function rangeIndices(start: number, end: number): number[] {
  if (end < start) {
    return []
  }
  return Array.from({ length: end - start + 1 }, (_, offset) => start + offset)
}

function formatRange(start: number, end: number): string {
  return start === end ? `[${start}]` : `[${start}..${end}]`
}

function serializeNumberList(values: readonly number[]): string {
  return JSON.stringify(values)
}

function serializePairs(
  pairs: readonly { i: number; j: number; left: number; right: number }[],
): string {
  return JSON.stringify(pairs)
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

export function parseInversionPairs(
  raw: string | null | undefined,
): { i: number; j: number; left: number; right: number }[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const pairs: { i: number; j: number; left: number; right: number }[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') {
        continue
      }
      const record = item as Record<string, unknown>
      const i = record.i
      const j = record.j
      const left = record.left
      const right = record.right
      if (
        typeof i === 'number' &&
        typeof j === 'number' &&
        typeof left === 'number' &&
        typeof right === 'number'
      ) {
        pairs.push({ i, j, left, right })
      }
    }
    return pairs
  } catch {
    return []
  }
}

type MetaBase = {
  approach: InversionCountApproach
  phase: InversionCountPhase
  originalJson: string
  arrayJson: string
  inversionCount: number
  message: string
  contribution: number | null
  leftHalfJson: string
  rightHalfJson: string
  mergeRange: string
  comparison: string
  sortedJson: string
  compressedJson: string
  sortedUniqueJson: string
  treeSnapshot: string
  currentIndex: number | null
  currentRank: number | null
  queryPrefixIndex: number | null
  queryResult: number | null
  detectedPairsJson: string
  bruteForce: number | null
  mergeSortCount: number | null
  fenwickCount: number | null
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    array: readonly number[]
    highlighted?: readonly number[]
    compared?: readonly number[]
    active?: readonly number[]
    found?: readonly number[]
    left?: readonly number[]
    right?: readonly number[]
    sorted?: readonly number[]
    moving?: readonly number[]
    operation?: VisualizationStep['operation']
    pointers?: VisualizationStep['pointers']
    meta: Partial<MetaBase> &
      Pick<MetaBase, 'approach' | 'phase' | 'originalJson' | 'inversionCount' | 'message'>
  },
): void {
  const meta: MetaBase = {
    approach: options.meta.approach,
    phase: options.meta.phase,
    originalJson: options.meta.originalJson,
    arrayJson: options.meta.arrayJson ?? serializeNumberList(options.array),
    inversionCount: options.meta.inversionCount,
    message: options.meta.message,
    contribution: options.meta.contribution ?? null,
    leftHalfJson: options.meta.leftHalfJson ?? '[]',
    rightHalfJson: options.meta.rightHalfJson ?? '[]',
    mergeRange: options.meta.mergeRange ?? '—',
    comparison: options.meta.comparison ?? '—',
    sortedJson: options.meta.sortedJson ?? '[]',
    compressedJson: options.meta.compressedJson ?? '[]',
    sortedUniqueJson: options.meta.sortedUniqueJson ?? '[]',
    treeSnapshot:
      options.meta.treeSnapshot ??
      serializeFenwickSnapshot({ values: [], tree: [0] }),
    currentIndex: options.meta.currentIndex ?? null,
    currentRank: options.meta.currentRank ?? null,
    queryPrefixIndex: options.meta.queryPrefixIndex ?? null,
    queryResult: options.meta.queryResult ?? null,
    detectedPairsJson: options.meta.detectedPairsJson ?? '[]',
    bruteForce: options.meta.bruteForce ?? null,
    mergeSortCount: options.meta.mergeSortCount ?? null,
    fenwickCount: options.meta.fenwickCount ?? null,
  }

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array: clone(options.array),
    highlighted: options.highlighted,
    compared: options.compared,
    active: options.active,
    found: options.found,
    left: options.left,
    right: options.right,
    sorted: options.sorted,
    moving: options.moving,
    operation: options.operation,
    pointers: options.pointers,
    meta,
  })
}

function buildBruteForceSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const originalJson = serializeNumberList(values)
  const detected: { i: number; j: number; left: number; right: number }[] = []
  let count = 0
  let stepCounter = 0

  const nextId = (prefix: string) => {
    stepCounter += 1
    return `inv-brute-${prefix}-${stepCounter}`
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Brute force: compare every pair',
    explanation:
      values.length <= 1
        ? `Array ${formatArray(values)} has no pairs, so the inversion count is 0.`
        : `Start with ${formatArray(values)}. Check every pair (i, j) with i < j. Count an inversion when arr[i] > arr[j]. Equals do not count.`,
    detail: 'Time O(n²) · Extra space O(1)',
    array: values,
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'brute-force',
      phase: 'initialize',
      originalJson,
      inversionCount: 0,
      message: 'Begin nested-loop scan',
      detectedPairsJson: '[]',
    },
  })

  if (values.length <= 1) {
    pushStep(steps, {
      id: nextId('done'),
      title: 'No inversions possible',
      explanation: `Final inversion count: 0.`,
      array: values,
      operation: 'complete',
      meta: {
        approach: 'brute-force',
        phase: 'complete',
        originalJson,
        inversionCount: 0,
        message: 'Done',
        bruteForce: 0,
        mergeSortCount: countInversionsMergeSort(values).count,
        fenwickCount: countInversionsFenwick(values),
      },
    })
    return steps
  }

  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) {
      const left = values[i]!
      const right = values[j]!
      const isInversion = left > right

      pushStep(steps, {
        id: nextId('compare'),
        title: `Compare indices ${i} and ${j}`,
        explanation: `Pair (i=${i}, j=${j}): values ${left} and ${right}. ${
          isInversion
            ? `${left} > ${right}, so this is an inversion.`
            : left === right
              ? 'Equal values are not inversions.'
              : `${left} ≤ ${right}, so this is not an inversion.`
        }`,
        detail: `Running count: ${count}`,
        array: values,
        compared: [i, j],
        pointers: [
          { index: i, label: 'i' },
          { index: j, label: 'j' },
        ],
        operation: 'compare',
        meta: {
          approach: 'brute-force',
          phase: 'compare-pair',
          originalJson,
          inversionCount: count,
          comparison: `${left} vs ${right}`,
          message: isInversion ? 'Inversion candidate' : 'Not an inversion',
          detectedPairsJson: serializePairs(detected),
          contribution: isInversion ? 1 : 0,
        },
      })

      if (isInversion) {
        count += 1
        detected.push({ i, j, left, right })
        pushStep(steps, {
          id: nextId('found'),
          title: `Inversion found: (${left}, ${right})`,
          explanation: `Record inversion (${left}, ${right}) at indices (${i}, ${j}). Count is now ${count}.`,
          detail: `Detected so far: ${detected.map((p) => `(${p.left},${p.right})`).join(', ')}`,
          array: values,
          compared: [i, j],
          found: [i, j],
          active: [i, j],
          pointers: [
            { index: i, label: 'i' },
            { index: j, label: 'j' },
          ],
          meta: {
            approach: 'brute-force',
            phase: 'inversion-found',
            originalJson,
            inversionCount: count,
            comparison: `${left} > ${right}`,
            message: `+1 → ${count}`,
            detectedPairsJson: serializePairs(detected),
            contribution: 1,
          },
        })
      }
    }
  }

  pushStep(steps, {
    id: nextId('done'),
    title: 'Brute force complete',
    explanation: `Compared all pairs. Inversion count for ${formatArray(values)} is ${count}.`,
    detail:
      detected.length > 0
        ? `Inversions: ${detected.map((p) => `(${p.left},${p.right})`).join(', ')}`
        : 'No inversions detected.',
    array: values,
    found: detected.flatMap((p) => [p.i, p.j]),
    operation: 'complete',
    meta: {
      approach: 'brute-force',
      phase: 'complete',
      originalJson,
      inversionCount: count,
      message: `Final count = ${count}`,
      detectedPairsJson: serializePairs(detected),
      bruteForce: count,
      mergeSortCount: countInversionsMergeSort(values).count,
      fenwickCount: countInversionsFenwick(values),
    },
  })

  return steps
}

function buildMergeSortSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const original = clone(values)
  const originalJson = serializeNumberList(original)
  const working = clone(values)
  const buffer = new Array<number>(values.length)
  let totalCount = 0
  let stepCounter = 0
  const sortedRanges = new Set<string>()

  const nextId = (prefix: string) => {
    stepCounter += 1
    return `inv-merge-${prefix}-${stepCounter}`
  }

  const rangeKey = (lo: number, hi: number) => `${lo}:${hi}`

  function collectSorted(): number[] {
    const indices = new Set<number>()
    for (const key of sortedRanges) {
      const [loText, hiText] = key.split(':')
      const lo = Number(loText)
      const hi = Number(hiText)
      for (const index of rangeIndices(lo, hi)) {
        indices.add(index)
      }
    }
    return [...indices].sort((a, b) => a - b)
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Merge Sort inversion count',
    explanation:
      values.length <= 1
        ? `Array ${formatArray(values)} needs no merging — 0 inversions.`
        : `Start with ${formatArray(values)}. Divide recursively, then count cross inversions while merging sorted halves. Equals use ≤ so they are not inversions.`,
    detail: 'Time O(n log n) · Auxiliary space O(n)',
    array: working,
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'merge-sort',
      phase: 'initialize',
      originalJson,
      inversionCount: 0,
      message: 'Begin divide & conquer',
    },
  })

  if (values.length <= 1) {
    pushStep(steps, {
      id: nextId('done'),
      title: 'Already trivial',
      explanation: `Sorted: ${formatArray(working)}. Inversions: 0.`,
      array: working,
      sorted: values.length === 1 ? [0] : [],
      operation: 'complete',
      meta: {
        approach: 'merge-sort',
        phase: 'complete',
        originalJson,
        inversionCount: 0,
        sortedJson: serializeNumberList(working),
        message: 'Done',
        bruteForce: countInversionsBruteForce(values),
        mergeSortCount: 0,
        fenwickCount: countInversionsFenwick(values),
      },
    })
    return steps
  }

  function mergeRange(lo: number, mid: number, hi: number): number {
    const leftPart = working.slice(lo, mid + 1)
    const rightPart = working.slice(mid + 1, hi + 1)
    const leftIndices = rangeIndices(lo, mid)
    const rightIndices = rangeIndices(mid + 1, hi)
    let left = lo
    let right = mid + 1
    let write = lo
    let localInversions = 0

    pushStep(steps, {
      id: nextId('merge-begin'),
      title: 'Merge two sorted halves',
      explanation: `Merge left ${formatArray(leftPart)} with right ${formatArray(rightPart)}. When a right value is smaller than the current left value, it forms inversions with all remaining left values.`,
      detail: `Left ${formatRange(lo, mid)} · Right ${formatRange(mid + 1, hi)} · Count so far ${totalCount}`,
      array: working,
      left: leftIndices,
      right: rightIndices,
      sorted: collectSorted().filter((index) => index < lo || index > hi),
      operation: 'merge',
      pointers: [
        { index: lo, label: 'L' },
        { index: mid, label: 'mid' },
        { index: hi, label: 'R' },
      ],
      meta: {
        approach: 'merge-sort',
        phase: 'merge',
        originalJson,
        inversionCount: totalCount,
        leftHalfJson: serializeNumberList(leftPart),
        rightHalfJson: serializeNumberList(rightPart),
        mergeRange: formatRange(lo, hi),
        message: 'Begin merge',
      },
    })

    while (left <= mid && right <= hi) {
      const leftValue = working[left]!
      const rightValue = working[right]!

      pushStep(steps, {
        id: nextId('compare'),
        title: `Compare ${leftValue} and ${rightValue}`,
        explanation: `Compare left pointer at ${left} (${leftValue}) with right pointer at ${right} (${rightValue}).`,
        detail: `${leftValue} ${leftValue <= rightValue ? '≤' : '>'} ${rightValue}`,
        array: working,
        left: leftIndices,
        right: rightIndices,
        compared: [left, right],
        sorted: collectSorted().filter((index) => index < lo || index > hi),
        operation: 'compare',
        pointers: [
          { index: left, label: 'left' },
          { index: right, label: 'right' },
        ],
        meta: {
          approach: 'merge-sort',
          phase: 'merge-compare',
          originalJson,
          inversionCount: totalCount + localInversions,
          leftHalfJson: serializeNumberList(leftPart),
          rightHalfJson: serializeNumberList(rightPart),
          mergeRange: formatRange(lo, hi),
          comparison: `${leftValue} vs ${rightValue}`,
          message: 'Merge comparison',
        },
      })

      if (leftValue <= rightValue) {
        buffer[write] = leftValue
        pushStep(steps, {
          id: nextId('take-left'),
          title: `Take ${leftValue} from the left`,
          explanation: `${leftValue} ≤ ${rightValue}, so take the left value. No new inversions — equals and smaller-or-equal left values do not cross-invert.`,
          detail: `Buffer write at ${write}`,
          array: working,
          left: leftIndices,
          right: rightIndices,
          active: [left],
          moving: [left],
          sorted: collectSorted().filter((index) => index < lo || index > hi),
          operation: 'move',
          pointers: [{ index: left, label: 'take' }],
          meta: {
            approach: 'merge-sort',
            phase: 'merge-take',
            originalJson,
            inversionCount: totalCount + localInversions,
            contribution: 0,
            leftHalfJson: serializeNumberList(leftPart),
            rightHalfJson: serializeNumberList(rightPart),
            mergeRange: formatRange(lo, hi),
            comparison: `${leftValue} ≤ ${rightValue}`,
            message: 'Take left (stable)',
          },
        })
        left += 1
      } else {
        const contribution = mid - left + 1
        localInversions += contribution
        buffer[write] = rightValue
        pushStep(steps, {
          id: nextId('take-right'),
          title: `Take ${rightValue} from the right (+${contribution})`,
          explanation: `${rightValue} is smaller than ${leftValue}. Every remaining left element [${formatArray(working.slice(left, mid + 1))}] forms an inversion with ${rightValue}. Add mid − leftPointer + 1 = ${mid} − ${left} + 1 = ${contribution}.`,
          detail: `One comparison represents ${contribution} inversion${contribution === 1 ? '' : 's'}. Running merge inversions: ${localInversions}`,
          array: working,
          left: leftIndices,
          right: rightIndices,
          active: [right],
          found: rangeIndices(left, mid),
          moving: [right],
          sorted: collectSorted().filter((index) => index < lo || index > hi),
          operation: 'move',
          pointers: [
            { index: left, label: 'left' },
            { index: right, label: 'take' },
          ],
          meta: {
            approach: 'merge-sort',
            phase: 'merge-take',
            originalJson,
            inversionCount: totalCount + localInversions,
            contribution,
            leftHalfJson: serializeNumberList(leftPart),
            rightHalfJson: serializeNumberList(rightPart),
            mergeRange: formatRange(lo, hi),
            comparison: `${leftValue} > ${rightValue}`,
            message: `+${contribution} inversions`,
          },
        })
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

    totalCount += localInversions
    sortedRanges.add(rangeKey(lo, hi))

    pushStep(steps, {
      id: nextId('merged'),
      title: 'Merged range written back',
      explanation: `Range ${formatRange(lo, hi)} is now ${formatArray(working.slice(lo, hi + 1))}. This merge added ${localInversions} inversion${localInversions === 1 ? '' : 's'}. Total count: ${totalCount}.`,
      detail: `Array now: ${formatArray(working)}`,
      array: working,
      left: leftIndices,
      right: rightIndices,
      sorted: collectSorted(),
      found: rangeIndices(lo, hi),
      operation: 'mark-sorted',
      meta: {
        approach: 'merge-sort',
        phase: 'merge',
        originalJson,
        inversionCount: totalCount,
        contribution: localInversions,
        leftHalfJson: serializeNumberList(leftPart),
        rightHalfJson: serializeNumberList(rightPart),
        mergeRange: formatRange(lo, hi),
        sortedJson: serializeNumberList(working.slice(lo, hi + 1)),
        message: `Merge added ${localInversions}`,
      },
    })

    return localInversions
  }

  function sortRange(lo: number, hi: number, sideLabel: string): void {
    if (lo >= hi) {
      if (lo === hi) {
        sortedRanges.add(rangeKey(lo, hi))
        pushStep(steps, {
          id: nextId('base'),
          title: 'Single-element base case',
          explanation: `Index ${lo} value ${working[lo]} is already sorted — no inversions inside a single element.`,
          array: working,
          active: [lo],
          sorted: collectSorted(),
          operation: 'mark-sorted',
          pointers: [{ index: lo, label: 'base' }],
          meta: {
            approach: 'merge-sort',
            phase: 'divide',
            originalJson,
            inversionCount: totalCount,
            mergeRange: formatRange(lo, hi),
            message: 'Base case',
          },
        })
      }
      return
    }

    const mid = Math.floor((lo + hi) / 2)
    pushStep(steps, {
      id: nextId('split'),
      title: 'Divide into two halves',
      explanation:
        sideLabel === 'root'
          ? `Split ${formatRange(lo, hi)} into left ${formatRange(lo, mid)} and right ${formatRange(mid + 1, hi)}.`
          : `Continue dividing ${formatRange(lo, hi)} into ${formatRange(lo, mid)} and ${formatRange(mid + 1, hi)}.`,
      detail: `Left ${formatArray(working.slice(lo, mid + 1))} · Right ${formatArray(working.slice(mid + 1, hi + 1))}`,
      array: working,
      left: rangeIndices(lo, mid),
      right: rangeIndices(mid + 1, hi),
      sorted: collectSorted(),
      operation: 'split',
      pointers: [
        { index: lo, label: 'L' },
        { index: mid, label: 'mid' },
        { index: hi, label: 'R' },
      ],
      meta: {
        approach: 'merge-sort',
        phase: 'divide',
        originalJson,
        inversionCount: totalCount,
        leftHalfJson: serializeNumberList(working.slice(lo, mid + 1)),
        rightHalfJson: serializeNumberList(working.slice(mid + 1, hi + 1)),
        mergeRange: formatRange(lo, hi),
        message: 'Divide',
      },
    })

    sortRange(lo, mid, 'left')
    sortRange(mid + 1, hi, 'right')
    mergeRange(lo, mid, hi)
  }

  sortRange(0, values.length - 1, 'root')

  const expected = countInversionsMergeSort(original)
  pushStep(steps, {
    id: nextId('done'),
    title: 'Merge Sort counting complete',
    explanation: `Original ${formatArray(original)} sorted to ${formatArray(working)}. Final inversion count: ${totalCount}.`,
    detail: `Preserved original input; working copy is sorted.`,
    array: working,
    sorted: rangeIndices(0, values.length - 1),
    operation: 'complete',
    meta: {
      approach: 'merge-sort',
      phase: 'complete',
      originalJson,
      inversionCount: totalCount,
      sortedJson: serializeNumberList(working),
      message: `Final count = ${totalCount}`,
      bruteForce: countInversionsBruteForce(original),
      mergeSortCount: expected.count,
      fenwickCount: countInversionsFenwick(original),
    },
  })

  return steps
}

function emptyTree(universe: number): FenwickTreeSnapshot {
  return build(new Array<number>(universe).fill(0))
}

function buildFenwickSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const originalJson = serializeNumberList(values)
  let stepCounter = 0
  const nextId = (prefix: string) => {
    stepCounter += 1
    return `inv-fenwick-${prefix}-${stepCounter}`
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Fenwick Tree + coordinate compression',
    explanation:
      values.length <= 1
        ? `Array ${formatArray(values)} has 0 inversions.`
        : `Process ${formatArray(values)} from right to left. Compressed ranks index a frequency Fenwick Tree. Query how many already-seen values are strictly smaller, then register the current rank.`,
    detail: 'Why right-to-left? Elements already in the tree sit to the right of the current index, so “smaller on the right” is exactly an inversion.',
    array: values,
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'fenwick',
      phase: 'initialize',
      originalJson,
      inversionCount: 0,
      message: 'Begin Fenwick approach',
    },
  })

  if (values.length <= 1) {
    pushStep(steps, {
      id: nextId('done'),
      title: 'Nothing to process',
      explanation: 'Final inversion count: 0.',
      array: values,
      operation: 'complete',
      meta: {
        approach: 'fenwick',
        phase: 'complete',
        originalJson,
        inversionCount: 0,
        message: 'Done',
        bruteForce: countInversionsBruteForce(values),
        mergeSortCount: countInversionsMergeSort(values).count,
        fenwickCount: 0,
      },
    })
    return steps
  }

  const mapping = compressWithMapping(values)
  const compressed = mapping.compressed
  const universe = mapping.sortedUnique.length

  pushStep(steps, {
    id: nextId('compress'),
    title: 'Compress coordinates to ranks',
    explanation: `Sorted unique values ${formatArray(mapping.sortedUnique)} become zero-based ranks. Compressed array: ${formatArray(compressed)}. Equal originals share a rank so equals never contribute to “strictly smaller” queries.`,
    detail: 'Fenwick size = number of unique values',
    array: values,
    meta: {
      approach: 'fenwick',
      phase: 'compress',
      originalJson,
      inversionCount: 0,
      compressedJson: serializeNumberList(compressed),
      sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
      treeSnapshot: serializeFenwickSnapshot(emptyTree(universe)),
      message: 'Ranks ready',
    },
  })

  let snapshot = emptyTree(universe)
  let inversions = 0

  for (let i = values.length - 1; i >= 0; i -= 1) {
    const value = values[i]!
    const rank = compressed[i]!

    let queryResult = 0
    let queryPrefixIndex: number | null = null
    let visited: readonly number[] = []

    if (rank > 0) {
      const query = prefixSum(snapshot, rank - 1)
      queryResult = query.value ?? 0
      queryPrefixIndex = rank - 1
      visited = query.visited
      inversions += queryResult
    }

    pushStep(steps, {
      id: nextId('query'),
      title: `Query smaller ranks at index ${i}`,
      explanation:
        rank === 0
          ? `Value ${value} has rank 0 — nothing can be strictly smaller. Query contributes 0.`
          : `Value ${value} → rank ${rank}. Query prefixSum(0..${rank - 1}) = ${queryResult} already-processed elements with strictly smaller ranks. Add ${queryResult} to the count.`,
      detail: `Running inversions: ${inversions}${visited.length > 0 ? ` · BIT walk: ${visited.join(' → ')}` : ''}`,
      array: values,
      active: [i],
      highlighted: [i],
      pointers: [{ index: i, label: 'curr' }],
      meta: {
        approach: 'fenwick',
        phase: 'fenwick-query',
        originalJson,
        inversionCount: inversions,
        contribution: queryResult,
        compressedJson: serializeNumberList(compressed),
        sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
        treeSnapshot: serializeFenwickSnapshot(snapshot),
        currentIndex: i,
        currentRank: rank,
        queryPrefixIndex,
        queryResult,
        message:
          rank === 0
            ? 'Rank 0 → skip query'
            : `prefixSum(${rank - 1}) = ${queryResult}`,
      },
    })

    const updated = update(snapshot, rank, 1)
    snapshot = updated.snapshot

    pushStep(steps, {
      id: nextId('update'),
      title: `Update Fenwick at rank ${rank}`,
      explanation: `Register value ${value} (rank ${rank}) by adding +1 at that frequency index. Later leftward elements can see it as “to the right.”`,
      detail: `Frequency values (0-based): [${getTreeValues(snapshot).join(', ')}]  (BIT internal is 1-based)`,
      array: values,
      active: [i],
      found: [i],
      pointers: [{ index: i, label: 'upd' }],
      meta: {
        approach: 'fenwick',
        phase: 'fenwick-update',
        originalJson,
        inversionCount: inversions,
        compressedJson: serializeNumberList(compressed),
        sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
        treeSnapshot: serializeFenwickSnapshot(snapshot),
        currentIndex: i,
        currentRank: rank,
        queryPrefixIndex,
        queryResult,
        message: `update(rank=${rank}, +1)`,
      },
    })
  }

  pushStep(steps, {
    id: nextId('done'),
    title: 'Fenwick counting complete',
    explanation: `Processed right-to-left. Final inversion count for ${formatArray(values)} is ${inversions}.`,
    detail: 'Strictly-smaller queries ensure equal ranks never form inversions.',
    array: values,
    operation: 'complete',
    meta: {
      approach: 'fenwick',
      phase: 'complete',
      originalJson,
      inversionCount: inversions,
      compressedJson: serializeNumberList(compressed),
      sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
      treeSnapshot: serializeFenwickSnapshot(snapshot),
      message: `Final count = ${inversions}`,
      bruteForce: countInversionsBruteForce(values),
      mergeSortCount: countInversionsMergeSort(values).count,
      fenwickCount: inversions,
    },
  })

  return steps
}

/**
 * Build visualization steps for the selected inversion-counting approach.
 */
export function buildInversionCountSteps(
  options: InversionCountStepOptions,
): VisualizationStep[] {
  const { approach, values } = options

  for (let i = 0; i < values.length; i += 1) {
    if (typeof values[i] !== 'number' || !Number.isFinite(values[i]!)) {
      return [
        {
          id: 'inv-invalid',
          title: 'Invalid input',
          explanation: `Value at index ${i} must be a finite number.`,
          array: [],
          meta: {
            approach,
            phase: 'invalid',
            originalJson: '[]',
            arrayJson: '[]',
            inversionCount: 0,
            message: 'Invalid input',
            contribution: null,
            leftHalfJson: '[]',
            rightHalfJson: '[]',
            mergeRange: '—',
            comparison: '—',
            sortedJson: '[]',
            compressedJson: '[]',
            sortedUniqueJson: '[]',
            treeSnapshot: serializeFenwickSnapshot({ values: [], tree: [0] }),
            currentIndex: null,
            currentRank: null,
            queryPrefixIndex: null,
            queryResult: null,
            detectedPairsJson: '[]',
            bruteForce: null,
            mergeSortCount: null,
            fenwickCount: null,
          },
        },
      ]
    }
  }

  if (approach === 'brute-force') {
    return buildBruteForceSteps(values)
  }
  if (approach === 'merge-sort') {
    return buildMergeSortSteps(values)
  }
  return buildFenwickSteps(values)
}
