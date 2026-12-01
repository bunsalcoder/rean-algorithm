/**
 * Shared types, samples, and step helpers for cycle detection.
 *
 * Directed and undirected graphs need different rules:
 * - Directed: a back edge into the active recursion stack is a cycle.
 * - Undirected: a visited neighbor that is not the DFS/BFS parent is a cycle.
 * - Union-Find cycle detection is for undirected graphs only.
 *
 * Neighbors are always processed in sorted neighbor-id order (Graph module).
 * Independent of React. The original graph is never mutated.
 */

import type { GraphSeed, VertexId } from '../data-structures/graph'
import type { VisualizationStep } from '../../components/visualizations/types'
import {
  formatVertexList,
  serializeEdges,
  serializeStringList,
  type TraversalEdge,
} from './traversalShared'

/** Normalized 0..1 positions for the lesson playground. */
export type CycleLayout = Readonly<
  Record<string, { readonly x: number; readonly y: number }>
>

export type CycleDetectionAlgorithm =
  | 'directed-dfs'
  | 'undirected-dfs'
  | 'undirected-bfs'
  | 'union-find'

export type CycleDetectionStatus =
  | 'cycle'
  | 'acyclic'
  | 'wrong-mode'
  | 'empty'

export type VertexVisitState = 'unvisited' | 'visiting' | 'visited'

export type CycleDetectionResult = {
  readonly hasCycle: boolean
  readonly cycle: readonly VertexId[]
  readonly status: CycleDetectionStatus
  readonly message: string
  readonly algorithm: CycleDetectionAlgorithm
}

export type CycleDetectionPhase =
  | 'initialize'
  | 'enter'
  | 'explore'
  | 'skip-parent'
  | 'skip-finished'
  | 'mark-visited'
  | 'back-edge'
  | 'self-loop'
  | 'enqueue'
  | 'dequeue'
  | 'next-component'
  | 'find'
  | 'union'
  | 'path-compress'
  | 'same-set'
  | 'cycle'
  | 'acyclic'
  | 'wrong-mode'
  | 'complete'

export function cycleFoundMessage(cycle: readonly VertexId[]): string {
  if (cycle.length === 0) {
    return 'Cycle detected.'
  }
  return `Cycle detected: ${formatVertexList(cycle)}.`
}

export function acyclicMessage(algorithm: CycleDetectionAlgorithm): string {
  if (algorithm === 'union-find') {
    return 'No cycle. Every edge united two previously separate sets.'
  }
  return 'No cycle. Every component was explored without a cycle-forming edge.'
}

export function wrongModeMessage(algorithm: CycleDetectionAlgorithm): string {
  if (algorithm === 'directed-dfs') {
    return 'Directed DFS cycle detection needs a directed graph. Switch the graph to directed mode, or choose an undirected algorithm.'
  }
  return 'This undirected cycle-detection algorithm needs an undirected graph. Switch the graph to undirected mode, or choose Directed DFS.'
}

export function serializeParents(
  parents: ReadonlyMap<VertexId, VertexId | null> | Readonly<Record<string, string | null>>,
): string {
  const record: Record<string, string | null> = {}
  if (parents instanceof Map) {
    for (const [key, value] of parents) {
      record[key] = value
    }
  } else {
    Object.assign(record, parents)
  }
  return JSON.stringify(record)
}

export function parseParents(
  raw: string | null | undefined,
): Record<string, string | null> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const record: Record<string, string | null> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (value === null || typeof value === 'string') {
        record[key] = value
      }
    }
    return record
  } catch {
    return {}
  }
}

export function serializeStateMap(
  states: ReadonlyMap<VertexId, VertexVisitState>,
): string {
  const record: Record<string, VertexVisitState> = {}
  for (const [key, value] of states) {
    record[key] = value
  }
  return JSON.stringify(record)
}

export function parseStateMap(
  raw: string | null | undefined,
): Record<string, VertexVisitState> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const record: Record<string, VertexVisitState> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (
        value === 'unvisited' ||
        value === 'visiting' ||
        value === 'visited'
      ) {
        record[key] = value
      }
    }
    return record
  } catch {
    return {}
  }
}

export function serializeRankMap(
  ranks: ReadonlyMap<VertexId, number> | Readonly<Record<string, number>>,
): string {
  const record: Record<string, number> = {}
  if (ranks instanceof Map) {
    for (const [key, value] of ranks) {
      record[key] = value
    }
  } else {
    Object.assign(record, ranks)
  }
  return JSON.stringify(record)
}

export function parseRankMap(
  raw: string | null | undefined,
): Record<string, number> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const record: Record<string, number> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        record[key] = value
      }
    }
    return record
  } catch {
    return {}
  }
}

export function serializeActiveEdge(edge: TraversalEdge | null): string {
  return edge ? JSON.stringify(edge) : ''
}

export function parseActiveEdge(
  raw: string | null | undefined,
): TraversalEdge | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const record = parsed as Record<string, unknown>
    if (typeof record.from === 'string' && typeof record.to === 'string') {
      return { from: record.from, to: record.to }
    }
    return null
  } catch {
    return null
  }
}

/**
 * Reconstruct a directed cycle from the recursion path and a back edge
 * `from → to`, where `to` is still on the path.
 */
export function reconstructDirectedCycle(
  path: readonly VertexId[],
  from: VertexId,
  to: VertexId,
): VertexId[] {
  if (from === to) {
    return [from, to]
  }
  const start = path.indexOf(to)
  if (start < 0) {
    return [from, to, from]
  }
  // `from` is already the last vertex on the active path.
  return [...path.slice(start), to]
}

/**
 * Reconstruct an undirected cycle by walking parents from `from` up to `to`,
 * then closing with the cycle-forming edge `from — to`.
 */
export function reconstructUndirectedCycle(
  parents: ReadonlyMap<VertexId, VertexId | null>,
  from: VertexId,
  to: VertexId,
): VertexId[] {
  if (from === to) {
    return [from, to]
  }
  const upward: VertexId[] = [from]
  let cursor: VertexId | null = from
  const guard = new Set<VertexId>([from])
  while (cursor !== null && cursor !== to) {
    cursor = parents.get(cursor) ?? null
    if (cursor === null) break
    if (guard.has(cursor)) break
    guard.add(cursor)
    upward.push(cursor)
  }
  if (cursor !== to) {
    return [from, to, from]
  }
  // upward is from → … → to; close with the back edge to `from`.
  return [...upward, from]
}

type CycleStepFields = {
  id: string
  title: string
  explanation: string
  detail?: string
  algorithm: CycleDetectionAlgorithm
  phase: CycleDetectionPhase
  status: 'running' | CycleDetectionStatus
  currentVertex?: VertexId | null
  parentVertex?: VertexId | null
  graphSnapshot: string
  states: ReadonlyMap<VertexId, VertexVisitState> | Record<string, VertexVisitState>
  parents: ReadonlyMap<VertexId, VertexId | null> | Record<string, string | null>
  ranks?: ReadonlyMap<VertexId, number> | Record<string, number>
  recursionStack: readonly VertexId[]
  queue: readonly VertexId[]
  visited: readonly VertexId[]
  cycle: readonly VertexId[]
  activeEdge: TraversalEdge | null
  examinedEdges: readonly TraversalEdge[]
  message: string
  hasCycle: boolean
  componentsCount?: number
  complete: boolean
}

export function pushCycleStep(
  steps: VisualizationStep[],
  fields: CycleStepFields,
): void {
  const statesRecord =
    fields.states instanceof Map
      ? Object.fromEntries(fields.states)
      : fields.states
  const parentsRecord =
    fields.parents instanceof Map
      ? Object.fromEntries(fields.parents)
      : fields.parents
  const ranksSource = fields.ranks ?? {}
  const ranksRecord =
    ranksSource instanceof Map
      ? Object.fromEntries(ranksSource)
      : ranksSource

  steps.push({
    id: fields.id,
    title: fields.title,
    explanation: fields.explanation,
    detail: fields.detail,
    array: [],
    meta: {
      algorithm: fields.algorithm,
      phase: fields.phase,
      status: fields.status,
      currentVertex: fields.currentVertex ?? null,
      parentVertex: fields.parentVertex ?? null,
      graphSnapshot: fields.graphSnapshot,
      states: JSON.stringify(statesRecord),
      parents: serializeParents(parentsRecord),
      ranks: serializeRankMap(ranksRecord),
      recursionStack: serializeStringList(fields.recursionStack),
      queue: serializeStringList(fields.queue),
      visited: serializeStringList(fields.visited),
      cycle: serializeStringList(fields.cycle),
      activeEdge: serializeActiveEdge(fields.activeEdge),
      examinedEdges: serializeEdges(fields.examinedEdges),
      message: fields.message,
      hasCycle: fields.hasCycle,
      componentsCount: fields.componentsCount ?? null,
      complete: fields.complete,
    },
  })
}

/** Directed graph with a clear cycle A → B → C → A plus an extra vertex. */
export const CYCLE_DIRECTED_CYCLE: GraphSeed = {
  directed: true,
  weighted: false,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'C', to: 'A' },
    { from: 'D', to: 'A' },
  ],
}

/** Directed DAG — no cycle. */
export const CYCLE_DIRECTED_ACYCLIC: GraphSeed = {
  directed: true,
  weighted: false,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B' },
    { from: 'A', to: 'C' },
    { from: 'B', to: 'D' },
    { from: 'C', to: 'D' },
  ],
}

/** Undirected tree — no cycle. */
export const CYCLE_UNDIRECTED_TREE: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B' },
    { from: 'A', to: 'C' },
    { from: 'C', to: 'D' },
  ],
}

/** Undirected triangle cycle. */
export const CYCLE_UNDIRECTED_TRIANGLE: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A', 'B', 'C'],
  edges: [
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'C', to: 'A' },
  ],
}

/** Two components: a triangle and a separate edge. */
export const CYCLE_UNDIRECTED_DISCONNECTED: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A', 'B', 'C', 'D', 'E'],
  edges: [
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'C', to: 'A' },
    { from: 'D', to: 'E' },
  ],
}

/** Undirected self-loop. */
export const CYCLE_UNDIRECTED_SELF_LOOP: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A', 'B'],
  edges: [
    { from: 'A', to: 'A' },
    { from: 'A', to: 'B' },
  ],
}

/** Directed self-loop. */
export const CYCLE_DIRECTED_SELF_LOOP: GraphSeed = {
  directed: true,
  weighted: false,
  vertices: ['Task', 'Loop'],
  edges: [{ from: 'Loop', to: 'Loop' }],
}

/** Isolated vertices only. */
export const CYCLE_ISOLATED: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A', 'B', 'C'],
  edges: [],
}

export const CYCLE_EMPTY: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: [],
  edges: [],
}

/** Single vertex, no edges. */
export const CYCLE_SINGLE: GraphSeed = {
  directed: false,
  weighted: false,
  vertices: ['A'],
  edges: [],
}

export type CyclePreset = {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly seed: GraphSeed
  readonly layout: CycleLayout
  readonly suggestedAlgorithm: CycleDetectionAlgorithm
}

export const CYCLE_PRESETS: readonly CyclePreset[] = [
  {
    id: 'directed-cycle',
    label: 'Directed cycle',
    description:
      'D → A feeds into A → B → C → A. Directed DFS finds the back edge C → A.',
    seed: CYCLE_DIRECTED_CYCLE,
    suggestedAlgorithm: 'directed-dfs',
    layout: {
      D: { x: 0.12, y: 0.5 },
      A: { x: 0.4, y: 0.22 },
      B: { x: 0.78, y: 0.4 },
      C: { x: 0.48, y: 0.78 },
    },
  },
  {
    id: 'directed-dag',
    label: 'Directed DAG',
    description:
      'A → B, A → C, B → D, C → D. No directed cycle — every arrow points forward.',
    seed: CYCLE_DIRECTED_ACYCLIC,
    suggestedAlgorithm: 'directed-dfs',
    layout: {
      A: { x: 0.16, y: 0.5 },
      B: { x: 0.48, y: 0.22 },
      C: { x: 0.48, y: 0.78 },
      D: { x: 0.82, y: 0.5 },
    },
  },
  {
    id: 'directed-self-loop',
    label: 'Directed self-loop',
    description: 'Loop → Loop is a cycle of length 1. Task is untouched.',
    seed: CYCLE_DIRECTED_SELF_LOOP,
    suggestedAlgorithm: 'directed-dfs',
    layout: {
      Task: { x: 0.28, y: 0.5 },
      Loop: { x: 0.72, y: 0.5 },
    },
  },
  {
    id: 'undirected-tree',
    label: 'Undirected tree',
    description:
      'A — B, A — C — D is a tree. Parent tracking avoids treating the walk back as a cycle.',
    seed: CYCLE_UNDIRECTED_TREE,
    suggestedAlgorithm: 'undirected-dfs',
    layout: {
      A: { x: 0.5, y: 0.18 },
      B: { x: 0.22, y: 0.55 },
      C: { x: 0.78, y: 0.55 },
      D: { x: 0.78, y: 0.86 },
    },
  },
  {
    id: 'undirected-triangle',
    label: 'Triangle cycle',
    description: 'A — B — C — A is the classic undirected cycle.',
    seed: CYCLE_UNDIRECTED_TRIANGLE,
    suggestedAlgorithm: 'undirected-dfs',
    layout: {
      A: { x: 0.5, y: 0.18 },
      B: { x: 0.2, y: 0.78 },
      C: { x: 0.8, y: 0.78 },
    },
  },
  {
    id: 'undirected-disconnected',
    label: 'Disconnected',
    description:
      'Triangle A–B–C plus a separate edge D–E. Detection must scan every component.',
    seed: CYCLE_UNDIRECTED_DISCONNECTED,
    suggestedAlgorithm: 'undirected-bfs',
    layout: {
      A: { x: 0.22, y: 0.22 },
      B: { x: 0.08, y: 0.7 },
      C: { x: 0.36, y: 0.7 },
      D: { x: 0.68, y: 0.4 },
      E: { x: 0.9, y: 0.4 },
    },
  },
  {
    id: 'undirected-self-loop',
    label: 'Undirected self-loop',
    description: 'A — A is a cycle. B is a neighbor of A.',
    seed: CYCLE_UNDIRECTED_SELF_LOOP,
    suggestedAlgorithm: 'union-find',
    layout: {
      A: { x: 0.35, y: 0.5 },
      B: { x: 0.72, y: 0.5 },
    },
  },
  {
    id: 'isolated',
    label: 'Isolated vertices',
    description: 'Three vertices and no edges. Acyclic.',
    seed: CYCLE_ISOLATED,
    suggestedAlgorithm: 'union-find',
    layout: {
      A: { x: 0.2, y: 0.5 },
      B: { x: 0.5, y: 0.5 },
      C: { x: 0.8, y: 0.5 },
    },
  },
  {
    id: 'single',
    label: 'Single vertex',
    description: 'One vertex and no edges. Acyclic.',
    seed: CYCLE_SINGLE,
    suggestedAlgorithm: 'undirected-dfs',
    layout: {
      A: { x: 0.5, y: 0.5 },
    },
  },
  {
    id: 'empty',
    label: 'Empty graph',
    description: 'No vertices. Treated as acyclic.',
    seed: CYCLE_EMPTY,
    suggestedAlgorithm: 'union-find',
    layout: {},
  },
]
