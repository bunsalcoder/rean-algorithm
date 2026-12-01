/**
 * Kruskal's Algorithm — Minimum Spanning Tree / Forest.
 *
 * Sort every undirected edge by increasing weight (deterministic endpoint
 * tie-break), then add an edge when its endpoints lie in different Union-Find
 * components. Reject edges that would close a cycle. Stop after V − 1 accepts
 * or when every edge has been considered.
 *
 * Requires an undirected graph. Directed input is rejected. Negative weights
 * are allowed. Disconnected graphs yield a minimum spanning forest.
 *
 * Time: O(E log E) from sorting (Union-Find ops are nearly O(E α(V))).
 * Space: O(V + E).
 * Independent of React. Does not mutate the input graph.
 */

import {
  getEdges,
  getVertices,
  type GraphEdge,
  type GraphSnapshot,
  type VertexId,
} from '../data-structures/graph'
import type { VisualizationStep } from '../../components/visualizations/types'
import { UnionFind } from './unionFind'
import {
  directedGraphMessage,
  emptyGraphMessage,
  formatEdge,
  formatWeight,
  graphSnapshotMeta,
  pushMstStep,
  singleVertexMessage,
  sortEdgesForKruskal,
  spanningForestMessage,
  spanningTreeMessage,
  type MstPhase,
  type MstResult,
  type MstStatus,
} from './mstShared'

const ALGORITHM = 'kruskal' as const

type KruskalFrame = {
  phase: MstPhase
  title: string
  explanation: string
  detail?: string
  status: 'running' | MstStatus
  currentVertex: VertexId | null
  activeEdge: { from: VertexId; to: VertexId } | null
  sortedEdges: GraphEdge[]
  selectedEdges: GraphEdge[]
  rejectedEdges: GraphEdge[]
  parents: Record<string, string | null>
  ranks: Record<string, number>
  componentsCount: number
  totalWeight: number
  message: string
  isSpanningTree: boolean
  complete: boolean
}

type RunOptions = {
  readonly onStep?: (frame: KruskalFrame) => void
}

function emptyParents(vertices: readonly VertexId[]): Record<string, string | null> {
  const parents: Record<string, string | null> = {}
  for (const vertex of vertices) {
    parents[vertex] = vertex
  }
  return parents
}

function emptyRanks(vertices: readonly VertexId[]): Record<string, number> {
  const ranks: Record<string, number> = {}
  for (const vertex of vertices) {
    ranks[vertex] = 0
  }
  return ranks
}

function failedResult(
  status: MstStatus,
  message: string,
  reason: string,
  vertexCount: number,
  componentsCount: number,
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
    componentsCount,
    vertexCount,
    startVertex: null,
  }
}

function successResult(
  edges: readonly GraphEdge[],
  rejectedEdges: readonly GraphEdge[],
  totalWeight: number,
  vertexCount: number,
  componentsCount: number,
  message: string,
): MstResult {
  const isSpanningTree =
    vertexCount > 0 && componentsCount === 1 && edges.length === Math.max(0, vertexCount - 1)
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
    startVertex: null,
  }
}

/**
 * Compute a minimum spanning tree or forest with Kruskal's Algorithm.
 * Does not mutate `snapshot`.
 */
export function kruskal(snapshot: GraphSnapshot): MstResult {
  return runKruskal(snapshot)
}

function runKruskal(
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
      vertices.length,
    )
    options.onStep?.({
      phase: 'wrong-mode',
      title: 'Directed graph rejected',
      explanation: `${message} Kruskal sorts undirected edges and uses Union-Find to keep the growing forest acyclic. Directional arrows are not part of the MST definition used here.`,
      detail: 'Switch the playground to undirected mode.',
      status: 'wrong-mode',
      currentVertex: null,
      activeEdge: null,
      sortedEdges: [],
      selectedEdges: [],
      rejectedEdges: [],
      parents: emptyParents(vertices),
      ranks: emptyRanks(vertices),
      componentsCount: vertices.length,
      totalWeight: 0,
      message,
      isSpanningTree: false,
      complete: true,
    })
    return result
  }

  if (vertices.length === 0) {
    const message = emptyGraphMessage()
    const result = successResult([], [], 0, 0, 0, message)
    options.onStep?.({
      phase: 'complete',
      title: 'Empty graph',
      explanation: message,
      status: 'empty',
      currentVertex: null,
      activeEdge: null,
      sortedEdges: [],
      selectedEdges: [],
      rejectedEdges: [],
      parents: {},
      ranks: {},
      componentsCount: 0,
      totalWeight: 0,
      message,
      isSpanningTree: false,
      complete: true,
    })
    return result
  }

  const sorted = sortEdgesForKruskal(getEdges(snapshot))
  const dsu = new UnionFind(vertices)
  const selected: GraphEdge[] = []
  const rejected: GraphEdge[] = []
  let totalWeight = 0
  const targetEdges = vertices.length - 1

  const emit = (frame: KruskalFrame) => {
    options.onStep?.(frame)
  }

  emit({
    phase: 'initialize',
    title: 'Initialize Union-Find',
    explanation: `Kruskal's Algorithm builds an MST by considering edges in increasing weight order. Start with every vertex in its own component (${vertices.length} components). No edges are selected yet. Negative weights are allowed. The input graph is not modified.`,
    detail: `Need ${targetEdges} edge${targetEdges === 1 ? '' : 's'} for a spanning tree on ${vertices.length} vertices.`,
    status: 'running',
    currentVertex: null,
    activeEdge: null,
    sortedEdges: sorted.map((edge) => ({ ...edge })),
    selectedEdges: [],
    rejectedEdges: [],
    parents: { ...dsu.getParentArray() },
    ranks: { ...dsu.getRankArray() },
    componentsCount: dsu.getComponentsCount(),
    totalWeight: 0,
    message: `${vertices.length} components`,
    isSpanningTree: false,
    complete: false,
  })

  emit({
    phase: 'sort',
    title: 'Sort edges by weight',
    explanation:
      sorted.length === 0
        ? 'There are no edges to sort. Isolated vertices already form a spanning forest of single-vertex trees.'
        : `Sort all ${sorted.length} undirected edge${sorted.length === 1 ? '' : 's'} by increasing weight. Equal weights break ties by endpoint ids (${sorted.map(formatEdge).join(', ')}). Kruskal always looks at the global lightest remaining edge next.`,
    detail:
      sorted.length === 0
        ? 'Sorted list is empty.'
        : `Sorted order: ${sorted.map(formatEdge).join(', ')}.`,
    status: 'running',
    currentVertex: null,
    activeEdge: null,
    sortedEdges: sorted.map((edge) => ({ ...edge })),
    selectedEdges: [],
    rejectedEdges: [],
    parents: { ...dsu.getParentArray() },
    ranks: { ...dsu.getRankArray() },
    componentsCount: dsu.getComponentsCount(),
    totalWeight: 0,
    message:
      sorted.length === 0
        ? 'No edges'
        : `Lightest edge ${formatEdge(sorted[0]!)}`,
    isSpanningTree: false,
    complete: false,
  })

  if (vertices.length === 1) {
    const message = singleVertexMessage(vertices[0]!)
    const result = successResult([], [], 0, 1, 1, message)
    emit({
      phase: 'complete',
      title: 'Single-vertex tree',
      explanation: message,
      status: 'tree',
      currentVertex: vertices[0]!,
      activeEdge: null,
      sortedEdges: [],
      selectedEdges: [],
      rejectedEdges: [],
      parents: { ...dsu.getParentArray() },
      ranks: { ...dsu.getRankArray() },
      componentsCount: 1,
      totalWeight: 0,
      message,
      isSpanningTree: true,
      complete: true,
    })
    return result
  }

  for (const edge of sorted) {
    if (selected.length >= targetEdges) break

    const active = { from: edge.from, to: edge.to }
    emit({
      phase: 'consider',
      title: `Consider ${formatEdge(edge)}`,
      explanation: `Look at the next lightest edge ${formatEdge(edge)}. Check whether ${edge.from} and ${edge.to} already share a Union-Find root. If they do, adding the edge would create a cycle. If they do not, the edge safely merges two components.`,
      detail: `Selected so far: ${selected.length}/${targetEdges}. Current total weight ${formatWeight(totalWeight)}.`,
      status: 'running',
      currentVertex: edge.from,
      activeEdge: active,
      sortedEdges: sorted.map((item) => ({ ...item })),
      selectedEdges: selected.map((item) => ({ ...item })),
      rejectedEdges: rejected.map((item) => ({ ...item })),
      parents: { ...dsu.getParentArray() },
      ranks: { ...dsu.getRankArray() },
      componentsCount: dsu.getComponentsCount(),
      totalWeight,
      message: `Consider ${formatEdge(edge)}`,
      isSpanningTree: false,
      complete: false,
    })

    const rootFrom = dsu.findWithoutCompression(edge.from).root
    const rootTo = dsu.findWithoutCompression(edge.to).root
    const sameSet = rootFrom === rootTo

    if (sameSet || edge.from === edge.to) {
      rejected.push({ ...edge })
      emit({
        phase: 'reject',
        title: `Reject ${formatEdge(edge)}`,
        explanation:
          edge.from === edge.to
            ? `Edge ${formatEdge(edge)} is a self-loop. It would create a cycle immediately, so Kruskal rejects it.`
            : `Both endpoints already belong to component root ${rootFrom}. Adding ${formatEdge(edge)} would close a cycle, so Kruskal rejects it. Union-Find stays unchanged.`,
        detail: `Rejected edges: ${rejected.map(formatEdge).join(', ')}.`,
        status: 'running',
        currentVertex: edge.from,
        activeEdge: active,
        sortedEdges: sorted.map((item) => ({ ...item })),
        selectedEdges: selected.map((item) => ({ ...item })),
        rejectedEdges: rejected.map((item) => ({ ...item })),
        parents: { ...dsu.getParentArray() },
        ranks: { ...dsu.getRankArray() },
        componentsCount: dsu.getComponentsCount(),
        totalWeight,
        message: `Reject ${formatEdge(edge)}`,
        isSpanningTree: false,
        complete: false,
      })
      continue
    }

    dsu.union(edge.from, edge.to)
    selected.push({ ...edge })
    totalWeight += edge.weight

    emit({
      phase: 'accept',
      title: `Accept ${formatEdge(edge)}`,
      explanation: `${edge.from} and ${edge.to} were in different components (roots ${rootFrom} and ${rootTo}). Add ${formatEdge(edge)} to the forest and merge the sets with Union-Find. Selected edges: ${selected.length}/${targetEdges}. Running total weight ${formatWeight(totalWeight)}.`,
      detail: `MST edges: ${selected.map(formatEdge).join(', ')}.`,
      status: 'running',
      currentVertex: edge.to,
      activeEdge: active,
      sortedEdges: sorted.map((item) => ({ ...item })),
      selectedEdges: selected.map((item) => ({ ...item })),
      rejectedEdges: rejected.map((item) => ({ ...item })),
      parents: { ...dsu.getParentArray() },
      ranks: { ...dsu.getRankArray() },
      componentsCount: dsu.getComponentsCount(),
      totalWeight,
      message: `Accept ${formatEdge(edge)}`,
      isSpanningTree: false,
      complete: false,
    })

    emit({
      phase: 'union',
      title: `Union components of ${edge.from} and ${edge.to}`,
      explanation: `After union by rank, ${dsu.getComponentsCount()} component${dsu.getComponentsCount() === 1 ? '' : 's'} remain. Parent and rank tables show the disjoint-set forest Kruskal uses for cycle prevention.`,
      detail: `Components: ${dsu.getComponentsCount()}.`,
      status: 'running',
      currentVertex: edge.to,
      activeEdge: active,
      sortedEdges: sorted.map((item) => ({ ...item })),
      selectedEdges: selected.map((item) => ({ ...item })),
      rejectedEdges: rejected.map((item) => ({ ...item })),
      parents: { ...dsu.getParentArray() },
      ranks: { ...dsu.getRankArray() },
      componentsCount: dsu.getComponentsCount(),
      totalWeight,
      message: `Union ${edge.from} + ${edge.to}`,
      isSpanningTree: false,
      complete: false,
    })
  }

  const components = dsu.getComponentsCount()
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
    message,
  )

  emit({
    phase: 'complete',
    title: isTree ? 'Minimum spanning tree complete' : 'Minimum spanning forest complete',
    explanation: `${message} Kruskal selected edges globally by weight and used Union-Find to reject cycle-forming edges. ${isTree ? `A connected graph with ${vertices.length} vertices needs exactly ${targetEdges} tree edges.` : 'Because the graph is disconnected, no single spanning tree exists.'}`,
    detail: `Selected: ${selected.length === 0 ? 'none' : selected.map(formatEdge).join(', ')}. Rejected: ${rejected.length === 0 ? 'none' : rejected.map(formatEdge).join(', ')}.`,
    status: result.status,
    currentVertex: null,
    activeEdge: null,
    sortedEdges: sorted.map((item) => ({ ...item })),
    selectedEdges: selected.map((item) => ({ ...item })),
    rejectedEdges: rejected.map((item) => ({ ...item })),
    parents: { ...dsu.getParentArray() },
    ranks: { ...dsu.getRankArray() },
    componentsCount: components,
    totalWeight,
    message,
    isSpanningTree: isTree,
    complete: true,
  })

  return result
}

/**
 * Immutable visualization frames for Kruskal's Algorithm.
 * Each step snapshots selected/rejected edges and Union-Find tables.
 */
export function buildKruskalSteps(snapshot: GraphSnapshot): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const graphSnapshot = graphSnapshotMeta(snapshot)
  let counter = 0

  runKruskal(snapshot, {
    onStep: (frame) => {
      counter += 1
      pushMstStep(steps, {
        id: `kruskal-${frame.phase}-${counter}`,
        title: frame.title,
        explanation: frame.explanation,
        detail: frame.detail,
        algorithm: ALGORITHM,
        phase: frame.phase,
        status: frame.status,
        graphSnapshot,
        startVertex: null,
        currentVertex: frame.currentVertex,
        activeEdge: frame.activeEdge,
        sortedEdges: frame.sortedEdges,
        selectedEdges: frame.selectedEdges,
        rejectedEdges: frame.rejectedEdges,
        candidateEdges: [],
        visited: [],
        parents: frame.parents,
        ranks: frame.ranks,
        componentsCount: frame.componentsCount,
        totalWeight: frame.totalWeight,
        queue: [],
        message: frame.message,
        isSpanningTree: frame.isSpanningTree,
        complete: frame.complete,
      })
    },
  })

  return steps
}
