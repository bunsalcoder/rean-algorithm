/**
 * Step generators for Median of Two Sorted Arrays visualizations.
 *
 * Supports brute force, partial merge, and binary-search partition.
 * Each step stores immutable snapshots for scrub-safe playback.
 * Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  assertMedianInputs,
  formatBoundary,
  formatMedian,
  leftPartitionSize,
  medianFromValidPartition,
  NEG_INF,
  POS_INF,
  type MedianApproach,
} from './medianOfTwoSortedArrays'

export type MedianPhase =
  | 'initialize'
  | 'combine'
  | 'sort'
  | 'select-median'
  | 'merge-pick'
  | 'partition'
  | 'check'
  | 'move'
  | 'complete'
  | 'invalid'

export type MedianStepOptions = {
  approach: MedianApproach
  a: readonly number[]
  b: readonly number[]
}

function serializeNumberList(values: readonly number[]): string {
  return JSON.stringify(values)
}

function clone(values: readonly number[]): number[] {
  return [...values]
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

function leftIndices(cut: number): number[] {
  return Array.from({ length: Math.max(0, cut) }, (_, index) => index)
}

function rightIndices(length: number, cut: number): number[] {
  if (cut >= length) {
    return []
  }
  return Array.from({ length: length - cut }, (_, offset) => cut + offset)
}

function boundaryOrInf(
  array: readonly number[],
  index: number,
  side: 'left' | 'right',
): number {
  if (side === 'left') {
    return index < 0 ? NEG_INF : array[index]!
  }
  return index >= array.length ? POS_INF : array[index]!
}

function baseMeta(
  options: MedianStepOptions,
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return {
    approach: options.approach,
    arrayA: serializeNumberList(options.a),
    arrayB: serializeNumberList(options.b),
    m: options.a.length,
    n: options.b.length,
    total: options.a.length + options.b.length,
    ...extra,
  }
}

function invalidSteps(
  options: MedianStepOptions,
  message: string,
): VisualizationStep[] {
  return [
    {
      id: 'median-invalid',
      title: 'Invalid input',
      explanation: message,
      detail: 'Fix the arrays, then run the visualization again.',
      array: [...options.a, ...options.b],
      meta: baseMeta(options, { phase: 'invalid', error: message }),
    },
  ]
}

function bruteForceSteps(options: MedianStepOptions): VisualizationStep[] {
  const a = clone(options.a)
  const b = clone(options.b)
  const combined = [...a, ...b]
  const steps: VisualizationStep[] = []

  steps.push({
    id: 'brute-init',
    title: 'Start brute force',
    explanation:
      'Copy both arrays, concatenate them, sort the combined copy, then read the median. The original arrays stay unchanged.',
    detail: `A = [${a.join(', ')}] · B = [${b.join(', ')}]`,
    array: combined,
    meta: baseMeta(options, {
      phase: 'initialize',
      combined: serializeNumberList(combined),
      operations: 0,
    }),
  })

  steps.push({
    id: 'brute-combine',
    title: 'Combine both arrays',
    explanation: `The concatenated copy is [${combined.join(', ')}]. Order is not yet the merged sorted order unless both arrays already interleave that way.`,
    detail: `Combined length = ${combined.length}`,
    array: combined,
    highlighted: combined.map((_, index) => index),
    meta: baseMeta(options, {
      phase: 'combine',
      combined: serializeNumberList(combined),
      operations: combined.length,
    }),
  })

  const sorted = [...combined].sort((left, right) => left - right)
  steps.push({
    id: 'brute-sort',
    title: 'Sort the combined array',
    explanation: `After sorting, the combined values are [${sorted.join(', ')}]. This extra sort is why brute force costs O((m+n) log(m+n)).`,
    detail: 'Sorting ignores the fact that A and B were already sorted.',
    array: sorted,
    sorted: sorted.map((_, index) => index),
    operation: 'mark-sorted',
    meta: baseMeta(options, {
      phase: 'sort',
      combined: serializeNumberList(sorted),
      operations: combined.length + sorted.length,
    }),
  })

  const total = sorted.length
  let median: number
  let found: number[]
  if (total % 2 === 1) {
    const mid = Math.floor(total / 2)
    median = sorted[mid]!
    found = [mid]
  } else {
    const right = total / 2
    median = (sorted[right - 1]! + sorted[right]!) / 2
    found = [right - 1, right]
  }

  steps.push({
    id: 'brute-median',
    title: 'Read the median',
    explanation:
      total % 2 === 1
        ? `Total length ${total} is odd, so the median is the middle value ${formatMedian(median)}.`
        : `Total length ${total} is even, so the median is the average of the two middle values: ${formatMedian(median)}.`,
    detail: `Median = ${formatMedian(median)}`,
    array: sorted,
    found,
    sorted: sorted.map((_, index) => index),
    meta: baseMeta(options, {
      phase: 'complete',
      combined: serializeNumberList(sorted),
      median,
      operations: combined.length + sorted.length,
    }),
  })

  return steps
}

function mergeSteps(options: MedianStepOptions): VisualizationStep[] {
  const a = clone(options.a)
  const b = clone(options.b)
  const total = a.length + b.length
  const needed = Math.floor(total / 2) + 1
  const steps: VisualizationStep[] = []
  const taken: number[] = []
  let i = 0
  let j = 0
  let operations = 0
  let comparisons = 0
  let previous = 0
  let current = 0

  steps.push({
    id: 'merge-init',
    title: 'Start partial merge',
    explanation: `Walk two pointers through A and B in ascending order. Stop after ${needed} value${needed === 1 ? '' : 's'}, enough to know the middle rank${total % 2 === 0 ? 's' : ''}.`,
    detail: `A = [${a.join(', ')}] · B = [${b.join(', ')}] · total = ${total}`,
    array: [...a, ...b],
    meta: baseMeta(options, {
      phase: 'initialize',
      pointerA: 0,
      pointerB: 0,
      needed,
      operations: 0,
      comparisons: 0,
      merged: serializeNumberList([]),
    }),
  })

  while (operations < needed && (i < a.length || j < b.length)) {
    previous = current
    let takeA = false
    let comparison = 'Take the remaining array'
    if (i < a.length && j < b.length) {
      comparisons += 1
      takeA = a[i]! <= b[j]!
      comparison = takeA
        ? `A[${i}] = ${a[i]} ≤ B[${j}] = ${b[j]}, so take A`
        : `A[${i}] = ${a[i]} > B[${j}] = ${b[j]}, so take B`
    } else if (i < a.length) {
      takeA = true
      comparison = `B is exhausted, so take A[${i}] = ${a[i]}`
    } else {
      comparison = `A is exhausted, so take B[${j}] = ${b[j]}`
    }

    current = takeA ? a[i]! : b[j]!
    const takenIndexA = takeA ? i : -1
    const takenIndexB = takeA ? -1 : j
    if (takeA) {
      i += 1
    } else {
      j += 1
    }
    operations += 1
    taken.push(current)

    steps.push({
      id: `merge-pick-${operations}`,
      title: `Take merged value ${operations}`,
      explanation: `${comparison}. Merged prefix so far: [${taken.join(', ')}].`,
      detail: `Pointers now i = ${i}, j = ${j}. Need ${needed} value${needed === 1 ? '' : 's'}.`,
      array: taken,
      active: [taken.length - 1],
      meta: baseMeta(options, {
        phase: 'merge-pick',
        pointerA: i,
        pointerB: j,
        takenIndexA,
        takenIndexB,
        needed,
        operations,
        comparisons,
        merged: serializeNumberList(taken),
        currentValue: current,
      }),
    })
  }

  const median =
    total % 2 === 1 ? current : (previous + current) / 2

  steps.push({
    id: 'merge-median',
    title: 'Compute the median from the middle values',
    explanation:
      total % 2 === 1
        ? `Total length ${total} is odd, so the last taken value ${formatMedian(median)} is the median.`
        : `Total length ${total} is even, so the median is (${previous} + ${current}) / 2 = ${formatMedian(median)}.`,
    detail: `Median = ${formatMedian(median)}. Partial merge used ${operations} picks and ${comparisons} comparisons.`,
    array: taken,
    found: total % 2 === 1 ? [taken.length - 1] : [taken.length - 2, taken.length - 1],
    meta: baseMeta(options, {
      phase: 'complete',
      pointerA: i,
      pointerB: j,
      needed,
      operations,
      comparisons,
      merged: serializeNumberList(taken),
      median,
    }),
  })

  return steps
}

function binarySearchSteps(options: MedianStepOptions): VisualizationStep[] {
  const a = clone(options.a)
  const b = clone(options.b)
  const searchA = a.length <= b.length
  const small = searchA ? a : b
  const m = small.length
  const total = a.length + b.length
  const half = leftPartitionSize(a.length, b.length)
  const steps: VisualizationStep[] = []

  steps.push({
    id: 'bs-init',
    title: 'Start binary-search partition',
    explanation: searchA
      ? `Binary-search the smaller array A. A valid left partition must hold half = floor((${a.length}+${b.length}+1)/2) = ${half} values.`
      : `Array B is smaller, so binary-search B instead of A. half = floor((${a.length}+${b.length}+1)/2) = ${half}.`,
    detail: `Search interval for the cut: [0..${m}]. Total combined size = ${total}.`,
    array: [...a, ...b],
    meta: baseMeta(options, {
      phase: 'initialize',
      searchA,
      half,
      lo: 0,
      hi: m,
      i: null,
      j: null,
      operations: 0,
    }),
  })

  let lo = 0
  let hi = m
  let iterations = 0
  const maxIterations = m + 2

  while (lo <= hi) {
    if (iterations >= maxIterations) {
      return invalidSteps(
        options,
        'Binary search partition exceeded the safe iteration limit.',
      )
    }
    iterations += 1
    const cut = lo + Math.floor((hi - lo) / 2)
    const i = searchA ? cut : half - cut
    const j = searchA ? half - cut : cut
    const leftA = boundaryOrInf(a, i - 1, 'left')
    const rightA = boundaryOrInf(a, i, 'right')
    const leftB = boundaryOrInf(b, j - 1, 'left')
    const rightB = boundaryOrInf(b, j, 'right')
    const valid = leftA <= rightB && leftB <= rightA

    steps.push({
      id: `bs-partition-${iterations}`,
      title: `Try cut i = ${i}, j = ${j}`,
      explanation: `Current search interval is [${lo}..${hi}]. Midpoint cut on the searched array is ${cut}. Left sizes: i = ${i} from A, j = ${j} from B.`,
      detail: `leftA = ${formatBoundary(leftA)}, rightA = ${formatBoundary(rightA)}, leftB = ${formatBoundary(leftB)}, rightB = ${formatBoundary(rightB)}.`,
      array: [...a, ...b],
      left: leftIndices(i),
      right: rightIndices(a.length, i),
      meta: baseMeta(options, {
        phase: 'partition',
        searchA,
        half,
        lo,
        hi,
        cut,
        i,
        j,
        leftA,
        rightA,
        leftB,
        rightB,
        valid: false,
        operations: iterations,
        partitionA: serializeNumberList(leftIndices(i)),
        partitionB: serializeNumberList(leftIndices(j)),
      }),
    })

    steps.push({
      id: `bs-check-${iterations}`,
      title: valid ? 'Partition is valid' : 'Partition is invalid',
      explanation: valid
        ? `leftA ≤ rightB (${formatBoundary(leftA)} ≤ ${formatBoundary(rightB)}) and leftB ≤ rightA (${formatBoundary(leftB)} ≤ ${formatBoundary(rightA)}). Every left value is ≤ every right value.`
        : searchA
          ? leftA > rightB
            ? `leftA = ${formatBoundary(leftA)} > rightB = ${formatBoundary(rightB)}, so the cut in A is too far right.`
            : `leftB = ${formatBoundary(leftB)} > rightA = ${formatBoundary(rightA)}, so the cut in A is too far left.`
          : leftB > rightA
            ? `leftB = ${formatBoundary(leftB)} > rightA = ${formatBoundary(rightA)}, so the cut in B is too far right.`
            : `leftA = ${formatBoundary(leftA)} > rightB = ${formatBoundary(rightB)}, so the cut in B is too far left.`,
      detail: valid
        ? 'This cut splits the combined sorted order correctly.'
        : 'Move the binary-search boundary and try another cut.',
      array: [...a, ...b],
      left: leftIndices(i),
      right: rightIndices(a.length, i),
      found: valid ? [...leftIndices(i), ...rightIndices(a.length, i).slice(0, 0)] : undefined,
      compared: valid
        ? [Math.max(0, i - 1), Math.min(a.length - 1, i)].filter(
            (index) => index >= 0 && index < a.length,
          )
        : undefined,
      meta: baseMeta(options, {
        phase: 'check',
        searchA,
        half,
        lo,
        hi,
        cut,
        i,
        j,
        leftA,
        rightA,
        leftB,
        rightB,
        valid,
        operations: iterations,
        partitionA: serializeNumberList(leftIndices(i)),
        partitionB: serializeNumberList(leftIndices(j)),
      }),
    })

    if (valid) {
      const median = medianFromValidPartition(
        total,
        leftA,
        rightA,
        leftB,
        rightB,
      )
      const leftMax = Math.max(leftA, leftB)
      const rightMin = Math.min(rightA, rightB)
      steps.push({
        id: 'bs-median',
        title: 'Compute the median from the valid partition',
        explanation:
          total % 2 === 1
            ? `Total length ${total} is odd, so the median is max(leftA, leftB) = ${formatMedian(median)}.`
            : `Total length ${total} is even, so the median is (max(leftA, leftB) + min(rightA, rightB)) / 2 = (${formatMedian(leftMax)} + ${formatMedian(rightMin)}) / 2 = ${formatMedian(median)}.`,
        detail: `Median = ${formatMedian(median)}. Binary search used ${iterations} partition check${iterations === 1 ? '' : 's'}.`,
        array: [...a, ...b],
        found: a.map((_, index) => index),
        meta: baseMeta(options, {
          phase: 'complete',
          searchA,
          half,
          lo,
          hi,
          cut,
          i,
          j,
          leftA,
          rightA,
          leftB,
          rightB,
          valid: true,
          median,
          operations: iterations,
          partitionA: serializeNumberList(leftIndices(i)),
          partitionB: serializeNumberList(leftIndices(j)),
        }),
      })
      return steps
    }

    const moveLeft = searchA ? leftA > rightB : leftB > rightA
    const nextLo = moveLeft ? lo : cut + 1
    const nextHi = moveLeft ? cut - 1 : hi
    steps.push({
      id: `bs-move-${iterations}`,
      title: moveLeft ? 'Move the search left' : 'Move the search right',
      explanation: moveLeft
        ? searchA
          ? `Because leftA > rightB, decrease the cut: hi = ${cut} − 1 = ${nextHi}.`
          : `Because leftB > rightA, decrease the cut: hi = ${cut} − 1 = ${nextHi}.`
        : searchA
          ? `Because leftB > rightA, increase the cut: lo = ${cut} + 1 = ${nextLo}.`
          : `Because leftA > rightB, increase the cut: lo = ${cut} + 1 = ${nextLo}.`,
      detail:
        nextLo <= nextHi
          ? `New search interval: [${nextLo}..${nextHi}].`
          : 'The search interval is now empty.',
      array: [...a, ...b],
      meta: baseMeta(options, {
        phase: 'move',
        searchA,
        half,
        lo: nextLo,
        hi: nextHi,
        cut,
        i,
        j,
        leftA,
        rightA,
        leftB,
        rightB,
        valid: false,
        move: moveLeft ? 'left' : 'right',
        operations: iterations,
        partitionA: serializeNumberList(leftIndices(i)),
        partitionB: serializeNumberList(leftIndices(j)),
      }),
    })

    lo = nextLo
    hi = nextHi
  }

  return invalidSteps(
    options,
    'Could not find a valid partition. Check that both arrays are sorted.',
  )
}

export function buildMedianOfTwoSortedArraysSteps(
  options: MedianStepOptions,
): VisualizationStep[] {
  try {
    assertMedianInputs(options.a, options.b)
  } catch (error) {
    return invalidSteps(
      options,
      error instanceof Error
        ? error.message
        : 'Invalid median-of-two-sorted-arrays input.',
    )
  }

  if (options.approach === 'brute-force') {
    return bruteForceSteps(options)
  }
  if (options.approach === 'merge') {
    return mergeSteps(options)
  }
  return binarySearchSteps(options)
}
