/**
 * Step generator for Square Root Decomposition visualization.
 *
 * Each step embeds an immutable `decompSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  blockBounds,
  blockCount,
  blockIndex,
  build,
  cloneSnapshot,
  defaultBlockSize,
  formatDecompositionSummary,
  rangeMin,
  rangeSum,
  resolveBlockSize,
  update,
  type QueryKind,
  type SqrtDecompositionSnapshot,
} from './sqrtDecomposition'

export type SqrtDecompositionOperation =
  | 'build'
  | 'range-sum'
  | 'range-min'
  | 'update'
  | 'compare-blocks'
  | 'clear'

export type SqrtDecompositionPhase =
  | 'initialize'
  | 'choose-block-size'
  | 'fill-block'
  | 'partial-prefix'
  | 'full-block'
  | 'partial-suffix'
  | 'locate-block'
  | 'apply-delta'
  | 'rescan-min'
  | 'compare'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: SqrtDecompositionPhase
  operation: SqrtDecompositionOperation
  decompSnapshot: string
  queryKind: QueryKind | null
  blockSize: number | null
  activeBlock: number | null
  activeIndex: number | null
  queryLeft: number | null
  queryRight: number | null
  fullBlocks: string
  partialIndices: string
  updateIndex: number | null
  updateValue: number | null
  previousValue: number | null
  delta: number | null
  previousBlockSum: number | null
  previousBlockMin: number | null
  runningTotal: string | null
  result: string | null
  success: boolean | null
  message: string
  compareSummary: string
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeSqrtSnapshot(
  snapshot: SqrtDecompositionSnapshot,
): string {
  return JSON.stringify({
    values: snapshot.values,
    blockSize: snapshot.blockSize,
    blockSums: snapshot.blockSums,
    blockMins: snapshot.blockMins,
  })
}

/** Parse a snapshot produced by serializeSqrtSnapshot. */
export function parseSqrtSnapshot(raw: string): SqrtDecompositionSnapshot {
  if (!raw) {
    return { values: [], blockSize: 1, blockSums: [], blockMins: [] }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { values: [], blockSize: 1, blockSums: [], blockMins: [] }
    }

    const record = parsed as Record<string, unknown>
    const values: number[] = []
    if (Array.isArray(record.values)) {
      for (const item of record.values) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          values.push(item)
        }
      }
    }

    const blockSize =
      typeof record.blockSize === 'number' &&
      Number.isInteger(record.blockSize) &&
      record.blockSize > 0
        ? record.blockSize
        : defaultBlockSize(values.length)

    const blockSums: number[] = []
    if (Array.isArray(record.blockSums)) {
      for (const item of record.blockSums) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          blockSums.push(item)
        }
      }
    }

    const blockMins: number[] = []
    if (Array.isArray(record.blockMins)) {
      for (const item of record.blockMins) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          blockMins.push(item)
        }
      }
    }

    if (values.length === 0) {
      return { values: [], blockSize: 1, blockSums: [], blockMins: [] }
    }

    const expectedBlocks = blockCount(values.length, blockSize)
    if (
      blockSums.length !== expectedBlocks ||
      blockMins.length !== expectedBlocks
    ) {
      return build(values, blockSize)
    }

    return { values, blockSize, blockSums, blockMins }
  } catch {
    return { values: [], blockSize: 1, blockSums: [], blockMins: [] }
  }
}

export function encodeIndexList(indices: readonly number[]): string {
  return indices.join(',')
}

export function decodeIndexList(raw: string | null | undefined): number[] {
  if (!raw) {
    return []
  }
  return raw
    .split(',')
    .map((part) => Number(part))
    .filter((value) => Number.isInteger(value))
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    decompSnapshot: fields.decompSnapshot,
    queryKind: fields.queryKind,
    blockSize: fields.blockSize,
    activeBlock: fields.activeBlock,
    activeIndex: fields.activeIndex,
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    fullBlocks: fields.fullBlocks,
    partialIndices: fields.partialIndices,
    updateIndex: fields.updateIndex,
    updateValue: fields.updateValue,
    previousValue: fields.previousValue,
    delta: fields.delta,
    previousBlockSum: fields.previousBlockSum,
    previousBlockMin: fields.previousBlockMin,
    runningTotal: fields.runningTotal,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    compareSummary: fields.compareSummary,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: SqrtDecompositionSnapshot
    phase: SqrtDecompositionPhase
    operation: SqrtDecompositionOperation
    queryKind?: QueryKind | null
    blockSize?: number | null
    activeBlock?: number | null
    activeIndex?: number | null
    queryLeft?: number | null
    queryRight?: number | null
    fullBlocks?: readonly number[]
    partialIndices?: readonly number[]
    updateIndex?: number | null
    updateValue?: number | null
    previousValue?: number | null
    delta?: number | null
    previousBlockSum?: number | null
    previousBlockMin?: number | null
    runningTotal?: string | null
    result?: string | null
    success?: boolean | null
    message?: string
    compareSummary?: string
    active?: readonly number[]
    highlighted?: readonly number[]
    found?: readonly number[]
    left?: readonly number[]
    right?: readonly number[]
    complete?: boolean
  },
): void {
  const snapshot = cloneSnapshot(options.snapshot)
  const array = [...snapshot.values]
  const fullBlocks = options.fullBlocks ?? []
  const partialIndices = options.partialIndices ?? []

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array,
    active: options.active,
    highlighted: options.highlighted,
    found: options.found,
    left: options.left,
    right: options.right,
    operation: options.complete ? 'complete' : undefined,
    meta: meta({
      phase: options.phase,
      operation: options.operation,
      decompSnapshot: serializeSqrtSnapshot(snapshot),
      queryKind: options.queryKind ?? null,
      blockSize: options.blockSize ?? snapshot.blockSize,
      activeBlock: options.activeBlock ?? null,
      activeIndex: options.activeIndex ?? null,
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      fullBlocks: encodeIndexList(fullBlocks),
      partialIndices: encodeIndexList(partialIndices),
      updateIndex: options.updateIndex ?? null,
      updateValue: options.updateValue ?? null,
      previousValue: options.previousValue ?? null,
      delta: options.delta ?? null,
      previousBlockSum: options.previousBlockSum ?? null,
      previousBlockMin: options.previousBlockMin ?? null,
      runningTotal: options.runningTotal ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      compareSummary: options.compareSummary ?? '',
    }),
  })
}

function rangeHighlight(left: number, right: number): number[] {
  const indices: number[] = []
  for (let i = left; i <= right; i += 1) {
    indices.push(i)
  }
  return indices
}

function pushBuildSteps(
  steps: VisualizationStep[],
  values: readonly number[],
  blockSize?: number | null,
): SqrtDecompositionSnapshot {
  const B = resolveBlockSize(values.length, blockSize)
  const empty = build([])

  pushStep(steps, {
    id: 'build-init',
    title: 'Build Square Root Decomposition',
    explanation: `Start with array ${formatArray([...values])}. Divide into blocks of length B ≈ √n.`,
    detail:
      'Each block stores a sum and a minimum so range queries can skip full blocks in O(1).',
    snapshot: empty,
    phase: 'initialize',
    operation: 'build',
    blockSize: B,
    message: `Building over n = ${values.length}`,
    highlighted: values.map((_, index) => index),
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: 'build-empty',
      title: 'Empty structure',
      explanation:
        'An empty input yields an empty decomposition — nothing to store.',
      snapshot: empty,
      phase: 'complete',
      operation: 'build',
      blockSize: 1,
      result: '[]',
      success: true,
      complete: true,
    })
    return empty
  }

  pushStep(steps, {
    id: 'build-choose-b',
    title: `Choose block size B = ${B}`,
    explanation:
      blockSize === undefined || blockSize === null
        ? `Automatic size: B = floor(√${values.length}) = ${B}. Small B means more blocks; large B means longer partial scans.`
        : `Custom size B = ${B}. Number of blocks ≈ ceil(${values.length} / ${B}) = ${blockCount(values.length, B)}.`,
    detail: `Blocks: ${blockCount(values.length, B)} · expected query work ≈ O(B + n/B)`,
    snapshot: empty,
    phase: 'choose-block-size',
    operation: 'build',
    blockSize: B,
    highlighted: values.map((_, index) => index),
  })

  const finalSnapshot = build(values, B)
  const count = finalSnapshot.blockSums.length
  const progressiveSums: number[] = []
  const progressiveMins: number[] = []

  for (let b = 0; b < count; b += 1) {
    const bounds = blockBounds(b, B, values.length)
    const indices = rangeHighlight(bounds.left, bounds.right)
    progressiveSums.push(finalSnapshot.blockSums[b]!)
    progressiveMins.push(finalSnapshot.blockMins[b]!)

    pushStep(steps, {
      id: `build-block-${b}`,
      title: `Fill block ${b}`,
      explanation: `Block ${b} covers indices [${bounds.left}, ${bounds.right}]. Sum = ${finalSnapshot.blockSums[b]}, min = ${finalSnapshot.blockMins[b]}.`,
      detail: `Scan ${indices.length} element(s) once during preprocessing.`,
      snapshot: {
        values: [...values],
        blockSize: B,
        blockSums: [...progressiveSums],
        blockMins: [...progressiveMins],
      },
      phase: 'fill-block',
      operation: 'build',
      blockSize: B,
      activeBlock: b,
      highlighted: indices,
      active: indices,
      found: indices,
    })
  }

  pushStep(steps, {
    id: 'build-complete',
    title: 'Build complete',
    explanation: `${formatDecompositionSummary(finalSnapshot)}. Range queries now combine partial scans with full-block lookups.`,
    snapshot: finalSnapshot,
    phase: 'complete',
    operation: 'build',
    blockSize: B,
    result: `B=${B}, blocks=${count}`,
    success: true,
    complete: true,
    highlighted: values.map((_, index) => index),
  })

  return finalSnapshot
}

function pushRangeQuerySteps(
  steps: VisualizationStep[],
  snapshot: SqrtDecompositionSnapshot,
  left: number,
  right: number,
  kind: QueryKind,
): void {
  const operation: SqrtDecompositionOperation =
    kind === 'sum' ? 'range-sum' : 'range-min'
  const label = kind === 'sum' ? 'rangeSum' : 'rangeMin'
  const result = kind === 'sum' ? rangeSum(snapshot, left, right) : rangeMin(snapshot, left, right)

  pushStep(steps, {
    id: `${operation}-init`,
    title: `${label}(${left}, ${right})`,
    explanation: `Answer an inclusive ${kind === 'sum' ? 'sum' : 'minimum'} over [${left}, ${right}] using block size B = ${snapshot.blockSize}.`,
    detail:
      'Three phases: leftover prefix elements → full blocks → leftover suffix elements.',
    snapshot,
    phase: 'initialize',
    operation,
    queryKind: kind,
    queryLeft: left,
    queryRight: right,
    highlighted: snapshot.values.length
      ? rangeHighlight(
          Math.max(0, left),
          Math.min(snapshot.values.length - 1, right),
        )
      : [],
  })

  if (!result.ok) {
    pushStep(steps, {
      id: `${operation}-invalid`,
      title: 'Invalid range query',
      explanation: result.error ?? 'Invalid range.',
      snapshot,
      phase: 'invalid',
      operation,
      queryKind: kind,
      queryLeft: left,
      queryRight: right,
      result: null,
      success: false,
      complete: true,
    })
    return
  }

  let running = kind === 'sum' ? 0 : Number.POSITIVE_INFINITY
  const seenPartials: number[] = []
  const seenFull: number[] = []
  let step = 0

  for (const contribution of result.contributions) {
    if (contribution.kind === 'element') {
      seenPartials.push(contribution.index)
      if (kind === 'sum') {
        running += contribution.value
      } else {
        running = Math.min(running, contribution.value)
      }
      const atStart =
        seenFull.length === 0 &&
        contribution.index === (seenPartials[0] ?? contribution.index)
      pushStep(steps, {
        id: `${operation}-element-${step}`,
        title: `Scan element a[${contribution.index}]`,
        explanation: `Partial block: take a[${contribution.index}] = ${contribution.value}. Running ${kind} → ${running}.`,
        detail: atStart
          ? 'Still before the next block boundary — cannot use a precomputed block aggregate yet.'
          : 'Trailing leftover after the last full block.',
        snapshot,
        phase: seenFull.length === 0 ? 'partial-prefix' : 'partial-suffix',
        operation,
        queryKind: kind,
        queryLeft: left,
        queryRight: right,
        activeIndex: contribution.index,
        activeBlock: blockIndex(contribution.index, snapshot.blockSize),
        partialIndices: [...seenPartials],
        fullBlocks: [...seenFull],
        runningTotal: String(running),
        active: [contribution.index],
        highlighted: rangeHighlight(left, right),
        found: [...seenPartials, ...seenFull.flatMap((b) => {
          const bounds = blockBounds(b, snapshot.blockSize, snapshot.values.length)
          return rangeHighlight(bounds.left, bounds.right)
        })],
        left: seenPartials,
      })
    } else {
      seenFull.push(contribution.block)
      if (kind === 'sum') {
        running += contribution.value
      } else {
        running = Math.min(running, contribution.value)
      }
      pushStep(steps, {
        id: `${operation}-block-${step}`,
        title: `Add full block ${contribution.block}`,
        explanation: `Block ${contribution.block} covers [${contribution.left}, ${contribution.right}] entirely. Use precomputed ${kind} = ${contribution.value} in O(1).`,
        detail: `Running ${kind} → ${running}`,
        snapshot,
        phase: 'full-block',
        operation,
        queryKind: kind,
        queryLeft: left,
        queryRight: right,
        activeBlock: contribution.block,
        partialIndices: [...seenPartials],
        fullBlocks: [...seenFull],
        runningTotal: String(running),
        highlighted: rangeHighlight(left, right),
        found: rangeHighlight(contribution.left, contribution.right),
        right: rangeHighlight(contribution.left, contribution.right),
      })
    }
    step += 1
  }

  pushStep(steps, {
    id: `${operation}-complete`,
    title: `${label} complete`,
    explanation: `${label}(${left}, ${right}) = ${result.value}. Visited ${result.partialIndices.length} element(s) and ${result.fullBlocks.length} full block(s).`,
    detail: `Work ≈ O(B + n/B) with B = ${snapshot.blockSize}.`,
    snapshot,
    phase: 'complete',
    operation,
    queryKind: kind,
    queryLeft: left,
    queryRight: right,
    partialIndices: result.partialIndices,
    fullBlocks: result.fullBlocks,
    runningTotal: String(result.value),
    result: String(result.value),
    success: true,
    complete: true,
    highlighted: rangeHighlight(left, right),
    found: [
      ...result.partialIndices,
      ...result.fullBlocks.flatMap((b) => {
        const bounds = blockBounds(b, snapshot.blockSize, snapshot.values.length)
        return rangeHighlight(bounds.left, bounds.right)
      }),
    ],
  })
}

function pushUpdateSteps(
  steps: VisualizationStep[],
  snapshot: SqrtDecompositionSnapshot,
  index: number,
  newValue: number,
): SqrtDecompositionSnapshot {
  const result = update(snapshot, index, newValue)

  pushStep(steps, {
    id: 'update-init',
    title: `update(${index}, ${newValue})`,
    explanation: `Point update at index ${index}. Only the affected block's aggregates change.`,
    snapshot,
    phase: 'initialize',
    operation: 'update',
    updateIndex: index,
    updateValue: newValue,
    highlighted: isFiniteIndex(snapshot, index) ? [index] : [],
  })

  if (!result.ok) {
    pushStep(steps, {
      id: 'update-invalid',
      title: 'Invalid update',
      explanation: result.error ?? 'Invalid update.',
      snapshot,
      phase: 'invalid',
      operation: 'update',
      updateIndex: index,
      updateValue: newValue,
      result: null,
      success: false,
      complete: true,
    })
    return cloneSnapshot(snapshot)
  }

  const block = result.block!
  const bounds = blockBounds(block, snapshot.blockSize, snapshot.values.length)

  pushStep(steps, {
    id: 'update-locate',
    title: `Locate block ${block}`,
    explanation: `index ${index} belongs to block ${block} = floor(${index} / ${snapshot.blockSize}), covering [${bounds.left}, ${bounds.right}].`,
    detail: `Previous a[${index}] = ${result.previousValue} → ${result.newValue} (Δ = ${result.delta}).`,
    snapshot,
    phase: 'locate-block',
    operation: 'update',
    updateIndex: index,
    updateValue: newValue,
    previousValue: result.previousValue,
    delta: result.delta,
    activeBlock: block,
    activeIndex: index,
    previousBlockSum: result.previousBlockSum,
    previousBlockMin: result.previousBlockMin,
    active: [index],
    highlighted: rangeHighlight(bounds.left, bounds.right),
  })

  const midValues = [...snapshot.values]
  midValues[index] = newValue
  const afterDelta: SqrtDecompositionSnapshot = {
    values: midValues,
    blockSize: snapshot.blockSize,
    blockSums: result.snapshot.blockSums.map((sum, b) =>
      b === block ? (result.previousBlockSum ?? 0) + (result.delta ?? 0) : sum,
    ),
    blockMins: [...snapshot.blockMins],
  }

  pushStep(steps, {
    id: 'update-delta',
    title: 'Refresh block sum with Δ',
    explanation: `blockSums[${block}] = ${result.previousBlockSum} + (${result.delta}) = ${result.snapshot.blockSums[block]}. Unaffected blocks stay the same.`,
    detail: 'Sum updates are O(1) when you maintain a delta.',
    snapshot: afterDelta,
    phase: 'apply-delta',
    operation: 'update',
    updateIndex: index,
    updateValue: newValue,
    previousValue: result.previousValue,
    delta: result.delta,
    activeBlock: block,
    activeIndex: index,
    previousBlockSum: result.previousBlockSum,
    previousBlockMin: result.previousBlockMin,
    active: [index],
    highlighted: rangeHighlight(bounds.left, bounds.right),
    found: [index],
  })

  pushStep(steps, {
    id: 'update-rescan',
    title: 'Rescan block for minimum',
    explanation: `Minimum is not invertible from a single value. Rescan [${bounds.left}, ${bounds.right}] → blockMins[${block}] = ${result.snapshot.blockMins[block]} (was ${result.previousBlockMin}).`,
    detail: 'Point update for min is O(B); for sum with a delta it is O(1).',
    snapshot: result.snapshot,
    phase: 'rescan-min',
    operation: 'update',
    updateIndex: index,
    updateValue: newValue,
    previousValue: result.previousValue,
    delta: result.delta,
    activeBlock: block,
    activeIndex: index,
    previousBlockSum: result.previousBlockSum,
    previousBlockMin: result.previousBlockMin,
    active: rangeHighlight(bounds.left, bounds.right),
    highlighted: rangeHighlight(bounds.left, bounds.right),
    found: [index],
  })

  pushStep(steps, {
    id: 'update-complete',
    title: 'Update complete',
    explanation: `a[${index}] is now ${result.newValue}. Block ${block} sum ${result.previousBlockSum} → ${result.snapshot.blockSums[block]}, min ${result.previousBlockMin} → ${result.snapshot.blockMins[block]}.`,
    snapshot: result.snapshot,
    phase: 'complete',
    operation: 'update',
    updateIndex: index,
    updateValue: newValue,
    previousValue: result.previousValue,
    delta: result.delta,
    activeBlock: block,
    previousBlockSum: result.previousBlockSum,
    previousBlockMin: result.previousBlockMin,
    result: String(result.newValue),
    success: true,
    complete: true,
    found: [index],
    highlighted: rangeHighlight(bounds.left, bounds.right),
  })

  return result.snapshot
}

function isFiniteIndex(
  snapshot: SqrtDecompositionSnapshot,
  index: number,
): boolean {
  return Number.isInteger(index) && index >= 0 && index < snapshot.values.length
}

function pushCompareSteps(
  steps: VisualizationStep[],
  snapshot: SqrtDecompositionSnapshot,
  left: number,
  right: number,
): void {
  const n = snapshot.values.length
  const auto = defaultBlockSize(n)
  const candidates = [
    1,
    Math.max(1, Math.floor(auto / 2)),
    auto,
    Math.max(1, auto * 2),
    Math.max(1, n),
  ]
  const unique = [...new Set(candidates)]

  pushStep(steps, {
    id: 'compare-init',
    title: 'Compare block sizes',
    explanation: `Estimate query work for [${left}, ${right}] under different B values. Counts are analytical (partials + full blocks), not wall-clock timings.`,
    snapshot,
    phase: 'initialize',
    operation: 'compare-blocks',
    queryLeft: left,
    queryRight: right,
    highlighted:
      n > 0 && left >= 0 && right < n && left <= right
        ? rangeHighlight(left, right)
        : [],
  })

  if (n === 0 || left < 0 || right >= n || left > right) {
    pushStep(steps, {
      id: 'compare-invalid',
      title: 'Invalid comparison range',
      explanation: 'Need a non-empty array and a valid inclusive range.',
      snapshot,
      phase: 'invalid',
      operation: 'compare-blocks',
      queryLeft: left,
      queryRight: right,
      result: null,
      success: false,
      complete: true,
    })
    return
  }

  const lines: string[] = []
  for (const B of unique) {
    let i = left
    let partials = 0
    let fulls = 0
    while (i <= right && i % B !== 0) {
      partials += 1
      i += 1
    }
    while (i + B - 1 <= right) {
      fulls += 1
      i += B
    }
    while (i <= right) {
      partials += 1
      i += 1
    }
    const total = partials + fulls
    const line = `B=${B} → blocks=${blockCount(n, B)}, partials=${partials}, full=${fulls}, work=${total}`
    lines.push(line)
    pushStep(steps, {
      id: `compare-b-${B}`,
      title: `Block size ${B}`,
      explanation: line,
      detail:
        B === auto
          ? 'Automatic √n choice — often balances partial scans vs number of blocks.'
          : 'Larger B → fewer blocks but longer leftover scans; smaller B flips that tradeoff.',
      snapshot: build(snapshot.values, B),
      phase: 'compare',
      operation: 'compare-blocks',
      blockSize: B,
      queryLeft: left,
      queryRight: right,
      compareSummary: lines.join(' | '),
      runningTotal: String(total),
      highlighted: rangeHighlight(left, right),
    })
  }

  pushStep(steps, {
    id: 'compare-complete',
    title: 'Comparison complete',
    explanation:
      'These work units illustrate the O(B + n/B) tradeoff. They are not measured benchmarks.',
    detail: lines.join(' · '),
    snapshot,
    phase: 'complete',
    operation: 'compare-blocks',
    queryLeft: left,
    queryRight: right,
    compareSummary: lines.join(' | '),
    result: `auto B=${auto}`,
    success: true,
    complete: true,
    highlighted: rangeHighlight(left, right),
  })
}

function pushClearSteps(steps: VisualizationStep[]): void {
  const empty = build([])
  pushStep(steps, {
    id: 'clear-init',
    title: 'Clear decomposition',
    explanation: 'Remove all values and block aggregates.',
    snapshot: empty,
    phase: 'initialize',
    operation: 'clear',
  })
  pushStep(steps, {
    id: 'clear-complete',
    title: 'Cleared',
    explanation: 'Structure is empty. Build again to continue.',
    snapshot: empty,
    phase: 'complete',
    operation: 'clear',
    result: '[]',
    success: true,
    complete: true,
  })
}

export type BuildSqrtDecompositionStepsOptions =
  | {
      operation: 'build'
      values: readonly number[]
      blockSize?: number | null
    }
  | {
      operation: 'range-sum'
      snapshot: SqrtDecompositionSnapshot
      left: number
      right: number
    }
  | {
      operation: 'range-min'
      snapshot: SqrtDecompositionSnapshot
      left: number
      right: number
    }
  | {
      operation: 'update'
      snapshot: SqrtDecompositionSnapshot
      index: number
      value: number
    }
  | {
      operation: 'compare-blocks'
      snapshot: SqrtDecompositionSnapshot
      left: number
      right: number
    }
  | { operation: 'clear' }

export function buildSqrtDecompositionSteps(
  options: BuildSqrtDecompositionStepsOptions,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []

  switch (options.operation) {
    case 'build':
      pushBuildSteps(steps, options.values, options.blockSize)
      break
    case 'range-sum':
      pushRangeQuerySteps(
        steps,
        options.snapshot,
        options.left,
        options.right,
        'sum',
      )
      break
    case 'range-min':
      pushRangeQuerySteps(
        steps,
        options.snapshot,
        options.left,
        options.right,
        'min',
      )
      break
    case 'update':
      pushUpdateSteps(steps, options.snapshot, options.index, options.value)
      break
    case 'compare-blocks':
      pushCompareSteps(steps, options.snapshot, options.left, options.right)
      break
    case 'clear':
      pushClearSteps(steps)
      break
    default: {
      const _exhaustive: never = options
      return _exhaustive
    }
  }

  return steps
}

/** Read values from the final step's embedded snapshot (test helper). */
export function valuesFromFinalStep(
  steps: readonly VisualizationStep[],
): number[] {
  const last = steps[steps.length - 1]
  const raw =
    typeof last?.meta?.decompSnapshot === 'string'
      ? last.meta.decompSnapshot
      : ''
  return [...parseSqrtSnapshot(raw).values]
}
