/**
 * Step generator for Lazy Propagation Segment Tree visualization.
 *
 * Each step embeds an immutable `treeSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  LAZY_NONE,
  applyToNode,
  build,
  cloneSnapshot,
  composeLazy,
  formatLazyTag,
  getValues,
  isValidRange,
  kindLabel,
  mergeValues,
  nodeById,
  pullNode,
  pushNode,
  rangeAdd,
  rangeAssign,
  rangeQuery,
  type LazyTag,
  type LazyTreeSnapshot,
  type SegmentTreeKind,
} from './lazyPropagation'

export type LazyPropagationOperation =
  | 'build'
  | 'range-add'
  | 'range-assign'
  | 'range-sum'
  | 'range-min'
  | 'range-max'
  | 'push'
  | 'clear'

export type LazyPropagationPhase =
  | 'initialize'
  | 'create-leaf'
  | 'merge-children'
  | 'visit'
  | 'no-overlap'
  | 'complete-overlap'
  | 'partial-overlap'
  | 'apply'
  | 'push'
  | 'pull'
  | 'accumulate'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: LazyPropagationPhase
  operation: LazyPropagationOperation
  treeSnapshot: string
  kind: SegmentTreeKind
  activeNodeId: string | null
  visitedIds: string
  contributingIds: string
  updatedIds: string
  pushedIds: string
  queryLeft: number | null
  queryRight: number | null
  updateValue: number | null
  result: string | null
  success: boolean | null
  message: string
  partialSum: string | null
  lazySummary: string | null
}

export function serializeTreeSnapshot(snapshot: LazyTreeSnapshot): string {
  return JSON.stringify({
    values: snapshot.values,
    kind: snapshot.kind,
    nodes: snapshot.nodes,
    rootId: snapshot.rootId,
  })
}

function parseLazyTag(raw: unknown): LazyTag {
  if (!raw || typeof raw !== 'object') {
    return LAZY_NONE
  }
  const record = raw as Record<string, unknown>
  if (record.type === 'add' && typeof record.delta === 'number') {
    return { type: 'add', delta: record.delta }
  }
  if (record.type === 'assign' && typeof record.value === 'number') {
    return { type: 'assign', value: record.value }
  }
  return LAZY_NONE
}

/** Parse a tree snapshot produced by serializeTreeSnapshot. */
export function parseTreeSnapshot(raw: string): LazyTreeSnapshot {
  if (!raw) {
    return { values: [], kind: 'sum', nodes: [], rootId: null }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { values: [], kind: 'sum', nodes: [], rootId: null }
    }

    const record = parsed as Record<string, unknown>
    const kind: SegmentTreeKind =
      record.kind === 'min' || record.kind === 'max' ? record.kind : 'sum'

    const valuesRaw = record.values
    const values: number[] = []
    if (Array.isArray(valuesRaw)) {
      for (const item of valuesRaw) {
        if (typeof item === 'number' && Number.isFinite(item)) {
          values.push(item)
        }
      }
    }

    const nodesRaw = record.nodes
    const nodes: LazyTreeSnapshot['nodes'][number][] = []
    if (Array.isArray(nodesRaw)) {
      for (const item of nodesRaw) {
        if (!item || typeof item !== 'object') {
          continue
        }
        const node = item as Record<string, unknown>
        if (
          typeof node.id !== 'string' ||
          typeof node.rangeLeft !== 'number' ||
          typeof node.rangeRight !== 'number' ||
          typeof node.value !== 'number'
        ) {
          continue
        }
        nodes.push({
          id: node.id,
          rangeLeft: node.rangeLeft,
          rangeRight: node.rangeRight,
          value: node.value,
          lazy: parseLazyTag(node.lazy),
          leftId: typeof node.leftId === 'string' ? node.leftId : null,
          rightId: typeof node.rightId === 'string' ? node.rightId : null,
        })
      }
    }

    const rootId = typeof record.rootId === 'string' ? record.rootId : null
    return { values, kind, nodes, rootId }
  } catch {
    return { values: [], kind: 'sum', nodes: [], rootId: null }
  }
}

export function encodeIdList(ids: readonly string[]): string {
  return ids.join(',')
}

export function decodeIdList(raw: string | null | undefined): string[] {
  if (!raw) {
    return []
  }
  return raw.split(',').filter(Boolean)
}

function pendingSummary(snapshot: LazyTreeSnapshot): string {
  const pending = snapshot.nodes.filter((node) => node.lazy.type !== 'none')
  if (pending.length === 0) {
    return 'no pending tags'
  }
  return pending
    .map(
      (node) =>
        `${node.id}[${node.rangeLeft},${node.rangeRight}]=${formatLazyTag(node.lazy)}`,
    )
    .join(', ')
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    treeSnapshot: fields.treeSnapshot,
    kind: fields.kind,
    activeNodeId: fields.activeNodeId,
    visitedIds: fields.visitedIds,
    contributingIds: fields.contributingIds,
    updatedIds: fields.updatedIds,
    pushedIds: fields.pushedIds,
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    updateValue: fields.updateValue,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    partialSum: fields.partialSum,
    lazySummary: fields.lazySummary,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: LazyTreeSnapshot
    phase: LazyPropagationPhase
    operation: LazyPropagationOperation
    activeNodeId?: string | null
    visitedIds?: readonly string[]
    contributingIds?: readonly string[]
    updatedIds?: readonly string[]
    pushedIds?: readonly string[]
    queryLeft?: number | null
    queryRight?: number | null
    updateValue?: number | null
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
  const array = [...getValues(snapshot)]
  const visitedIds = options.visitedIds ?? []
  const contributingIds = options.contributingIds ?? []
  const updatedIds = options.updatedIds ?? []
  const pushedIds = options.pushedIds ?? []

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
      treeSnapshot: serializeTreeSnapshot(snapshot),
      kind: snapshot.kind,
      activeNodeId: options.activeNodeId ?? null,
      visitedIds: encodeIdList(visitedIds),
      contributingIds: encodeIdList(contributingIds),
      updatedIds: encodeIdList(updatedIds),
      pushedIds: encodeIdList(pushedIds),
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      updateValue: options.updateValue ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      partialSum: options.partialSum ?? null,
      lazySummary: pendingSummary(snapshot),
    }),
  })
}

function pushBuildSteps(
  steps: VisualizationStep[],
  values: readonly number[],
  kind: SegmentTreeKind,
): LazyTreeSnapshot {
  const empty = build([], kind)

  pushStep(steps, {
    id: 'build-init',
    title: 'Build lazy Segment Tree',
    explanation: `Start with array ${formatArray([...values])}. Leaves hold elements; parents merge with ${kindLabel(kind)}. Every node begins with lazy = none.`,
    detail:
      'Lazy tags stay empty until a range update fully covers a node and defers work for its children.',
    snapshot: empty,
    phase: 'initialize',
    operation: 'build',
    message: `Building lazy ${kindLabel(kind)} tree over n = ${values.length}`,
    highlighted: values.map((_, index) => index),
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: 'build-empty',
      title: 'Empty array',
      explanation:
        'Nothing to store. An empty lazy Segment Tree has no root until you build again.',
      snapshot: empty,
      phase: 'complete',
      operation: 'build',
      result: 'empty',
      success: true,
      complete: true,
    })
    return empty
  }

  // Incremental build by reconstructing prefixes of the final tree via
  // walking the finished tree in post-order for visualization clarity.
  const finalTree = build(values, kind)
  const byId = new Map(finalTree.nodes.map((node) => [node.id, node]))
  let working: LazyTreeSnapshot = {
    values: [...values],
    kind,
    nodes: [],
    rootId: null,
  }
  const created = new Set<string>()

  function emit(nodeId: string): void {
    const node = byId.get(nodeId)
    if (!node || created.has(nodeId)) {
      return
    }
    if (node.leftId) {
      emit(node.leftId)
    }
    if (node.rightId) {
      emit(node.rightId)
    }

    created.add(nodeId)
    working = {
      ...working,
      nodes: [...working.nodes, { ...node }],
      rootId: nodeId === finalTree.rootId ? nodeId : working.rootId,
    }

    if (!node.leftId && !node.rightId) {
      pushStep(steps, {
        id: `build-leaf-${nodeId}`,
        title: `Create leaf [${node.rangeLeft}, ${node.rangeRight}]`,
        explanation: `Leaf stores values[${node.rangeLeft}] = ${node.value}. Lazy tag is none.`,
        snapshot: working,
        phase: 'create-leaf',
        operation: 'build',
        activeNodeId: nodeId,
        updatedIds: [nodeId],
        active: [node.rangeLeft],
      })
    } else {
      const left = node.leftId ? byId.get(node.leftId) : null
      const right = node.rightId ? byId.get(node.rightId) : null
      pushStep(steps, {
        id: `build-merge-${nodeId}`,
        title: `Merge [${node.rangeLeft}, ${node.rangeRight}]`,
        explanation: `Parent value = merge(${left?.value ?? '?'}, ${right?.value ?? '?'}) = ${node.value}. Interval fully covered; lazy still none.`,
        snapshot: working,
        phase: 'merge-children',
        operation: 'build',
        activeNodeId: nodeId,
        updatedIds: [nodeId],
        highlighted: Array.from(
          { length: node.rangeRight - node.rangeLeft + 1 },
          (_, i) => node.rangeLeft + i,
        ),
      })
    }
  }

  if (finalTree.rootId) {
    emit(finalTree.rootId)
  }

  working = finalTree
  pushStep(steps, {
    id: 'build-complete',
    title: 'Build complete',
    explanation: `Lazy Segment Tree ready. Root covers [0, ${values.length - 1}]. Range updates can now store pending tags instead of visiting every leaf.`,
    snapshot: working,
    phase: 'complete',
    operation: 'build',
    activeNodeId: working.rootId,
    result: String(nodeById(working, working.rootId)?.value ?? 0),
    success: true,
    complete: true,
  })

  return working
}

function rebuildNodeMap(
  snapshot: LazyTreeSnapshot,
): Map<string, LazyTreeSnapshot['nodes'][number]> {
  return new Map(
    snapshot.nodes.map((node) => [
      node.id,
      { ...node, lazy: { ...node.lazy } as LazyTag },
    ]),
  )
}

function snapshotFromMap(
  snapshot: LazyTreeSnapshot,
  nodes: Map<string, LazyTreeSnapshot['nodes'][number]>,
  values?: readonly number[],
): LazyTreeSnapshot {
  return {
    values: values ? [...values] : [...snapshot.values],
    kind: snapshot.kind,
    nodes: [...nodes.values()],
    rootId: snapshot.rootId,
  }
}

function pushRangeUpdateSteps(
  steps: VisualizationStep[],
  snapshot: LazyTreeSnapshot,
  operation: 'range-add' | 'range-assign',
  left: number,
  right: number,
  amount: number,
): void {
  const tag: LazyTag =
    operation === 'range-add'
      ? { type: 'add', delta: amount }
      : { type: 'assign', value: amount }

  const opLabel = operation === 'range-add' ? 'rangeAdd' : 'rangeAssign'
  const tagLabel = formatLazyTag(tag)

  pushStep(steps, {
    id: `${operation}-init`,
    title: `${opLabel}(${left}, ${right}, ${amount})`,
    explanation:
      operation === 'range-add'
        ? `Add ${amount} to every index in [${left}, ${right}]. Fully covered nodes update sum += delta × length and store a pending addition.`
        : `Assign ${amount} to every index in [${left}, ${right}]. Fully covered nodes replace their aggregate and store a pending assignment (which clears prior adds).`,
    snapshot,
    phase: 'initialize',
    operation,
    queryLeft: left,
    queryRight: right,
    updateValue: amount,
    highlighted: Array.from({ length: right - left + 1 }, (_, i) => left + i),
    message: `${opLabel} on [${left}, ${right}] with ${tagLabel}`,
  })

  if (snapshot.values.length === 0 || !isValidRange(snapshot.values, left, right)) {
    pushStep(steps, {
      id: `${operation}-invalid`,
      title: 'Invalid update',
      explanation:
        snapshot.values.length === 0
          ? 'Cannot update an empty Segment Tree.'
          : `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      snapshot,
      phase: 'invalid',
      operation,
      queryLeft: left,
      queryRight: right,
      updateValue: amount,
      success: false,
      result: 'invalid',
      complete: true,
    })
    return
  }

  if (!Number.isFinite(amount)) {
    pushStep(steps, {
      id: `${operation}-bad-value`,
      title: 'Invalid value',
      explanation: 'Update amount must be a finite number.',
      snapshot,
      phase: 'invalid',
      operation,
      success: false,
      result: 'invalid',
      complete: true,
    })
    return
  }

  const nodes = rebuildNodeMap(snapshot)
  const visited: string[] = []
  const updated: string[] = []
  const pushed: string[] = []
  let stepIndex = 0

  function walk(nodeId: string | null): void {
    if (!nodeId) {
      return
    }
    const node = nodes.get(nodeId)
    if (!node) {
      return
    }

    visited.push(nodeId)
    pushStep(steps, {
      id: `${operation}-visit-${stepIndex++}`,
      title: `Visit [${node.rangeLeft}, ${node.rangeRight}]`,
      explanation: `Node aggregate = ${node.value}, lazy = ${formatLazyTag(node.lazy)}. Compare with update range [${left}, ${right}].`,
      snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
      phase: 'visit',
      operation,
      activeNodeId: nodeId,
      visitedIds: [...visited],
      updatedIds: [...updated],
      pushedIds: [...pushed],
      queryLeft: left,
      queryRight: right,
      updateValue: amount,
      highlighted: Array.from({ length: right - left + 1 }, (_, i) => left + i),
    })

    if (node.rangeRight < left || node.rangeLeft > right) {
      pushStep(steps, {
        id: `${operation}-no-${stepIndex++}`,
        title: 'No overlap — skip',
        explanation: `Segment [${node.rangeLeft}, ${node.rangeRight}] misses [${left}, ${right}]. Do not apply or recurse.`,
        snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
        phase: 'no-overlap',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        updatedIds: [...updated],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        updateValue: amount,
      })
      return
    }

    if (node.rangeLeft >= left && node.rangeRight <= right) {
      const before = formatLazyTag(node.lazy)
      const next = applyToNode(snapshot.kind, node, tag)
      nodes.set(nodeId, next)
      updated.push(nodeId)
      const length = node.rangeRight - node.rangeLeft + 1
      pushStep(steps, {
        id: `${operation}-apply-${stepIndex++}`,
        title: 'Complete overlap — apply + lazy',
        explanation:
          operation === 'range-add'
            ? `Fully covered. For sum: value += ${amount} × ${length} → ${next.value}. Store lazy ${formatLazyTag(next.lazy)} (was ${before}). Children are not visited.`
            : `Fully covered. Replace aggregate with ${amount} × ${length} = ${next.value} (sum) / ${amount} (min/max). Lazy becomes ${formatLazyTag(next.lazy)}, replacing ${before}.`,
        detail: `composeLazy(${before}, ${tagLabel}) = ${formatLazyTag(composeLazy(node.lazy, tag))}`,
        snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
        phase: 'apply',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        updatedIds: [...updated],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        updateValue: amount,
        found: Array.from({ length }, (_, i) => node.rangeLeft + i),
      })
      return
    }

    // Partial overlap
    const pending = node.lazy
    if (pending.type !== 'none') {
      const childIds = pushNode(snapshot.kind, nodes, nodeId)
      for (const id of childIds) {
        if (!pushed.includes(id)) {
          pushed.push(id)
        }
      }
      pushStep(steps, {
        id: `${operation}-push-${stepIndex++}`,
        title: 'Push pending before descend',
        explanation: `Partial overlap requires correct children. Push lazy ${formatLazyTag(pending)} to children, then clear this node's tag.`,
        snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
        phase: 'push',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        updatedIds: [...updated],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        updateValue: amount,
      })
    } else {
      pushStep(steps, {
        id: `${operation}-partial-${stepIndex++}`,
        title: 'Partial overlap — recurse',
        explanation: `Segment [${node.rangeLeft}, ${node.rangeRight}] only partly overlaps [${left}, ${right}]. Descend into both children, then pull.`,
        snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
        phase: 'partial-overlap',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        updatedIds: [...updated],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        updateValue: amount,
      })
    }

    const current = nodes.get(nodeId)!
    walk(current.leftId)
    walk(current.rightId)
    pullNode(snapshot.kind, nodes, nodeId)
    if (!updated.includes(nodeId)) {
      updated.push(nodeId)
    }
    const pulled = nodes.get(nodeId)!
    pushStep(steps, {
      id: `${operation}-pull-${stepIndex++}`,
      title: 'Pull parent from children',
      explanation: `Recompute parent aggregate from children → ${pulled.value}. Lazy on this node remains none after the recursive update.`,
      snapshot: snapshotFromMap(snapshot, nodes, snapshot.values),
      phase: 'pull',
      operation,
      activeNodeId: nodeId,
      visitedIds: [...visited],
      updatedIds: [...updated],
      pushedIds: [...pushed],
      queryLeft: left,
      queryRight: right,
      updateValue: amount,
    })
  }

  walk(snapshot.rootId)

  const result =
    operation === 'range-add'
      ? rangeAdd(snapshot, left, right, amount)
      : rangeAssign(snapshot, left, right, amount)

  pushStep(steps, {
    id: `${operation}-complete`,
    title: 'Update complete',
    explanation: `Array is now ${formatArray([...getValues(result.snapshot)])}. Pending tags: ${pendingSummary(result.snapshot)}.`,
    snapshot: result.snapshot,
    phase: 'complete',
    operation,
    visitedIds: result.visitedIds,
    updatedIds: result.updatedIds,
    pushedIds: result.pushedIds,
    queryLeft: left,
    queryRight: right,
    updateValue: amount,
    result: formatArray([...getValues(result.snapshot)]),
    success: true,
    complete: true,
    found: Array.from({ length: right - left + 1 }, (_, i) => left + i),
  })
}

function pushQuerySteps(
  steps: VisualizationStep[],
  snapshot: LazyTreeSnapshot,
  operation: 'range-sum' | 'range-min' | 'range-max',
  left: number,
  right: number,
): void {
  const kind: SegmentTreeKind =
    operation === 'range-sum' ? 'sum' : operation === 'range-min' ? 'min' : 'max'

  const working =
    snapshot.kind === kind ? snapshot : build(getValues(snapshot), kind)

  pushStep(steps, {
    id: `${operation}-init`,
    title: `${operation}(${left}, ${right})`,
    explanation: `Query ${kindLabel(kind)} on [${left}, ${right}]. Push pending tags before descending into partially covered children so aggregates stay correct.`,
    snapshot: working,
    phase: 'initialize',
    operation,
    queryLeft: left,
    queryRight: right,
    highlighted: isValidRange(working.values, left, right)
      ? Array.from({ length: right - left + 1 }, (_, i) => left + i)
      : [],
  })

  if (working.values.length === 0 || !isValidRange(working.values, left, right)) {
    pushStep(steps, {
      id: `${operation}-invalid`,
      title: 'Invalid query',
      explanation:
        working.values.length === 0
          ? 'Cannot query an empty Segment Tree.'
          : `Invalid range [${left}, ${right}] for array length ${working.values.length}.`,
      snapshot: working,
      phase: 'invalid',
      operation,
      queryLeft: left,
      queryRight: right,
      success: false,
      result: 'invalid',
      complete: true,
    })
    return
  }

  const nodes = rebuildNodeMap(working)
  const visited: string[] = []
  const contributing: string[] = []
  const pushed: string[] = []
  let stepIndex = 0
  let partial = kind === 'sum' ? 0 : kind === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY

  function walk(nodeId: string | null): number {
    if (!nodeId) {
      return kind === 'sum' ? 0 : kind === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
    }
    const node = nodes.get(nodeId)
    if (!node) {
      return kind === 'sum' ? 0 : kind === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
    }

    visited.push(nodeId)
    pushStep(steps, {
      id: `${operation}-visit-${stepIndex++}`,
      title: `Visit [${node.rangeLeft}, ${node.rangeRight}]`,
      explanation: `Aggregate = ${node.value}, lazy = ${formatLazyTag(node.lazy)}.`,
      snapshot: snapshotFromMap(working, nodes),
      phase: 'visit',
      operation,
      activeNodeId: nodeId,
      visitedIds: [...visited],
      contributingIds: [...contributing],
      pushedIds: [...pushed],
      queryLeft: left,
      queryRight: right,
      partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
      highlighted: Array.from({ length: right - left + 1 }, (_, i) => left + i),
    })

    if (node.rangeRight < left || node.rangeLeft > right) {
      pushStep(steps, {
        id: `${operation}-no-${stepIndex++}`,
        title: 'No overlap',
        explanation: 'Skip this segment.',
        snapshot: snapshotFromMap(working, nodes),
        phase: 'no-overlap',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        contributingIds: [...contributing],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
      })
      return kind === 'sum' ? 0 : kind === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
    }

    if (node.rangeLeft >= left && node.rangeRight <= right) {
      contributing.push(nodeId)
      partial = mergeValues(kind, partial, node.value)
      pushStep(steps, {
        id: `${operation}-hit-${stepIndex++}`,
        title: 'Complete overlap — take value',
        explanation: `Use aggregate ${node.value} without descending. Running answer = ${Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'}.`,
        snapshot: snapshotFromMap(working, nodes),
        phase: 'complete-overlap',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        contributingIds: [...contributing],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
        found: Array.from(
          { length: node.rangeRight - node.rangeLeft + 1 },
          (_, i) => node.rangeLeft + i,
        ),
      })
      return node.value
    }

    if (node.lazy.type !== 'none') {
      const childIds = pushNode(kind, nodes, nodeId)
      for (const id of childIds) {
        if (!pushed.includes(id)) {
          pushed.push(id)
        }
      }
      pushStep(steps, {
        id: `${operation}-push-${stepIndex++}`,
        title: 'Push before partial query',
        explanation: `Must push lazy ${formatLazyTag(node.lazy)} so child intervals reflect pending updates before the query continues.`,
        snapshot: snapshotFromMap(working, nodes),
        phase: 'push',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        contributingIds: [...contributing],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
      })
    } else {
      pushStep(steps, {
        id: `${operation}-partial-${stepIndex++}`,
        title: 'Partial overlap — recurse',
        explanation: 'Query both children, then merge answers.',
        snapshot: snapshotFromMap(working, nodes),
        phase: 'partial-overlap',
        operation,
        activeNodeId: nodeId,
        visitedIds: [...visited],
        contributingIds: [...contributing],
        pushedIds: [...pushed],
        queryLeft: left,
        queryRight: right,
        partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
      })
    }

    const current = nodes.get(nodeId)!
    const leftValue = walk(current.leftId)
    const rightValue = walk(current.rightId)
    pullNode(kind, nodes, nodeId)
    const merged = mergeValues(kind, leftValue, rightValue)
    pushStep(steps, {
      id: `${operation}-acc-${stepIndex++}`,
      title: 'Accumulate children',
      explanation: `merge(${leftValue}, ${rightValue}) = ${merged}.`,
      snapshot: snapshotFromMap(working, nodes),
      phase: 'accumulate',
      operation,
      activeNodeId: nodeId,
      visitedIds: [...visited],
      contributingIds: [...contributing],
      pushedIds: [...pushed],
      queryLeft: left,
      queryRight: right,
      partialSum: String(Number.isFinite(partial) ? partial : partial > 0 ? '+∞' : '−∞'),
    })
    return merged
  }

  const value = walk(working.rootId)
  const final = rangeQuery(working, left, right)

  pushStep(steps, {
    id: `${operation}-complete`,
    title: 'Query complete',
    explanation: `${kindLabel(kind)} over [${left}, ${right}] = ${value}.`,
    snapshot: final.snapshot,
    phase: 'complete',
    operation,
    visitedIds: final.visitedIds,
    contributingIds: final.contributingIds,
    pushedIds: final.pushedIds,
    queryLeft: left,
    queryRight: right,
    result: String(value),
    success: true,
    complete: true,
    found: Array.from({ length: right - left + 1 }, (_, i) => left + i),
  })
}

function pushPendingSteps(
  steps: VisualizationStep[],
  snapshot: LazyTreeSnapshot,
): void {
  pushStep(steps, {
    id: 'push-init',
    title: 'Push pending updates',
    explanation:
      'Manually propagate the root’s lazy tag one level to its children. Useful for inspecting how pending work becomes child aggregates.',
    snapshot,
    phase: 'initialize',
    operation: 'push',
    activeNodeId: snapshot.rootId,
  })

  if (!snapshot.rootId || snapshot.values.length === 0) {
    pushStep(steps, {
      id: 'push-empty',
      title: 'Nothing to push',
      explanation: 'Empty tree has no pending tags.',
      snapshot,
      phase: 'complete',
      operation: 'push',
      success: true,
      complete: true,
    })
    return
  }

  const root = nodeById(snapshot, snapshot.rootId)
  if (!root || root.lazy.type === 'none') {
    pushStep(steps, {
      id: 'push-none',
      title: 'Root has no pending tag',
      explanation: 'Lazy is already none. Push is a no-op.',
      snapshot,
      phase: 'complete',
      operation: 'push',
      activeNodeId: snapshot.rootId,
      success: true,
      result: 'no-op',
      complete: true,
    })
    return
  }

  const nodes = rebuildNodeMap(snapshot)
  const tag = root.lazy
  const pushed = pushNode(snapshot.kind, nodes, snapshot.rootId)
  const next = snapshotFromMap(snapshot, nodes)

  pushStep(steps, {
    id: 'push-apply',
    title: `Push ${formatLazyTag(tag)} to children`,
    explanation: `Children receive composeLazy(child.lazy, ${formatLazyTag(tag)}) and updated aggregates. Root lazy clears to none.`,
    snapshot: next,
    phase: 'push',
    operation: 'push',
    activeNodeId: snapshot.rootId,
    updatedIds: [snapshot.rootId, ...pushed],
    pushedIds: pushed,
  })

  pushStep(steps, {
    id: 'push-complete',
    title: 'Push complete',
    explanation: `Pending at root cleared. Remaining tags: ${pendingSummary(next)}.`,
    snapshot: next,
    phase: 'complete',
    operation: 'push',
    updatedIds: [snapshot.rootId, ...pushed],
    pushedIds: pushed,
    success: true,
    complete: true,
  })
}

export type BuildLazyPropagationStepsOptions =
  | {
      operation: 'build'
      values: readonly number[]
      kind?: SegmentTreeKind
    }
  | {
      operation: 'range-add' | 'range-assign'
      snapshot: LazyTreeSnapshot
      left: number
      right: number
      value: number
    }
  | {
      operation: 'range-sum' | 'range-min' | 'range-max'
      snapshot: LazyTreeSnapshot
      left: number
      right: number
    }
  | {
      operation: 'push'
      snapshot: LazyTreeSnapshot
    }
  | {
      operation: 'clear'
      kind?: SegmentTreeKind
    }

export function buildLazyPropagationSteps(
  options: BuildLazyPropagationStepsOptions,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []

  switch (options.operation) {
    case 'build':
      pushBuildSteps(steps, options.values, options.kind ?? 'sum')
      break
    case 'range-add':
    case 'range-assign':
      pushRangeUpdateSteps(
        steps,
        options.snapshot,
        options.operation,
        options.left,
        options.right,
        options.value,
      )
      break
    case 'range-sum':
    case 'range-min':
    case 'range-max':
      pushQuerySteps(
        steps,
        options.snapshot,
        options.operation,
        options.left,
        options.right,
      )
      break
    case 'push':
      pushPendingSteps(steps, options.snapshot)
      break
    case 'clear': {
      const kind = options.kind ?? 'sum'
      const empty = build([], kind)
      pushStep(steps, {
        id: 'clear-init',
        title: 'Clear tree',
        explanation: 'Remove all nodes and pending tags.',
        snapshot: empty,
        phase: 'initialize',
        operation: 'clear',
      })
      pushStep(steps, {
        id: 'clear-complete',
        title: 'Cleared',
        explanation: 'Tree is empty. Build again to restore nodes.',
        snapshot: empty,
        phase: 'complete',
        operation: 'clear',
        success: true,
        result: 'empty',
        complete: true,
      })
      break
    }
    default: {
      const _exhaustive: never = options
      return _exhaustive
    }
  }

  return steps
}

export function valuesFromFinalStep(
  steps: readonly VisualizationStep[],
): number[] {
  const last = steps[steps.length - 1]
  if (!last?.meta || typeof last.meta.treeSnapshot !== 'string') {
    return []
  }
  return [...getValues(parseTreeSnapshot(last.meta.treeSnapshot))]
}
