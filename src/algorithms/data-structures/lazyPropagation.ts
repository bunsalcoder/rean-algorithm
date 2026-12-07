/**
 * Lazy Propagation Segment Tree — pure data-structure module.
 *
 * Extends the Segment Tree idea with pending range updates stored on
 * internal nodes. Fully covered intervals update their aggregate immediately
 * and defer child work via a typed lazy tag. Mutating helpers return new
 * immutable snapshots so visualization history stays scrub-safe.
 * Independent of React.
 */

import {
  identityFor,
  kindLabel,
  mergeValues,
  type SegmentTreeKind,
} from './segmentTree'

export type { SegmentTreeKind }

/** Pending update stored on a node. Never uses a numeric sentinel. */
export type LazyTag =
  | { readonly type: 'none' }
  | { readonly type: 'add'; readonly delta: number }
  | { readonly type: 'assign'; readonly value: number }

/** One node in an immutable lazy Segment Tree snapshot. */
export type LazyNodeSnapshot = {
  readonly id: string
  readonly rangeLeft: number
  readonly rangeRight: number
  readonly value: number
  readonly lazy: LazyTag
  readonly leftId: string | null
  readonly rightId: string | null
}

/** Immutable lazy Segment Tree snapshot. */
export type LazyTreeSnapshot = {
  readonly values: readonly number[]
  readonly kind: SegmentTreeKind
  readonly nodes: readonly LazyNodeSnapshot[]
  readonly rootId: string | null
}

export type LazyQueryResult = {
  readonly ok: boolean
  readonly value: number | null
  readonly error: string | null
  readonly visitedIds: readonly string[]
  readonly contributingIds: readonly string[]
  readonly pushedIds: readonly string[]
  readonly snapshot: LazyTreeSnapshot
}

export type LazyUpdateResult = {
  readonly ok: boolean
  readonly snapshot: LazyTreeSnapshot
  readonly error: string | null
  readonly visitedIds: readonly string[]
  readonly updatedIds: readonly string[]
  readonly pushedIds: readonly string[]
}

export const LAZY_NONE: LazyTag = { type: 'none' }

export const LAZY_PROP_DEFAULT_ARRAY = [1, 2, 3, 4, 5, 6, 7, 8] as const

export const LAZY_PROP_DEFAULT_LEFT = 2

export const LAZY_PROP_DEFAULT_RIGHT = 5

export const LAZY_PROP_WITH_NEGATIVES = [-3, 5, -1, 8, 0, -4, 2, -7] as const

export const LAZY_PROP_SINGLE = [42] as const

export const LAZY_PROP_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson [1..8]',
    values: LAZY_PROP_DEFAULT_ARRAY,
  },
  {
    id: 'negatives',
    label: 'Negatives',
    values: LAZY_PROP_WITH_NEGATIVES,
  },
  {
    id: 'single',
    label: 'Single [42]',
    values: LAZY_PROP_SINGLE,
  },
  {
    id: 'empty',
    label: 'Empty array',
    values: [] as const,
  },
] as const

export function isLazyNone(tag: LazyTag): boolean {
  return tag.type === 'none'
}

export function formatLazyTag(tag: LazyTag): string {
  switch (tag.type) {
    case 'none':
      return '—'
    case 'add':
      return `+${tag.delta}`
    case 'assign':
      return `=${tag.value}`
    default: {
      const _exhaustive: never = tag
      return _exhaustive
    }
  }
}

export function segmentLength(node: {
  rangeLeft: number
  rangeRight: number
}): number {
  return node.rangeRight - node.rangeLeft + 1
}

/**
 * Compose a new update onto an existing lazy tag.
 * Assignment replaces prior pending work; additions accumulate.
 */
export function composeLazy(existing: LazyTag, incoming: LazyTag): LazyTag {
  if (incoming.type === 'none') {
    return existing
  }

  if (incoming.type === 'assign') {
    return { type: 'assign', value: incoming.value }
  }

  // incoming is add
  switch (existing.type) {
    case 'none':
      return { type: 'add', delta: incoming.delta }
    case 'add':
      return { type: 'add', delta: existing.delta + incoming.delta }
    case 'assign':
      return { type: 'assign', value: existing.value + incoming.delta }
    default: {
      const _exhaustive: never = existing
      return _exhaustive
    }
  }
}

/** Apply a lazy tag to a node's aggregate value. */
export function applyTagToValue(
  kind: SegmentTreeKind,
  value: number,
  tag: LazyTag,
  length: number,
): number {
  switch (tag.type) {
    case 'none':
      return value
    case 'add':
      switch (kind) {
        case 'sum':
          return value + tag.delta * length
        case 'min':
        case 'max':
          return value + tag.delta
        default: {
          const _exhaustive: never = kind
          return _exhaustive
        }
      }
    case 'assign':
      switch (kind) {
        case 'sum':
          return tag.value * length
        case 'min':
        case 'max':
          return tag.value
        default: {
          const _exhaustive: never = kind
          return _exhaustive
        }
      }
    default: {
      const _exhaustive: never = tag
      return _exhaustive
    }
  }
}

export { identityFor, kindLabel, mergeValues }

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(snapshot: LazyTreeSnapshot): LazyTreeSnapshot {
  return {
    values: [...snapshot.values],
    kind: snapshot.kind,
    nodes: snapshot.nodes.map((node) => ({
      ...node,
      lazy: { ...node.lazy } as LazyTag,
    })),
    rootId: snapshot.rootId,
  }
}

export function clear(kind: SegmentTreeKind = 'sum'): LazyTreeSnapshot {
  return {
    values: [],
    kind,
    nodes: [],
    rootId: null,
  }
}

export function getTreeSnapshot(
  snapshot: LazyTreeSnapshot,
): LazyTreeSnapshot {
  return cloneSnapshot(snapshot)
}

export function isEmpty(snapshot: LazyTreeSnapshot): boolean {
  return snapshot.values.length === 0
}

export function size(snapshot: LazyTreeSnapshot): number {
  return snapshot.values.length
}

export function nodeById(
  snapshot: LazyTreeSnapshot,
  id: string | null,
): LazyNodeSnapshot | null {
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

/** Brute-force reference model for tests. */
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

export function naiveRangeAdd(
  values: readonly number[],
  left: number,
  right: number,
  delta: number,
): number[] {
  const next = [...values]
  for (let i = left; i <= right; i += 1) {
    next[i] = next[i]! + delta
  }
  return next
}

export function naiveRangeAssign(
  values: readonly number[],
  left: number,
  right: number,
  value: number,
): number[] {
  const next = [...values]
  for (let i = left; i <= right; i += 1) {
    next[i] = value
  }
  return next
}

type BuildState = {
  nodes: LazyNodeSnapshot[]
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
      lazy: LAZY_NONE,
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
    lazy: LAZY_NONE,
    leftId,
    rightId,
  })
  return id
}

/**
 * Build a lazy Segment Tree over `values`.
 * Empty input yields an empty snapshot. Indices are zero-based.
 */
export function build(
  values: readonly number[],
  kind: SegmentTreeKind = 'sum',
): LazyTreeSnapshot {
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

function rebuildNodeMap(
  snapshot: LazyTreeSnapshot,
): Map<string, LazyNodeSnapshot> {
  return new Map(
    snapshot.nodes.map((node) => [
      node.id,
      { ...node, lazy: { ...node.lazy } as LazyTag },
    ]),
  )
}

function snapshotFromMap(
  snapshot: LazyTreeSnapshot,
  nodes: Map<string, LazyNodeSnapshot>,
  values?: readonly number[],
): LazyTreeSnapshot {
  return {
    values: values ? [...values] : [...snapshot.values],
    kind: snapshot.kind,
    nodes: [...nodes.values()],
    rootId: snapshot.rootId,
  }
}

/** Apply an update to a node aggregate + compose into its lazy tag. */
export function applyToNode(
  kind: SegmentTreeKind,
  node: LazyNodeSnapshot,
  tag: LazyTag,
): LazyNodeSnapshot {
  if (tag.type === 'none') {
    return node
  }

  const length = segmentLength(node)
  return {
    ...node,
    value: applyTagToValue(kind, node.value, tag, length),
    lazy: composeLazy(node.lazy, tag),
  }
}

/**
 * Push pending lazy information from a node to its children.
 * Clears the node's own lazy tag after propagating.
 */
export function pushNode(
  kind: SegmentTreeKind,
  nodes: Map<string, LazyNodeSnapshot>,
  nodeId: string,
): string[] {
  const node = nodes.get(nodeId)
  if (!node || node.lazy.type === 'none') {
    return []
  }

  const pushed: string[] = []
  const tag = node.lazy

  if (node.leftId) {
    const left = nodes.get(node.leftId)
    if (left) {
      nodes.set(node.leftId, applyToNode(kind, left, tag))
      pushed.push(node.leftId)
    }
  }
  if (node.rightId) {
    const right = nodes.get(node.rightId)
    if (right) {
      nodes.set(node.rightId, applyToNode(kind, right, tag))
      pushed.push(node.rightId)
    }
  }

  nodes.set(nodeId, { ...node, lazy: LAZY_NONE })
  return pushed
}

/** Recalculate parent aggregate from children (after recursive work). */
export function pullNode(
  kind: SegmentTreeKind,
  nodes: Map<string, LazyNodeSnapshot>,
  nodeId: string,
): void {
  const node = nodes.get(nodeId)
  if (!node || (!node.leftId && !node.rightId)) {
    return
  }

  const left = node.leftId ? nodes.get(node.leftId) : null
  const right = node.rightId ? nodes.get(node.rightId) : null
  const leftValue = left?.value ?? identityFor(kind)
  const rightValue = right?.value ?? identityFor(kind)

  nodes.set(nodeId, {
    ...node,
    value: mergeValues(kind, leftValue, rightValue),
  })
}

type WalkTrace = {
  visitedIds: string[]
  updatedIds: string[]
  pushedIds: string[]
  contributingIds: string[]
}

function rangeUpdateNode(
  kind: SegmentTreeKind,
  nodes: Map<string, LazyNodeSnapshot>,
  nodeId: string | null,
  left: number,
  right: number,
  tag: LazyTag,
  trace: WalkTrace,
): void {
  if (!nodeId) {
    return
  }

  const node = nodes.get(nodeId)
  if (!node) {
    return
  }

  trace.visitedIds.push(nodeId)

  // No overlap
  if (node.rangeRight < left || node.rangeLeft > right) {
    return
  }

  // Complete overlap — apply and stop (lazy for children)
  if (node.rangeLeft >= left && node.rangeRight <= right) {
    nodes.set(nodeId, applyToNode(kind, node, tag))
    trace.updatedIds.push(nodeId)
    return
  }

  // Partial overlap — push pending work, then recurse
  const pushed = pushNode(kind, nodes, nodeId)
  for (const id of pushed) {
    if (!trace.pushedIds.includes(id)) {
      trace.pushedIds.push(id)
    }
  }

  const current = nodes.get(nodeId)!
  rangeUpdateNode(kind, nodes, current.leftId, left, right, tag, trace)
  rangeUpdateNode(kind, nodes, current.rightId, left, right, tag, trace)
  pullNode(kind, nodes, nodeId)
  if (!trace.updatedIds.includes(nodeId)) {
    trace.updatedIds.push(nodeId)
  }
}

function materializeLeaves(
  kind: SegmentTreeKind,
  nodes: Map<string, LazyNodeSnapshot>,
  nodeId: string | null,
  values: number[],
): void {
  if (!nodeId) {
    return
  }
  pushNode(kind, nodes, nodeId)
  const node = nodes.get(nodeId)
  if (!node) {
    return
  }

  if (!node.leftId && !node.rightId) {
    values[node.rangeLeft] = node.value
    return
  }

  materializeLeaves(kind, nodes, node.leftId, values)
  materializeLeaves(kind, nodes, node.rightId, values)
  pullNode(kind, nodes, nodeId)
}

/**
 * Return the logical array by pushing all pending lazy tags to leaves
 * on a cloned snapshot (does not mutate the caller's tree).
 */
export function getValues(snapshot: LazyTreeSnapshot): readonly number[] {
  if (snapshot.values.length === 0) {
    return []
  }
  const nodes = rebuildNodeMap(snapshot)
  const values = [...snapshot.values]
  materializeLeaves(snapshot.kind, nodes, snapshot.rootId, values)
  return values
}

/**
 * Push every pending tag to leaves and return a fully flushed snapshot.
 * Useful for inspection and visualization of a fully expanded tree.
 */
export function flushAll(snapshot: LazyTreeSnapshot): LazyTreeSnapshot {
  if (snapshot.values.length === 0) {
    return cloneSnapshot(snapshot)
  }
  const nodes = rebuildNodeMap(snapshot)
  const values = [...snapshot.values]
  materializeLeaves(snapshot.kind, nodes, snapshot.rootId, values)
  return snapshotFromMap(snapshot, nodes, values)
}

function validateUpdateArgs(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
  amount: number,
  label: string,
): string | null {
  if (snapshot.values.length === 0) {
    return 'Cannot update an empty Segment Tree.'
  }
  if (!isValidRange(snapshot.values, left, right)) {
    return `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`
  }
  if (!Number.isFinite(amount)) {
    return `${label} must be a finite number.`
  }
  return null
}

function applyRangeUpdate(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
  tag: LazyTag,
): LazyUpdateResult {
  const label =
    tag.type === 'add'
      ? 'Delta'
      : tag.type === 'assign'
        ? 'Assignment value'
        : 'Update'
  const amount =
    tag.type === 'add' ? tag.delta : tag.type === 'assign' ? tag.value : 0
  const error = validateUpdateArgs(snapshot, left, right, amount, label)
  if (error) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error,
      visitedIds: [],
      updatedIds: [],
      pushedIds: [],
    }
  }

  const nodes = rebuildNodeMap(snapshot)
  const trace: WalkTrace = {
    visitedIds: [],
    updatedIds: [],
    pushedIds: [],
    contributingIds: [],
  }

  rangeUpdateNode(
    snapshot.kind,
    nodes,
    snapshot.rootId,
    left,
    right,
    tag,
    trace,
  )

  // Keep logical values in sync for getValues convenience without full flush.
  const nextValues =
    tag.type === 'add'
      ? naiveRangeAdd(snapshot.values, left, right, tag.delta)
      : tag.type === 'assign'
        ? naiveRangeAssign(snapshot.values, left, right, tag.value)
        : [...snapshot.values]

  return {
    ok: true,
    snapshot: snapshotFromMap(snapshot, nodes, nextValues),
    error: null,
    visitedIds: trace.visitedIds,
    updatedIds: trace.updatedIds,
    pushedIds: trace.pushedIds,
  }
}

/**
 * Add `delta` to every index in inclusive [left, right].
 * Fully covered nodes update in O(1) and store a pending addition.
 */
export function rangeAdd(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
  delta: number,
): LazyUpdateResult {
  return applyRangeUpdate(snapshot, left, right, {
    type: 'add',
    delta,
  })
}

/**
 * Assign `value` to every index in inclusive [left, right].
 * Replaces any previous pending lazy work on fully covered nodes.
 */
export function rangeAssign(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
  value: number,
): LazyUpdateResult {
  return applyRangeUpdate(snapshot, left, right, {
    type: 'assign',
    value,
  })
}

function queryNode(
  kind: SegmentTreeKind,
  nodes: Map<string, LazyNodeSnapshot>,
  nodeId: string | null,
  queryLeft: number,
  queryRight: number,
  trace: WalkTrace,
): number {
  if (!nodeId) {
    return identityFor(kind)
  }

  const node = nodes.get(nodeId)
  if (!node) {
    return identityFor(kind)
  }

  trace.visitedIds.push(nodeId)

  if (node.rangeRight < queryLeft || node.rangeLeft > queryRight) {
    return identityFor(kind)
  }

  if (node.rangeLeft >= queryLeft && node.rangeRight <= queryRight) {
    trace.contributingIds.push(nodeId)
    return node.value
  }

  const pushed = pushNode(kind, nodes, nodeId)
  for (const id of pushed) {
    if (!trace.pushedIds.includes(id)) {
      trace.pushedIds.push(id)
    }
  }

  const current = nodes.get(nodeId)!
  const leftValue = queryNode(
    kind,
    nodes,
    current.leftId,
    queryLeft,
    queryRight,
    trace,
  )
  const rightValue = queryNode(
    kind,
    nodes,
    current.rightId,
    queryLeft,
    queryRight,
    trace,
  )
  pullNode(kind, nodes, nodeId)
  return mergeValues(kind, leftValue, rightValue)
}

/**
 * Inclusive range aggregate query. Pushes pending updates before
 * descending into partially overlapping children.
 */
export function rangeQuery(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
): LazyQueryResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      value: null,
      error: 'Cannot query an empty Segment Tree.',
      visitedIds: [],
      contributingIds: [],
      pushedIds: [],
      snapshot: cloneSnapshot(snapshot),
    }
  }

  if (!isValidRange(snapshot.values, left, right)) {
    return {
      ok: false,
      value: null,
      error: `Invalid range [${left}, ${right}] for array length ${snapshot.values.length}.`,
      visitedIds: [],
      contributingIds: [],
      pushedIds: [],
      snapshot: cloneSnapshot(snapshot),
    }
  }

  const nodes = rebuildNodeMap(snapshot)
  const trace: WalkTrace = {
    visitedIds: [],
    updatedIds: [],
    pushedIds: [],
    contributingIds: [],
  }
  const value = queryNode(
    snapshot.kind,
    nodes,
    snapshot.rootId,
    left,
    right,
    trace,
  )

  return {
    ok: true,
    value,
    error: null,
    visitedIds: trace.visitedIds,
    contributingIds: trace.contributingIds,
    pushedIds: trace.pushedIds,
    snapshot: snapshotFromMap(snapshot, nodes),
  }
}

export function rangeSum(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
): LazyQueryResult {
  if (snapshot.kind !== 'sum') {
    const asSum = build(getValues(snapshot), 'sum')
    return rangeQuery(asSum, left, right)
  }
  return rangeQuery(snapshot, left, right)
}

export function rangeMin(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
): LazyQueryResult {
  if (snapshot.kind !== 'min') {
    const asMin = build(getValues(snapshot), 'min')
    return rangeQuery(asMin, left, right)
  }
  return rangeQuery(snapshot, left, right)
}

export function rangeMax(
  snapshot: LazyTreeSnapshot,
  left: number,
  right: number,
): LazyQueryResult {
  if (snapshot.kind !== 'max') {
    const asMax = build(getValues(snapshot), 'max')
    return rangeQuery(asMax, left, right)
  }
  return rangeQuery(snapshot, left, right)
}

/**
 * Explicitly push pending lazy tags one level from the given node
 * (or root when id is omitted). Returns a new snapshot.
 */
export function pushPending(
  snapshot: LazyTreeSnapshot,
  nodeId?: string | null,
): LazyUpdateResult {
  if (snapshot.values.length === 0) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'Cannot push on an empty Segment Tree.',
      visitedIds: [],
      updatedIds: [],
      pushedIds: [],
    }
  }

  const targetId = nodeId ?? snapshot.rootId
  if (!targetId) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: 'No node to push.',
      visitedIds: [],
      updatedIds: [],
      pushedIds: [],
    }
  }

  const nodes = rebuildNodeMap(snapshot)
  const node = nodes.get(targetId)
  if (!node) {
    return {
      ok: false,
      snapshot: cloneSnapshot(snapshot),
      error: `Unknown node ${targetId}.`,
      visitedIds: [],
      updatedIds: [],
      pushedIds: [],
    }
  }

  if (node.lazy.type === 'none') {
    return {
      ok: true,
      snapshot: cloneSnapshot(snapshot),
      error: null,
      visitedIds: [targetId],
      updatedIds: [],
      pushedIds: [],
    }
  }

  const pushed = pushNode(snapshot.kind, nodes, targetId)
  return {
    ok: true,
    snapshot: snapshotFromMap(snapshot, nodes),
    error: null,
    visitedIds: [targetId],
    updatedIds: [targetId, ...pushed],
    pushedIds: pushed,
  }
}

export function withKind(
  snapshot: LazyTreeSnapshot,
  kind: SegmentTreeKind,
): LazyTreeSnapshot {
  if (snapshot.kind === kind) {
    return cloneSnapshot(snapshot)
  }
  return build(getValues(snapshot), kind)
}

export function formatTreeSummary(snapshot: LazyTreeSnapshot): string {
  if (snapshot.values.length === 0) {
    return `empty lazy ${kindLabel(snapshot.kind)} tree`
  }
  const root = nodeById(snapshot, snapshot.rootId)
  const pending = snapshot.nodes.filter((node) => node.lazy.type !== 'none')
    .length
  return `lazy ${kindLabel(snapshot.kind)} n=${snapshot.values.length} root=${root ? root.value : '?'} pending=${pending}`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores immutable snapshots; methods do not share mutable history.
 */
export class LazySegmentTree {
  private snapshot: LazyTreeSnapshot

  constructor(kind: SegmentTreeKind = 'sum') {
    this.snapshot = clear(kind)
  }

  build(values: readonly number[]): LazyTreeSnapshot {
    this.snapshot = build(values, this.snapshot.kind)
    return this.getTreeSnapshot()
  }

  rangeAdd(left: number, right: number, delta: number): LazyTreeSnapshot {
    const result = rangeAdd(this.snapshot, left, right, delta)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getTreeSnapshot()
  }

  rangeAssign(left: number, right: number, value: number): LazyTreeSnapshot {
    const result = rangeAssign(this.snapshot, left, right, value)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return this.getTreeSnapshot()
  }

  rangeSum(left: number, right: number): LazyQueryResult {
    const result = rangeSum(this.snapshot, left, right)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return result
  }

  rangeMin(left: number, right: number): LazyQueryResult {
    const result = rangeMin(this.snapshot, left, right)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return result
  }

  rangeMax(left: number, right: number): LazyQueryResult {
    const result = rangeMax(this.snapshot, left, right)
    if (result.ok) {
      this.snapshot = result.snapshot
    }
    return result
  }

  getValues(): readonly number[] {
    return getValues(this.snapshot)
  }

  getTreeSnapshot(): LazyTreeSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  clear(): void {
    this.snapshot = clear(this.snapshot.kind)
  }

  get kind(): SegmentTreeKind {
    return this.snapshot.kind
  }

  setKind(kind: SegmentTreeKind): void {
    this.snapshot = build(getValues(this.snapshot), kind)
  }
}
