/**
 * Step generator for Mo's Algorithm visualization.
 *
 * Each step embeds an immutable `mosSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  cloneSnapshot,
  compareOrderings,
  emptySnapshot,
  getQuerySteps,
  processQueries,
  resolveBlockSize,
  sortQueries,
  withOriginalIndices,
  type MosOrdering,
  type MosProcessOptions,
  type MosQuery,
  type MosQueryStep,
  type MosSnapshot,
  type MosStatistic,
} from './mosAlgorithm'

export type MosAlgorithmOperation =
  | 'process'
  | 'sort-only'
  | 'compare-orderings'
  | 'clear'

export type MosAlgorithmPhase =
  | 'initialize'
  | 'sort-queries'
  | 'expand-left'
  | 'expand-right'
  | 'shrink-left'
  | 'shrink-right'
  | 'record-answer'
  | 'compare'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: MosAlgorithmPhase
  operation: MosAlgorithmOperation
  mosSnapshot: string
  ordering: MosOrdering
  statistic: MosStatistic
  blockSize: number
  currentL: number
  currentR: number
  queryLeft: number | null
  queryRight: number | null
  queryOriginalIndex: number | null
  changedIndex: number | null
  changedValue: number | null
  added: boolean | null
  distinctCount: number
  rangeSum: number
  answer: number | null
  movementCount: number
  answersJson: string
  sortedOrderJson: string
  originalQueriesJson: string
  frequenciesJson: string
  compareSummary: string
  success: boolean | null
  message: string
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeMosSnapshot(snapshot: MosSnapshot): string {
  return JSON.stringify({
    values: snapshot.values,
    blockSize: snapshot.blockSize,
    ordering: snapshot.ordering,
    statistic: snapshot.statistic,
    currentL: snapshot.currentL,
    currentR: snapshot.currentR,
    frequencies: snapshot.frequencies,
    distinctCount: snapshot.distinctCount,
    rangeSum: snapshot.rangeSum,
    answer: snapshot.answer,
    movementCount: snapshot.movementCount,
    currentQueryOriginalIndex: snapshot.currentQueryOriginalIndex,
    currentQueryLeft: snapshot.currentQueryLeft,
    currentQueryRight: snapshot.currentQueryRight,
  })
}

/** Parse a snapshot produced by serializeMosSnapshot. */
export function parseMosSnapshot(raw: string): MosSnapshot {
  if (!raw) {
    return emptySnapshot()
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return emptySnapshot()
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

    const ordering: MosOrdering =
      record.ordering === 'snake' ? 'snake' : 'ordinary'
    const statistic: MosStatistic =
      record.statistic === 'sum' ? 'sum' : 'distinct'

    const frequencies: { value: number; count: number }[] = []
    if (Array.isArray(record.frequencies)) {
      for (const item of record.frequencies) {
        if (!item || typeof item !== 'object') {
          continue
        }
        const entry = item as Record<string, unknown>
        if (
          typeof entry.value === 'number' &&
          Number.isFinite(entry.value) &&
          typeof entry.count === 'number' &&
          Number.isInteger(entry.count) &&
          entry.count > 0
        ) {
          frequencies.push({ value: entry.value, count: entry.count })
        }
      }
    }

    return {
      values,
      blockSize:
        typeof record.blockSize === 'number' &&
        Number.isInteger(record.blockSize) &&
        record.blockSize > 0
          ? record.blockSize
          : resolveBlockSize(values.length),
      ordering,
      statistic,
      currentL:
        typeof record.currentL === 'number' && Number.isInteger(record.currentL)
          ? record.currentL
          : 0,
      currentR:
        typeof record.currentR === 'number' && Number.isInteger(record.currentR)
          ? record.currentR
          : -1,
      frequencies: frequencies,
      distinctCount:
        typeof record.distinctCount === 'number' &&
        Number.isInteger(record.distinctCount)
          ? record.distinctCount
          : 0,
      rangeSum:
        typeof record.rangeSum === 'number' && Number.isFinite(record.rangeSum)
          ? record.rangeSum
          : 0,
      answer:
        typeof record.answer === 'number' && Number.isFinite(record.answer)
          ? record.answer
          : null,
      movementCount:
        typeof record.movementCount === 'number' &&
        Number.isInteger(record.movementCount)
          ? record.movementCount
          : 0,
      currentQueryOriginalIndex:
        typeof record.currentQueryOriginalIndex === 'number' &&
        Number.isInteger(record.currentQueryOriginalIndex)
          ? record.currentQueryOriginalIndex
          : null,
      currentQueryLeft:
        typeof record.currentQueryLeft === 'number' &&
        Number.isInteger(record.currentQueryLeft)
          ? record.currentQueryLeft
          : null,
      currentQueryRight:
        typeof record.currentQueryRight === 'number' &&
        Number.isInteger(record.currentQueryRight)
          ? record.currentQueryRight
          : null,
    }
  } catch {
    return emptySnapshot()
  }
}

export function serializeQueries(queries: readonly MosQuery[]): string {
  return JSON.stringify(
    queries.map((q) => ({
      left: q.left,
      right: q.right,
      originalIndex: q.originalIndex,
    })),
  )
}

export function parseQueries(raw: string): MosQuery[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    const queries: MosQuery[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') {
        continue
      }
      const record = item as Record<string, unknown>
      if (
        typeof record.left === 'number' &&
        Number.isInteger(record.left) &&
        typeof record.right === 'number' &&
        Number.isInteger(record.right) &&
        typeof record.originalIndex === 'number' &&
        Number.isInteger(record.originalIndex)
      ) {
        queries.push({
          left: record.left,
          right: record.right,
          originalIndex: record.originalIndex,
        })
      }
    }
    return queries
  } catch {
    return []
  }
}

export function serializeNumberList(values: readonly (number | null)[]): string {
  return JSON.stringify(values)
}

export function parseNumberList(raw: string): (number | null)[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.map((item) =>
      typeof item === 'number' && Number.isFinite(item) ? item : null,
    )
  } catch {
    return []
  }
}

function actionToPhase(action: MosQueryStep['action']): MosAlgorithmPhase {
  switch (action) {
    case 'initialize':
      return 'initialize'
    case 'sort':
      return 'sort-queries'
    case 'expand-left':
      return 'expand-left'
    case 'expand-right':
      return 'expand-right'
    case 'shrink-left':
      return 'shrink-left'
    case 'shrink-right':
      return 'shrink-right'
    case 'record-answer':
      return 'record-answer'
    case 'invalid':
      return 'invalid'
    case 'complete':
      return 'complete'
    default: {
      const _exhaustive: never = action
      return _exhaustive
    }
  }
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    mosSnapshot: fields.mosSnapshot,
    ordering: fields.ordering,
    statistic: fields.statistic,
    blockSize: fields.blockSize,
    currentL: fields.currentL,
    currentR: fields.currentR,
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    queryOriginalIndex: fields.queryOriginalIndex,
    changedIndex: fields.changedIndex,
    changedValue: fields.changedValue,
    added: fields.added,
    distinctCount: fields.distinctCount,
    rangeSum: fields.rangeSum,
    answer: fields.answer,
    movementCount: fields.movementCount,
    answersJson: fields.answersJson,
    sortedOrderJson: fields.sortedOrderJson,
    originalQueriesJson: fields.originalQueriesJson,
    frequenciesJson: fields.frequenciesJson,
    compareSummary: fields.compareSummary,
    success: fields.success,
    message: fields.message,
  }
}

function intervalIndices(snapshot: MosSnapshot): number[] {
  if (snapshot.currentL > snapshot.currentR) {
    return []
  }
  const indices: number[] = []
  for (let i = snapshot.currentL; i <= snapshot.currentR; i += 1) {
    indices.push(i)
  }
  return indices
}

function pushVisualizationStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: MosSnapshot
    phase: MosAlgorithmPhase
    operation: MosAlgorithmOperation
    queries: readonly MosQuery[]
    answersSoFar?: readonly (number | null)[]
    sortedOrder?: readonly number[]
    changedIndex?: number | null
    changedValue?: number | null
    added?: boolean | null
    queryOriginalIndex?: number | null
    queryLeft?: number | null
    queryRight?: number | null
    compareSummary?: string
    success?: boolean | null
    message?: string
    complete?: boolean
  },
): void {
  const snapshot = cloneSnapshot(options.snapshot)
  const activeInterval = intervalIndices(snapshot)
  const changed =
    options.changedIndex !== undefined && options.changedIndex !== null
      ? [options.changedIndex]
      : []

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array: [...snapshot.values],
    active: changed.length > 0 ? changed : undefined,
    highlighted: activeInterval,
    left:
      snapshot.currentL <= snapshot.currentR ? [snapshot.currentL] : undefined,
    right:
      snapshot.currentL <= snapshot.currentR ? [snapshot.currentR] : undefined,
    found:
      options.phase === 'record-answer' && options.queryLeft !== null
        ? activeInterval
        : undefined,
    pointers: [
      ...(snapshot.currentL <= snapshot.currentR
        ? [
            { index: snapshot.currentL, label: 'L' },
            { index: snapshot.currentR, label: 'R' },
          ]
        : []),
    ],
    operation: options.complete ? 'complete' : undefined,
    meta: meta({
      phase: options.phase,
      operation: options.operation,
      mosSnapshot: serializeMosSnapshot(snapshot),
      ordering: snapshot.ordering,
      statistic: snapshot.statistic,
      blockSize: snapshot.blockSize,
      currentL: snapshot.currentL,
      currentR: snapshot.currentR,
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      queryOriginalIndex: options.queryOriginalIndex ?? null,
      changedIndex: options.changedIndex ?? null,
      changedValue: options.changedValue ?? null,
      added: options.added ?? null,
      distinctCount: snapshot.distinctCount,
      rangeSum: snapshot.rangeSum,
      answer: snapshot.answer,
      movementCount: snapshot.movementCount,
      answersJson: serializeNumberList(options.answersSoFar ?? []),
      sortedOrderJson: serializeNumberList(options.sortedOrder ?? []),
      originalQueriesJson: serializeQueries(options.queries),
      frequenciesJson: JSON.stringify(snapshot.frequencies),
      compareSummary: options.compareSummary ?? '',
      success: options.success ?? null,
      message: options.message ?? '',
    }),
  })
}

function mosStepToVisualization(
  step: MosQueryStep,
  operation: MosAlgorithmOperation,
  queries: readonly MosQuery[],
): VisualizationStep {
  const steps: VisualizationStep[] = []
  pushVisualizationStep(steps, {
    id: step.id,
    title: step.title,
    explanation: step.explanation,
    detail: step.detail,
    snapshot: step.snapshot,
    phase: actionToPhase(step.action),
    operation,
    queries,
    answersSoFar: step.answersSoFar,
    sortedOrder: step.sortedOrder,
    changedIndex: step.changedIndex,
    changedValue: step.changedValue,
    added: step.added,
    queryOriginalIndex: step.queryOriginalIndex,
    queryLeft: step.queryLeft,
    queryRight: step.queryRight,
    success: step.action === 'invalid' ? false : step.action === 'complete' ? true : null,
    message: step.explanation,
    complete: step.action === 'complete',
  })
  return steps[0]!
}

export type BuildMosAlgorithmStepsOptions =
  | {
      operation: 'process'
      values: readonly number[]
      queries: readonly MosQuery[]
      blockSize?: number | null
      ordering?: MosOrdering
      statistic?: MosStatistic
    }
  | {
      operation: 'sort-only'
      values: readonly number[]
      queries: readonly MosQuery[]
      blockSize?: number | null
      ordering?: MosOrdering
    }
  | {
      operation: 'compare-orderings'
      values: readonly number[]
      queries: readonly MosQuery[]
      blockSize?: number | null
      statistic?: MosStatistic
    }
  | { operation: 'clear' }

export function buildMosAlgorithmSteps(
  options: BuildMosAlgorithmStepsOptions,
): VisualizationStep[] {
  if (options.operation === 'clear') {
    const steps: VisualizationStep[] = []
    pushVisualizationStep(steps, {
      id: 'mos-clear',
      title: 'Clear Mo’s state',
      explanation: 'Reset values, queries, and the maintained interval.',
      snapshot: emptySnapshot(),
      phase: 'complete',
      operation: 'clear',
      queries: [],
      success: true,
      message: 'Cleared',
      complete: true,
    })
    return steps
  }

  const processOptions: MosProcessOptions = {
    blockSize: 'blockSize' in options ? options.blockSize : null,
    ordering:
      options.operation === 'compare-orderings'
        ? 'ordinary'
        : (options.ordering ?? 'ordinary'),
    statistic:
      options.operation === 'sort-only'
        ? 'distinct'
        : (options.statistic ?? 'distinct'),
  }

  const queries = options.queries.map((q) => ({ ...q }))
  const values = [...options.values]
  const blockSize = resolveBlockSize(values.length, processOptions.blockSize)

  if (options.operation === 'sort-only') {
    const steps: VisualizationStep[] = []
    const snapshot = emptySnapshot(values, {
      blockSize,
      ordering: options.ordering ?? 'ordinary',
    })
    const sortResult = sortQueries(
      queries,
      blockSize,
      options.ordering ?? 'ordinary',
    )
    const sortedOrder = sortResult.sorted.map((q) => q.originalIndex)

    pushVisualizationStep(steps, {
      id: 'mos-sort-init',
      title: 'Prepare query sort',
      explanation: `Array ${formatArray(values)}. Sorting ${queries.length} query(ies) with B = ${blockSize} (${options.ordering ?? 'ordinary'}).`,
      snapshot,
      phase: 'initialize',
      operation: 'sort-only',
      queries,
      sortedOrder: [],
      message: 'Ready to sort',
    })

    pushVisualizationStep(steps, {
      id: 'mos-sort-done',
      title: 'Queries sorted',
      explanation: sortResult.ok
        ? `Sorted original indices: [${sortedOrder.join(', ')}]. Processing order reduces pointer travel across blocks.`
        : (sortResult.error ?? 'Sort failed'),
      detail: sortResult.sorted
        .map(
          (q, i) =>
            `#${i}: original ${q.originalIndex} → [${q.left}, ${q.right}] (block ${Math.floor(q.left / blockSize)})`,
        )
        .join(' · '),
      snapshot,
      phase: sortResult.ok ? 'complete' : 'invalid',
      operation: 'sort-only',
      queries,
      sortedOrder,
      success: sortResult.ok,
      message: sortResult.ok ? 'Sorted' : (sortResult.error ?? 'Invalid'),
      complete: true,
    })
    return steps
  }

  if (options.operation === 'compare-orderings') {
    const steps: VisualizationStep[] = []
    const comparison = compareOrderings(
      values,
      queries,
      processOptions.blockSize,
      processOptions.statistic,
    )
    const summary = `Ordinary moves=${comparison.ordinary.ok ? comparison.ordinary.movementCount : '—'} · Snake moves=${comparison.snake.ok ? comparison.snake.movementCount : '—'} (educational counts, not benchmarks)`

    pushVisualizationStep(steps, {
      id: 'mos-compare-init',
      title: 'Compare ordinary vs snake ordering',
      explanation:
        'Run the same queries twice: ordinary right-ascending sort vs snake (alternating right direction). Compare simulated pointer movements.',
      snapshot: emptySnapshot(values, {
        blockSize,
        ordering: 'ordinary',
        statistic: processOptions.statistic,
      }),
      phase: 'compare',
      operation: 'compare-orderings',
      queries,
      compareSummary: summary,
      message: summary,
    })

    pushVisualizationStep(steps, {
      id: 'mos-compare-done',
      title: 'Ordering comparison result',
      explanation: summary,
      detail:
        comparison.ordinary.ok && comparison.snake.ok
          ? `Ordinary answers [${comparison.ordinary.answers.join(', ')}] · Snake answers [${comparison.snake.answers.join(', ')}] (answers must match).`
          : comparison.ordinary.error ??
            comparison.snake.error ??
            'Comparison failed',
      snapshot: comparison.ordinary.ok
        ? comparison.ordinary.finalSnapshot
        : emptySnapshot(values, {
            blockSize,
            ordering: 'ordinary',
            statistic: processOptions.statistic,
          }),
      phase:
        comparison.ordinary.ok && comparison.snake.ok ? 'complete' : 'invalid',
      operation: 'compare-orderings',
      queries,
      answersSoFar: comparison.ordinary.ok ? comparison.ordinary.answers : [],
      sortedOrder: comparison.ordinary.ok
        ? comparison.ordinary.sortedQueries.map((q) => q.originalIndex)
        : [],
      compareSummary: summary,
      success: comparison.ordinary.ok && comparison.snake.ok,
      message: summary,
      complete: true,
    })
    return steps
  }

  // process
  const generated = getQuerySteps(values, queries, processOptions)
  return generated.steps.map((step) =>
    mosStepToVisualization(step, 'process', queries),
  )
}

/** Test helper: answers from the final process step. */
export function answersFromFinalStep(
  steps: readonly VisualizationStep[],
): number[] {
  const last = steps[steps.length - 1]
  if (!last?.meta?.answersJson || typeof last.meta.answersJson !== 'string') {
    return []
  }
  return parseNumberList(last.meta.answersJson).filter(
    (value): value is number => value !== null,
  )
}

export { processQueries, withOriginalIndices }
