/**
 * Step generators for Counting Smaller Elements to the Right visualizations.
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
  prefixSum,
  update,
  type FenwickTreeSnapshot,
} from './fenwickTree'
import { serializeFenwickSnapshot } from './fenwickTreeSteps'
import {
  compareCountSmaller,
  countSmallerBruteForce,
  countSmallerFenwick,
  countSmallerMergeSort,
  type CountSmallerApproach,
  type IndexedValue,
} from './countSmallerElements'

export type CountSmallerPhase =
  | 'initialize'
  | 'compare-right'
  | 'smaller-found'
  | 'store-count'
  | 'divide'
  | 'merge'
  | 'merge-compare'
  | 'merge-take'
  | 'compress'
  | 'fenwick-query'
  | 'fenwick-update'
  | 'complete'
  | 'invalid'

export type CountSmallerStepOptions = {
  approach: CountSmallerApproach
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

function serializeNullableList(values: readonly (number | null)[]): string {
  return JSON.stringify(values)
}

function serializeIndexed(items: readonly IndexedValue[]): string {
  return JSON.stringify(items)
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

export function parseNullableNumberList(
  raw: string | null | undefined,
): (number | null)[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const values: (number | null)[] = []
    for (const item of parsed) {
      if (item === null) {
        values.push(null)
      } else if (typeof item === 'number' && Number.isFinite(item)) {
        values.push(item)
      }
    }
    return values
  } catch {
    return []
  }
}

export function parseIndexedValues(
  raw: string | null | undefined,
): IndexedValue[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const items: IndexedValue[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') {
        continue
      }
      const record = item as Record<string, unknown>
      if (
        typeof record.value === 'number' &&
        Number.isFinite(record.value) &&
        typeof record.index === 'number' &&
        Number.isFinite(record.index)
      ) {
        items.push({ value: record.value, index: record.index })
      }
    }
    return items
  } catch {
    return []
  }
}

type MetaBase = {
  approach: CountSmallerApproach
  phase: CountSmallerPhase
  originalJson: string
  arrayJson: string
  resultJson: string
  currentCount: number | null
  message: string
  contribution: number | null
  rightMoved: number | null
  leftHalfJson: string
  rightHalfJson: string
  indexedJson: string
  mergeRange: string
  comparison: string
  rightSideJson: string
  compressedJson: string
  sortedUniqueJson: string
  treeSnapshot: string
  currentIndex: number | null
  currentRank: number | null
  queryPrefixIndex: number | null
  queryResult: number | null
  bruteForceJson: string | null
  mergeSortJson: string | null
  fenwickJson: string | null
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
      Pick<
        MetaBase,
        'approach' | 'phase' | 'originalJson' | 'resultJson' | 'message'
      >
  },
): void {
  const meta: MetaBase = {
    approach: options.meta.approach,
    phase: options.meta.phase,
    originalJson: options.meta.originalJson,
    arrayJson: options.meta.arrayJson ?? serializeNumberList(options.array),
    resultJson: options.meta.resultJson,
    currentCount: options.meta.currentCount ?? null,
    message: options.meta.message,
    contribution: options.meta.contribution ?? null,
    rightMoved: options.meta.rightMoved ?? null,
    leftHalfJson: options.meta.leftHalfJson ?? '[]',
    rightHalfJson: options.meta.rightHalfJson ?? '[]',
    indexedJson: options.meta.indexedJson ?? '[]',
    mergeRange: options.meta.mergeRange ?? '—',
    comparison: options.meta.comparison ?? '—',
    rightSideJson: options.meta.rightSideJson ?? '[]',
    compressedJson: options.meta.compressedJson ?? '[]',
    sortedUniqueJson: options.meta.sortedUniqueJson ?? '[]',
    treeSnapshot:
      options.meta.treeSnapshot ??
      serializeFenwickSnapshot({ values: [], tree: [0] }),
    currentIndex: options.meta.currentIndex ?? null,
    currentRank: options.meta.currentRank ?? null,
    queryPrefixIndex: options.meta.queryPrefixIndex ?? null,
    queryResult: options.meta.queryResult ?? null,
    bruteForceJson: options.meta.bruteForceJson ?? null,
    mergeSortJson: options.meta.mergeSortJson ?? null,
    fenwickJson: options.meta.fenwickJson ?? null,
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

function emptyResultSlots(length: number): (number | null)[] {
  return Array.from({ length }, () => null)
}

function comparisonMeta(values: readonly number[]): {
  bruteForceJson: string
  mergeSortJson: string
  fenwickJson: string
} {
  const comparison = compareCountSmaller(values)
  return {
    bruteForceJson: serializeNumberList(comparison.bruteForce),
    mergeSortJson: serializeNumberList(comparison.mergeSort),
    fenwickJson: serializeNumberList(comparison.fenwick),
  }
}

function buildBruteForceSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const originalJson = serializeNumberList(values)
  const resultSlots = emptyResultSlots(values.length)
  let stepCounter = 0

  const nextId = (prefix: string) => {
    stepCounter += 1
    return `cse-brute-${prefix}-${stepCounter}`
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Brute force: scan to the right of each index',
    explanation:
      values.length <= 1
        ? `Array ${formatArray(values)} has no right-side neighbors, so every count is 0.`
        : `Start with ${formatArray(values)}. For each index i, scan j > i and count strictly smaller values arr[j] < arr[i]. Equals do not count.`,
    detail: 'Time O(n²) · Extra space O(n) for the result',
    array: values,
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'brute-force',
      phase: 'initialize',
      originalJson,
      resultJson: serializeNullableList(resultSlots),
      message: 'Begin nested-loop scan',
    },
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: nextId('done'),
      title: 'Empty array',
      explanation: 'An empty array produces an empty result.',
      array: values,
      operation: 'complete',
      meta: {
        approach: 'brute-force',
        phase: 'complete',
        originalJson,
        resultJson: '[]',
        message: 'Done',
        ...comparisonMeta(values),
      },
    })
    return steps
  }

  for (let i = 0; i < values.length; i += 1) {
    let count = 0
    const current = values[i]!
    const rightIndices = rangeIndices(i + 1, values.length - 1)

    pushStep(steps, {
      id: nextId('focus'),
      title: `Count smaller values to the right of index ${i}`,
      explanation: `Current element ${current} at index ${i}. Look only at indices to the right: ${
        rightIndices.length === 0 ? 'none' : formatArray(rightIndices.map((j) => values[j]!))
      }.`,
      detail: 'Initialize count = 0',
      array: values,
      active: [i],
      right: rightIndices,
      pointers: [{ index: i, label: 'i' }],
      meta: {
        approach: 'brute-force',
        phase: 'compare-right',
        originalJson,
        resultJson: serializeNullableList(resultSlots),
        currentCount: 0,
        currentIndex: i,
        rightSideJson: serializeNumberList(rightIndices.map((j) => values[j]!)),
        message: `Focus index ${i} (value ${current})`,
      },
    })

    for (let j = i + 1; j < values.length; j += 1) {
      const rightValue = values[j]!
      const isSmaller = rightValue < current

      pushStep(steps, {
        id: nextId('compare'),
        title: `Compare ${current} with ${rightValue}`,
        explanation: `At j=${j}: is ${rightValue} strictly smaller than ${current}? ${
          isSmaller
            ? `${rightValue} < ${current}, so it counts.`
            : rightValue === current
              ? 'Equal values do not count.'
              : `${rightValue} is not smaller than ${current}.`
        }`,
        detail: `Running count for index ${i}: ${count}`,
        array: values,
        active: [i],
        compared: [i, j],
        right: rangeIndices(j, values.length - 1),
        pointers: [
          { index: i, label: 'i' },
          { index: j, label: 'j' },
        ],
        operation: 'compare',
        meta: {
          approach: 'brute-force',
          phase: 'compare-right',
          originalJson,
          resultJson: serializeNullableList(resultSlots),
          currentCount: count,
          currentIndex: i,
          comparison: `${current} vs ${rightValue}`,
          rightSideJson: serializeNumberList(
            rangeIndices(i + 1, values.length - 1).map((index) => values[index]!),
          ),
          contribution: isSmaller ? 1 : 0,
          message: isSmaller ? 'Strictly smaller' : 'Does not count',
        },
      })

      if (isSmaller) {
        count += 1
        pushStep(steps, {
          id: nextId('found'),
          title: `${rightValue} is smaller than ${current}`,
          explanation: `Increment the count for index ${i}. Count is now ${count}.`,
          array: values,
          active: [i],
          compared: [i, j],
          found: [j],
          pointers: [
            { index: i, label: 'i' },
            { index: j, label: 'j' },
          ],
          meta: {
            approach: 'brute-force',
            phase: 'smaller-found',
            originalJson,
            resultJson: serializeNullableList(resultSlots),
            currentCount: count,
            currentIndex: i,
            comparison: `${rightValue} < ${current}`,
            contribution: 1,
            message: `+1 → ${count}`,
          },
        })
      }
    }

    resultSlots[i] = count
    pushStep(steps, {
      id: nextId('store'),
      title: `Store count ${count} at index ${i}`,
      explanation: `Element ${current} has ${count} strictly smaller value${count === 1 ? '' : 's'} to its right. Write result[${i}] = ${count}.`,
      array: values,
      active: [i],
      found: [i],
      pointers: [{ index: i, label: 'i' }],
      meta: {
        approach: 'brute-force',
        phase: 'store-count',
        originalJson,
        resultJson: serializeNullableList(resultSlots),
        currentCount: count,
        currentIndex: i,
        message: `result[${i}] = ${count}`,
      },
    })
  }

  const finalResult = countSmallerBruteForce(values)
  pushStep(steps, {
    id: nextId('done'),
    title: 'Brute force complete',
    explanation: `Finished scanning ${formatArray(values)}. Result: ${formatArray(finalResult)}.`,
    array: values,
    found: rangeIndices(0, values.length - 1),
    operation: 'complete',
    meta: {
      approach: 'brute-force',
      phase: 'complete',
      originalJson,
      resultJson: serializeNumberList(finalResult),
      message: `Final result ${formatArray(finalResult)}`,
      ...comparisonMeta(values),
    },
  })

  return steps
}

function indexedToValues(items: readonly IndexedValue[]): number[] {
  return items.map((item) => item.value)
}

function formatIndexed(items: readonly IndexedValue[]): string {
  return `[${items.map((item) => `${item.value}@${item.index}`).join(', ')}]`
}

function buildMergeSortSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const original = clone(values)
  const originalJson = serializeNumberList(original)
  const resultSlots = emptyResultSlots(values.length)
  const counts = new Array<number>(values.length).fill(0)
  let working: IndexedValue[] = values.map((value, index) => ({ value, index }))
  const buffer: IndexedValue[] = working.map((item) => ({ ...item }))
  let stepCounter = 0
  const sortedRanges = new Set<string>()

  const nextId = (prefix: string) => {
    stepCounter += 1
    return `cse-merge-${prefix}-${stepCounter}`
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

  function snapshotResult(): string {
    return serializeNullableList(
      resultSlots.map((slot, index) =>
        slot === null && counts[index] === 0 ? slot : counts[index]!,
      ),
    )
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Merge Sort: attach original indices, then sort',
    explanation:
      values.length <= 1
        ? `Array ${formatArray(values)} needs no merging — every count is 0.`
        : `Pair each value with its original index: ${formatIndexed(working)}. Divide by index ranges, then merge. When a left element is taken, add how many strictly smaller right-half values have already moved.`,
    detail: 'Time O(n log n) · Auxiliary space O(n)',
    array: indexedToValues(working),
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'merge-sort',
      phase: 'initialize',
      originalJson,
      resultJson: serializeNullableList(resultSlots),
      indexedJson: serializeIndexed(working),
      message: 'Begin divide & conquer',
    },
  })

  if (values.length <= 1) {
    const zeros = countSmallerMergeSort(values)
    pushStep(steps, {
      id: nextId('done'),
      title: 'Already trivial',
      explanation: `Result: ${formatArray(zeros)}. Original input is unchanged.`,
      array: values,
      sorted: values.length === 1 ? [0] : [],
      operation: 'complete',
      meta: {
        approach: 'merge-sort',
        phase: 'complete',
        originalJson,
        resultJson: serializeNumberList(zeros),
        indexedJson: serializeIndexed(working),
        message: 'Done',
        ...comparisonMeta(values),
      },
    })
    return steps
  }

  function mergeRange(lo: number, mid: number, hi: number): void {
    const leftPart = working.slice(lo, mid + 1)
    const rightPart = working.slice(mid + 1, hi + 1)
    const leftIndices = rangeIndices(lo, mid)
    const rightIndices = rangeIndices(mid + 1, hi)
    let left = lo
    let right = mid + 1
    let write = lo
    let rightMoved = 0

    pushStep(steps, {
      id: nextId('merge-begin'),
      title: 'Merge two sorted indexed halves',
      explanation: `Merge left ${formatIndexed(leftPart)} with right ${formatIndexed(rightPart)}. Right-half values originally sat to the right of every left-half index in this range.`,
      detail: `Left ${formatRange(lo, mid)} · Right ${formatRange(mid + 1, hi)}`,
      array: indexedToValues(working),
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
        resultJson: snapshotResult(),
        indexedJson: serializeIndexed(working),
        leftHalfJson: serializeIndexed(leftPart),
        rightHalfJson: serializeIndexed(rightPart),
        mergeRange: formatRange(lo, hi),
        rightMoved: 0,
        message: 'Begin merge',
      },
    })

    while (left <= mid && right <= hi) {
      const leftItem = working[left]!
      const rightItem = working[right]!

      pushStep(steps, {
        id: nextId('compare'),
        title: `Compare ${leftItem.value}@${leftItem.index} and ${rightItem.value}@${rightItem.index}`,
        explanation: `Compare left ${leftItem.value} (original index ${leftItem.index}) with right ${rightItem.value} (original index ${rightItem.index}). Take from the right only when it is strictly smaller.`,
        detail: `${rightItem.value} ${rightItem.value < leftItem.value ? '<' : '≥'} ${leftItem.value}`,
        array: indexedToValues(working),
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
          resultJson: snapshotResult(),
          indexedJson: serializeIndexed(working),
          leftHalfJson: serializeIndexed(leftPart),
          rightHalfJson: serializeIndexed(rightPart),
          mergeRange: formatRange(lo, hi),
          comparison: `${leftItem.value}@${leftItem.index} vs ${rightItem.value}@${rightItem.index}`,
          rightMoved,
          message: 'Merge comparison',
        },
      })

      if (rightItem.value < leftItem.value) {
        buffer[write] = rightItem
        right += 1
        rightMoved += 1
        write += 1
        pushStep(steps, {
          id: nextId('take-right'),
          title: `Take ${rightItem.value} from the right (strictly smaller)`,
          explanation: `${rightItem.value} < ${leftItem.value}, so this right-half value is strictly smaller than the current left value. Move it. Right-side elements moved so far: ${rightMoved}.`,
          detail: `When the left value is taken later, add this moved count.`,
          array: indexedToValues(working),
          left: leftIndices,
          right: rightIndices,
          active: [right - 1],
          moving: [right - 1],
          sorted: collectSorted().filter((index) => index < lo || index > hi),
          operation: 'move',
          pointers: [{ index: right - 1, label: 'take' }],
          meta: {
            approach: 'merge-sort',
            phase: 'merge-take',
            originalJson,
            resultJson: snapshotResult(),
            indexedJson: serializeIndexed(working),
            leftHalfJson: serializeIndexed(leftPart),
            rightHalfJson: serializeIndexed(rightPart),
            mergeRange: formatRange(lo, hi),
            comparison: `${rightItem.value} < ${leftItem.value}`,
            rightMoved,
            contribution: 0,
            message: `Right moved: ${rightMoved}`,
          },
        })
      } else {
        counts[leftItem.index] += rightMoved
        resultSlots[leftItem.index] = counts[leftItem.index]!
        buffer[write] = leftItem
        left += 1
        write += 1
        const equalNote =
          leftItem.value === rightItem.value
            ? ` Values are equal, so the right value is not counted as smaller.`
            : ''
        pushStep(steps, {
          id: nextId('take-left'),
          title: `Take ${leftItem.value}@${leftItem.index} from the left (+${rightMoved})`,
          explanation: `${leftItem.value} ≤ ${rightItem.value}, so take the left value.${equalNote} Add the ${rightMoved} already-moved right-half value${rightMoved === 1 ? '' : 's'} to result[${leftItem.index}]. Count is now ${counts[leftItem.index]}.`,
          detail: `Original index ${leftItem.index} is preserved when storing the result.`,
          array: indexedToValues(working),
          left: leftIndices,
          right: rightIndices,
          active: [left - 1],
          moving: [left - 1],
          found: [leftItem.index],
          sorted: collectSorted().filter((index) => index < lo || index > hi),
          operation: 'move',
          pointers: [{ index: left - 1, label: 'take' }],
          meta: {
            approach: 'merge-sort',
            phase: 'merge-take',
            originalJson,
            resultJson: snapshotResult(),
            indexedJson: serializeIndexed(working),
            leftHalfJson: serializeIndexed(leftPart),
            rightHalfJson: serializeIndexed(rightPart),
            mergeRange: formatRange(lo, hi),
            comparison: `${leftItem.value} ≤ ${rightItem.value}`,
            rightMoved,
            contribution: rightMoved,
            currentIndex: leftItem.index,
            message: `result[${leftItem.index}] += ${rightMoved}`,
          },
        })
      }
    }

    while (left <= mid) {
      const leftItem = working[left]!
      counts[leftItem.index] += rightMoved
      resultSlots[leftItem.index] = counts[leftItem.index]!
      buffer[write] = leftItem
      pushStep(steps, {
        id: nextId('copy-left'),
        title: `Copy remaining ${leftItem.value}@${leftItem.index} (+${rightMoved})`,
        explanation: `The right half is exhausted. Remaining left values still receive the ${rightMoved} right-half values that already moved — those values are strictly smaller and originally to the right.`,
        array: indexedToValues(working),
        left: leftIndices,
        right: rightIndices,
        moving: [left],
        found: [leftItem.index],
        sorted: collectSorted().filter((index) => index < lo || index > hi),
        operation: 'move',
        meta: {
          approach: 'merge-sort',
          phase: 'merge-take',
          originalJson,
          resultJson: snapshotResult(),
          indexedJson: serializeIndexed(working),
          leftHalfJson: serializeIndexed(leftPart),
          rightHalfJson: serializeIndexed(rightPart),
          mergeRange: formatRange(lo, hi),
          rightMoved,
          contribution: rightMoved,
          currentIndex: leftItem.index,
          message: `result[${leftItem.index}] += ${rightMoved}`,
        },
      })
      left += 1
      write += 1
    }

    while (right <= hi) {
      buffer[write] = working[right]!
      right += 1
      write += 1
    }

    working = working.map((item, index) =>
      index >= lo && index <= hi ? buffer[index]! : item,
    )

    sortedRanges.add(rangeKey(lo, hi))
    pushStep(steps, {
      id: nextId('merged'),
      title: 'Merged indexed range written back',
      explanation: `Range ${formatRange(lo, hi)} is now ${formatIndexed(working.slice(lo, hi + 1))}. Result so far uses original indices: ${formatArray(counts)}.`,
      array: indexedToValues(working),
      left: leftIndices,
      right: rightIndices,
      sorted: collectSorted(),
      found: rangeIndices(lo, hi),
      operation: 'mark-sorted',
      meta: {
        approach: 'merge-sort',
        phase: 'merge',
        originalJson,
        resultJson: snapshotResult(),
        indexedJson: serializeIndexed(working),
        leftHalfJson: serializeIndexed(leftPart),
        rightHalfJson: serializeIndexed(rightPart),
        mergeRange: formatRange(lo, hi),
        rightMoved,
        message: 'Merge complete',
      },
    })
  }

  function sortRange(lo: number, hi: number, sideLabel: string): void {
    if (lo >= hi) {
      if (lo === hi) {
        sortedRanges.add(rangeKey(lo, hi))
        resultSlots[working[lo]!.index] = counts[working[lo]!.index]!
        pushStep(steps, {
          id: nextId('base'),
          title: 'Single-element base case',
          explanation: `Value ${working[lo]!.value} at original index ${working[lo]!.index} is already sorted. No smaller values exist inside a single element.`,
          array: indexedToValues(working),
          active: [lo],
          sorted: collectSorted(),
          operation: 'mark-sorted',
          pointers: [{ index: lo, label: 'base' }],
          meta: {
            approach: 'merge-sort',
            phase: 'divide',
            originalJson,
            resultJson: snapshotResult(),
            indexedJson: serializeIndexed(working),
            mergeRange: formatRange(lo, hi),
            currentIndex: working[lo]!.index,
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
          ? `Split ${formatRange(lo, hi)} into left ${formatRange(lo, mid)} and right ${formatRange(mid + 1, hi)}. The split follows original index ranges, not values.`
          : `Continue dividing ${formatRange(lo, hi)} into ${formatRange(lo, mid)} and ${formatRange(mid + 1, hi)}.`,
      detail: `Left ${formatIndexed(working.slice(lo, mid + 1))} · Right ${formatIndexed(working.slice(mid + 1, hi + 1))}`,
      array: indexedToValues(working),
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
        resultJson: snapshotResult(),
        indexedJson: serializeIndexed(working),
        leftHalfJson: serializeIndexed(working.slice(lo, mid + 1)),
        rightHalfJson: serializeIndexed(working.slice(mid + 1, hi + 1)),
        mergeRange: formatRange(lo, hi),
        message: 'Divide',
      },
    })

    sortRange(lo, mid, 'left')
    sortRange(mid + 1, hi, 'right')
    mergeRange(lo, mid, hi)
  }

  sortRange(0, values.length - 1, 'root')

  const expected = countSmallerMergeSort(original)
  pushStep(steps, {
    id: nextId('done'),
    title: 'Merge Sort counting complete',
    explanation: `Original ${formatArray(original)} → result ${formatArray(expected)}. Counts were stored at original indices. The input array was not mutated.`,
    detail: `Sorted indexed copy: ${formatIndexed(working)}`,
    array: indexedToValues(working),
    sorted: rangeIndices(0, values.length - 1),
    operation: 'complete',
    meta: {
      approach: 'merge-sort',
      phase: 'complete',
      originalJson,
      resultJson: serializeNumberList(expected),
      indexedJson: serializeIndexed(working),
      message: `Final result ${formatArray(expected)}`,
      ...comparisonMeta(original),
    },
  })

  return steps
}

function emptyFenwick(universe: number): FenwickTreeSnapshot {
  if (universe <= 0) {
    return { values: [], tree: [0] }
  }
  return build(new Array<number>(universe).fill(0))
}

function buildFenwickSteps(values: readonly number[]): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const originalJson = serializeNumberList(values)
  const resultSlots = emptyResultSlots(values.length)
  let stepCounter = 0

  const nextId = (prefix: string) => {
    stepCounter += 1
    return `cse-fenwick-${prefix}-${stepCounter}`
  }

  pushStep(steps, {
    id: nextId('start'),
    title: 'Fenwick Tree: process from right to left',
    explanation:
      values.length === 0
        ? 'Empty input produces an empty result.'
        : `Start with ${formatArray(values)}. Compress values to ranks, then walk from the last index to the first. “Already seen” means “to the right.”`,
    detail: 'Compression O(n log n) · Processing O(n log n) · Extra space O(n)',
    array: values,
    highlighted: values.length > 0 ? rangeIndices(0, values.length - 1) : undefined,
    meta: {
      approach: 'fenwick',
      phase: 'initialize',
      originalJson,
      resultJson: serializeNullableList(resultSlots),
      message: 'Begin Fenwick walk',
    },
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: nextId('done'),
      title: 'Empty array',
      explanation: 'An empty array produces an empty result.',
      array: values,
      operation: 'complete',
      meta: {
        approach: 'fenwick',
        phase: 'complete',
        originalJson,
        resultJson: '[]',
        message: 'Done',
        ...comparisonMeta(values),
      },
    })
    return steps
  }

  const mapping = compressWithMapping(values)
  let snapshot = emptyFenwick(mapping.sortedUnique.length)

  pushStep(steps, {
    id: nextId('compress'),
    title: 'Compress coordinates to dense ranks',
    explanation: `Sorted unique coordinates: ${formatArray(mapping.sortedUnique)}. Compressed ranks for the original array: ${formatArray(mapping.compressed)}. Negatives and large values become compact indices.`,
    detail: 'Equal values share the same rank, so a strictly-smaller query never counts equals.',
    array: values,
    meta: {
      approach: 'fenwick',
      phase: 'compress',
      originalJson,
      resultJson: serializeNullableList(resultSlots),
      compressedJson: serializeNumberList(mapping.compressed),
      sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
      treeSnapshot: serializeFenwickSnapshot(snapshot),
      message: 'Coordinates compressed',
    },
  })

  const counts = new Array<number>(values.length).fill(0)

  for (let i = values.length - 1; i >= 0; i -= 1) {
    const value = values[i]!
    const rank = mapping.compressed[i]!
    let smaller = 0
    const queryPrefixIndex = rank > 0 ? rank - 1 : null

    if (rank > 0) {
      const query = prefixSum(snapshot, rank - 1)
      smaller = query.value ?? 0
    }

    pushStep(steps, {
      id: nextId('query'),
      title: `Query strictly smaller ranks for index ${i}`,
      explanation:
        rank === 0
          ? `Value ${value} has the smallest rank 0. There is no strictly smaller rank, so the query result is 0.`
          : `Value ${value} at index ${i} compresses to rank ${rank}. Query prefixSum(rank − 1) = prefixSum(${rank - 1}) to count already-processed (right-side) elements with strictly smaller ranks. Query result: ${smaller}.`,
      detail: `Equals share rank ${rank} and are excluded by querying up to rank − 1.`,
      array: values,
      active: [i],
      right: rangeIndices(i + 1, values.length - 1),
      pointers: [{ index: i, label: 'i' }],
      operation: 'compare',
      meta: {
        approach: 'fenwick',
        phase: 'fenwick-query',
        originalJson,
        resultJson: serializeNullableList(
          resultSlots.map((slot, index) =>
            slot === null && index > i ? counts[index]! : slot,
          ),
        ),
        compressedJson: serializeNumberList(mapping.compressed),
        sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
        treeSnapshot: serializeFenwickSnapshot(snapshot),
        currentIndex: i,
        currentRank: rank,
        queryPrefixIndex,
        queryResult: smaller,
        currentCount: smaller,
        contribution: smaller,
        message: `prefix query → ${smaller}`,
      },
    })

    counts[i] = smaller
    resultSlots[i] = smaller

    const updated = update(snapshot, rank, 1)
    snapshot = updated.snapshot

    pushStep(steps, {
      id: nextId('update'),
      title: `Update rank ${rank} and store result[${i}] = ${smaller}`,
      explanation: `Store ${smaller} at original index ${i}, then add 1 to frequency of rank ${rank}. Continue to the previous index.`,
      array: values,
      active: [i],
      found: [i],
      pointers: [{ index: i, label: 'i' }],
      operation: 'move',
      meta: {
        approach: 'fenwick',
        phase: 'fenwick-update',
        originalJson,
        resultJson: serializeNullableList(resultSlots),
        compressedJson: serializeNumberList(mapping.compressed),
        sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
        treeSnapshot: serializeFenwickSnapshot(snapshot),
        currentIndex: i,
        currentRank: rank,
        queryResult: smaller,
        currentCount: smaller,
        message: `result[${i}] = ${smaller}; update rank ${rank}`,
      },
    })
  }

  const finalResult = countSmallerFenwick(values)
  pushStep(steps, {
    id: nextId('done'),
    title: 'Fenwick Tree counting complete',
    explanation: `Finished the right-to-left walk. Result: ${formatArray(finalResult)}. Original input ${formatArray(values)} is unchanged.`,
    array: values,
    found: rangeIndices(0, values.length - 1),
    operation: 'complete',
    meta: {
      approach: 'fenwick',
      phase: 'complete',
      originalJson,
      resultJson: serializeNumberList(finalResult),
      compressedJson: serializeNumberList(mapping.compressed),
      sortedUniqueJson: serializeNumberList(mapping.sortedUnique),
      treeSnapshot: serializeFenwickSnapshot(snapshot),
      message: `Final result ${formatArray(finalResult)}`,
      ...comparisonMeta(values),
    },
  })

  return steps
}

/**
 * Build visualization steps for the selected counting approach.
 */
export function buildCountSmallerSteps(
  options: CountSmallerStepOptions,
): VisualizationStep[] {
  const { approach, values } = options

  for (let i = 0; i < values.length; i += 1) {
    if (typeof values[i] !== 'number' || !Number.isFinite(values[i]!)) {
      return [
        {
          id: 'cse-invalid',
          title: 'Invalid input',
          explanation: `Value at index ${i} must be a finite number.`,
          array: [],
          meta: {
            approach,
            phase: 'invalid',
            originalJson: '[]',
            arrayJson: '[]',
            resultJson: '[]',
            currentCount: null,
            message: 'Invalid input',
            contribution: null,
            rightMoved: null,
            leftHalfJson: '[]',
            rightHalfJson: '[]',
            indexedJson: '[]',
            mergeRange: '—',
            comparison: '—',
            rightSideJson: '[]',
            compressedJson: '[]',
            sortedUniqueJson: '[]',
            treeSnapshot: serializeFenwickSnapshot({ values: [], tree: [0] }),
            currentIndex: null,
            currentRank: null,
            queryPrefixIndex: null,
            queryResult: null,
            bruteForceJson: null,
            mergeSortJson: null,
            fenwickJson: null,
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
