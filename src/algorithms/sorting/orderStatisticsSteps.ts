/**
 * Step generators for Order Statistics visualizations.
 *
 * Supports sorting, Quickselect, heap extraction, bounded heaps, and
 * frequency selection. Each step stores immutable snapshots for scrub-safe
 * playback. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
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
import {
  assertIntegerArray,
  assertValidK,
  kthByBoundedHeap,
  kthByFrequency,
  kthByHeapExtract,
  kthByQuickselect,
  kthBySorting,
  lomutoPartition,
  rankLabel,
  shouldUseFrequencyArray,
  targetIndex,
  valueRange,
  type OrderApproach,
  type OrderKind,
} from './orderStatistics'

export type OrderStatisticsPhase =
  | 'initialize'
  | 'copy'
  | 'sort'
  | 'select-index'
  | 'choose-pivot'
  | 'compare'
  | 'swap'
  | 'place-pivot'
  | 'narrow'
  | 'build-heap'
  | 'extract'
  | 'insert'
  | 'count'
  | 'accumulate'
  | 'complete'
  | 'invalid'

export type OrderStatisticsStepOptions = {
  approach: OrderApproach
  values: readonly number[]
  k: number
  kind: OrderKind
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

export function parseNumberList(raw: string | null | undefined): number[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter((value): value is number => typeof value === 'number')
  } catch {
    return []
  }
}

function baseMeta(
  options: OrderStatisticsStepOptions,
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  const n = options.values.length
  let index: number | null = null
  try {
    index = targetIndex(n, options.k, options.kind)
  } catch {
    index = null
  }

  return {
    approach: options.approach,
    kind: options.kind,
    k: options.k,
    n,
    targetIndex: index,
    rankLabel: rankLabel(options.k, options.kind),
    original: serializeNumberList(options.values),
    ...extra,
  }
}

function invalidSteps(
  options: OrderStatisticsStepOptions,
  message: string,
): VisualizationStep[] {
  return [
    {
      id: 'order-invalid',
      title: 'Invalid input',
      explanation: message,
      array: clone(options.values),
      operation: 'complete',
      meta: baseMeta(options, {
        phase: 'invalid',
        answer: null,
        heap: serializeNumberList([]),
        frequencies: '[]',
        searchLow: null,
        searchHigh: null,
        pivotIndex: null,
      }),
    },
  ]
}

function buildSortingSteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  const original = clone(options.values)
  const copied = clone(options.values)
  const sorted = mergeSort(copied)
  const index = targetIndex(original.length, options.k, options.kind)
  const answer = sorted[index]!
  const steps: VisualizationStep[] = []

  steps.push({
    id: 'sort-start',
    title: 'Copy the input array',
    explanation: `Keep the original ${formatArray(original)} unchanged. Work on a copy so sorting cannot mutate the caller’s data.`,
    array: clone(copied),
    highlighted: rangeIndices(0, copied.length - 1),
    meta: baseMeta(options, {
      phase: 'copy',
      answer: null,
      working: serializeNumberList(copied),
      sorted: serializeNumberList([]),
      heap: serializeNumberList([]),
      frequencies: '[]',
    }),
  })

  steps.push({
    id: 'sort-sorted',
    title: 'Sort the copy in ascending order',
    explanation: `Merge Sort produces ${formatArray(sorted)}. After sorting, rank and index line up: the 1st smallest sits at index 0.`,
    detail: 'Time O(n log n). Extra space depends on the sort; this Merge Sort uses O(n) auxiliary memory.',
    array: clone(sorted),
    sorted: rangeIndices(0, sorted.length - 1),
    operation: 'mark-sorted',
    meta: baseMeta(options, {
      phase: 'sort',
      answer: null,
      working: serializeNumberList(sorted),
      sorted: serializeNumberList(sorted),
      heap: serializeNumberList([]),
      frequencies: '[]',
    }),
  })

  steps.push({
    id: 'sort-select',
    title: `Read sorted index ${index}`,
    explanation:
      options.kind === 'smallest'
        ? `The ${rankLabel(options.k, options.kind)} is at index k − 1 = ${index}. That value is ${answer}.`
        : `The ${rankLabel(options.k, options.kind)} is at index n − k = ${index}. That value is ${answer}.`,
    detail: `One-based rank ${options.k} maps to zero-based index ${index}.`,
    array: clone(sorted),
    found: [index],
    sorted: rangeIndices(0, sorted.length - 1).filter((i) => i !== index),
    operation: 'complete',
    pointers: [{ index, label: 'k' }],
    meta: baseMeta(options, {
      phase: 'complete',
      answer,
      working: serializeNumberList(sorted),
      sorted: serializeNumberList(sorted),
      heap: serializeNumberList([]),
      frequencies: '[]',
    }),
  })

  return steps
}

function buildQuickselectSteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  const original = clone(options.values)
  const array = clone(options.values)
  const n = array.length
  const index = targetIndex(n, options.k, options.kind)
  const steps: VisualizationStep[] = []
  let stepCounter = 0
  let low = 0
  let high = n - 1

  function nextId(prefix: string): string {
    stepCounter += 1
    return `qs-${prefix}-${stepCounter}`
  }

  steps.push({
    id: 'qs-start',
    title: 'Copy the array and set the target index',
    explanation: `Find the ${rankLabel(options.k, options.kind)} of ${formatArray(original)}. That rank lives at sorted index ${index}. Quickselect partitions until the pivot lands on that index — it never fully sorts the array.`,
    detail: `Search region ${formatRange(low, high)} · target index ${index}`,
    array: clone(array),
    highlighted: rangeIndices(low, high),
    found: [index],
    pointers: [
      { index: low, label: 'low' },
      { index: high, label: 'high' },
    ],
    meta: baseMeta(options, {
      phase: 'initialize',
      answer: null,
      working: serializeNumberList(array),
      searchLow: low,
      searchHigh: high,
      pivotIndex: null,
      heap: serializeNumberList([]),
      frequencies: '[]',
    }),
  })

  while (low < high) {
    const pivotValue = array[high]!
    let i = low - 1

    steps.push({
      id: nextId('pivot'),
      title: `Choose ${pivotValue} as the pivot`,
      explanation: `Use the last element of the current search region ${formatRange(low, high)} as the pivot, matching the Quick Sort lesson. Randomized pivots are also valid and reduce the chance of the O(n²) worst case.`,
      detail: `Pivot ${pivotValue} at index ${high} · target index ${index}`,
      array: clone(array),
      highlighted: rangeIndices(low, high),
      candidate: [high],
      eliminated: [
        ...rangeIndices(0, low - 1),
        ...rangeIndices(high + 1, n - 1),
      ],
      operation: 'partition',
      pointers: [
        { index: low, label: 'low' },
        { index: high, label: 'pivot' },
      ],
      meta: baseMeta(options, {
        phase: 'choose-pivot',
        answer: null,
        working: serializeNumberList(array),
        searchLow: low,
        searchHigh: high,
        pivotIndex: high,
        heap: serializeNumberList([]),
        frequencies: '[]',
      }),
    })

    for (let j = low; j < high; j += 1) {
      const value = array[j]!
      steps.push({
        id: nextId('compare'),
        title: `Compare ${value} with pivot ${pivotValue}`,
        explanation: `Compare ${value} with pivot ${pivotValue}. Values ≤ ${pivotValue} belong in the left region; larger values stay toward the right.`,
        detail: `${value} ${value <= pivotValue ? '≤' : '>'} ${pivotValue}`,
        array: clone(array),
        highlighted: rangeIndices(low, high),
        compared: [j, high],
        candidate: [high],
        left: i >= low ? rangeIndices(low, i) : [],
        right: rangeIndices(i + 1, high - 1).filter((slot) => slot !== j),
        eliminated: [
          ...rangeIndices(0, low - 1),
          ...rangeIndices(high + 1, n - 1),
        ],
        operation: 'compare',
        pointers: [
          { index: j, label: 'j' },
          { index: high, label: 'pivot' },
          ...(i >= low ? [{ index: i, label: 'i' }] : []),
        ],
        meta: baseMeta(options, {
          phase: 'compare',
          answer: null,
          working: serializeNumberList(array),
          searchLow: low,
          searchHigh: high,
          pivotIndex: high,
          heap: serializeNumberList([]),
          frequencies: '[]',
        }),
      })

      if (value <= pivotValue) {
        i += 1
        if (i !== j) {
          ;[array[i], array[j]] = [array[j]!, array[i]!]
          steps.push({
            id: nextId('swap'),
            title: `Swap ${value} into the left region`,
            explanation: `${value} ≤ ${pivotValue}, so swap indices ${i} and ${j} to grow the left region.`,
            array: clone(array),
            highlighted: rangeIndices(low, high),
            swapped: [i, j],
            candidate: [high],
            left: rangeIndices(low, i),
            right: rangeIndices(i + 1, high - 1),
            eliminated: [
              ...rangeIndices(0, low - 1),
              ...rangeIndices(high + 1, n - 1),
            ],
            operation: 'swap',
            pointers: [
              { index: i, label: 'i' },
              { index: j, label: 'j' },
              { index: high, label: 'pivot' },
            ],
            meta: baseMeta(options, {
              phase: 'swap',
              answer: null,
              working: serializeNumberList(array),
              searchLow: low,
              searchHigh: high,
              pivotIndex: high,
              heap: serializeNumberList([]),
              frequencies: '[]',
            }),
          })
        }
      }
    }

    const pivotIndex = i + 1
    ;[array[pivotIndex], array[high]] = [array[high]!, array[pivotIndex]!]

    steps.push({
      id: nextId('place'),
      title: 'Place the pivot in its partitioned position',
      explanation: `Swap the pivot into index ${pivotIndex}. After this Lomuto partition, values left of the pivot are ≤ ${pivotValue} and values right of the pivot are > ${pivotValue}.`,
      detail: `Array now ${formatArray(array)} · pivot index ${pivotIndex} · target index ${index}`,
      array: clone(array),
      highlighted: rangeIndices(low, high),
      swapped: pivotIndex === high ? [pivotIndex] : [pivotIndex, high],
      candidate: [pivotIndex],
      left: pivotIndex > low ? rangeIndices(low, pivotIndex - 1) : [],
      right: pivotIndex < high ? rangeIndices(pivotIndex + 1, high) : [],
      found: [pivotIndex],
      operation: 'swap',
      pointers: [
        { index: pivotIndex, label: 'pivot' },
        { index: low, label: 'low' },
        { index: high, label: 'high' },
      ],
      meta: baseMeta(options, {
        phase: 'place-pivot',
        answer: null,
        working: serializeNumberList(array),
        searchLow: low,
        searchHigh: high,
        pivotIndex,
        heap: serializeNumberList([]),
        frequencies: '[]',
      }),
    })

    if (pivotIndex === index) {
      steps.push({
        id: nextId('found'),
        title: 'The pivot landed on the target index',
        explanation: `Pivot ${array[pivotIndex]} is now at index ${index}, which is exactly the ${rankLabel(options.k, options.kind)}. Stop — the rest of the array does not need to be sorted.`,
        array: clone(array),
        found: [pivotIndex],
        left: pivotIndex > 0 ? rangeIndices(0, pivotIndex - 1) : [],
        right: pivotIndex < n - 1 ? rangeIndices(pivotIndex + 1, n - 1) : [],
        operation: 'complete',
        pointers: [{ index: pivotIndex, label: 'k' }],
        meta: baseMeta(options, {
          phase: 'complete',
          answer: array[pivotIndex]!,
          working: serializeNumberList(array),
          searchLow: pivotIndex,
          searchHigh: pivotIndex,
          pivotIndex,
          heap: serializeNumberList([]),
          frequencies: '[]',
        }),
      })
      return steps
    }

    if (pivotIndex < index) {
      low = pivotIndex + 1
      steps.push({
        id: nextId('right'),
        title: 'Discard the left partition',
        explanation: `The pivot landed at index ${pivotIndex}, which is left of target index ${index}. The ${rankLabel(options.k, options.kind)} must sit in the right region ${formatRange(low, high)}.`,
        array: clone(array),
        highlighted: rangeIndices(low, high),
        eliminated: rangeIndices(0, low - 1),
        candidate: [pivotIndex],
        operation: 'partition',
        pointers: [
          { index: low, label: 'low' },
          { index: high, label: 'high' },
        ],
        meta: baseMeta(options, {
          phase: 'narrow',
          answer: null,
          working: serializeNumberList(array),
          searchLow: low,
          searchHigh: high,
          pivotIndex,
          heap: serializeNumberList([]),
          frequencies: '[]',
        }),
      })
    } else {
      high = pivotIndex - 1
      steps.push({
        id: nextId('left'),
        title: 'Discard the right partition',
        explanation: `The pivot landed at index ${pivotIndex}, which is right of target index ${index}. Continue in the left region ${formatRange(low, high)}.`,
        array: clone(array),
        highlighted: rangeIndices(low, high),
        eliminated: rangeIndices(high + 1, n - 1),
        candidate: [pivotIndex],
        operation: 'partition',
        pointers: [
          { index: low, label: 'low' },
          { index: high, label: 'high' },
        ],
        meta: baseMeta(options, {
          phase: 'narrow',
          answer: null,
          working: serializeNumberList(array),
          searchLow: low,
          searchHigh: high,
          pivotIndex,
          heap: serializeNumberList([]),
          frequencies: '[]',
        }),
      })
    }
  }

  const answer = array[low]!
  steps.push({
    id: 'qs-single',
    title: 'One candidate remains',
    explanation: `The search region shrank to index ${low}. That remaining value ${answer} is the ${rankLabel(options.k, options.kind)}.`,
    array: clone(array),
    found: [low],
    operation: 'complete',
    pointers: [{ index: low, label: 'k' }],
    meta: baseMeta(options, {
      phase: 'complete',
      answer,
      working: serializeNumberList(array),
      searchLow: low,
      searchHigh: low,
      pivotIndex: low,
      heap: serializeNumberList([]),
      frequencies: '[]',
    }),
  })
  return steps
}

function heapMeta(
  options: OrderStatisticsStepOptions,
  heap: HeapSnapshot,
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return baseMeta(options, {
    heap: serializeNumberList(heap.values),
    heapKind: heap.kind,
    frequencies: '[]',
    ...extra,
  })
}

function buildHeapExtractSteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  const heapKind = options.kind === 'smallest' ? 'min' : 'max'
  let heap = buildHeap(options.values, heapKind)
  const steps: VisualizationStep[] = []
  const extracted: number[] = []

  steps.push({
    id: 'heap-extract-build',
    title: `Build a ${heapKind}-heap from the input`,
    explanation:
      options.kind === 'smallest'
        ? `A min-heap puts the current smallest remaining value at the root. Building takes O(n).`
        : `A max-heap puts the current largest remaining value at the root. Building takes O(n).`,
    array: clone(options.values),
    operation: 'build-heap',
    meta: heapMeta(options, heap, {
      phase: 'build-heap',
      answer: null,
      extracted: serializeNumberList(extracted),
      working: serializeNumberList(heap.values),
    }),
  })

  for (let i = 1; i <= options.k; i += 1) {
    const result = extract(heap)
    extracted.push(result.value!)
    heap = result.snapshot
    const isLast = i === options.k
    steps.push({
      id: `heap-extract-${i}`,
      title: isLast
        ? `Extract #${i}: the ${rankLabel(options.k, options.kind)}`
        : `Extract #${i}: ${result.value}`,
      explanation: isLast
        ? `After ${options.k} extraction${options.k === 1 ? '' : 's'}, the removed value ${result.value} is the ${rankLabel(options.k, options.kind)}.`
        : `Remove the ${heapKind === 'min' ? 'minimum' : 'maximum'} ${result.value}. ${options.k - i} more extraction${options.k - i === 1 ? '' : 's'} remain.`,
      array: clone(heap.values),
      found: isLast ? [0] : undefined,
      operation: isLast ? 'complete' : 'extract-max',
      meta: heapMeta(options, heap, {
        phase: isLast ? 'complete' : 'extract',
        answer: isLast ? result.value! : null,
        extracted: serializeNumberList(extracted),
        lastExtracted: result.value!,
        working: serializeNumberList(heap.values),
      }),
    })
  }

  return steps
}

function buildBoundedHeapSteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  const heapKind = options.kind === 'smallest' ? 'max' : 'min'
  let heap: HeapSnapshot = createEmpty(heapKind)
  const steps: VisualizationStep[] = []

  steps.push({
    id: 'bounded-start',
    title: `Keep a ${heapKind}-heap of size ${options.k}`,
    explanation:
      options.kind === 'smallest'
        ? `For the kth smallest value, keep only the ${options.k} smallest candidates in a max-heap. The root is the largest of those candidates — the current kth smallest.`
        : `For the kth largest value, keep only the ${options.k} largest candidates in a min-heap. The root is the smallest of those candidates — the current kth largest.`,
    array: clone(options.values),
    meta: heapMeta(options, heap, {
      phase: 'initialize',
      answer: null,
      working: serializeNumberList([]),
      scanIndex: null,
    }),
  })

  options.values.forEach((value, scanIndex) => {
    if (size(heap) < options.k) {
      heap = insert(heap, value).snapshot
      steps.push({
        id: `bounded-fill-${scanIndex}`,
        title: `Insert ${value} while the heap has fewer than ${options.k} items`,
        explanation: `The bounded heap still has room, so insert ${value}. Heap size is now ${size(heap)}.`,
        array: clone(options.values),
        active: [scanIndex],
        operation: 'heapify',
        meta: heapMeta(options, heap, {
          phase: 'insert',
          answer: null,
          working: serializeNumberList(heap.values),
          scanIndex,
        }),
      })
      return
    }

    const root = peek(heap)!
    const shouldReplace =
      options.kind === 'smallest' ? value < root : value > root

    if (!shouldReplace) {
      steps.push({
        id: `bounded-skip-${scanIndex}`,
        title: `${value} cannot improve the bounded heap`,
        explanation:
          options.kind === 'smallest'
            ? `${value} is not smaller than the current kth candidate ${root}, so it cannot belong to the ${options.k} smallest values.`
            : `${value} is not larger than the current kth candidate ${root}, so it cannot belong to the ${options.k} largest values.`,
        array: clone(options.values),
        compared: [scanIndex],
        meta: heapMeta(options, heap, {
          phase: 'compare',
          answer: null,
          working: serializeNumberList(heap.values),
          scanIndex,
        }),
      })
      return
    }

    heap = extract(heap).snapshot
    heap = insert(heap, value).snapshot
    steps.push({
      id: `bounded-replace-${scanIndex}`,
      title: `Replace ${root} with ${value}`,
      explanation:
        options.kind === 'smallest'
          ? `${value} is smaller than root ${root}, so drop ${root} and insert ${value}. The heap still stores the ${options.k} smallest values seen so far.`
          : `${value} is larger than root ${root}, so drop ${root} and insert ${value}. The heap still stores the ${options.k} largest values seen so far.`,
      array: clone(options.values),
      swapped: [scanIndex],
      operation: 'extract-max',
      meta: heapMeta(options, heap, {
        phase: 'extract',
        answer: null,
        working: serializeNumberList(heap.values),
        scanIndex,
      }),
    })
  })

  const answer = peek(heap)!
  steps.push({
    id: 'bounded-done',
    title: `The heap root is the ${rankLabel(options.k, options.kind)}`,
    explanation: `After scanning every value, the bounded heap still holds ${options.k} candidates. Its root ${answer} is the ${rankLabel(options.k, options.kind)}.`,
    array: clone(heap.values),
    found: [0],
    operation: 'complete',
    meta: heapMeta(options, heap, {
      phase: 'complete',
      answer,
      working: serializeNumberList(heap.values),
      scanIndex: options.values.length - 1,
    }),
  })

  return steps
}

function buildFrequencySteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  const counts = new Map<number, number>()
  const steps: VisualizationStep[] = []
  const { min, max, range } = valueRange(options.values)
  const useArray = shouldUseFrequencyArray(options.values)

  steps.push({
    id: 'freq-start',
    title: useArray
      ? 'Build a frequency array with an offset for negatives'
      : 'Build a frequency map for a sparse value range',
    explanation: useArray
      ? `Values span ${min} … ${max} (range ${range}). A frequency array of length ${range} can count every integer in that window, including negatives, by storing value v at index v − (${min}).`
      : `The value range is too large or sparse for a compact array, so count with a Map. Maps do not assume non-negative keys.`,
    array: clone(options.values),
    meta: baseMeta(options, {
      phase: 'initialize',
      answer: null,
      heap: serializeNumberList([]),
      frequencies: '[]',
      working: serializeNumberList(options.values),
    }),
  })

  options.values.forEach((value, scanIndex) => {
    counts.set(value, (counts.get(value) ?? 0) + 1)
    const snapshot = [...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([key, count]) => ({ value: key, count }))
    steps.push({
      id: `freq-count-${scanIndex}`,
      title: `Count ${value}`,
      explanation: `Seen ${value}. Its frequency is now ${counts.get(value)}.`,
      array: clone(options.values),
      active: [scanIndex],
      meta: baseMeta(options, {
        phase: 'count',
        answer: null,
        heap: serializeNumberList([]),
        frequencies: JSON.stringify(snapshot),
        working: serializeNumberList(options.values),
        scanIndex,
      }),
    })
  })

  const ordered = [...counts.entries()].sort((a, b) =>
    options.kind === 'smallest' ? a[0] - b[0] : b[0] - a[0],
  )
  let seen = 0
  let answer: number | null = null

  for (const [value, count] of ordered) {
    seen += count
    const reached = seen >= options.k
    steps.push({
      id: `freq-acc-${value}`,
      title: reached
        ? `Cumulative count reaches ${options.k} at value ${value}`
        : `Accumulate frequency of ${value}`,
      explanation: reached
        ? `After including ${count} copy(ies) of ${value}, the cumulative count is ${seen}, which is at least ${options.k}. Return ${value}.`
        : `Value ${value} appears ${count} time(s). Cumulative count is now ${seen}, still below rank ${options.k}.`,
      array: clone(options.values),
      operation: reached ? 'complete' : 'compare',
      meta: baseMeta(options, {
        phase: reached ? 'complete' : 'accumulate',
        answer: reached ? value : null,
        heap: serializeNumberList([]),
        frequencies: JSON.stringify(
          [...counts.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([key, freq]) => ({ value: key, count: freq })),
        ),
        cumulative: seen,
        currentValue: value,
        working: serializeNumberList(options.values),
      }),
    })
    if (reached) {
      answer = value
      break
    }
  }

  if (answer === null) {
    return invalidSteps(options, 'Frequency scan did not reach rank k.')
  }

  return steps
}

export function buildOrderStatisticsSteps(
  options: OrderStatisticsStepOptions,
): VisualizationStep[] {
  try {
    assertIntegerArray(options.values)
    assertValidK(options.values.length, options.k)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Invalid order-statistics input.'
    return invalidSteps(options, message)
  }

  switch (options.approach) {
    case 'sorting':
      return buildSortingSteps(options)
    case 'quickselect':
      return buildQuickselectSteps(options)
    case 'heap-extract':
      return buildHeapExtractSteps(options)
    case 'heap-bounded':
      return buildBoundedHeapSteps(options)
    case 'frequency':
      return buildFrequencySteps(options)
    default: {
      const exhaustive: never = options.approach
      return invalidSteps(options, `Unknown approach: ${String(exhaustive)}`)
    }
  }
}

export function expectedAnswer(options: OrderStatisticsStepOptions): number {
  switch (options.approach) {
    case 'sorting':
      return kthBySorting(options.values, options.k, options.kind)
    case 'quickselect':
      return kthByQuickselect(options.values, options.k, options.kind, {
        pivotStrategy: 'last',
      })
    case 'heap-extract':
      return kthByHeapExtract(options.values, options.k, options.kind)
    case 'heap-bounded':
      return kthByBoundedHeap(options.values, options.k, options.kind)
    case 'frequency':
      return kthByFrequency(options.values, options.k, options.kind)
  }
}

/** Exported so tests can confirm visualization partitions match Lomuto. */
export function previewLomutoPartition(
  values: readonly number[],
  low: number,
  high: number,
): { array: number[]; pivotIndex: number } {
  const array = clone(values)
  const pivotIndex = lomutoPartition(array, low, high)
  return { array, pivotIndex }
}
