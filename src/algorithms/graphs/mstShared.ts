/**
 * Shared types, samples, and step helpers for Minimum Spanning Tree algorithms.
 *
 * Kruskal sorts edges globally and uses Union-Find to reject cycle-forming edges.
 * Prim grows one tree from a start vertex using a min priority queue of candidate
 * edges, then resumes on remaining components to produce a forest.
 *
 * Both require undirected weighted graphs. Directed input is rejected with a
 * clear status. Disconnected graphs yield a minimum spanning forest.
 * Independent of React. The original graph is never mutated.
 */

import type {
  GraphEdge,
  GraphSeed,
  GraphSnapshot,
  VertexId,
} from '../data-structures/graph'
import type { VisualizationStep } from '../../components/visualizations/types'
import {
  serializeActiveEdge,
  serializeParents,
  serializeRankMap,
} from './cycleDetectionShared'
import {
  serializeEdges,
  serializeGraphSnapshot,
  serializeStringList,
  type TraversalEdge,
} from './traversalShared'

export type MstAlgorithm = 'kruskal' | 'prim'

export type MstStatus =
  | 'tree'
  | 'forest'
  | 'empty'
  | 'wrong-mode'
  | 'invalid-start'

export type MstPhase =
  | 'initialize'
  | 'sort'
  | 'consider'
  | 'accept'
  | 'reject'
  | 'union'
  | 'seed'
  | 'select'
  | 'enqueue'
  | 'stale'
  | 'skip-visited'
  | 'next-component'
  | 'complete'
  | 'wrong-mode'
  | 'invalid'

/** Normalized 0..1 positions for the lesson playground. */
export type MstLayout = Readonly<
  Record<string, { readonly x: number; readonly y: number }>
>

export type MstResult = {
  readonly ok: boolean
  readonly reason?: string
  readonly algorithm: MstAlgorithm
  readonly status: MstStatus
  readonly message: string
  readonly edges: readonly GraphEdge[]
  readonly rejectedEdges: readonly GraphEdge[]
  readonly totalWeight: number
  readonly isSpanningTree: boolean
  readonly componentsCount: number
  readonly vertexCount: number
  readonly startVertex: VertexId | null
}

/** One priority-queue frontier entry as shown in a Prim visualization frame. */
export type MstQueueEntry = {
  readonly from: VertexId
  readonly to: VertexId
  readonly weight: number
  readonly stale: boolean
}

export type MstPreset = {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly seed: GraphSeed
  readonly layout: MstLayout
  readonly suggestedAlgorithm: MstAlgorithm
  readonly startVertex: VertexId
}

export function directedGraphMessage(): string {
  return 'Minimum spanning trees are defined for undirected graphs. Switch the graph to undirected mode.'
}

export function emptyGraphMessage(): string {
  return 'Empty graph. There are no vertices to connect, so the MST is empty.'
}

export function singleVertexMessage(vertex: VertexId): string {
  return `Single vertex ${vertex}. A spanning tree needs zero edges and total weight 0.`
}

export function spanningTreeMessage(
  algorithm: MstAlgorithm,
  totalWeight: number,
  edgeCount: number,
): string {
  const name = algorithm === 'kruskal' ? "Kruskal's" : "Prim's"
  return `${name} Algorithm produced a minimum spanning tree with ${edgeCount} edge${edgeCount === 1 ? '' : 's'} and total weight ${formatWeight(totalWeight)}.`
}

export function spanningForestMessage(
  algorithm: MstAlgorithm,
  totalWeight: number,
  edgeCount: number,
  components: number,
): string {
  const name = algorithm === 'kruskal' ? "Kruskal's" : "Prim's"
  return `${name} Algorithm produced a minimum spanning forest (${components} components, ${edgeCount} edge${edgeCount === 1 ? '' : 's'}, total weight ${formatWeight(totalWeight)}). No single spanning tree exists on a disconnected graph.`
}

export function formatWeight(weight: number): string {
  if (!Number.isFinite(weight)) return '∞'
  if (Number.isInteger(weight)) return String(weight)
  const rounded = Math.round(weight * 1000) / 1000
  return String(rounded)
}

export function formatEdge(edge: GraphEdge): string {
  return `${edge.from}—${edge.to} (${formatWeight(edge.weight)})`
}

export function edgeUndirectedKey(from: VertexId, to: VertexId): string {
  return from <= to ? `${from}|${to}` : `${to}|${from}`
}

/**
 * Deterministic Kruskal edge order: weight ascending, then from id, then to id.
 */
export function compareMstEdges(a: GraphEdge, b: GraphEdge): number {
  if (a.weight !== b.weight) return a.weight - b.weight
  if (a.from !== b.from) return a.from < b.from ? -1 : 1
  if (a.to !== b.to) return a.to < b.to ? -1 : 1
  return 0
}

export function sortEdgesForKruskal(
  edges: readonly GraphEdge[],
): GraphEdge[] {
  return [...edges].sort(compareMstEdges)
}

export function serializeWeightedEdges(edges: readonly GraphEdge[]): string {
  return JSON.stringify(edges)
}

export function parseWeightedEdges(
  raw: string | null | undefined,
): GraphEdge[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const edges: GraphEdge[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      if (
        typeof record.from === 'string' &&
        typeof record.to === 'string' &&
        typeof record.weight === 'number' &&
        Number.isFinite(record.weight)
      ) {
        edges.push({
          from: record.from,
          to: record.to,
          weight: record.weight,
        })
      }
    }
    return edges
  } catch {
    return []
  }
}

export function serializeMstQueue(entries: readonly MstQueueEntry[]): string {
  return JSON.stringify(entries)
}

export function parseMstQueue(
  raw: string | null | undefined,
): MstQueueEntry[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const entries: MstQueueEntry[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      if (
        typeof record.from !== 'string' ||
        typeof record.to !== 'string' ||
        typeof record.weight !== 'number' ||
        !Number.isFinite(record.weight)
      ) {
        continue
      }
      entries.push({
        from: record.from,
        to: record.to,
        weight: record.weight,
        stale: Boolean(record.stale),
      })
    }
    return entries
  } catch {
    return []
  }
}

export type MstStepFields = {
  id: string
  title: string
  explanation: string
  detail?: string
  algorithm: MstAlgorithm
  phase: MstPhase
  status: 'running' | MstStatus
  graphSnapshot: string
  startVertex: VertexId | null
  currentVertex: VertexId | null
  activeEdge: TraversalEdge | null
  sortedEdges: readonly GraphEdge[]
  selectedEdges: readonly GraphEdge[]
  rejectedEdges: readonly GraphEdge[]
  candidateEdges: readonly GraphEdge[]
  visited: readonly VertexId[]
  parents: Readonly<Record<string, string | null>>
  ranks: Readonly<Record<string, number>>
  componentsCount: number
  totalWeight: number
  queue: readonly MstQueueEntry[]
  message: string
  isSpanningTree: boolean
  complete: boolean
}

export function pushMstStep(
  steps: VisualizationStep[],
  fields: MstStepFields,
): void {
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
      graphSnapshot: fields.graphSnapshot,
      startVertex: fields.startVertex,
      currentVertex: fields.currentVertex,
      activeEdge: serializeActiveEdge(fields.activeEdge),
      sortedEdges: serializeWeightedEdges(fields.sortedEdges),
      selectedEdges: serializeWeightedEdges(fields.selectedEdges),
      rejectedEdges: serializeWeightedEdges(fields.rejectedEdges),
      candidateEdges: serializeWeightedEdges(fields.candidateEdges),
      visited: serializeStringList(fields.visited),
      parents: serializeParents(fields.parents),
      ranks: serializeRankMap(fields.ranks),
      componentsCount: fields.componentsCount,
      totalWeight: fields.totalWeight,
      priorityQueue: serializeMstQueue(fields.queue),
      examinedEdges: serializeEdges(
        fields.selectedEdges.map((edge) => ({
          from: edge.from,
          to: edge.to,
        })),
      ),
      message: fields.message,
      isSpanningTree: fields.isSpanningTree,
      complete: fields.complete,
    },
  })
}

export function graphSnapshotMeta(snapshot: GraphSnapshot): string {
  return serializeGraphSnapshot(snapshot)
}

/** Classic connected undirected weighted graph. MST weight 10. */
export const MST_SIMPLE_CONNECTED: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B', weight: 4 },
    { from: 'A', to: 'C', weight: 3 },
    { from: 'A', to: 'D', weight: 7 },
    { from: 'B', to: 'C', weight: 2 },
    { from: 'B', to: 'D', weight: 5 },
    { from: 'C', to: 'D', weight: 6 },
  ],
}

export const MST_SIMPLE_LAYOUT: MstLayout = {
  A: { x: 0.2, y: 0.28 },
  B: { x: 0.72, y: 0.22 },
  C: { x: 0.34, y: 0.72 },
  D: { x: 0.82, y: 0.7 },
}

/**
 * Several spanning trees exist as drawings; the unique MST uses edges
 * A–B (1), B–C (2), C–D (3) for total weight 6.
 */
export const MST_SEVERAL_TREES: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B', weight: 1 },
    { from: 'B', to: 'C', weight: 2 },
    { from: 'C', to: 'D', weight: 3 },
    { from: 'A', to: 'C', weight: 4 },
    { from: 'A', to: 'D', weight: 5 },
    { from: 'B', to: 'D', weight: 6 },
  ],
}

export const MST_SEVERAL_LAYOUT: MstLayout = {
  A: { x: 0.18, y: 0.5 },
  B: { x: 0.42, y: 0.22 },
  C: { x: 0.66, y: 0.22 },
  D: { x: 0.88, y: 0.5 },
}

/**
 * Equal-weight edges force deterministic tie-breaking.
 * Expected MST: A–B (1), A–C (1), A–D (2) — total 4.
 * (B–C also weighs 1; Kruskal picks A–B then A–C by endpoint order.)
 */
export const MST_EQUAL_WEIGHTS: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D'],
  edges: [
    { from: 'A', to: 'B', weight: 1 },
    { from: 'A', to: 'C', weight: 1 },
    { from: 'B', to: 'C', weight: 1 },
    { from: 'A', to: 'D', weight: 2 },
    { from: 'B', to: 'D', weight: 3 },
    { from: 'C', to: 'D', weight: 3 },
  ],
}

export const MST_EQUAL_LAYOUT: MstLayout = {
  A: { x: 0.5, y: 0.18 },
  B: { x: 0.22, y: 0.62 },
  C: { x: 0.78, y: 0.62 },
  D: { x: 0.5, y: 0.88 },
}

/** Two components — result is a minimum spanning forest. */
export const MST_DISCONNECTED: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D', 'E'],
  edges: [
    { from: 'A', to: 'B', weight: 1 },
    { from: 'B', to: 'C', weight: 2 },
    { from: 'A', to: 'C', weight: 4 },
    { from: 'D', to: 'E', weight: 3 },
  ],
}

export const MST_DISCONNECTED_LAYOUT: MstLayout = {
  A: { x: 0.16, y: 0.28 },
  B: { x: 0.38, y: 0.22 },
  C: { x: 0.3, y: 0.7 },
  D: { x: 0.7, y: 0.32 },
  E: { x: 0.88, y: 0.68 },
}

/** Includes a negative edge — MST algorithms still accept it. */
export const MST_NEGATIVE_WEIGHT: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C'],
  edges: [
    { from: 'A', to: 'B', weight: -2 },
    { from: 'B', to: 'C', weight: 3 },
    { from: 'A', to: 'C', weight: 5 },
  ],
}

export const MST_NEGATIVE_LAYOUT: MstLayout = {
  A: { x: 0.2, y: 0.5 },
  B: { x: 0.5, y: 0.22 },
  C: { x: 0.8, y: 0.5 },
}

export const MST_SINGLE: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: ['A'],
  edges: [],
}

export const MST_SINGLE_LAYOUT: MstLayout = {
  A: { x: 0.5, y: 0.5 },
}

export const MST_EMPTY: GraphSeed = {
  directed: false,
  weighted: true,
  vertices: [],
  edges: [],
}

export const MST_EMPTY_LAYOUT: MstLayout = {}

export const MST_PRESETS: readonly MstPreset[] = [
  {
    id: 'simple',
    label: 'Simple connected',
    description:
      'Four towns. MST edges B–C (2), A–C (3), B–D (5) for total weight 10.',
    seed: MST_SIMPLE_CONNECTED,
    layout: MST_SIMPLE_LAYOUT,
    suggestedAlgorithm: 'kruskal',
    startVertex: 'A',
  },
  {
    id: 'several-trees',
    label: 'Several spanning trees',
    description:
      'Many spanning trees exist; the unique MST is A–B–C–D with weight 6.',
    seed: MST_SEVERAL_TREES,
    layout: MST_SEVERAL_LAYOUT,
    suggestedAlgorithm: 'prim',
    startVertex: 'A',
  },
  {
    id: 'equal-weights',
    label: 'Equal-weight edges',
    description:
      'Three edges share weight 1. Deterministic ties pick A–B then A–C.',
    seed: MST_EQUAL_WEIGHTS,
    layout: MST_EQUAL_LAYOUT,
    suggestedAlgorithm: 'kruskal',
    startVertex: 'A',
  },
  {
    id: 'disconnected',
    label: 'Disconnected graph',
    description:
      'Two components. Result is a minimum spanning forest, not one tree.',
    seed: MST_DISCONNECTED,
    layout: MST_DISCONNECTED_LAYOUT,
    suggestedAlgorithm: 'kruskal',
    startVertex: 'A',
  },
  {
    id: 'negative',
    label: 'Negative edge',
    description:
      'Negative weights are allowed for MSTs. A–B (−2) is selected first.',
    seed: MST_NEGATIVE_WEIGHT,
    layout: MST_NEGATIVE_LAYOUT,
    suggestedAlgorithm: 'prim',
    startVertex: 'A',
  },
  {
    id: 'single',
    label: 'Single vertex',
    description: 'One vertex needs zero edges.',
    seed: MST_SINGLE,
    layout: MST_SINGLE_LAYOUT,
    suggestedAlgorithm: 'kruskal',
    startVertex: 'A',
  },
]
