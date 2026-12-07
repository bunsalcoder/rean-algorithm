/**
 * Step generator for Segment Tree visualization.
 *
 * Each step embeds an immutable `treeSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import { formatArray } from '../../components/visualizations/utils'
import {
  build,
  cloneSnapshot,
  formatAggregate,
  identityFor,
  isValidRange,
  kindLabel,
  mergeValues,
  nodeById,
  update,
  type QueryResult,
  type SegmentTreeKind,
  type SegmentTreeSnapshot,
} from './segmentTree'

export type SegmentTreeOperation =
  | 'build'
  | 'query'
  | 'update'
  | 'clear'

export type SegmentTreePhase =
  | 'initialize'
  | 'create-leaf'
  | 'merge-children'
  | 'visit'
  | 'no-overlap'
  | 'complete-overlap'
  | 'partial-overlap'
  | 'accumulate'
  | 'update-leaf'
  | 'recompute'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: SegmentTreePhase
  operation: SegmentTreeOperation
  treeSnapshot: string
  kind: SegmentTreeKind
  activeNodeId: string | null
  visitedIds: string
  contributingIds: string
  updatedIds: string
  queryLeft: number | null
  queryRight: number | null
  updateIndex: number | null
  updateValue: number | null
  result: string | null
  success: boolean | null
  message: string
  partialSum: string | null
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeTreeSnapshot(snapshot: SegmentTreeSnapshot): string {
  return JSON.stringify({
    values: snapshot.values,
    kind: snapshot.kind,
    nodes: snapshot.nodes,
    rootId: snapshot.rootId,
  })
}

/** Parse a tree snapshot produced by serializeTreeSnapshot. */
export function parseTreeSnapshot(raw: string): SegmentTreeSnapshot {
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
    const nodes: SegmentTreeSnapshot['nodes'][number][] = []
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
    queryLeft: fields.queryLeft,
    queryRight: fields.queryRight,
    updateIndex: fields.updateIndex,
    updateValue: fields.updateValue,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    partialSum: fields.partialSum,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: SegmentTreeSnapshot
    phase: SegmentTreePhase
    operation: SegmentTreeOperation
    activeNodeId?: string | null
    visitedIds?: readonly string[]
    contributingIds?: readonly string[]
    updatedIds?: readonly string[]
    queryLeft?: number | null
    queryRight?: number | null
    updateIndex?: number | null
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
  const array = [...snapshot.values]
  const visitedIds = options.visitedIds ?? []
  const contributingIds = options.contributingIds ?? []
  const updatedIds = options.updatedIds ?? []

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
      queryLeft: options.queryLeft ?? null,
      queryRight: options.queryRight ?? null,
      updateIndex: options.updateIndex ?? null,
      updateValue: options.updateValue ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      partialSum: options.partialSum ?? null,
    }),
  })
}

function pushBuildSteps(
  steps: VisualizationStep[],
  values: readonly number[],
  kind: SegmentTreeKind,
): SegmentTreeSnapshot {
  const empty = build([], kind)

  pushStep(steps, {
    id: 'build-init',
    title: 'Build Segment Tree',
    explanation: `Start with array ${formatArray([...values])}. Each leaf will hold one element; internal nodes merge children with ${kindLabel(kind)}.`,
    detail:
      'A Segment Tree is a binary tree over intervals — not every leaf must sit at the same depth when n is not a power of two.',
    snapshot: empty,
    phase: 'initialize',
    operation: 'build',
    message: `Building ${kindLabel(kind)} tree over n = ${values.length}`,
    highlighted: values.map((_, index) => index),
  })

  if (values.length === 0) {
    pushStep(steps, {
      id: 'build-empty',
      title: 'Empty array',
      explanation:
        'Nothing to store. An empty Segment Tree has no root and answers no queries until you build again.',
      snapshot: empty,
      phase: 'complete',
      operation: 'build',
      result: 'empty',
      success: true,
      complete: true,
    })
    return empty
  }

  // Incremental build: reconstruct prefixes of the finished tree by replaying
  // a bottom-up narrative using the final tree’s node order.
  const finalTree = build(values, kind)
  const byId = new Map(finalTree.nodes.map((node) => [node.id, node]))

  // Process leaves first (rangeLeft === rangeRight), then internals by span length.
  const ordered = [...finalTree.nodes].sort((a, b) => {
    const spanA = a.rangeRight - a.rangeLeft
    const spanB = b.rangeRight - b.rangeLeft
    if (spanA !== spanB) {
      return spanA - spanB
    }
    return a.rangeLeft - b.rangeLeft
  })

  const included = new Set<string>()
  let counter = 0

  for (const node of ordered) {
    included.add(node.id)
    const partialNodes = finalTree.nodes.filter((candidate) =>
      included.has(candidate.id),
    )
    const partial: SegmentTreeSnapshot = {
      values: [...values],
      kind,
      nodes: partialNodes,
      rootId:
        included.has(finalTree.rootId ?? '') ? finalTree.rootId : null,
    }

    const isLeaf = node.leftId === null && node.rightId === null
    if (isLeaf) {
      pushStep(steps, {
        id: `build-leaf-${counter}`,
        title: `Leaf [${node.rangeLeft}, ${node.rangeRight}]`,
        explanation: `Create leaf for index ${node.rangeLeft} with value ${formatAggregate(node.value)}. Segment boundaries are inclusive.`,
        snapshot: partial,
        phase: 'create-leaf',
        operation: 'build',
        activeNodeId: node.id,
        updatedIds: [node.id],
        active: [node.rangeLeft],
        message: `leaf[${node.rangeLeft}] = ${formatAggregate(node.value)}`,
      })
    } else {
      const left = node.leftId ? byId.get(node.leftId) : null
      const right = node.rightId ? byId.get(node.rightId) : null
      pushStep(steps, {
        id: `build-merge-${counter}`,
        title: `Merge [${node.rangeLeft}, ${node.rangeRight}]`,
        explanation: `Internal node covers [${node.rangeLeft}, ${node.rangeRight}]. Merge children ${left ? formatAggregate(left.value) : '?'} and ${right ? formatAggregate(right.value) : '?'} → ${formatAggregate(node.value)}.`,
        detail: `Merge rule for ${kindLabel(kind)}: ${
          kind === 'sum'
            ? 'left + right'
            : kind === 'min'
              ? 'Math.min(left, right)'
              : 'Math.max(left, right)'
        }.`,
        snapshot: partial,
        phase: 'merge-children',
        operation: 'build',
        activeNodeId: node.id,
        updatedIds: [node.id],
        visitedIds: [node.leftId, node.rightId].filter(
          (id): id is string => Boolean(id),
        ),
        highlighted: Array.from(
          { length: node.rangeRight - node.rangeLeft + 1 },
          (_, offset) => node.rangeLeft + offset,
        ),
        message: `[${node.rangeLeft},${node.rangeRight}] = ${formatAggregate(node.value)}`,
      })
    }
    counter += 1
  }

  pushStep(steps, {
    id: 'build-complete',
    title: 'Tree ready',
    explanation: `Segment Tree built. Root covers [0, ${values.length - 1}] with aggregate ${formatAggregate(nodeById(finalTree, finalTree.rootId)?.value ?? identityFor(kind))}. Space is O(n).`,
    snapshot: finalTree,
    phase: 'complete',
    operation: 'build',
    activeNodeId: finalTree.rootId,
    result: formatAggregate(
      nodeById(finalTree, finalTree.rootId)?.value ?? identityFor(kind),
    ),
    success: true,
    complete: true,
    highlighted: values.map((_, index) => index),
  })

  return finalTree
}

function pushQuerySteps(
  steps: VisualizationStep[],
  snapshot: SegmentTreeSnapshot,
  left: number,
  right: number,
): QueryResult {
  pushStep(steps, {
    id: 'query-init',
    title: `Query [${left}, ${right}]`,
    explanation: `Ask for the ${kindLabel(snapshot.kind)} of inclusive range [${left}, ${right}] on ${formatArray([...snapshot.values])}.`,
    detail:
      'Three cases at each node: complete overlap (take value), no overlap (skip), partial overlap (recurse into children).',
    snapshot,
    phase: 'initialize',
    operation: 'query',
    queryLeft: left,
    queryRight: right,
    highlighted:
      snapshot.values.length > 0 && left <= right
        ? Array.from({ length: right - left + 1 }, (_, offset) => left + offset)
        : undefined,
    message: `${kindLabel(snapshot.kind)} query [${left}, ${right}]`,
  })

  if (snapshot.values.length === 0) {
    const emptyResult: QueryResult = {
      ok: false,
      value: null,
      error: 'Cannot query an empty Segment Tree.',
      visitedIds: [],
      contributingIds: [],
    }
    pushStep(steps, {
      id: 'query-empty',
      title: 'Empty tree',
      explanation: emptyResult.error ?? 'Empty tree.',
      snapshot,
      phase: 'invalid',
      operation: 'query',
      queryLeft: left,
      queryRight: right,
      success: false,
      result: 'error',
      complete: true,
    })
    return emptyResult
  }

  if (!isValidRange(snapshot.values, left, right)) {
    const invalid: QueryResult = {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      visitedIds: [],
      contributingIds: [],
    }
    pushStep(steps, {
      id: 'query-invalid',
      title: 'Invalid range',
      explanation: invalid.error ?? 'Invalid range.',
      snapshot,
      phase: 'invalid',
      operation: 'query',
      queryLeft: left,
      queryRight: right,
      success: false,
      result: 'error',
      complete: true,
    })
    return invalid
  }

  const visitedIds: string[] = []
  const contributingIds: string[] = []
  let stepIndex = 0
  let accumulator = identityFor(snapshot.kind)

  function walk(nodeId: string | null): number {
    if (!nodeId) {
      return identityFor(snapshot.kind)
    }
    const node = nodeById(snapshot, nodeId)
    if (!node) {
      return identityFor(snapshot.kind)
    }

    visitedIds.push(node.id)
    pushStep(steps, {
      id: `query-visit-${stepIndex}`,
      title: `Visit [${node.rangeLeft}, ${node.rangeRight}]`,
      explanation: `Current segment [${node.rangeLeft}, ${node.rangeRight}] = ${formatAggregate(node.value)}. Query is [${left}, ${right}].`,
      snapshot,
      phase: 'visit',
      operation: 'query',
      activeNodeId: node.id,
      visitedIds: [...visitedIds],
      contributingIds: [...contributingIds],
      queryLeft: left,
      queryRight: right,
      partialSum: formatAggregate(accumulator),
      highlighted: Array.from(
        { length: right - left + 1 },
        (_, offset) => left + offset,
      ),
      active: Array.from(
        { length: node.rangeRight - node.rangeLeft + 1 },
        (_, offset) => node.rangeLeft + offset,
      ),
    })
    stepIndex += 1

    if (node.rangeRight < left || node.rangeLeft > right) {
      pushStep(steps, {
        id: `query-no-overlap-${stepIndex}`,
        title: 'No overlap',
        explanation: `Segment [${node.rangeLeft}, ${node.rangeRight}] lies outside [${left}, ${right}] — skip it (contribute identity ${formatAggregate(identityFor(snapshot.kind))}).`,
        snapshot,
        phase: 'no-overlap',
        operation: 'query',
        activeNodeId: node.id,
        visitedIds: [...visitedIds],
        contributingIds: [...contributingIds],
        queryLeft: left,
        queryRight: right,
        partialSum: formatAggregate(accumulator),
        highlighted: Array.from(
          { length: right - left + 1 },
          (_, offset) => left + offset,
        ),
      })
      stepIndex += 1
      return identityFor(snapshot.kind)
    }

    if (node.rangeLeft >= left && node.rangeRight <= right) {
      contributingIds.push(node.id)
      accumulator = mergeValues(snapshot.kind, accumulator, node.value)
      pushStep(steps, {
        id: `query-complete-overlap-${stepIndex}`,
        title: 'Complete overlap',
        explanation: `Segment [${node.rangeLeft}, ${node.rangeRight}] is fully inside the query — take ${formatAggregate(node.value)} without descending further.`,
        detail: `Running answer: ${formatAggregate(accumulator)}.`,
        snapshot,
        phase: 'complete-overlap',
        operation: 'query',
        activeNodeId: node.id,
        visitedIds: [...visitedIds],
        contributingIds: [...contributingIds],
        queryLeft: left,
        queryRight: right,
        partialSum: formatAggregate(accumulator),
        result: formatAggregate(node.value),
        found: Array.from(
          { length: node.rangeRight - node.rangeLeft + 1 },
          (_, offset) => node.rangeLeft + offset,
        ),
        highlighted: Array.from(
          { length: right - left + 1 },
          (_, offset) => left + offset,
        ),
      })
      stepIndex += 1
      return node.value
    }

    pushStep(steps, {
      id: `query-partial-${stepIndex}`,
      title: 'Partial overlap',
      explanation: `Segment [${node.rangeLeft}, ${node.rangeRight}] only partly overlaps [${left}, ${right}] — recurse into left and right children.`,
      snapshot,
      phase: 'partial-overlap',
      operation: 'query',
      activeNodeId: node.id,
      visitedIds: [...visitedIds],
      contributingIds: [...contributingIds],
      queryLeft: left,
      queryRight: right,
      partialSum: formatAggregate(accumulator),
      highlighted: Array.from(
        { length: right - left + 1 },
        (_, offset) => left + offset,
      ),
    })
    stepIndex += 1

    const leftValue = walk(node.leftId)
    const rightValue = walk(node.rightId)
    const merged = mergeValues(snapshot.kind, leftValue, rightValue)

    pushStep(steps, {
      id: `query-accumulate-${stepIndex}`,
      title: 'Combine children',
      explanation: `Merge child results ${formatAggregate(leftValue)} and ${formatAggregate(rightValue)} → ${formatAggregate(merged)} for segment [${node.rangeLeft}, ${node.rangeRight}].`,
      snapshot,
      phase: 'accumulate',
      operation: 'query',
      activeNodeId: node.id,
      visitedIds: [...visitedIds],
      contributingIds: [...contributingIds],
      queryLeft: left,
      queryRight: right,
      partialSum: formatAggregate(accumulator),
      result: formatAggregate(merged),
      highlighted: Array.from(
        { length: right - left + 1 },
        (_, offset) => left + offset,
      ),
    })
    stepIndex += 1
    return merged
  }

  const value = walk(snapshot.rootId)

  const result: QueryResult = {
    ok: true,
    value,
    error: null,
    visitedIds: [...visitedIds],
    contributingIds: [...contributingIds],
  }

  pushStep(steps, {
    id: 'query-complete',
    title: 'Query complete',
    explanation: `${kindLabel(snapshot.kind)} on [${left}, ${right}] = ${formatAggregate(value)}. Visited ${visitedIds.length} node(s); ${contributingIds.length} complete-overlap contribution(s).`,
    snapshot,
    phase: 'complete',
    operation: 'query',
    visitedIds,
    contributingIds,
    queryLeft: left,
    queryRight: right,
    result: formatAggregate(value),
    success: true,
    complete: true,
    partialSum: formatAggregate(value),
    found: Array.from(
      { length: right - left + 1 },
      (_, offset) => left + offset,
    ),
  })

  return result
}

function pushUpdateSteps(
  steps: VisualizationStep[],
  snapshot: SegmentTreeSnapshot,
  index: number,
  value: number,
): SegmentTreeSnapshot {
  pushStep(steps, {
    id: 'update-init',
    title: `Update index ${index}`,
    explanation: `Point update: set array[${index}] = ${value}. Only the leaf for that index and its ancestors are recomputed — O(log n).`,
    snapshot,
    phase: 'initialize',
    operation: 'update',
    updateIndex: index,
    updateValue: value,
    active: snapshot.values.length > 0 ? [Math.min(index, snapshot.values.length - 1)] : undefined,
    message: `update(${index}, ${value})`,
  })

  if (snapshot.values.length === 0) {
    pushStep(steps, {
      id: 'update-empty',
      title: 'Empty tree',
      explanation: 'Cannot update an empty Segment Tree.',
      snapshot,
      phase: 'invalid',
      operation: 'update',
      updateIndex: index,
      updateValue: value,
      success: false,
      result: 'error',
      complete: true,
    })
    return snapshot
  }

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= snapshot.values.length ||
    !Number.isFinite(value)
  ) {
    pushStep(steps, {
      id: 'update-invalid',
      title: 'Invalid update',
      explanation: `Index ${index} or value ${value} is invalid for length ${snapshot.values.length}.`,
      snapshot,
      phase: 'invalid',
      operation: 'update',
      updateIndex: index,
      updateValue: value,
      success: false,
      result: 'error',
      complete: true,
    })
    return snapshot
  }

  // Walk from root to leaf narrating the path, then show recomputed ancestors.
  const pathIds: string[] = []

  function findPath(nodeId: string | null): void {
    if (!nodeId) {
      return
    }
    const node = nodeById(snapshot, nodeId)
    if (!node) {
      return
    }
    pathIds.push(node.id)
    if (node.rangeLeft === node.rangeRight) {
      return
    }
    const mid = Math.floor((node.rangeLeft + node.rangeRight) / 2)
    if (index <= mid) {
      findPath(node.leftId)
    } else {
      findPath(node.rightId)
    }
  }

  findPath(snapshot.rootId)

  for (let i = 0; i < pathIds.length; i += 1) {
    const nodeId = pathIds[i]!
    const node = nodeById(snapshot, nodeId)!
    const isLeaf = node.leftId === null && node.rightId === null
    pushStep(steps, {
      id: `update-descend-${i}`,
      title: isLeaf
        ? `Reach leaf [${node.rangeLeft}, ${node.rangeRight}]`
        : `Descend through [${node.rangeLeft}, ${node.rangeRight}]`,
      explanation: isLeaf
        ? `Found the leaf for index ${index} (was ${formatAggregate(node.value)}). Set it to ${value}.`
        : `Index ${index} lies in [${node.rangeLeft}, ${node.rangeRight}]. Continue toward the correct child.`,
      snapshot,
      phase: isLeaf ? 'update-leaf' : 'visit',
      operation: 'update',
      activeNodeId: nodeId,
      updatedIds: pathIds.slice(0, i + 1),
      updateIndex: index,
      updateValue: value,
      active: [index],
    })
  }

  const result = update(snapshot, index, value)
  const next = result.snapshot
  const updatedIds = result.updatedIds

  // Show recomputation from leaf toward root (updatedIds is leaf-first).
  for (let i = 0; i < updatedIds.length; i += 1) {
    const nodeId = updatedIds[i]!
    const node = nodeById(next, nodeId)!
    const isLeaf = node.leftId === null && node.rightId === null
    pushStep(steps, {
      id: `update-recompute-${i}`,
      title: isLeaf
        ? 'Write leaf'
        : `Recompute [${node.rangeLeft}, ${node.rangeRight}]`,
      explanation: isLeaf
        ? `Leaf [${node.rangeLeft}, ${node.rangeRight}] is now ${formatAggregate(node.value)}.`
        : `Parent merges children → ${formatAggregate(node.value)}. Ancestors stay consistent after a point update.`,
      snapshot: next,
      phase: isLeaf ? 'update-leaf' : 'recompute',
      operation: 'update',
      activeNodeId: nodeId,
      updatedIds: updatedIds.slice(0, i + 1),
      updateIndex: index,
      updateValue: value,
      active: [index],
      found: isLeaf ? [index] : undefined,
    })
  }

  pushStep(steps, {
    id: 'update-complete',
    title: 'Update complete',
    explanation: `Array is now ${formatArray([...next.values])}. Updated ${updatedIds.length} node(s) along one root-to-leaf path — O(log n).`,
    snapshot: next,
    phase: 'complete',
    operation: 'update',
    updatedIds,
    updateIndex: index,
    updateValue: value,
    result: formatArray([...next.values]),
    success: true,
    complete: true,
    active: [index],
    found: [index],
  })

  return next
}

export type BuildSegmentTreeStepsOptions = {
  operation: SegmentTreeOperation
  values?: readonly number[]
  kind?: SegmentTreeKind
  snapshot?: SegmentTreeSnapshot
  left?: number
  right?: number
  index?: number
  value?: number
}

/**
 * Build a scrub-safe visualization sequence for build / query / update / clear.
 */
export function buildSegmentTreeSteps(
  options: BuildSegmentTreeStepsOptions,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const kind = options.kind ?? options.snapshot?.kind ?? 'sum'

  switch (options.operation) {
    case 'build': {
      pushBuildSteps(steps, options.values ?? [], kind)
      break
    }
    case 'query': {
      const snapshot =
        options.snapshot ?? build(options.values ?? [], kind)
      pushQuerySteps(
        steps,
        snapshot,
        options.left ?? 0,
        options.right ?? Math.max(0, snapshot.values.length - 1),
      )
      break
    }
    case 'update': {
      const snapshot =
        options.snapshot ?? build(options.values ?? [], kind)
      pushUpdateSteps(
        steps,
        snapshot,
        options.index ?? 0,
        options.value ?? 0,
      )
      break
    }
    case 'clear': {
      const empty = build([], kind)
      pushStep(steps, {
        id: 'clear',
        title: 'Clear',
        explanation: 'Reset to an empty Segment Tree. Build again to restore nodes.',
        snapshot: empty,
        phase: 'complete',
        operation: 'clear',
        success: true,
        complete: true,
        result: 'empty',
      })
      break
    }
    default: {
      const _exhaustive: never = options.operation
      return _exhaustive
    }
  }

  return steps
}

/** Values encoded in the final step’s snapshot (for tests). */
export function valuesFromFinalStep(
  steps: readonly VisualizationStep[],
): number[] {
  const last = steps[steps.length - 1]
  if (!last?.meta || typeof last.meta.treeSnapshot !== 'string') {
    return []
  }
  return [...parseTreeSnapshot(last.meta.treeSnapshot).values]
}
