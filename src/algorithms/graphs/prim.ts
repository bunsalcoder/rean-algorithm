/**
 * Prim's Algorithm — Minimum Spanning Tree / Forest.
 *
 * Grow a tree from a start vertex by repeatedly selecting the minimum-weight
 * edge that connects the current tree to an unvisited vertex. Candidate edges
 * live in a min priority queue (lazy duplicate entries; no decrease-key).
 * When the frontier empties but unvisited vertices remain, resume from the
 * next unvisited vertex to build a minimum spanning forest.
 *
 * Requires an undirected graph. Directed input is rejected. Negative weights
 * are allowed. Missing start vertices return an invalid-start result.
 *
 * With an adjacency list and a binary heap (lazy duplicates):
 * - Time: O(E log V)
 * - Space: O(V + E)
 * Independent of React. Does not mutate the input graph.
 */

import {
  getNeighbors,
  getVertices,
  hasVertex,
  type GraphEdge,
  type GraphSnapshot,
  type VertexId,
} from '../data-structures/graph'
import {
  createEmpty,
  dequeue,
  enqueue,
  type PriorityQueueSnapshot,
} from '../data-structures/priorityQueue'
import type { VisualizationStep } from '../../components/visualizations/types'
import { nextUnvisitedVertex } from './traversalShared'
import {
  directedGraphMessage,
  emptyGraphMessage,
  formatEdge,
  formatWeight,
  graphSnapshotMeta,
  pushMstStep,
  singleVertexMessage,
  spanningForestMessage,
  spanningTreeMessage,
  type MstPhase,
  type MstQueueEntry,
  type MstResult,
  type MstStatus,
} from './mstShared'

const ALGORITHM = 'prim' as const

export type PrimOptions = {
  readonly start?: string | null
}

type PrimFrame = {
  phase: MstPhase
  title: string
  explanation: string
  detail?: string
  status: 'running' | MstStatus
  startVertex: VertexId | null
  currentVertex: VertexId | null
  activeEdge: { from: VertexId; to: VertexId } | null
  selectedEdges: GraphEdge[]
  rejectedEdges: GraphEdge[]
  candidateEdges: GraphEdge[]
  visited: VertexId[]
  componentsCount: number
  totalWeight: number
  queue: MstQueueEntry[]
  message: string
  isSpanningTree: boolean
  complete: boolean
}

type RunOptions = PrimOptions & {
  readonly onStep?: (frame: PrimFrame) => void
}

type QueueItem = {
  readonly from: VertexId
  readonly to: VertexId
}

function resolveStart(
  snapshot: GraphSnapshot,
  raw: string | null | undefined,
): VertexId | null {
  const vertices = getVertices(snapshot)
  if (vertices.length === 0) return null
  if (raw === null || raw === undefined || raw.trim() === '') {
    return vertices[0]!
  }
  const id = raw.trim()
  if (!hasVertex(snapshot, id)) return null
  return id
}

function queueView(
  pq: PriorityQueueSnapshot<string>,
  visited: ReadonlySet<VertexId>,
): MstQueueEntry[] {
  return pq.entries.map((entry) => {
    const [from = '', to = ''] = entry.item.split('\0')
    return {
      from,
      to,
      weight: entry.priority,
      stale: visited.has(to),
    }
  })
}

function candidatesFromQueue(
  queue: readonly MstQueueEntry[],
): GraphEdge[] {
  const edges: GraphEdge[] = []
  const seen = new Set<string>()
  for (const entry of queue) {
    if (entry.stale) continue
    const key = `${entry.from}|${entry.to}|${entry.weight}`
    if (seen.has(key)) continue
    seen.add(key)
    edges.push({ from: entry.from, to: entry.to, weight: entry.weight })
  }
  return edges
}

function encodeItem(from: VertexId, to: VertexId): string {
  return `${from}\0${to}`
}

function decodeItem(item: string): QueueItem {
  const [from = '', to = ''] = item.split('\0')
  return { from, to }
}

function failedResult(
  status: MstStatus,
  message: string,
  reason: string,
  vertexCount: number,
  startVertex: VertexId | null,
): MstResult {
  return {
    ok: false,
    reason,
    algorithm: ALGORITHM,
    status,
    message,
    edges: [],
    rejectedEdges: [],
    totalWeight: 0,
    isSpanningTree: false,
    componentsCount: vertexCount,
    vertexCount,
    startVertex,
  }
}

function successResult(
  edges: readonly GraphEdge[],
  rejectedEdges: readonly GraphEdge[],
  totalWeight: number,
  vertexCount: number,
  componentsCount: number,
  startVertex: VertexId | null,
  message: string,
): MstResult {
  const isSpanningTree =
    vertexCount > 0 &&
    componentsCount === 1 &&
    edges.length === Math.max(0, vertexCount - 1)
  return {
    ok: true,
    algorithm: ALGORITHM,
    status: vertexCount === 0 ? 'empty' : isSpanningTree ? 'tree' : 'forest',
    message,
    edges,
    rejectedEdges,
    totalWeight,
    isSpanningTree,
    componentsCount: vertexCount === 0 ? 0 : componentsCount,
    vertexCount,
    startVertex,
  }
}

/**
 * Compute a minimum spanning tree or forest with Prim's Algorithm.
 * Does not mutate `snapshot`.
 */
export function prim(
  snapshot: GraphSnapshot,
  options: PrimOptions = {},
): MstResult {
  return runPrim(snapshot, options)
}

function runPrim(
  snapshot: GraphSnapshot,
  options: RunOptions = {},
): MstResult {
  const vertices = getVertices(snapshot)

  if (snapshot.directed) {
    const message = directedGraphMessage()
    const result = failedResult(
      'wrong-mode',
      message,
      message,
      vertices.length,
      null,
    )
    options.onStep?.({
      phase: 'wrong-mode',
      title: 'Directed graph rejected',
      explanation: `${message} Prim grows an undirected tree by pulling the lightest frontier edge from a priority queue.`,
      detail: 'Switch the playground to undirected mode.',
      status: 'wrong-mode',
      startVertex: null,
      currentVertex: null,
      activeEdge: null,
      selectedEdges: [],
      rejectedEdges: [],
      candidateEdges: [],
      visited: [],
      componentsCount: vertices.length,
      totalWeight: 0,
      queue: [],
      message,
      isSpanningTree: false,
      complete: true,
    })
    return result
  }

  if (vertices.length === 0) {
    const message = emptyGraphMessage()
    const result = successResult([], [], 0, 0, 0, null, message)
    options.onStep?.({
      phase: 'complete',
      title: 'Empty graph',
      explanation: message,
      status: 'empty',
      startVertex: null,
      currentVertex: null,
      activeEdge: null,
      selectedEdges: [],
      rejectedEdges: [],
      candidateEdges: [],
      visited: [],
      componentsCount: 0,
      totalWeight: 0,
      queue: [],
      message,
      isSpanningTree: false,
      complete: true,
    })
    return result
  }

  const start = resolveStart(snapshot, options.start)
  if (start === null) {
    const raw = options.start?.trim() ?? ''
    const message = `Start vertex "${raw}" does not exist.`
    const result = failedResult(
      'invalid-start',
      message,
      message,
      vertices.length,
      null,
    )
    options.onStep?.({
      phase: 'invalid',
      title: 'Start vertex missing',
      explanation: `${message} Prim needs a starting vertex that is already in the graph.`,
      status: 'invalid-start',
      startVertex: null,
      currentVertex: null,
      activeEdge: null,
      selectedEdges: [],
      rejectedEdges: [],
      candidateEdges: [],
      visited: [],
      componentsCount: vertices.length,
      totalWeight: 0,
      queue: [],
      message,
      isSpanningTree: false,
      complete: true,
    })
    return result
  }

  const selected: GraphEdge[] = []
  const rejected: GraphEdge[] = []
  const visitedOrder: VertexId[] = []
  const visited = new Set<VertexId>()
  let totalWeight = 0
  let forestComponents = 0
  let pq = createEmpty<string>('min')
  const targetEdges = vertices.length - 1

  const emit = (frame: PrimFrame) => {
    options.onStep?.(frame)
  }

  const snapshotQueue = (): MstQueueEntry[] => queueView(pq, visited)

  emit({
    phase: 'initialize',
    title: `Initialize Prim from ${start}`,
    explanation: `Prim's Algorithm grows one connected tree from a chosen start vertex — here ${start} — by always taking the lightest edge that leaves the current tree. A min priority queue stores candidate edges. When the frontier empties on a disconnected graph, Prim resumes from the next unvisited vertex and builds a forest. Negative weights are allowed.`,
    detail: `Need ${targetEdges} edge${targetEdges === 1 ? '' : 's'} for a spanning tree on ${vertices.length} vertices.`,
    status: 'running',
    startVertex: start,
    currentVertex: null,
    activeEdge: null,
    selectedEdges: [],
    rejectedEdges: [],
    candidateEdges: [],
    visited: [],
    componentsCount: vertices.length,
    totalWeight: 0,
    queue: [],
    message: `Start at ${start}`,
    isSpanningTree: false,
    complete: false,
  })

  const seedVertex = (vertex: VertexId, isResume: boolean) => {
    forestComponents += 1
    visited.add(vertex)
    visitedOrder.push(vertex)

    emit({
      phase: isResume ? 'next-component' : 'seed',
      title: isResume
        ? `Resume forest at ${vertex}`
        : `Seed tree at ${vertex}`,
      explanation: isResume
        ? `The priority queue is empty but unvisited vertices remain. Start a new tree at ${vertex} (next unvisited vertex in insertion order). This produces a minimum spanning forest instead of a single spanning tree.`
        : `Place ${vertex} into the growing tree. No edge is selected yet. Enqueue every edge from ${vertex} to an unvisited neighbor so the priority queue can offer the lightest leaving edge next.`,
      detail: `Visited: ${visitedOrder.join(', ')}.`,
      status: 'running',
      startVertex: start,
      currentVertex: vertex,
      activeEdge: null,
      selectedEdges: selected.map((edge) => ({ ...edge })),
      rejectedEdges: rejected.map((edge) => ({ ...edge })),
      candidateEdges: candidatesFromQueue(snapshotQueue()),
      visited: [...visitedOrder],
      componentsCount: vertices.length - selected.length,
      totalWeight,
      queue: snapshotQueue(),
      message: isResume ? `New component ${vertex}` : `Seed ${vertex}`,
      isSpanningTree: false,
      complete: false,
    })

    for (const neighbor of getNeighbors(snapshot, vertex)) {
      if (visited.has(neighbor.to)) continue
      const item = encodeItem(vertex, neighbor.to)
      pq = enqueue(pq, item, neighbor.weight).snapshot
      emit({
        phase: 'enqueue',
        title: `Enqueue candidate ${formatEdge({ from: vertex, to: neighbor.to, weight: neighbor.weight })}`,
        explanation: `From tree vertex ${vertex}, discover unvisited neighbor ${neighbor.to} with weight ${formatWeight(neighbor.weight)}. Push that candidate into the min priority queue. Equal weights keep FIFO order from the heap module, so repeated runs stay deterministic.`,
        detail: `Frontier size ${pq.entries.length}.`,
        status: 'running',
        startVertex: start,
        currentVertex: vertex,
        activeEdge: { from: vertex, to: neighbor.to },
        selectedEdges: selected.map((edge) => ({ ...edge })),
        rejectedEdges: rejected.map((edge) => ({ ...edge })),
        candidateEdges: candidatesFromQueue(snapshotQueue()),
        visited: [...visitedOrder],
        componentsCount: vertices.length - selected.length,
        totalWeight,
        queue: snapshotQueue(),
        message: `Enqueue ${vertex}—${neighbor.to}`,
        isSpanningTree: false,
        complete: false,
      })
    }
  }

  seedVertex(start, false)

  if (vertices.length === 1) {
    const message = singleVertexMessage(start)
    const result = successResult([], [], 0, 1, 1, start, message)
    emit({
      phase: 'complete',
      title: 'Single-vertex tree',
      explanation: message,
      status: 'tree',
      startVertex: start,
      currentVertex: start,
      activeEdge: null,
      selectedEdges: [],
      rejectedEdges: [],
      candidateEdges: [],
      visited: [start],
      componentsCount: 1,
      totalWeight: 0,
      queue: [],
      message,
      isSpanningTree: true,
      complete: true,
    })
    return result
  }

  while (visited.size < vertices.length) {
    while (pq.entries.length > 0) {
      const popped = dequeue(pq)
      pq = popped.snapshot
      const entry = popped.entry
      if (!entry) break

      const { from, to } = decodeItem(entry.item)
      const weight = entry.priority
      const edge: GraphEdge = { from, to, weight }
      const active = { from, to }

      if (visited.has(to)) {
        rejected.push({ ...edge })
        emit({
          phase: 'stale',
          title: `Skip ${formatEdge(edge)}`,
          explanation: `The priority queue offered ${formatEdge(edge)}, but ${to} is already in the tree. That candidate is stale (or connects two visited vertices), so Prim rejects it. Lazy heaps keep older duplicates until dequeue time.`,
          detail: `Rejected: ${rejected.map(formatEdge).join(', ')}.`,
          status: 'running',
          startVertex: start,
          currentVertex: from,
          activeEdge: active,
          selectedEdges: selected.map((item) => ({ ...item })),
          rejectedEdges: rejected.map((item) => ({ ...item })),
          candidateEdges: candidatesFromQueue(snapshotQueue()),
          visited: [...visitedOrder],
          componentsCount: vertices.length - selected.length,
          totalWeight,
          queue: snapshotQueue(),
          message: `Skip ${formatEdge(edge)}`,
          isSpanningTree: false,
          complete: false,
        })
        continue
      }

      emit({
        phase: 'select',
        title: `Select ${formatEdge(edge)}`,
        explanation: `The lightest frontier edge is ${formatEdge(edge)}. It connects tree vertex ${from} to unvisited vertex ${to}. Add it to the MST, mark ${to} visited, and enqueue ${to}'s edges to remaining outsiders.`,
        detail: `Running total weight ${formatWeight(totalWeight + weight)}.`,
        status: 'running',
        startVertex: start,
        currentVertex: to,
        activeEdge: active,
        selectedEdges: selected.map((item) => ({ ...item })),
        rejectedEdges: rejected.map((item) => ({ ...item })),
        candidateEdges: candidatesFromQueue(snapshotQueue()),
        visited: [...visitedOrder],
        componentsCount: vertices.length - selected.length,
        totalWeight,
        queue: snapshotQueue(),
        message: `Select ${formatEdge(edge)}`,
        isSpanningTree: false,
        complete: false,
      })

      selected.push({ ...edge })
      totalWeight += weight
      visited.add(to)
      visitedOrder.push(to)

      emit({
        phase: 'accept',
        title: `Grow tree with ${formatEdge(edge)}`,
        explanation: `${to} joins the tree through ${formatEdge(edge)}. Selected edges: ${selected.length}. Current MST weight ${formatWeight(totalWeight)}. Prim keeps growing from the same connected component until the frontier empties.`,
        detail: `Visited: ${visitedOrder.join(', ')}.`,
        status: 'running',
        startVertex: start,
        currentVertex: to,
        activeEdge: active,
        selectedEdges: selected.map((item) => ({ ...item })),
        rejectedEdges: rejected.map((item) => ({ ...item })),
        candidateEdges: candidatesFromQueue(snapshotQueue()),
        visited: [...visitedOrder],
        componentsCount: vertices.length - selected.length,
        totalWeight,
        queue: snapshotQueue(),
        message: `Accept ${formatEdge(edge)}`,
        isSpanningTree: false,
        complete: false,
      })

      for (const neighbor of getNeighbors(snapshot, to)) {
        if (visited.has(neighbor.to)) {
          if (neighbor.to !== from) {
            // Optional visibility: edge into the tree that is not the parent.
            emit({
              phase: 'skip-visited',
              title: `Skip visited neighbor ${neighbor.to}`,
              explanation: `From newly added ${to}, neighbor ${neighbor.to} is already in the tree. Do not enqueue that edge as a growth candidate.`,
              status: 'running',
              startVertex: start,
              currentVertex: to,
              activeEdge: { from: to, to: neighbor.to },
              selectedEdges: selected.map((item) => ({ ...item })),
              rejectedEdges: rejected.map((item) => ({ ...item })),
              candidateEdges: candidatesFromQueue(snapshotQueue()),
              visited: [...visitedOrder],
              componentsCount: vertices.length - selected.length,
              totalWeight,
              queue: snapshotQueue(),
              message: `Skip ${neighbor.to}`,
              isSpanningTree: false,
              complete: false,
            })
          }
          continue
        }
        pq = enqueue(pq, encodeItem(to, neighbor.to), neighbor.weight).snapshot
        emit({
          phase: 'enqueue',
          title: `Enqueue candidate ${formatEdge({ from: to, to: neighbor.to, weight: neighbor.weight })}`,
          explanation: `Discover unvisited neighbor ${neighbor.to} from ${to} with weight ${formatWeight(neighbor.weight)}. Push it into the priority queue as a new growth candidate.`,
          detail: `Frontier size ${pq.entries.length}.`,
          status: 'running',
          startVertex: start,
          currentVertex: to,
          activeEdge: { from: to, to: neighbor.to },
          selectedEdges: selected.map((item) => ({ ...item })),
          rejectedEdges: rejected.map((item) => ({ ...item })),
          candidateEdges: candidatesFromQueue(snapshotQueue()),
          visited: [...visitedOrder],
          componentsCount: vertices.length - selected.length,
          totalWeight,
          queue: snapshotQueue(),
          message: `Enqueue ${to}—${neighbor.to}`,
          isSpanningTree: false,
          complete: false,
        })
      }
    }

    const next = nextUnvisitedVertex(snapshot, visited)
    if (next === null) break
    seedVertex(next, true)
  }

  const components = forestComponents
  const isTree = components === 1 && selected.length === targetEdges
  const message = isTree
    ? spanningTreeMessage(ALGORITHM, totalWeight, selected.length)
    : spanningForestMessage(ALGORITHM, totalWeight, selected.length, components)
  const result = successResult(
    selected,
    rejected,
    totalWeight,
    vertices.length,
    components,
    start,
    message,
  )

  emit({
    phase: 'complete',
    title: isTree
      ? 'Minimum spanning tree complete'
      : 'Minimum spanning forest complete',
    explanation: `${message} Prim grew ${isTree ? 'one tree' : `${components} trees`} from start vertex ${start}${isTree ? '' : ' and later component seeds'}, always taking the lightest frontier edge from the priority queue.`,
    detail: `Selected: ${selected.length === 0 ? 'none' : selected.map(formatEdge).join(', ')}. Rejected/stale: ${rejected.length === 0 ? 'none' : rejected.map(formatEdge).join(', ')}.`,
    status: result.status,
    startVertex: start,
    currentVertex: null,
    activeEdge: null,
    selectedEdges: selected.map((item) => ({ ...item })),
    rejectedEdges: rejected.map((item) => ({ ...item })),
    candidateEdges: [],
    visited: [...visitedOrder],
    componentsCount: components,
    totalWeight,
    queue: snapshotQueue(),
    message,
    isSpanningTree: isTree,
    complete: true,
  })

  return result
}

/**
 * Immutable visualization frames for Prim's Algorithm.
 * Each step snapshots visited vertices, selected edges, and the frontier queue.
 */
export function buildPrimSteps(
  snapshot: GraphSnapshot,
  startInput: string | null,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const graphSnapshot = graphSnapshotMeta(snapshot)
  let counter = 0

  runPrim(snapshot, {
    start: startInput,
    onStep: (frame) => {
      counter += 1
      pushMstStep(steps, {
        id: `prim-${frame.phase}-${counter}`,
        title: frame.title,
        explanation: frame.explanation,
        detail: frame.detail,
        algorithm: ALGORITHM,
        phase: frame.phase,
        status: frame.status,
        graphSnapshot,
        startVertex: frame.startVertex,
        currentVertex: frame.currentVertex,
        activeEdge: frame.activeEdge,
        sortedEdges: [],
        selectedEdges: frame.selectedEdges,
        rejectedEdges: frame.rejectedEdges,
        candidateEdges: frame.candidateEdges,
        visited: frame.visited,
        parents: {},
        ranks: {},
        componentsCount: frame.componentsCount,
        totalWeight: frame.totalWeight,
        queue: frame.queue,
        message: frame.message,
        isSpanningTree: frame.isSpanningTree,
        complete: frame.complete,
      })
    },
  })

  return steps
}
