/**
 * Step generator for Sparse Table visualization.
 *
 * Each step embeds an immutable `tableSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  build,
  cloneSnapshot,
  floorLog2,
  formatAggregate,
  getLevels,
  intervalForCell,
  kindLabel,
  mergeSymbol,
  mergeValues,
  query,
  type SparseTableKind,
  type SparseTableSnapshot,
} from './sparseTable'

export type SparseTableOperation = 'build' | 'query' | 'inspect' | 'clear'

export type SparseTablePhase =
  | 'initialize'
  | 'seed'
  | 'fill-level'
  | 'fill-cell'
  | 'compute-log'
  | 'select-intervals'
  | 'merge'
  | 'inspect-level'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: SparseTablePhase
  operation: SparseTableOperation
  tableSnapshot: string
  kind: SparseTableKind
  activeLevel: number | null
  activeIndex: number | null
  visitedCells: string
  queryLeft: number | null
  queryRight: number | null
  intervalALeft: number | null
  intervalARight: number | null
  intervalBLeft: number | null
  intervalBRight: number | null
  k: number | null
  result: string | null
  success: boolean | null
  message: string
  logIndex: number | null
  logValue: number | null
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeSparseSnapshot(
  snapshot: SparseTableSnapshot,
): string {
  return JSON.stringify({
    values: snapshot.values,
    kind: snapshot.kind,
    table: snapshot.table,
    logs: snapshot.logs,
  })
}

function isSparseKind(value: unknown): value is SparseTableKind {
  return value === 'min' || value === 'max' || value === 'gcd'
}

/** Parse a snapshot produced by serializeSparseSnapshot. */
export function parseSparseSnapshot(raw: string): SparseTableSnapshot {
  if (!raw) {
    return { values: [], kind: 'min', table: [], logs: [0] }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { values: [], kind: 'min', table: [], logs: [0] }
    }

    const record = parsed as Record<string, unknown>
    const kind = isSparseKind(record.kind) ? record.kind : 'min'

    const values: number[] = []
    if (Array.isArray(record.values)) {
      for (const item of record.values) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          values.push(item)
        }
      }
    }

    const logs: number[] = []
    if (Array.isArray(record.logs)) {
      for (const item of record.logs) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          logs.push(item)
        }
      }
    }

    const table: number[][] = []
    if (Array.isArray(record.table)) {
      for (const row of record.table) {
        if (!Array.isArray(row)) {
          continue
        }
        const nextRow: number[] = []
        for (const item of row) {
          if (typeof item === 'number' && Number.isFinite(item)) {
            nextRow.push(item)
          }
        }
        table.push(nextRow)
      }
    }

    if (values.length === 0) {
      return { values: [], kind, table: [], logs: logs.length > 0 ? logs : [0] }
    }

    if (table.length === 0 || logs.length !== values.length + 1) {
      return build(values, kind)
    }

    return { values, kind, table, logs }
  } catch {
    return { values: [], kind: 'min', table: [], logs: [0] }
  }
}

export function encodeCellList(
  cells: readonly { k: number; i: number }[],
): string {
  return cells.map((cell) => `${cell.k}:${cell.i}`).join(',')
}

export function decodeCellList(
  raw: string | null | undefined,
): { k: number; i: number }[] {
  if (!raw) {
    return []
  }
  return raw
    .split(',')
    .map((part) => {
      const [kRaw, iRaw] = part.split(':')
      const k = Number(kRaw)
      const i = Number(iRaw)
      if (!Number.isInteger(k) || !Number.isInteger(i)) {
        return null
      }
      return { k, i }
    })
    .filter((cell): cell is { k: number; i: number } => cell !== null)
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    tableSnapshot: fields.tableSnapshot,
    kind: fields.kind,
    activeLevel: fields.activeLevel,
    activeIndex: fields.activeIndex,
    visitedCells: fields.visitedCells,
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    intervalALeft: fields.intervalALeft,
    intervalARight: fields.intervalARight,
    intervalBLeft: fields.intervalBLeft,
    intervalBRight: fields.intervalBRight,
    k: fields.k,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    logIndex: fields.logIndex,
    logValue: fields.logValue,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: SparseTableSnapshot
    phase: SparseTablePhase
    operation: SparseTableOperation
    activeLevel?: number | null
    activeIndex?: number | null
    visitedCells?: readonly { k: number; i: number }[]
    queryLeft?: number | null
    queryRight?: number | null
    intervalALeft?: number | null
    intervalARight?: number | null
    intervalBLeft?: number | null
    intervalBRight?: number | null
    k?: number | null
    result?: string | null
    success?: boolean | null
    message?: string
    logIndex?: number | null
    logValue?: number | null
    active?: readonly number[]
    highlighted?: readonly number[]
    left?: readonly number[]
    right?: readonly number[]
    found?: readonly number[]
    complete?: boolean
  },
): void {
  const snapshot = cloneSnapshot(options.snapshot)
  const array = [...snapshot.values]
  const visitedCells = options.visitedCells ?? []

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array,
    active: options.active,
    highlighted: options.highlighted,
    left: options.left,
    right: options.right,
    found: options.found,
    operation: options.complete ? 'complete' : undefined,
    meta: meta({
      phase: options.phase,
      operation: options.operation,
      tableSnapshot: serializeSparseSnapshot(snapshot),
      kind: snapshot.kind,
      activeLevel: options.activeLevel ?? null,
      activeIndex: options.activeIndex ?? null,
      visitedCells: encodeCellList(visitedCells),
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      intervalALeft: options.intervalALeft ?? null,
      intervalARight: options.intervalARight ?? null,
      intervalBLeft: options.intervalBLeft ?? null,
      intervalBRight: options.intervalBRight ?? null,
      k: options.k ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      logIndex: options.logIndex ?? null,
      logValue: options.logValue ?? null,
    }),
  })
}

function rangeIndices(left: number, right: number): number[] {
  const indices: number[] = []
  for (let i = left; i <= right; i += 1) {
    indices.push(i)
  }
  return indices
}

function buildBuildSteps(
  values: readonly number[],
  kind: SparseTableKind,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const n = values.length
  const empty: SparseTableSnapshot = {
    values: [],
    kind,
    table: [],
    logs: [0],
  }

  pushStep(steps, {
    id: 'build-init',
    title: 'Initialize Sparse Table',
    explanation: `Build a ${kindLabel(kind)} Sparse Table over ${formatArray([...values])}. Preprocessing fills power-of-two intervals level by level.`,
    detail: `Levels = floor(log2(n)) + 1. For n = ${n}, that is ${n === 0 ? 0 : floorLog2(n) + 1} level(s).`,
    snapshot: empty,
    phase: 'initialize',
    operation: 'build',
    message: 'Start with an empty table; level 0 will copy the array.',
  })

  if (n === 0) {
    pushStep(steps, {
      id: 'build-empty',
      title: 'Empty array',
      explanation:
        'An empty input produces an empty Sparse Table. There are no levels to fill and no queries to answer.',
      snapshot: build([], kind),
      phase: 'complete',
      operation: 'build',
      success: true,
      result: 'empty',
      complete: true,
      message: 'Build complete — empty table.',
    })
    return steps
  }

  const logs = new Array<number>(n + 1).fill(0)
  const levels = floorLog2(n) + 1
  const table: number[][] = new Array(levels)
  table[0] = [...values]

  let working: SparseTableSnapshot = {
    values: [...values],
    kind,
    table: [[...values]],
    logs: [...logs],
  }

  pushStep(steps, {
    id: 'build-seed',
    title: 'Level 0 — length 1',
    explanation:
      'st[0][i] stores the single element at index i. Every later level merges two halves from the previous level.',
    detail: `st[0] = ${formatArray(table[0]!)}`,
    snapshot: working,
    phase: 'seed',
    operation: 'build',
    activeLevel: 0,
    visitedCells: values.map((_, i) => ({ k: 0, i })),
    highlighted: rangeIndices(0, n - 1),
    message: 'Copied the original array into level 0.',
  })

  for (let i = 2; i <= n; i += 1) {
    logs[i] = logs[Math.floor(i / 2)]! + 1
    working = {
      ...working,
      logs: [...logs],
      table: table.map((row) => [...row]),
    }
    pushStep(steps, {
      id: `build-log-${i}`,
      title: `Log lookup: log2[${i}]`,
      explanation: `log2[${i}] = log2[${Math.floor(i / 2)}] + 1 = ${logs[i]}. Queries use this lookup instead of recomputing floor(log2(length)).`,
      snapshot: working,
      phase: 'compute-log',
      operation: 'build',
      logIndex: i,
      logValue: logs[i]!,
      message: `Filled log2[${i}] = ${logs[i]}.`,
    })
  }

  for (let k = 1; k < levels; k += 1) {
    const span = 1 << k
    const half = 1 << (k - 1)
    const rowLength = n - span + 1
    const row = new Array<number>(Math.max(0, rowLength))
    const prev = table[k - 1]!
    const visited: { k: number; i: number }[] = []

    pushStep(steps, {
      id: `build-level-${k}-start`,
      title: `Level ${k} — length ${span}`,
      explanation: `Fill st[${k}][i] = ${mergeSymbol(kind)}(st[${k - 1}][i], st[${k - 1}][i + ${half}]). Only starts where i + ${span} - 1 < n are stored (${rowLength} cell${rowLength === 1 ? '' : 's'}).`,
      snapshot: working,
      phase: 'fill-level',
      operation: 'build',
      activeLevel: k,
      message: `Begin level ${k} (intervals of length ${span}).`,
    })

    for (let i = 0; i < rowLength; i += 1) {
      row[i] = mergeValues(kind, prev[i]!, prev[i + half]!)
      visited.push({ k, i })
      const partialRow = row.slice(0, i + 1)
      table[k] = [...partialRow]
      working = {
        values: [...values],
        kind,
        table: [
          ...table.slice(0, k).map((r) => [...r]),
          partialRow,
        ],
        logs: [...logs],
      }

      const interval = intervalForCell(k, i)
      pushStep(steps, {
        id: `build-level-${k}-cell-${i}`,
        title: `st[${k}][${i}] = ${formatAggregate(row[i]!)}`,
        explanation: `Merge [${i}, ${i + half - 1}] and [${i + half}, ${interval.right}] → ${mergeSymbol(kind)}(${formatAggregate(prev[i]!)}, ${formatAggregate(prev[i + half]!)}) = ${formatAggregate(row[i]!)}.`,
        detail: `Interval length 2^${k} = ${span}.`,
        snapshot: working,
        phase: 'fill-cell',
        operation: 'build',
        activeLevel: k,
        activeIndex: i,
        visitedCells: [...visited],
        highlighted: rangeIndices(interval.left, interval.right),
        left: rangeIndices(i, i + half - 1),
        right: rangeIndices(i + half, interval.right),
        message: `Filled st[${k}][${i}].`,
      })
    }

    table[k] = row
    working = {
      values: [...values],
      kind,
      table: table.slice(0, k + 1).map((r) => [...r]),
      logs: [...logs],
    }
  }

  const finalSnapshot = build(values, kind)
  pushStep(steps, {
    id: 'build-complete',
    title: 'Preprocessing complete',
    explanation: `${kindLabel(kind)} Sparse Table ready: ${getLevels(finalSnapshot)} level(s), O(n log n) time and space. Queries now use two overlapping intervals in O(1).`,
    detail: `log2 lookup size ${finalSnapshot.logs.length}; table rows ${finalSnapshot.table.map((row, k) => `k${k}:${row.length}`).join(', ')}.`,
    snapshot: finalSnapshot,
    phase: 'complete',
    operation: 'build',
    success: true,
    result: formatArray([...finalSnapshot.values]),
    complete: true,
    message: 'Build complete.',
  })

  return steps
}

function buildQuerySteps(
  snapshot: SparseTableSnapshot,
  left: number,
  right: number,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const result = query(snapshot, left, right)

  pushStep(steps, {
    id: 'query-init',
    title: 'Range query',
    explanation: `Query ${kindLabel(snapshot.kind)} on inclusive [${left}, ${right}] over ${formatArray([...snapshot.values])}.`,
    snapshot,
    phase: 'initialize',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    highlighted:
      left <= right && left >= 0 && right < snapshot.values.length
        ? rangeIndices(left, right)
        : [],
    message: 'Begin O(1) overlapping-interval query.',
  })

  if (!result.ok || result.k === null || !result.intervalA || !result.intervalB) {
    pushStep(steps, {
      id: 'query-invalid',
      title: 'Invalid range',
      explanation: result.error ?? 'Invalid query range.',
      snapshot,
      phase: 'invalid',
      operation: 'query',
      queryLeft: left,
      queryRight: right,
      success: false,
      result: null,
      complete: true,
      message: result.error ?? 'Invalid query.',
    })
    return steps
  }

  const length = right - left + 1
  const k = result.k
  const span = 1 << k

  pushStep(steps, {
    id: 'query-log',
    title: `k = floor(log2(${length})) = ${k}`,
    explanation: `length = ${right} − ${left} + 1 = ${length}. Look up log2[${length}] = ${k} so each covering interval has length 2^${k} = ${span}.`,
    snapshot,
    phase: 'compute-log',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    k,
    logIndex: length,
    logValue: k,
    highlighted: rangeIndices(left, right),
    message: `Selected k = ${k}.`,
  })

  pushStep(steps, {
    id: 'query-interval-a',
    title: `Interval A: [${result.intervalA.left}, ${result.intervalA.right}]`,
    explanation: `First interval starts at left=${left}: st[${k}][${left}] covers [${result.intervalA.left}, ${result.intervalA.right}] = ${formatAggregate(snapshot.table[k]![left]!)}.`,
    snapshot,
    phase: 'select-intervals',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    k,
    intervalALeft: result.intervalA.left,
    intervalARight: result.intervalA.right,
    activeLevel: k,
    activeIndex: left,
    visitedCells: [{ k, i: left }],
    left: rangeIndices(result.intervalA.left, result.intervalA.right),
    highlighted: rangeIndices(left, right),
    message: 'Selected the left power-of-two interval.',
  })

  pushStep(steps, {
    id: 'query-interval-b',
    title: `Interval B: [${result.intervalB.left}, ${result.intervalB.right}]`,
    explanation: `Second interval ends at right=${right}: st[${k}][${result.intervalB.left}] covers [${result.intervalB.left}, ${result.intervalB.right}] = ${formatAggregate(snapshot.table[k]![result.intervalB.left]!)}. The two intervals may overlap.`,
    snapshot,
    phase: 'select-intervals',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    k,
    intervalALeft: result.intervalA.left,
    intervalARight: result.intervalA.right,
    intervalBLeft: result.intervalB.left,
    intervalBRight: result.intervalB.right,
    activeLevel: k,
    activeIndex: result.intervalB.left,
    visitedCells: [
      { k, i: left },
      { k, i: result.intervalB.left },
    ],
    left: rangeIndices(result.intervalA.left, result.intervalA.right),
    right: rangeIndices(result.intervalB.left, result.intervalB.right),
    highlighted: rangeIndices(left, right),
    message: 'Selected the right power-of-two interval.',
  })

  const leftValue = snapshot.table[k]![left]!
  const rightValue = snapshot.table[k]![result.intervalB.left]!
  const symbol = mergeSymbol(snapshot.kind)

  pushStep(steps, {
    id: 'query-merge',
    title: `Result = ${formatAggregate(result.value!)}`,
    explanation: `${symbol}(st[${k}][${left}], st[${k}][${result.intervalB.left}]) = ${symbol}(${formatAggregate(leftValue)}, ${formatAggregate(rightValue)}) = ${formatAggregate(result.value!)}. Overlap is safe because ${symbol} is idempotent.`,
    detail:
      snapshot.kind === 'min' || snapshot.kind === 'max' || snapshot.kind === 'gcd'
        ? `${symbol}(x, x) = x, so counting an overlapping element twice does not change the answer. Ordinary sum is not idempotent and would double-count.`
        : undefined,
    snapshot,
    phase: 'merge',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    k,
    intervalALeft: result.intervalA.left,
    intervalARight: result.intervalA.right,
    intervalBLeft: result.intervalB.left,
    intervalBRight: result.intervalB.right,
    activeLevel: k,
    visitedCells: [
      { k, i: left },
      { k, i: result.intervalB.left },
    ],
    left: rangeIndices(result.intervalA.left, result.intervalA.right),
    right: rangeIndices(result.intervalB.left, result.intervalB.right),
    highlighted: rangeIndices(left, right),
    found: rangeIndices(left, right),
    result: formatAggregate(result.value!),
    success: true,
    complete: true,
    message: `Query complete → ${formatAggregate(result.value!)}.`,
  })

  return steps
}

function buildInspectSteps(
  snapshot: SparseTableSnapshot,
  level: number,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const levels = getLevels(snapshot)

  pushStep(steps, {
    id: 'inspect-init',
    title: 'Inspect levels',
    explanation: `This Sparse Table has ${levels} level(s). Level k stores aggregates for intervals of length 2^k.`,
    snapshot,
    phase: 'initialize',
    operation: 'inspect',
    message: 'Browse precomputed power-of-two intervals.',
  })

  if (levels === 0) {
    pushStep(steps, {
      id: 'inspect-empty',
      title: 'No levels',
      explanation: 'The table is empty — build an array first.',
      snapshot,
      phase: 'complete',
      operation: 'inspect',
      success: true,
      complete: true,
      message: 'Nothing to inspect.',
    })
    return steps
  }

  const clamped = Math.max(0, Math.min(level, levels - 1))
  for (let k = 0; k < levels; k += 1) {
    const row = snapshot.table[k]!
    const span = 1 << k
    const isFocus = k === clamped
    pushStep(steps, {
      id: `inspect-level-${k}`,
      title: `Level ${k} — length ${span}`,
      explanation: `st[${k}] has ${row.length} entr${row.length === 1 ? 'y' : 'ies'}: ${formatArray([...row])}. Each covers a contiguous interval of length ${span}.`,
      detail: isFocus
        ? `Focused level ${k}. Incomplete intervals near the end of the array are omitted.`
        : undefined,
      snapshot,
      phase: 'inspect-level',
      operation: 'inspect',
      activeLevel: k,
      visitedCells: row.map((_, i) => ({ k, i })),
      success: k === levels - 1 ? true : null,
      complete: k === levels - 1,
      message: `Inspecting level ${k}.`,
    })
  }

  return steps
}

function buildClearSteps(kind: SparseTableKind): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const empty = build([], kind)

  pushStep(steps, {
    id: 'clear-init',
    title: 'Clear Sparse Table',
    explanation:
      'Sparse Tables are static. Clearing drops all precomputed levels; rebuild from a new array to query again.',
    snapshot: empty,
    phase: 'initialize',
    operation: 'clear',
    message: 'Clearing the structure.',
  })

  pushStep(steps, {
    id: 'clear-complete',
    title: 'Cleared',
    explanation: 'Empty Sparse Table. Build again to restore levels and log lookup.',
    snapshot: empty,
    phase: 'complete',
    operation: 'clear',
    success: true,
    result: 'empty',
    complete: true,
    message: 'Clear complete.',
  })

  return steps
}

export type BuildSparseTableStepsOptions =
  | {
      operation: 'build'
      values: readonly number[]
      kind?: SparseTableKind
    }
  | {
      operation: 'query'
      snapshot: SparseTableSnapshot
      left: number
      right: number
    }
  | {
      operation: 'inspect'
      snapshot: SparseTableSnapshot
      level?: number
    }
  | {
      operation: 'clear'
      kind?: SparseTableKind
    }

export function buildSparseTableSteps(
  options: BuildSparseTableStepsOptions,
): VisualizationStep[] {
  switch (options.operation) {
    case 'build':
      return buildBuildSteps(options.values, options.kind ?? 'min')
    case 'query':
      return buildQuerySteps(options.snapshot, options.left, options.right)
    case 'inspect':
      return buildInspectSteps(options.snapshot, options.level ?? 0)
    case 'clear':
      return buildClearSteps(options.kind ?? 'min')
    default: {
      const _exhaustive: never = options
      return _exhaustive
    }
  }
}

export function valuesFromFinalStep(
  steps: readonly VisualizationStep[],
): number[] {
  if (steps.length === 0) {
    return []
  }
  const last = steps[steps.length - 1]!
  const raw =
    typeof last.meta?.tableSnapshot === 'string' ? last.meta.tableSnapshot : ''
  return [...parseSparseSnapshot(raw).values]
}
