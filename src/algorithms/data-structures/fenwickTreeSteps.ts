/**
 * Step generator for Fenwick Tree visualization.
 *
 * Each step embeds an immutable `treeSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  build,
  cloneSnapshot,
  coveredInterval,
  lowbit,
  prefixSum,
  rangeSum,
  set,
  toBinary,
  update,
  type FenwickTreeSnapshot,
} from './fenwickTree'

export type FenwickTreeOperation =
  | 'build'
  | 'prefix'
  | 'range'
  | 'update'
  | 'set'
  | 'clear'

export type FenwickTreePhase =
  | 'initialize'
  | 'seed'
  | 'propagate'
  | 'visit'
  | 'accumulate'
  | 'apply-delta'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: FenwickTreePhase
  operation: FenwickTreeOperation
  treeSnapshot: string
  activeOneBased: number | null
  visited: string
  prefixIndex: number | null
  queryLeft: number | null
  queryRight: number | null
  updateIndex: number | null
  updateValue: number | null
  delta: number | null
  result: string | null
  success: boolean | null
  message: string
  partialSum: string | null
  lowbitValue: number | null
  binaryIndex: string | null
  coveredLeft: number | null
  coveredRight: number | null
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeFenwickSnapshot(
  snapshot: FenwickTreeSnapshot,
): string {
  return JSON.stringify({
    values: snapshot.values,
    tree: snapshot.tree,
  })
}

/** Parse a tree snapshot produced by serializeFenwickSnapshot. */
export function parseFenwickSnapshot(raw: string): FenwickTreeSnapshot {
  if (!raw) {
    return { values: [], tree: [0] }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { values: [], tree: [0] }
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

    const tree: number[] = [0]
    if (Array.isArray(record.tree)) {
      for (let i = 0; i < record.tree.length; i += 1) {
        const item = record.tree[i]
        if (typeof item === 'number' && Number.isFinite(item)) {
          if (i === 0) {
            tree[0] = item
          } else {
            tree.push(item)
          }
        } else if (i > 0) {
          tree.push(0)
        }
      }
    }

    if (tree.length !== values.length + 1) {
      return build(values)
    }

    return { values, tree }
  } catch {
    return { values: [], tree: [0] }
  }
}

export function encodeIndexList(ids: readonly number[]): string {
  return ids.join(',')
}

export function decodeIndexList(raw: string | null | undefined): number[] {
  if (!raw) {
    return []
  }
  return raw
    .split(',')
    .map((part) => Number(part))
    .filter((value) => Number.isInteger(value) && value > 0)
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    treeSnapshot: fields.treeSnapshot,
    activeOneBased: fields.activeOneBased,
    visited: fields.visited,
    prefixIndex: fields.prefixIndex,
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    updateIndex: fields.updateIndex,
    updateValue: fields.updateValue,
    delta: fields.delta,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    partialSum: fields.partialSum,
    lowbitValue: fields.lowbitValue,
    binaryIndex: fields.binaryIndex,
    coveredLeft: fields.coveredLeft,
    coveredRight: fields.coveredRight,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: FenwickTreeSnapshot
    phase: FenwickTreePhase
    operation: FenwickTreeOperation
    activeOneBased?: number | null
    visited?: readonly number[]
    prefixIndex?: number | null
    queryLeft?: number | null
    queryRight?: number | null
    updateIndex?: number | null
    updateValue?: number | null
    delta?: number | null
    result?: string | null
    success?: boolean | null
    message?: string
    partialSum?: string | null
    active?: readonly number[]
    highlighted?: readonly number[]
    found?: readonly number[]
    complete?: boolean
  },
): void {
  const snapshot = cloneSnapshot(options.snapshot)
  const array = [...snapshot.values]
  const visited = options.visited ?? []
  const activeOneBased = options.activeOneBased ?? null
  const interval =
    activeOneBased !== null ? coveredInterval(activeOneBased) : null

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array,
    active: options.active,
    highlighted: options.highlighted,
    found: options.found,
    operation: options.complete ? 'complete' : undefined,
    meta: meta({
      phase: options.phase,
      operation: options.operation,
      treeSnapshot: serializeFenwickSnapshot(snapshot),
      activeOneBased,
      visited: encodeIndexList(visited),
      prefixIndex: options.prefixIndex ?? null,
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      updateIndex: options.updateIndex ?? null,
      updateValue: options.updateValue ?? null,
      delta: options.delta ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      partialSum: options.partialSum ?? null,
      lowbitValue: activeOneBased !== null ? lowbit(activeOneBased) : null,
      binaryIndex:
        activeOneBased !== null ? toBinary(activeOneBased) : null,
      coveredLeft: interval?.left ?? null,
      coveredRight: interval?.right ?? null,
    }),
  })
}

function pushBuildSteps(
  steps: VisualizationStep[],
  values: readonly number[],
): FenwickTreeSnapshot {
  const empty = build([])

  pushStep(steps, {
    id: 'build-init',
    title: 'Build Fenwick Tree',
    explanation: `Start with array ${formatArray([...values])}. The BIT uses one-based indexing: tree[0] is unused padding.`,
    detail:
      'Linear construction seeds each tree[i] with values[i - 1], then propagates each position to its parent i + lowbit(i) once.',
    snapshot: empty,
    phase: 'initialize',
    operation: 'build',
    message: `Building Fenwick Tree over n = ${values.length}`,
    highlighted: values.map((_, index) => index),
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: 'build-empty',
      title: 'Empty tree',
      explanation: 'An empty input yields an empty Fenwick Tree — nothing to store.',
      snapshot: empty,
      phase: 'complete',
      operation: 'build',
      result: '[]',
      success: true,
      complete: true,
    })
    return empty
  }

  const n = values.length
  const seededTree = new Array<number>(n + 1).fill(0)
  for (let i = 1; i <= n; i += 1) {
    seededTree[i] = values[i - 1]!
  }
  const seeded: FenwickTreeSnapshot = {
    values: [...values],
    tree: seededTree,
  }

  pushStep(steps, {
    id: 'build-seed',
    title: 'Seed BIT positions',
    explanation:
      'Copy each original value into the matching one-based BIT slot: tree[i] = values[i − 1].',
    detail: `tree = [pad, ${seededTree.slice(1).join(', ')}]`,
    snapshot: seeded,
    phase: 'seed',
    operation: 'build',
    highlighted: values.map((_, index) => index),
  })

  const working = [...seededTree]
  for (let i = 1; i <= n; i += 1) {
    const parent = i + lowbit(i)
    if (parent <= n) {
      working[parent] = working[parent]! + working[i]!
      const snapshot: FenwickTreeSnapshot = {
        values: [...values],
        tree: [...working],
      }
      const interval = coveredInterval(i)
      pushStep(steps, {
        id: `build-propagate-${i}`,
        title: `Propagate i = ${i}`,
        explanation: `lowbit(${i}) = ${lowbit(i)} (binary ${toBinary(i)}). Add tree[${i}] into parent ${parent} = ${i} + lowbit(${i}).`,
        detail: interval
          ? `Position ${i} covers one-based [${interval.left}, ${interval.right}].`
          : undefined,
        snapshot,
        phase: 'propagate',
        operation: 'build',
        activeOneBased: i,
        visited: [i, parent],
        highlighted: [i - 1],
        found: [parent - 1],
      })
    }
  }

  const finalSnapshot = build(values)
  pushStep(steps, {
    id: 'build-complete',
    title: 'Build complete',
    explanation: `Fenwick Tree ready. Internal BIT (1-based): [${finalSnapshot.tree.slice(1).join(', ')}]. Prefix, range, and update walks now take O(log n).`,
    snapshot: finalSnapshot,
    phase: 'complete',
    operation: 'build',
    result: `[${finalSnapshot.tree.slice(1).join(', ')}]`,
    success: true,
    complete: true,
    highlighted: values.map((_, index) => index),
  })

  return finalSnapshot
}

function pushPrefixSteps(
  steps: VisualizationStep[],
  snapshot: FenwickTreeSnapshot,
  index: number,
): void {
  const result = prefixSum(snapshot, index)

  if (!result.ok) {
    pushStep(steps, {
      id: 'prefix-invalid',
      title: 'Invalid prefix query',
      explanation: result.error ?? 'Invalid prefix index.',
      snapshot,
      phase: 'invalid',
      operation: 'prefix',
      prefixIndex: index,
      result: null,
      success: false,
      complete: true,
    })
    return
  }

  pushStep(steps, {
    id: 'prefix-start',
    title: `prefixSum(${index})`,
    explanation: `Public index ${index} maps to one-based i = ${index + 1}. Walk with i -= lowbit(i) until i becomes 0, adding tree[i] each time.`,
    detail: `Array value at ${index} is ${snapshot.values[index]}. Binary of ${index + 1}: ${toBinary(index + 1)}.`,
    snapshot,
    phase: 'initialize',
    operation: 'prefix',
    prefixIndex: index,
    activeOneBased: index + 1,
    active: [index],
    highlighted: Array.from({ length: index + 1 }, (_, i) => i),
  })

  let i = index + 1
  let sum = 0
  const visited: number[] = []
  let step = 0

  while (i > 0) {
    visited.push(i)
    sum += snapshot.tree[i]!
    const interval = coveredInterval(i)
    pushStep(steps, {
      id: `prefix-visit-${step}`,
      title: `Visit BIT[${i}]`,
      explanation: `Add tree[${i}] = ${snapshot.tree[i]}. Accumulated sum = ${sum}. Next: i -= lowbit(${i}) = ${i} − ${lowbit(i)} → ${i - lowbit(i)}.`,
      detail: interval
        ? `BIT[${i}] covers one-based [${interval.left}, ${interval.right}] (zero-based [${interval.left - 1}, ${interval.right - 1}]).`
        : undefined,
      snapshot,
      phase: 'accumulate',
      operation: 'prefix',
      prefixIndex: index,
      activeOneBased: i,
      visited: [...visited],
      partialSum: String(sum),
      active: [interval ? interval.right - 1 : index],
      highlighted: Array.from({ length: index + 1 }, (_, idx) => idx),
      found: visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
    })
    i -= lowbit(i)
    step += 1
  }

  pushStep(steps, {
    id: 'prefix-complete',
    title: 'Prefix sum complete',
    explanation: `prefixSum(${index}) = ${result.value}. Visited one-based positions [${result.visited.join(', ')}].`,
    snapshot,
    phase: 'complete',
    operation: 'prefix',
    prefixIndex: index,
    visited: result.visited,
    result: String(result.value),
    partialSum: String(result.value),
    success: true,
    complete: true,
    highlighted: Array.from({ length: index + 1 }, (_, idx) => idx),
    found: result.visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
  })
}

function pushRangeSteps(
  steps: VisualizationStep[],
  snapshot: FenwickTreeSnapshot,
  left: number,
  right: number,
): void {
  const result = rangeSum(snapshot, left, right)

  if (!result.ok) {
    pushStep(steps, {
      id: 'range-invalid',
      title: 'Invalid range query',
      explanation: result.error ?? 'Invalid range.',
      snapshot,
      phase: 'invalid',
      operation: 'range',
      queryLeft: left,
      queryRight: right,
      result: null,
      success: false,
      complete: true,
    })
    return
  }

  pushStep(steps, {
    id: 'range-start',
    title: `rangeSum(${left}, ${right})`,
    explanation:
      left === 0
        ? `When left = 0, rangeSum(0, ${right}) equals prefixSum(${right}) — there is nothing to subtract.`
        : `rangeSum(${left}, ${right}) = prefixSum(${right}) − prefixSum(${left - 1}). Both prefixes use the same lowbit walk.`,
    snapshot,
    phase: 'initialize',
    operation: 'range',
    queryLeft: left,
    queryRight: right,
    highlighted: Array.from(
      { length: right - left + 1 },
      (_, offset) => left + offset,
    ),
  })

  const rightPrefix = result.rightPrefix
  if (rightPrefix?.ok) {
    let i = right + 1
    let sum = 0
    const visited: number[] = []
    let step = 0
    while (i > 0) {
      visited.push(i)
      sum += snapshot.tree[i]!
      pushStep(steps, {
        id: `range-right-${step}`,
        title: `prefixSum(${right}): visit ${i}`,
        explanation: `Right prefix accumulates tree[${i}] → sum = ${sum}.`,
        snapshot,
        phase: 'accumulate',
        operation: 'range',
        queryLeft: left,
        queryRight: right,
        prefixIndex: right,
        activeOneBased: i,
        visited: [...visited],
        partialSum: String(sum),
        highlighted: Array.from(
          { length: right - left + 1 },
          (_, offset) => left + offset,
        ),
        found: visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
      })
      i -= lowbit(i)
      step += 1
    }
  }

  if (left > 0 && result.leftPrefix?.ok) {
    let i = left
    let sum = 0
    const visited: number[] = []
    let step = 0
    while (i > 0) {
      visited.push(i)
      sum += snapshot.tree[i]!
      pushStep(steps, {
        id: `range-left-${step}`,
        title: `prefixSum(${left - 1}): visit ${i}`,
        explanation: `Left boundary prefix accumulates tree[${i}] → sum = ${sum}.`,
        snapshot,
        phase: 'accumulate',
        operation: 'range',
        queryLeft: left,
        queryRight: right,
        prefixIndex: left - 1,
        activeOneBased: i,
        visited: [...visited],
        partialSum: String(sum),
        highlighted: Array.from(
          { length: right - left + 1 },
          (_, offset) => left + offset,
        ),
        found: visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
      })
      i -= lowbit(i)
      step += 1
    }
  }

  pushStep(steps, {
    id: 'range-complete',
    title: 'Range sum complete',
    explanation:
      left === 0
        ? `rangeSum(0, ${right}) = prefixSum(${right}) = ${result.value}.`
        : `rangeSum(${left}, ${right}) = ${result.rightPrefix?.value} − ${result.leftPrefix?.value} = ${result.value}.`,
    snapshot,
    phase: 'complete',
    operation: 'range',
    queryLeft: left,
    queryRight: right,
    result: String(result.value),
    partialSum: String(result.value),
    success: true,
    complete: true,
    highlighted: Array.from(
      { length: right - left + 1 },
      (_, offset) => left + offset,
    ),
  })
}

function pushPointMutationSteps(
  steps: VisualizationStep[],
  snapshot: FenwickTreeSnapshot,
  options: {
    operation: 'update' | 'set'
    index: number
    delta: number
    value?: number
    startTitle: string
    startExplanation: string
    invalidTitle: string
  },
): FenwickTreeSnapshot {
  const result = update(snapshot, options.index, options.delta)

  if (!result.ok) {
    pushStep(steps, {
      id: `${options.operation}-invalid`,
      title: options.invalidTitle,
      explanation: result.error ?? 'Invalid mutation.',
      snapshot,
      phase: 'invalid',
      operation: options.operation,
      updateIndex: options.index,
      updateValue: options.value ?? null,
      delta: options.delta,
      result: null,
      success: false,
      complete: true,
    })
    return cloneSnapshot(snapshot)
  }

  pushStep(steps, {
    id: `${options.operation}-start`,
    title: options.startTitle,
    explanation: options.startExplanation,
    detail: `Previous value ${snapshot.values[options.index]} → ${snapshot.values[options.index]! + options.delta}.`,
    snapshot,
    phase: 'initialize',
    operation: options.operation,
    updateIndex: options.index,
    updateValue: options.value ?? null,
    delta: options.delta,
    activeOneBased: options.index + 1,
    active: [options.index],
  })

  if (options.delta === 0) {
    pushStep(steps, {
      id: `${options.operation}-complete`,
      title: 'No BIT changes',
      explanation: 'Delta is 0, so the Fenwick Tree is unchanged.',
      snapshot: result.snapshot,
      phase: 'complete',
      operation: options.operation,
      updateIndex: options.index,
      updateValue: options.value ?? null,
      delta: 0,
      result: formatArray([...result.snapshot.values]),
      success: true,
      complete: true,
      active: [options.index],
    })
    return result.snapshot
  }

  let working = cloneSnapshot(snapshot)
  let i = options.index + 1
  const n = snapshot.values.length
  const visited: number[] = []
  let step = 0

  while (i <= n) {
    visited.push(i)
    const nextValues = [...working.values]
    if (step === 0) {
      nextValues[options.index] = nextValues[options.index]! + options.delta
    }
    const nextTree = [...working.tree]
    nextTree[i] = nextTree[i]! + options.delta
    working = { values: nextValues, tree: nextTree }

    pushStep(steps, {
      id: `${options.operation}-visit-${step}`,
      title: `Update BIT[${i}]`,
      explanation: `tree[${i}] += ${options.delta} → ${working.tree[i]}. Next: i += lowbit(${i}) = ${i} + ${lowbit(i)} → ${i + lowbit(i)}.`,
      detail: `lowbit(${i}) = ${lowbit(i)}, binary ${toBinary(i)}.`,
      snapshot: working,
      phase: 'apply-delta',
      operation: options.operation,
      updateIndex: options.index,
      updateValue: options.value ?? null,
      delta: options.delta,
      activeOneBased: i,
      visited: [...visited],
      active: [options.index],
      found: visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
    })
    i += lowbit(i)
    step += 1
  }

  pushStep(steps, {
    id: `${options.operation}-complete`,
    title: 'Update complete',
    explanation: `Point mutation finished. Affected one-based BIT positions: [${result.visited.join(', ')}]. Array is now ${formatArray([...result.snapshot.values])}.`,
    snapshot: result.snapshot,
    phase: 'complete',
    operation: options.operation,
    updateIndex: options.index,
    updateValue: options.value ?? null,
    delta: options.delta,
    visited: result.visited,
    result: formatArray([...result.snapshot.values]),
    success: true,
    complete: true,
    active: [options.index],
    found: result.visited.map((oneBased) => oneBased - 1).filter((z) => z >= 0),
  })

  return result.snapshot
}

function pushUpdateSteps(
  steps: VisualizationStep[],
  snapshot: FenwickTreeSnapshot,
  index: number,
  delta: number,
): FenwickTreeSnapshot {
  return pushPointMutationSteps(steps, snapshot, {
    operation: 'update',
    index,
    delta,
    startTitle: `update(${index}, ${delta})`,
    startExplanation: `Add delta ${delta} at zero-based index ${index} (one-based i = ${index + 1}). Propagate with i += lowbit(i) while i ≤ n.`,
    invalidTitle: 'Invalid update',
  })
}

function pushSetSteps(
  steps: VisualizationStep[],
  snapshot: FenwickTreeSnapshot,
  index: number,
  value: number,
): FenwickTreeSnapshot {
  if (
    snapshot.values.length === 0 ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= snapshot.values.length ||
    !Number.isFinite(value)
  ) {
    const result = set(snapshot, index, value)
    pushStep(steps, {
      id: 'set-invalid',
      title: 'Invalid set',
      explanation: result.error ?? 'Invalid set.',
      snapshot,
      phase: 'invalid',
      operation: 'set',
      updateIndex: index,
      updateValue: value,
      result: null,
      success: false,
      complete: true,
    })
    return cloneSnapshot(snapshot)
  }

  const previous = snapshot.values[index]!
  const delta = value - previous

  return pushPointMutationSteps(steps, snapshot, {
    operation: 'set',
    index,
    delta,
    value,
    startTitle: `set(${index}, ${value})`,
    startExplanation: `Replace values[${index}] = ${previous} with ${value}. Delta = ${value} − ${previous} = ${delta}, then walk i += lowbit(i).`,
    invalidTitle: 'Invalid set',
  })
}

function pushClearSteps(steps: VisualizationStep[]): FenwickTreeSnapshot {
  const empty = build([])
  pushStep(steps, {
    id: 'clear',
    title: 'Clear Fenwick Tree',
    explanation: 'Remove all values and reset the BIT to an empty structure.',
    snapshot: empty,
    phase: 'complete',
    operation: 'clear',
    result: '[]',
    success: true,
    complete: true,
  })
  return empty
}

export type BuildFenwickTreeStepsOptions =
  | { operation: 'build'; values: readonly number[] }
  | { operation: 'prefix'; snapshot: FenwickTreeSnapshot; index: number }
  | {
      operation: 'range'
      snapshot: FenwickTreeSnapshot
      left: number
      right: number
    }
  | {
      operation: 'update'
      snapshot: FenwickTreeSnapshot
      index: number
      delta: number
    }
  | {
      operation: 'set'
      snapshot: FenwickTreeSnapshot
      index: number
      value: number
    }
  | { operation: 'clear' }

/** Build immutable visualization steps for a Fenwick Tree operation. */
export function buildFenwickTreeSteps(
  options: BuildFenwickTreeStepsOptions,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []

  switch (options.operation) {
    case 'build':
      pushBuildSteps(steps, options.values)
      break
    case 'prefix':
      pushPrefixSteps(steps, options.snapshot, options.index)
      break
    case 'range':
      pushRangeSteps(steps, options.snapshot, options.left, options.right)
      break
    case 'update':
      pushUpdateSteps(steps, options.snapshot, options.index, options.delta)
      break
    case 'set':
      pushSetSteps(steps, options.snapshot, options.index, options.value)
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
  steps: VisualizationStep[],
): readonly number[] {
  const last = steps[steps.length - 1]
  const raw = last?.meta?.treeSnapshot
  if (typeof raw !== 'string') {
    return []
  }
  return parseFenwickSnapshot(raw).values
}
