/**
 * Step generators for the Quickselect Deep Dive visualization.
 *
 * Supports Lomuto, Hoare, and three-way partitioning, with deterministic
 * last/first pivots or seeded randomized pivots. Each step stores immutable
 * snapshots for scrub-safe playback. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import { mergeSort } from './mergeSort'
import {
  DEFAULT_RANDOM_SEED,
  HOARE_ITERATION_LIMIT,
  assertQuickselectInput,
  choosePivotIndex,
  createSeededRng,
  defaultPivotStrategy,
  rankLabel,
  targetIndex,
  type OrderKind,
  type PartitionScheme,
  type PivotStrategy,
} from './quickselectDeepDive'

export type QuickselectDeepDivePhase =
  | 'initialize'
  | 'choose-pivot'
  | 'compare'
  | 'swap'
  | 'place-pivot'
  | 'boundary'
  | 'narrow'
  | 'complete'
  | 'invalid'

export type QuickselectDeepDiveStepOptions = {
  values: readonly number[]
  k: number
  kind: OrderKind
  scheme: PartitionScheme
  pivotStrategy?: PivotStrategy
  seed?: number
}

type StepState = {
  options: QuickselectDeepDiveStepOptions
  original: number[]
  array: number[]
  index: number
  scheme: PartitionScheme
  pivotStrategy: PivotStrategy
  partitions: number
  comparisons: number
  swaps: number
  stepCounter: number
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
  if (end < start) {
    return '∅'
  }
  return start === end ? `[${start}]` : `[${start}..${end}]`
}

function serializeNumberList(values: readonly number[]): string {
  return JSON.stringify(values)
}

function schemeLabel(scheme: PartitionScheme): string {
  if (scheme === 'lomuto') return 'Lomuto'
  if (scheme === 'hoare') return 'Hoare'
  return 'Three-Way'
}

function strategyLabel(strategy: PivotStrategy): string {
  if (strategy === 'last') return 'last element'
  if (strategy === 'first') return 'first element'
  return 'randomized'
}

function outsideSearch(n: number, low: number, high: number): number[] {
  return [...rangeIndices(0, low - 1), ...rangeIndices(high + 1, n - 1)]
}

function baseMeta(
  state: StepState,
  extras: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return {
    scheme: state.scheme,
    pivotStrategy: state.pivotStrategy,
    kind: state.options.kind,
    k: state.options.k,
    targetIndex: state.index,
    rankLabel: rankLabel(state.options.k, state.options.kind),
    original: serializeNumberList(state.original),
    working: serializeNumberList(state.array),
    partitions: state.partitions,
    comparisons: state.comparisons,
    swaps: state.swaps,
    ...extras,
  }
}

function invalidSteps(
  options: QuickselectDeepDiveStepOptions,
  message: string,
): VisualizationStep[] {
  return [
    {
      id: 'qsdd-invalid',
      title: 'Invalid input',
      explanation: message,
      array: [...options.values],
      meta: {
        phase: 'invalid',
        scheme: options.scheme,
        pivotStrategy:
          options.pivotStrategy ?? defaultPivotStrategy(options.scheme),
        kind: options.kind,
        k: options.k,
        targetIndex: null,
        answer: null,
        original: serializeNumberList(options.values),
        working: serializeNumberList(options.values),
        partitions: 0,
        comparisons: 0,
        swaps: 0,
        searchLow: null,
        searchHigh: null,
      },
    },
  ]
}

function nextId(state: StepState, prefix: string): string {
  state.stepCounter += 1
  return `qsdd-${prefix}-${state.stepCounter}`
}

function pushComplete(
  steps: VisualizationStep[],
  state: StepState,
  low: number,
  high: number,
  answer: number,
) {
  steps.push({
    id: 'qsdd-done',
    title: 'The target rank is selected',
    explanation: `The ${rankLabel(state.options.k, state.options.kind)} is ${answer}. Quickselect stopped without sorting the rest of the array.`,
    detail: `Target index ${state.index} · partitions ${state.partitions} · comparisons ${state.comparisons} · swaps ${state.swaps}`,
    array: clone(state.array),
    found: [Math.min(Math.max(state.index, 0), state.array.length - 1)],
    operation: 'complete',
    pointers: [{ index: state.index, label: 'k' }],
    meta: baseMeta(state, {
      phase: 'complete',
      answer,
      searchLow: low,
      searchHigh: high,
      pivotIndex: state.index,
      pivotValue: answer,
      boundary: null,
      lt: null,
      gt: null,
      leftPtr: null,
      rightPtr: null,
      i: null,
      j: null,
    }),
  })
}

function swapInPlace(
  state: StepState,
  a: number,
  b: number,
): void {
  if (a === b) {
    return
  }
  ;[state.array[a], state.array[b]] = [state.array[b]!, state.array[a]!]
  state.swaps += 1
}

function buildLomutoSteps(state: StepState): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const n = state.array.length
  let low = 0
  let high = n - 1
  const rng = createSeededRng(state.options.seed ?? DEFAULT_RANDOM_SEED)

  steps.push({
    id: 'qsdd-start',
    title: 'Copy the array and set the target index',
    explanation: `Find the ${rankLabel(state.options.k, state.options.kind)} of ${formatArray(state.original)}. That rank lives at sorted index ${state.index}. Lomuto Quickselect partitions, then keeps only the side that still contains the target.`,
    detail: `Search region ${formatRange(low, high)} · target index ${state.index} · pivot strategy: ${strategyLabel(state.pivotStrategy)}`,
    array: clone(state.array),
    highlighted: rangeIndices(low, high),
    found: [state.index],
    pointers: [
      { index: low, label: 'low' },
      { index: high, label: 'high' },
    ],
    meta: baseMeta(state, {
      phase: 'initialize',
      answer: null,
      searchLow: low,
      searchHigh: high,
      pivotIndex: null,
      pivotValue: null,
      boundary: null,
      lt: null,
      gt: null,
      leftPtr: null,
      rightPtr: null,
      i: null,
      j: null,
    }),
  })

  while (low < high) {
    state.partitions += 1
    const chosen = choosePivotIndex(low, high, state.pivotStrategy, rng)
    const chosenValue = state.array[chosen]!
    if (chosen !== high) {
      swapInPlace(state, chosen, high)
    }
    const pivotValue = state.array[high]!
    let i = low - 1

    steps.push({
      id: nextId(state, 'pivot'),
      title: `Choose ${pivotValue} as the Lomuto pivot`,
      explanation:
        chosen === high
          ? `Use the last element of the current search region ${formatRange(low, high)} as the pivot.`
          : `Select ${chosenValue} at index ${chosen}, then swap it to the end of the current range so Lomuto can use it as the last-element pivot.`,
      detail: `Pivot ${pivotValue} at index ${high} · target index ${state.index}`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      candidate: [high],
      swapped: chosen === high ? undefined : [chosen, high],
      eliminated: outsideSearch(n, low, high),
      operation: 'partition',
      pointers: [
        { index: low, label: 'low' },
        { index: high, label: 'pivot' },
      ],
      meta: baseMeta(state, {
        phase: 'choose-pivot',
        answer: null,
        searchLow: low,
        searchHigh: high,
        pivotIndex: high,
        pivotValue,
        boundary: null,
        lt: null,
        gt: null,
        leftPtr: null,
        rightPtr: null,
        i,
        j: null,
      }),
    })

    for (let j = low; j < high; j += 1) {
      const value = state.array[j]!
      state.comparisons += 1
      steps.push({
        id: nextId(state, 'compare'),
        title: `Compare ${value} with pivot ${pivotValue}`,
        explanation: `Compare ${value} with pivot ${pivotValue}. Values ≤ ${pivotValue} belong in the left region; larger values stay toward the right.`,
        detail: `${value} ${value <= pivotValue ? '≤' : '>'} ${pivotValue} · i = ${i}, j = ${j}`,
        array: clone(state.array),
        highlighted: rangeIndices(low, high),
        compared: [j, high],
        candidate: [high],
        left: i >= low ? rangeIndices(low, i) : [],
        right: rangeIndices(i + 1, high - 1).filter((slot) => slot !== j),
        eliminated: outsideSearch(n, low, high),
        operation: 'compare',
        pointers: [
          { index: j, label: 'j' },
          { index: high, label: 'pivot' },
          ...(i >= low ? [{ index: i, label: 'i' }] : []),
        ],
        meta: baseMeta(state, {
          phase: 'compare',
          answer: null,
          searchLow: low,
          searchHigh: high,
          pivotIndex: high,
          pivotValue,
          boundary: null,
          lt: null,
          gt: null,
          leftPtr: null,
          rightPtr: null,
          i,
          j,
        }),
      })

      if (value <= pivotValue) {
        i += 1
        if (i !== j) {
          const swappedValue = value
          swapInPlace(state, i, j)
          steps.push({
            id: nextId(state, 'swap'),
            title: `Swap ${swappedValue} into the left region`,
            explanation: `${swappedValue} ≤ ${pivotValue}, so swap indices ${i} and ${j} to grow the left region. Pointer i now marks the end of values already known to be ≤ the pivot.`,
            array: clone(state.array),
            highlighted: rangeIndices(low, high),
            swapped: [i, j],
            candidate: [high],
            left: rangeIndices(low, i),
            right: rangeIndices(i + 1, high - 1),
            eliminated: outsideSearch(n, low, high),
            operation: 'swap',
            pointers: [
              { index: i, label: 'i' },
              { index: j, label: 'j' },
              { index: high, label: 'pivot' },
            ],
            meta: baseMeta(state, {
              phase: 'swap',
              answer: null,
              searchLow: low,
              searchHigh: high,
              pivotIndex: high,
              pivotValue,
              boundary: null,
              lt: null,
              gt: null,
              leftPtr: null,
              rightPtr: null,
              i,
              j,
            }),
          })
        }
      }
    }

    const pivotIndex = i + 1
    if (pivotIndex !== high) {
      swapInPlace(state, pivotIndex, high)
    }
    steps.push({
      id: nextId(state, 'place'),
      title: 'Place the pivot in its final partition position',
      explanation: `Swap the pivot into index ${pivotIndex}. Values left of ${pivotIndex} are ≤ ${pivotValue}; values right of it are > ${pivotValue}. Lomuto returns this final pivot index.`,
      detail: `Working array ${formatArray(state.array)}`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      left: pivotIndex > low ? rangeIndices(low, pivotIndex - 1) : [],
      right: pivotIndex < high ? rangeIndices(pivotIndex + 1, high) : [],
      swapped: pivotIndex === high ? [pivotIndex] : [pivotIndex, high],
      candidate: [pivotIndex],
      found: pivotIndex === state.index ? [pivotIndex] : undefined,
      eliminated: outsideSearch(n, low, high),
      operation: 'swap',
      pointers: [
        { index: pivotIndex, label: 'pivot' },
        { index: low, label: 'low' },
        { index: high, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'place-pivot',
        answer: pivotIndex === state.index ? pivotValue : null,
        searchLow: low,
        searchHigh: high,
        pivotIndex,
        pivotValue,
        boundary: pivotIndex,
        lt: null,
        gt: null,
        leftPtr: null,
        rightPtr: null,
        i,
        j: null,
      }),
    })

    if (pivotIndex === state.index) {
      pushComplete(steps, state, pivotIndex, pivotIndex, pivotValue)
      return steps
    }

    const nextLow = pivotIndex < state.index ? pivotIndex + 1 : low
    const nextHigh = pivotIndex < state.index ? high : pivotIndex - 1
    steps.push({
      id: nextId(state, 'narrow'),
      title:
        pivotIndex < state.index
          ? 'Target is right of the pivot — discard the left side'
          : 'Target is left of the pivot — discard the right side',
      explanation:
        pivotIndex < state.index
          ? `Pivot index ${pivotIndex} is left of target ${state.index}, so continue in ${formatRange(nextLow, nextHigh)}.`
          : `Pivot index ${pivotIndex} is right of target ${state.index}, so continue in ${formatRange(nextLow, nextHigh)}.`,
      detail: `Remaining search interval ${formatRange(nextLow, nextHigh)}`,
      array: clone(state.array),
      highlighted: rangeIndices(nextLow, nextHigh),
      eliminated: outsideSearch(n, nextLow, nextHigh),
      found: [state.index],
      operation: 'partition',
      pointers: [
        { index: nextLow, label: 'low' },
        { index: nextHigh, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'narrow',
        answer: null,
        searchLow: nextLow,
        searchHigh: nextHigh,
        pivotIndex,
        pivotValue,
        boundary: pivotIndex,
        lt: null,
        gt: null,
        leftPtr: null,
        rightPtr: null,
        i: null,
        j: null,
      }),
    })

    low = nextLow
    high = nextHigh
  }

  pushComplete(steps, state, low, high, state.array[low]!)
  return steps
}

function buildHoareSteps(state: StepState): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const n = state.array.length
  let low = 0
  let high = n - 1
  const rng = createSeededRng(state.options.seed ?? DEFAULT_RANDOM_SEED)

  steps.push({
    id: 'qsdd-start',
    title: 'Copy the array and set the target index',
    explanation: `Find the ${rankLabel(state.options.k, state.options.kind)} of ${formatArray(state.original)}. Hoare partition returns a boundary, not necessarily the pivot’s final index. Quickselect therefore narrows with that boundary contract.`,
    detail: `Search region ${formatRange(low, high)} · target index ${state.index} · pivot strategy: ${strategyLabel(state.pivotStrategy)}`,
    array: clone(state.array),
    highlighted: rangeIndices(low, high),
    found: [state.index],
    pointers: [
      { index: low, label: 'low' },
      { index: high, label: 'high' },
    ],
    meta: baseMeta(state, {
      phase: 'initialize',
      answer: null,
      searchLow: low,
      searchHigh: high,
      pivotIndex: null,
      pivotValue: null,
      boundary: null,
      lt: null,
      gt: null,
      leftPtr: null,
      rightPtr: null,
      i: null,
      j: null,
    }),
  })

  while (low < high) {
    state.partitions += 1
    const chosen = choosePivotIndex(low, high, state.pivotStrategy, rng)
    const chosenValue = state.array[chosen]!
    if (chosen !== low) {
      swapInPlace(state, chosen, low)
    }
    const pivotValue = state.array[low]!
    let i = low - 1
    let j = high + 1

    steps.push({
      id: nextId(state, 'pivot'),
      title: `Choose ${pivotValue} as the Hoare pivot`,
      explanation:
        chosen === low
          ? `Use the first element of ${formatRange(low, high)} as the Hoare pivot value ${pivotValue}.`
          : `Select ${chosenValue} at index ${chosen}, then swap it to the start of the current range so Hoare can read the pivot from the left end.`,
      detail: `Pivot value ${pivotValue} · two pointers start outside the range and walk inward`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      candidate: [low],
      swapped: chosen === low ? undefined : [chosen, low],
      eliminated: outsideSearch(n, low, high),
      operation: 'partition',
      pointers: [
        { index: low, label: 'pivot' },
        { index: high, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'choose-pivot',
        answer: null,
        searchLow: low,
        searchHigh: high,
        pivotIndex: low,
        pivotValue,
        boundary: null,
        lt: null,
        gt: null,
        leftPtr: i,
        rightPtr: j,
        i: null,
        j: null,
      }),
    })

    let iterations = 0
    let boundary = low
    while (true) {
      iterations += 1
      if (iterations > HOARE_ITERATION_LIMIT) {
        return invalidSteps(
          state.options,
          'Hoare partition exceeded the iteration limit.',
        )
      }

      do {
        i += 1
        if (i <= high) {
          state.comparisons += 1
          steps.push({
            id: nextId(state, 'left-scan'),
            title: `Left pointer scans index ${i}`,
            explanation: `The left pointer looks for a value that does not belong on the left. ${state.array[i]} ${state.array[i]! < pivotValue ? '<' : '≥'} pivot ${pivotValue}${state.array[i]! < pivotValue ? ', so keep moving right.' : ', so stop — this value belongs on the right or equals the pivot.'}`,
            detail: `i = ${i} · j = ${j} · pivot ${pivotValue}`,
            array: clone(state.array),
            highlighted: rangeIndices(low, high),
            compared: [i],
            candidate: [low],
            active: [i],
            eliminated: outsideSearch(n, low, high),
            operation: 'compare',
            pointers: [
              { index: i, label: 'i' },
              ...(j >= low && j <= high ? [{ index: j, label: 'j' }] : []),
              { index: low, label: 'pivot' },
            ],
            meta: baseMeta(state, {
              phase: 'compare',
              answer: null,
              searchLow: low,
              searchHigh: high,
              pivotIndex: low,
              pivotValue,
              boundary: null,
              lt: null,
              gt: null,
              leftPtr: i,
              rightPtr: j,
              i,
              j,
            }),
          })
        }
      } while (i <= high && state.array[i]! < pivotValue)

      do {
        j -= 1
        if (j >= low) {
          state.comparisons += 1
          steps.push({
            id: nextId(state, 'right-scan'),
            title: `Right pointer scans index ${j}`,
            explanation: `The right pointer looks for a value that does not belong on the right. ${state.array[j]} ${state.array[j]! > pivotValue ? '>' : '≤'} pivot ${pivotValue}${state.array[j]! > pivotValue ? ', so keep moving left.' : ', so stop — this value belongs on the left or equals the pivot.'}`,
            detail: `i = ${i} · j = ${j} · pivot ${pivotValue}`,
            array: clone(state.array),
            highlighted: rangeIndices(low, high),
            compared: [j],
            candidate: [low],
            active: [j],
            eliminated: outsideSearch(n, low, high),
            operation: 'compare',
            pointers: [
              ...(i >= low && i <= high ? [{ index: i, label: 'i' }] : []),
              { index: j, label: 'j' },
              { index: low, label: 'pivot' },
            ],
            meta: baseMeta(state, {
              phase: 'compare',
              answer: null,
              searchLow: low,
              searchHigh: high,
              pivotIndex: low,
              pivotValue,
              boundary: null,
              lt: null,
              gt: null,
              leftPtr: i,
              rightPtr: j,
              i,
              j,
            }),
          })
        }
      } while (j >= low && state.array[j]! > pivotValue)

      if (i >= j) {
        boundary = j
        break
      }

      swapInPlace(state, i, j)
      steps.push({
        id: nextId(state, 'swap'),
        title: `Swap misplaced values at ${i} and ${j}`,
        explanation: `Index ${i} held a value that belongs on the right, and index ${j} held a value that belongs on the left. Swap them, then continue scanning.`,
        array: clone(state.array),
        highlighted: rangeIndices(low, high),
        swapped: [i, j],
        candidate: [low],
        eliminated: outsideSearch(n, low, high),
        operation: 'swap',
        pointers: [
          { index: i, label: 'i' },
          { index: j, label: 'j' },
          { index: low, label: 'pivot' },
        ],
        meta: baseMeta(state, {
          phase: 'swap',
          answer: null,
          searchLow: low,
          searchHigh: high,
          pivotIndex: low,
          pivotValue,
          boundary: null,
          lt: null,
          gt: null,
          leftPtr: i,
          rightPtr: j,
          i,
          j,
        }),
      })
    }

    const leftEnd = Math.max(boundary, low)
    const rightStart = Math.min(boundary + 1, high)
    steps.push({
      id: nextId(state, 'boundary'),
      title: `Hoare boundary is ${boundary}`,
      explanation: `Pointers crossed. The returned boundary is ${boundary}: every value in ${formatRange(low, leftEnd)} is ≤ ${pivotValue}, and every value in ${formatRange(rightStart, high)} is ≥ ${pivotValue}. This index is not necessarily the pivot’s final sorted position.`,
      detail: `Working array ${formatArray(state.array)} · do not treat ${boundary} as “the pivot landed here”`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      left: rangeIndices(low, leftEnd),
      right: rangeIndices(rightStart, high),
      candidate: [boundary],
      eliminated: outsideSearch(n, low, high),
      operation: 'partition',
      pointers: [
        { index: boundary, label: 'j' },
        { index: low, label: 'low' },
        { index: high, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'boundary',
        answer: null,
        searchLow: low,
        searchHigh: high,
        pivotIndex: low,
        pivotValue,
        boundary,
        lt: null,
        gt: null,
        leftPtr: i,
        rightPtr: j,
        i,
        j: boundary,
      }),
    })

    const nextLow = state.index <= boundary ? low : boundary + 1
    const nextHigh = state.index <= boundary ? boundary : high
    steps.push({
      id: nextId(state, 'narrow'),
      title:
        state.index <= boundary
          ? 'Target is at or left of the boundary — keep the left side'
          : 'Target is right of the boundary — keep the right side',
      explanation:
        state.index <= boundary
          ? `Target index ${state.index} is ≤ boundary ${boundary}, so continue in ${formatRange(nextLow, nextHigh)}. Hoare does not exclude the boundary the way Lomuto excludes a placed pivot.`
          : `Target index ${state.index} is > boundary ${boundary}, so continue in ${formatRange(nextLow, nextHigh)}.`,
      detail: `Remaining search interval ${formatRange(nextLow, nextHigh)}`,
      array: clone(state.array),
      highlighted: rangeIndices(nextLow, nextHigh),
      eliminated: outsideSearch(n, nextLow, nextHigh),
      found: [state.index],
      operation: 'partition',
      pointers: [
        { index: nextLow, label: 'low' },
        { index: nextHigh, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'narrow',
        answer: null,
        searchLow: nextLow,
        searchHigh: nextHigh,
        pivotIndex: low,
        pivotValue,
        boundary,
        lt: null,
        gt: null,
        leftPtr: null,
        rightPtr: null,
        i: null,
        j: null,
      }),
    })

    if (boundary < low || boundary >= high) {
      return invalidSteps(
        state.options,
        'Hoare partition did not shrink the search interval.',
      )
    }

    low = nextLow
    high = nextHigh
  }

  pushComplete(steps, state, low, high, state.array[low]!)
  return steps
}

function buildThreeWaySteps(state: StepState): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const n = state.array.length
  let low = 0
  let high = n - 1
  const rng = createSeededRng(state.options.seed ?? DEFAULT_RANDOM_SEED)

  steps.push({
    id: 'qsdd-start',
    title: 'Copy the array and set the target index',
    explanation: `Find the ${rankLabel(state.options.k, state.options.kind)} of ${formatArray(state.original)}. Three-way partitioning groups values into < pivot, = pivot, and > pivot, so duplicate-heavy arrays can finish early.`,
    detail: `Search region ${formatRange(low, high)} · target index ${state.index} · pivot strategy: ${strategyLabel(state.pivotStrategy)}`,
    array: clone(state.array),
    highlighted: rangeIndices(low, high),
    found: [state.index],
    pointers: [
      { index: low, label: 'low' },
      { index: high, label: 'high' },
    ],
    meta: baseMeta(state, {
      phase: 'initialize',
      answer: null,
      searchLow: low,
      searchHigh: high,
      pivotIndex: null,
      pivotValue: null,
      boundary: null,
      lt: null,
      gt: null,
      leftPtr: null,
      rightPtr: null,
      i: null,
      j: null,
    }),
  })

  while (low < high) {
    state.partitions += 1
    const chosen = choosePivotIndex(low, high, state.pivotStrategy, rng)
    const pivotValue = state.array[chosen]!
    let lt = low
    let i = low
    let gt = high

    steps.push({
      id: nextId(state, 'pivot'),
      title: `Choose ${pivotValue} as the three-way pivot`,
      explanation: `Select pivot ${pivotValue} from index ${chosen}. Three-way partitioning does not require the pivot to sit at an endpoint. Pointers: lt starts at ${lt}, i at ${i}, gt at ${gt}.`,
      detail: `Regions: [low..lt) < pivot · [lt..gt] unknown/equal · (gt..high] > pivot`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      candidate: [chosen],
      eliminated: outsideSearch(n, low, high),
      operation: 'partition',
      pointers: [
        { index: lt, label: 'lt' },
        { index: i, label: 'i' },
        { index: gt, label: 'gt' },
      ],
      meta: baseMeta(state, {
        phase: 'choose-pivot',
        answer: null,
        searchLow: low,
        searchHigh: high,
        pivotIndex: chosen,
        pivotValue,
        boundary: null,
        lt,
        gt,
        leftPtr: null,
        rightPtr: null,
        i,
        j: null,
      }),
    })

    while (i <= gt) {
      const value = state.array[i]!
      state.comparisons += 1
      steps.push({
        id: nextId(state, 'compare'),
        title: `Compare ${value} with pivot ${pivotValue}`,
        explanation:
          value < pivotValue
            ? `${value} < ${pivotValue}, so it belongs in the less-than region.`
            : value > pivotValue
              ? `${value} > ${pivotValue}, so it belongs in the greater-than region.`
              : `${value} equals the pivot, so it stays in the equal region. Equal values do not need further partitioning.`,
        detail: `lt = ${lt} · i = ${i} · gt = ${gt}`,
        array: clone(state.array),
        highlighted: rangeIndices(low, high),
        compared: [i, chosen].filter((slot, idx, arr) => arr.indexOf(slot) === idx),
        candidate: [chosen],
        left: lt > low ? rangeIndices(low, lt - 1) : [],
        found: i > lt ? rangeIndices(lt, i - 1) : [],
        right: gt < high ? rangeIndices(gt + 1, high) : [],
        active: [i],
        eliminated: outsideSearch(n, low, high),
        operation: 'compare',
        pointers: [
          { index: lt, label: 'lt' },
          { index: i, label: 'i' },
          { index: gt, label: 'gt' },
        ],
        meta: baseMeta(state, {
          phase: 'compare',
          answer: null,
          searchLow: low,
          searchHigh: high,
          pivotIndex: chosen,
          pivotValue,
          boundary: null,
          lt,
          gt,
          leftPtr: null,
          rightPtr: null,
          i,
          j: null,
        }),
      })

      if (value < pivotValue) {
        if (lt !== i) {
          swapInPlace(state, lt, i)
          steps.push({
            id: nextId(state, 'swap-lt'),
            title: `Move ${value} into the less-than region`,
            explanation: `Swap indices ${lt} and ${i}, then advance both lt and i.`,
            array: clone(state.array),
            highlighted: rangeIndices(low, high),
            swapped: [lt, i],
            left: rangeIndices(low, lt),
            found: i > lt + 1 ? rangeIndices(lt + 1, i) : [],
            right: gt < high ? rangeIndices(gt + 1, high) : [],
            eliminated: outsideSearch(n, low, high),
            operation: 'swap',
            pointers: [
              { index: lt, label: 'lt' },
              { index: i, label: 'i' },
              { index: gt, label: 'gt' },
            ],
            meta: baseMeta(state, {
              phase: 'swap',
              answer: null,
              searchLow: low,
              searchHigh: high,
              pivotIndex: chosen,
              pivotValue,
              boundary: null,
              lt,
              gt,
              leftPtr: null,
              rightPtr: null,
              i,
              j: null,
            }),
          })
        }
        lt += 1
        i += 1
      } else if (value > pivotValue) {
        if (i !== gt) {
          swapInPlace(state, i, gt)
          steps.push({
            id: nextId(state, 'swap-gt'),
            title: `Move ${value} into the greater-than region`,
            explanation: `Swap indices ${i} and ${gt}, then decrease gt. Do not advance i yet — the value swapped in from the right is still unexamined.`,
            array: clone(state.array),
            highlighted: rangeIndices(low, high),
            swapped: [i, gt],
            left: lt > low ? rangeIndices(low, lt - 1) : [],
            found: i > lt ? rangeIndices(lt, i - 1) : [],
            right: rangeIndices(gt, high),
            eliminated: outsideSearch(n, low, high),
            operation: 'swap',
            pointers: [
              { index: lt, label: 'lt' },
              { index: i, label: 'i' },
              { index: gt, label: 'gt' },
            ],
            meta: baseMeta(state, {
              phase: 'swap',
              answer: null,
              searchLow: low,
              searchHigh: high,
              pivotIndex: chosen,
              pivotValue,
              boundary: null,
              lt,
              gt,
              leftPtr: null,
              rightPtr: null,
              i,
              j: null,
            }),
          })
        }
        gt -= 1
      } else {
        i += 1
      }
    }

    const equalStart = lt
    const equalEnd = gt
    steps.push({
      id: nextId(state, 'regions'),
      title: 'Three regions are ready',
      explanation: `Less than ${pivotValue}: ${formatRange(low, equalStart - 1)}. Equal to ${pivotValue}: ${formatRange(equalStart, equalEnd)}. Greater than ${pivotValue}: ${formatRange(equalEnd + 1, high)}. Equal values are already in their sorted rank block.`,
      detail: `Working array ${formatArray(state.array)}`,
      array: clone(state.array),
      highlighted: rangeIndices(low, high),
      left: equalStart > low ? rangeIndices(low, equalStart - 1) : [],
      found: rangeIndices(equalStart, equalEnd),
      right: equalEnd < high ? rangeIndices(equalEnd + 1, high) : [],
      eliminated: outsideSearch(n, low, high),
      operation: 'partition',
      pointers: [
        { index: equalStart, label: 'lt' },
        { index: equalEnd, label: 'gt' },
      ],
      meta: baseMeta(state, {
        phase: 'boundary',
        answer:
          state.index >= equalStart && state.index <= equalEnd
            ? pivotValue
            : null,
        searchLow: low,
        searchHigh: high,
        pivotIndex: equalStart,
        pivotValue,
        boundary: null,
        lt: equalStart,
        gt: equalEnd,
        leftPtr: null,
        rightPtr: null,
        i: null,
        j: null,
      }),
    })

    if (state.index >= equalStart && state.index <= equalEnd) {
      pushComplete(steps, state, equalStart, equalEnd, pivotValue)
      return steps
    }

    const nextLow = state.index < equalStart ? low : equalEnd + 1
    const nextHigh = state.index < equalStart ? equalStart - 1 : high
    steps.push({
      id: nextId(state, 'narrow'),
      title:
        state.index < equalStart
          ? 'Target is before the equal region — continue left'
          : 'Target is after the equal region — continue right',
      explanation:
        state.index < equalStart
          ? `Target index ${state.index} is left of the equal block, so continue in ${formatRange(nextLow, nextHigh)}.`
          : `Target index ${state.index} is right of the equal block, so continue in ${formatRange(nextLow, nextHigh)}.`,
      detail: `Remaining search interval ${formatRange(nextLow, nextHigh)}`,
      array: clone(state.array),
      highlighted: rangeIndices(nextLow, nextHigh),
      eliminated: outsideSearch(n, nextLow, nextHigh),
      found: [state.index],
      operation: 'partition',
      pointers: [
        { index: nextLow, label: 'low' },
        { index: nextHigh, label: 'high' },
      ],
      meta: baseMeta(state, {
        phase: 'narrow',
        answer: null,
        searchLow: nextLow,
        searchHigh: nextHigh,
        pivotIndex: equalStart,
        pivotValue,
        boundary: null,
        lt: equalStart,
        gt: equalEnd,
        leftPtr: null,
        rightPtr: null,
        i: null,
        j: null,
      }),
    })

    low = nextLow
    high = nextHigh
  }

  pushComplete(steps, state, low, high, state.array[low]!)
  return steps
}

export function buildQuickselectDeepDiveSteps(
  options: QuickselectDeepDiveStepOptions,
): VisualizationStep[] {
  try {
    assertQuickselectInput(options.values, options.k)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Invalid Quickselect input.'
    return invalidSteps(options, message)
  }

  const index = targetIndex(options.values.length, options.k, options.kind)
  const state: StepState = {
    options,
    original: clone(options.values),
    array: clone(options.values),
    index,
    scheme: options.scheme,
    pivotStrategy:
      options.pivotStrategy ?? defaultPivotStrategy(options.scheme),
    partitions: 0,
    comparisons: 0,
    swaps: 0,
    stepCounter: 0,
  }

  if (state.array.length === 1) {
    const steps: VisualizationStep[] = [
      {
        id: 'qsdd-start',
        title: 'Single-element input',
        explanation: `The only value is ${state.array[0]}. It is already the selected rank.`,
        array: clone(state.array),
        found: [0],
        operation: 'complete',
        meta: baseMeta(state, {
          phase: 'complete',
          answer: state.array[0]!,
          searchLow: 0,
          searchHigh: 0,
          pivotIndex: 0,
          pivotValue: state.array[0]!,
          boundary: null,
          lt: null,
          gt: null,
          leftPtr: null,
          rightPtr: null,
          i: null,
          j: null,
        }),
      },
    ]
    return steps
  }

  if (options.scheme === 'lomuto') {
    return buildLomutoSteps(state)
  }
  if (options.scheme === 'hoare') {
    return buildHoareSteps(state)
  }
  return buildThreeWaySteps(state)
}

export function expectedDeepDiveAnswer(
  options: QuickselectDeepDiveStepOptions,
): number {
  const sorted = mergeSort(options.values)
  const index = targetIndex(options.values.length, options.k, options.kind)
  return sorted[index]!
}

export function parseNumberList(raw: string | null): number[] {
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

export { schemeLabel }
