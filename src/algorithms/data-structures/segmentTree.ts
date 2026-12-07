/**
 * Segment Tree — pure data-structure module.
 *
 * Binary tree over array intervals supporting range aggregate queries
 * (sum / min / max) and point updates in O(log n). Mutating helpers return
 * new immutable snapshots so visualization history stays scrub-safe.
 * Independent of React.
 */

export type SegmentTreeKind = 'sum' | 'min' | 'max'

/** One node in an immutable Segment Tree snapshot. */
export type SegmentNodeSnapshot = {
  readonly id: string
  readonly rangeLeft: number
  readonly rangeRight: number
  readonly value: number
  readonly leftId: string | null
  readonly rightId: string | null
}

/** Immutable Segment Tree snapshot. */
export type SegmentTreeSnapshot = {
  readonly values: readonly number[]
  readonly kind: SegmentTreeKind
  readonly nodes: readonly SegmentNodeSnapshot[]
  readonly rootId: string | null
}

export type QueryResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  readonly visitedIds: readonly string[]
  readonly contributingIds: readonly string[]
}

export type UpdateResult = {
  readonly ok: boolean
  readonly snapshot: SegmentTreeSnapshot
  readonly error: string | null
  readonly updatedIds: readonly string[]
}

export const SEGMENT_TREE_DEFAULT_ARRAY = [2, 4, 5, 7, 8, 9] as const

export const SEGMENT_TREE_DEFAULT_LEFT = 1

export const SEGMENT_TREE_DEFAULT_RIGHT = 4

export const SEGMENT_TREE_WITH_NEGATIVES = [-3, 5, -1, 8, 0, -4] as const

export const SEGMENT_TREE_WITH_DUPLICATES = [3, 3, 7, 1, 7, 2] as const

export const SEGMENT_TREE_SINGLE = [42] as const

export const SEGMENT_TREE_LARGER = [1, 3, 5, 7, 9, 11, 13, 15] as const

export const SEGMENT_TREE_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [2, 4, 5, 7, 8, 9]',
    values: SEGMENT_TREE_DEFAULT_ARRAY,
  },
  {
    id: 'negatives',
    label: 'Negatives [-3, 5, -1, 8, 0, -4]',
    values: SEGMENT_TREE_WITH_NEGATIVES,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [3, 3, 7, 1, 7, 2]',
    values: SEGMENT_TREE_WITH_DUPLICATES,
  },
  {
    id: 'single',
    label: 'Single element [42]',
    values: SEGMENT_TREE_SINGLE,
  },
  {
    id: 'larger',
    label: 'Larger [1, 3, 5, 7, 9, 11, 13, 15]',
    values: SEGMENT_TREE_LARGER,
  },
  {
    id: 'empty',
    label: 'Empty array',
    values: [] as const,
  },
] as const

/** Neutral / identity value for a merge kind. */
export function identityFor(kind: SegmentTreeKind): number {
  switch (kind) {
    case 'sum':
      return 0
    case 'min':
      return Number.POSITIVE_INFINITY
    case 'max':
      return Number.NEGATIVE_INFINITY
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

/** Merge two child aggregates according to kind. */
export function mergeValues(
  kind: SegmentTreeKind,
  left: number,
  right: number,
): number {
  switch (kind) {
    case 'sum':
      return left + right
    case 'min':
      return Math.min(left, right)
    case 'max':
      return Math.max(left, right)
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function kindLabel(kind: SegmentTreeKind): string {
  switch (kind) {
    case 'sum':
      return 'Range Sum'
    case 'min':
      return 'Range Minimum'
    case 'max':
      return 'Range Maximum'
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export function formatAggregate(value: number): string {
  if (!Number.isFinite(value)) {
    return value > 0 ? '+∞' : '−∞'
  }
  return String(value)
}

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(
  snapshot: SegmentTreeSnapshot,
): SegmentTreeSnapshot {
  return {
    values: [...snapshot.values],
    kind: snapshot.kind,
    nodes: snapshot.nodes.map((node) => ({ ...node })),
    rootId: snapshot.rootId,
  }
}

/** Empty tree for the given kind. */
export function clear(kind: SegmentTreeKind = 'sum'): SegmentTreeSnapshot {
  return {
    values: [],
    kind,
    nodes: [],
    rootId: null,
  }
}

export function getValues(snapshot: SegmentTreeSnapshot): readonly number[] {
  return snapshot.values
}

export function getTreeSnapshot(
  snapshot: SegmentTreeSnapshot,
): SegmentTreeSnapshot {
  return cloneSnapshot(snapshot)
}

export function isEmpty(snapshot: SegmentTreeSnapshot): boolean {
  return snapshot.values.length === 0
}

export function size(snapshot: SegmentTreeSnapshot): number {
  return snapshot.values.length
}

export function nodeById(
  snapshot: SegmentTreeSnapshot,
  id: string | null,
): SegmentNodeSnapshot | null {
  if (!id) {
    return null
  }
  return snapshot.nodes.find((node) => node.id === id) ?? null
}

export function isValidRange(
  values: readonly number[],
  left: number,
  right: number,
): boolean {
  if (values.length === 0) {
    return false
  }
  if (!Number.isInteger(left) || !Number.isInteger(right)) {
    return false
  }
  return left >= 0 && right < values.length && left <= right
}

export function clampRange(
  values: readonly number[],
  left: number,
  right: number,
): { left: number; right: number } {
  if (values.length === 0) {
    return { left: 0, right: -1 }
  }
  const clampedLeft = Math.max(0, Math.min(left, values.length - 1))
  const clampedRight = Math.max(
    clampedLeft,
    Math.min(right, values.length - 1),
  )
  return { left: clampedLeft, right: clampedRight }
}

/** Brute-force reference for tests and correctness checks. */
export function naiveRangeQuery(
  values: readonly number[],
  left: number,
  right: number,
  kind: SegmentTreeKind,
): number {
  if (!isValidRange(values, left, right)) {
    return identityFor(kind)
  }
  let result = identityFor(kind)
  for (let i = left; i <= right; i += 1) {
    result = mergeValues(kind, result, values[i]!)
  }
  return result
}

type BuildState = {
  nodes: SegmentNodeSnapshot[]
  nextId: number
}

function allocateId(state: BuildState): string {
  const id = `n${state.nextId}`
  state.nextId += 1
  return id
}

function buildRange(
  values: readonly number[],
  kind: SegmentTreeKind,
  rangeLeft: number,
  rangeRight: number,
  state: BuildState,
): string {
  const id = allocateId(state)

  if (rangeLeft === rangeRight) {
    state.nodes.push({
      id,
      rangeLeft,
      rangeRight,
      value: values[rangeLeft]!,
      leftId: null,
      rightId: null,
    })
    return id
  }

  const mid = Math.floor((rangeLeft + rangeRight) / 2)
  const leftId = buildRange(values, kind, rangeLeft, mid, state)
  const rightId = buildRange(values, kind, mid + 1, rangeRight, state)
  const leftNode = state.nodes.find((node) => node.id === leftId)!
  const rightNode = state.nodes.find((node) => node.id === rightId)!

  state.nodes.push({
    id,
    rangeLeft,
    rangeRight,
    value: mergeValues(kind, leftNode.value, rightNode.value),
    leftId,
    rightId,
  })
  return id
}

/**
 * Build a Segment Tree over `values` for the given aggregate kind.
 * Empty input yields an empty snapshot. Indices are zero-based.
 */
export function build(
  values: readonly number[],
  kind: SegmentTreeKind = 'sum',
): SegmentTreeSnapshot {
  const copied = [...values]
  if (copied.length === 0) {
    return clear(kind)
  }

  const state: BuildState = { nodes: [], nextId: 0 }
  const rootId = buildRange(copied, kind, 0, copied.length - 1, state)

  return {
    values: copied,
    kind,
    nodes: state.nodes,
    rootId,
  }
}

type QueryWalkResult = {
  value: number
  visitedIds: string[]
  contributingIds: string[]
}

function queryNode(
  snapshot: SegmentTreeSnapshot,
  nodeId: string | null,
  queryLeft: number,
  queryRight: number,
  result: QueryWalkResult,
): number {
  if (!nodeId) {
    return identityFor(snapshot.kind)
  }

  const node = nodeById(snapshot, nodeId)
  if (!node) {
    return identityFor(snapshot.kind)
  }

  result.visitedIds.push(node.id)

  // No overlap
  if (node.rangeRight < queryLeft || node.rangeLeft > queryRight) {
    return identityFor(snapshot.kind)
  }

  // Complete overlap
  if (node.rangeLeft >= queryLeft && node.rangeRight <= queryRight) {
    result.contributingIds.push(node.id)
    return node.value
  }

  // Partial overlap
  const leftValue = queryNode(
    snapshot,
    node.leftId,
    queryLeft,
    queryRight,
    result,
  )
  const rightValue = queryNode(
    snapshot,
    node.rightId,
    queryLeft,
    queryRight,
    result,
  )
  return mergeValues(snapshot.kind, leftValue, rightValue)
}

/**
 * Inclusive range query on [left, right].
 * Invalid ranges return ok: false without throwing.
 */
export function query(
  snapshot: SegmentTreeSnapshot,
  left: number,
  right: number,
): QueryResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Segment Tree.',
      visitedIds: [],
      contributingIds: [],
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      visitedIds: [],
      contributingIds: [],
    }
  }

  const walk: QueryWalkResult = {
    value: identityFor(snapshot.kind),
    visitedIds: [],
    contributingIds: [],
  }
  walk.value = queryNode(snapshot, snapshot.rootId, left, right, walk)

  return {
    ok: true,
    value: walk.value,
    error: null,
    visitedIds: walk.visitedIds,
    contributingIds: walk.contributingIds,
  }
}

type UpdateWalkResult = {
  nodes: Map<string, SegmentNodeSnapshot>
  updatedIds: string[]
}

function rebuildNodeMap(
  snapshot: SegmentTreeSnapshot,
): Map<string, SegmentNodeSnapshot> {
  return new Map(snapshot.nodes.map((node) => [node.id, { ...node }]))
}

function updateNode(
  snapshot: SegmentTreeSnapshot,
  nodeId: string | null,
  index: number,
  value: number,
  state: UpdateWalkResult,
): string | null {
  if (!nodeId) {
    return null
  }

  const node = state.nodes.get(nodeId)
  if (!node) {
    return null
  }

  if (node.rangeLeft === node.rangeRight) {
    const updated: SegmentNodeSnapshot = {
      ...node,
      value,
    }
    state.nodes.set(nodeId, updated)
    state.updatedIds.push(nodeId)
    return nodeId
  }

  const mid = Math.floor((node.rangeLeft + node.rangeRight) / 2)
  if (index <= mid) {
    updateNode(snapshot, node.leftId, index, value, state)
  } else {
    updateNode(snapshot, node.rightId, index, value, state)
  }

  const left = node.leftId ? state.nodes.get(node.leftId) : null
  const right = node.rightId ? state.nodes.get(node.rightId) : null
  const leftValue = left?.value ?? identityFor(snapshot.kind)
  const rightValue = right?.value ?? identityFor(snapshot.kind)

  const updated: SegmentNodeSnapshot = {
    ...node,
    value: mergeValues(snapshot.kind, leftValue, rightValue),
  }
  state.nodes.set(nodeId, updated)
  state.updatedIds.push(nodeId)
  return nodeId
}

/**
 * Point update at zero-based `index`. Returns a new snapshot; history is not mutated.
 */
export function update(
  snapshot: SegmentTreeSnapshot,
  index: number,
  value: number,
): UpdateResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Cannot update an empty Segment Tree.',
      updatedIds: [],
    }
  }

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= snapshot.values.length
  ) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: `Invalid index ${index} for array length ${snapshot.values.length}.`,
      updatedIds: [],
    }
  }

  if (!Number.isFinite(value)) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Update value must be a finite number.',
      updatedIds: [],
    }
  }

  const nextValues = [...snapshot.values]
  nextValues[index] = value

  const state: UpdateWalkResult = {
    nodes: rebuildNodeMap(snapshot),
    updatedIds: [],
  }

  updateNode(snapshot, snapshot.rootId, index, value, state)

  return {
    ok: true,
    snapshot: {
      values: nextValues,
      kind: snapshot.kind,
      nodes: [...state.nodes.values()],
      rootId: snapshot.rootId,
    },
    error: null,
    updatedIds: state.updatedIds,
  }
}

/**
 * Rebuild with a different aggregate kind while keeping the same values.
 */
export function withKind(
  snapshot: SegmentTreeSnapshot,
  kind: SegmentTreeKind,
): SegmentTreeSnapshot {
  if (snapshot.kind === kind) {
    return cloneSnapshot(snapshot)
  }
  return build(snapshot.values, kind)
}

export function formatTreeSummary(snapshot: SegmentTreeSnapshot): string {
  if (snapshot.values.length === 0) {
    return `empty ${kindLabel(snapshot.kind)} tree`
  }
  const root = nodeById(snapshot, snapshot.rootId)
  return `${kindLabel(snapshot.kind)} n=${snapshot.values.length} root=${root ? formatAggregate(root.value) : '?'}`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores immutable snapshots; methods do not share mutable history.
 */
export class SegmentTree {
  private snapshot: SegmentTreeSnapshot

  constructor(kind: SegmentTreeKind = 'sum') {
    this.snapshot = clear(kind)
  }

  build(values: readonly number[]): SegmentTreeSnapshot {
    this.snapshot = build(values, this.snapshot.kind)
    return this.getTreeSnapshot()
  }

  query(left: number, right: number): QueryResult {
    return query(this.snapshot, left, right)
  }

  update(index: number, value: number): SegmentTreeSnapshot {
    const result = update(this.snapshot, index, value)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getTreeSnapshot()
  }

  getTreeSnapshot(): SegmentTreeSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  getValues(): readonly number[] {
    return [...this.snapshot.values]
  }

  clear(): void {
    this.snapshot = clear(this.snapshot.kind)
  }

  get kind(): SegmentTreeKind {
    return this.snapshot.kind
  }

  setKind(kind: SegmentTreeKind): void {
    this.snapshot = build(this.snapshot.values, kind)
  }
}
