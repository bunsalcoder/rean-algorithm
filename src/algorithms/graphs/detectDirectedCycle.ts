/**
 * Directed cycle detection via three-color DFS.
 *
 * States:
 * - unvisited — not yet entered
 * - visiting — on the active recursion stack (gray)
 * - visited — fully processed (black)
 *
 * Encountering a neighbor that is still visiting means a back edge into the
 * recursion stack, which is a directed cycle. Self-loops are cycles.
 *
 * Search roots follow vertex insertion order. Neighbors follow sorted id order.
 * Disconnected graphs are covered by resuming at the next unvisited vertex.
 * The input snapshot is not mutated.
 * Time O(V + E), auxiliary space O(V). Independent of React.
 */

import {
  getVertices,
  type GraphSnapshot,
  type VertexId,
} from '../data-structures/graph'
import type { VisualizationStep } from '../../components/visualizations/types'
import {
  acyclicMessage,
  cycleFoundMessage,
  pushCycleStep,
  reconstructDirectedCycle,
  wrongModeMessage,
  type CycleDetectionResult,
  type VertexVisitState,
} from './cycleDetectionShared'
import {
  orderedNeighborIds,
  serializeGraphSnapshot,
  type TraversalEdge,
} from './traversalShared'

const ALGORITHM = 'directed-dfs' as const

function emptyStates(
  vertices: readonly VertexId[],
): Map<VertexId, VertexVisitState> {
  const states = new Map<VertexId, VertexVisitState>()
  for (const vertex of vertices) states.set(vertex, 'unvisited')
  return states
}

function result(
  hasCycle: boolean,
  cycle: readonly VertexId[],
  status: CycleDetectionResult['status'],
  message: string,
): CycleDetectionResult {
  return {
    hasCycle,
    cycle,
    status,
    message,
    algorithm: ALGORITHM,
  }
}

/**
 * True when the directed graph contains at least one directed cycle.
 * Undirected input returns false with status `wrong-mode` via `findDirectedCycle`.
 */
export function hasDirectedCycle(snapshot: GraphSnapshot): boolean {
  return findDirectedCycle(snapshot).hasCycle
}

/**
 * Find one directed cycle (vertex list that starts and ends on the same vertex),
 * or an empty cycle when the graph is acyclic / empty / undirected.
 */
export function findDirectedCycle(
  snapshot: GraphSnapshot,
): CycleDetectionResult {
  const vertices = getVertices(snapshot)
  if (!snapshot.directed) {
    return result(false, [], 'wrong-mode', wrongModeMessage(ALGORITHM))
  }
  if (vertices.length === 0) {
    return result(false, [], 'empty', 'Empty directed graph. No cycle.')
  }

  const states = emptyStates(vertices)
  const path: VertexId[] = []
  let found: VertexId[] | null = null

  const visit = (vertex: VertexId) => {
    states.set(vertex, 'visiting')
    path.push(vertex)

    for (const neighbor of orderedNeighborIds(snapshot, vertex)) {
      if (found) return
      const state = states.get(neighbor) ?? 'unvisited'
      if (state === 'visiting') {
        found = reconstructDirectedCycle(path, vertex, neighbor)
        return
      }
      if (state === 'unvisited') {
        visit(neighbor)
        if (found) return
      }
    }

    path.pop()
    states.set(vertex, 'visited')
  }

  for (const vertex of vertices) {
    if (found) break
    if ((states.get(vertex) ?? 'unvisited') === 'unvisited') {
      visit(vertex)
    }
  }

  if (found) {
    return result(true, found, 'cycle', cycleFoundMessage(found))
  }
  return result(false, [], 'acyclic', acyclicMessage(ALGORITHM))
}

type Frame = {
  vertex: VertexId
  nextNeighborIndex: number
  entered: boolean
}

/**
 * Immutable playback frames for directed DFS cycle detection.
 * The recursion stack is the active path. Gray vertices are visiting.
 */
export function buildDirectedCycleSteps(
  snapshot: GraphSnapshot,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const vertices = getVertices(snapshot)
  const graphSnapshot = serializeGraphSnapshot(snapshot)
  let counter = 0
  const nextId = (phase: string) => {
    counter += 1
    return `dir-cycle-${phase}-${counter}`
  }

  if (!snapshot.directed) {
    const message = wrongModeMessage(ALGORITHM)
    pushCycleStep(steps, {
      id: nextId('wrong-mode'),
      title: 'Directed graph required',
      explanation:
        'Directed cycle detection watches for a back edge into the recursion stack. An undirected edge does not name a direction, so this algorithm refuses the graph.',
      detail: message,
      algorithm: ALGORITHM,
      phase: 'wrong-mode',
      status: 'wrong-mode',
      graphSnapshot,
      states: {},
      parents: {},
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: null,
      examinedEdges: [],
      message,
      hasCycle: false,
      complete: true,
    })
    return steps
  }

  const states = emptyStates(vertices)
  const path: VertexId[] = []
  const visitedList: VertexId[] = []
  const examined: TraversalEdge[] = []
  let cycle: VertexId[] = []
  let found = false

  pushCycleStep(steps, {
    id: nextId('initialize'),
    title: 'Directed DFS cycle detection',
    explanation:
      'Each vertex starts unvisited. Entering a vertex marks it visiting (on the recursion stack). Leaving it marks it visited. An edge into a visiting vertex is a directed cycle.',
    detail:
      vertices.length === 0
        ? 'The directed graph has no vertices.'
        : 'Roots follow insertion order. Neighbors follow sorted id order.',
    algorithm: ALGORITHM,
    phase: 'initialize',
    status: 'running',
    graphSnapshot,
    states: new Map(states),
    parents: {},
    recursionStack: [],
    queue: [],
    visited: [],
    cycle: [],
    activeEdge: null,
    examinedEdges: [],
    message: 'Three states: unvisited, visiting, visited.',
    hasCycle: false,
    complete: false,
  })

  if (vertices.length === 0) {
    pushCycleStep(steps, {
      id: nextId('acyclic'),
      title: 'Empty graph',
      explanation: 'An empty directed graph has no cycle.',
      algorithm: ALGORITHM,
      phase: 'acyclic',
      status: 'empty',
      graphSnapshot,
      states: {},
      parents: {},
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: null,
      examinedEdges: [],
      message: 'Empty directed graph. No cycle.',
      hasCycle: false,
      complete: true,
    })
    return steps
  }

  const frames: Frame[] = []

  const snapshotParents = () => {
    const parents: Record<string, string | null> = {}
    for (let i = 0; i < path.length; i += 1) {
      parents[path[i]!] = i === 0 ? null : path[i - 1]!
    }
    return parents
  }

  const pushFrame = (
    fields: Omit<
      Parameters<typeof pushCycleStep>[1],
      | 'algorithm'
      | 'graphSnapshot'
      | 'states'
      | 'parents'
      | 'recursionStack'
      | 'queue'
      | 'visited'
      | 'cycle'
      | 'examinedEdges'
      | 'hasCycle'
    > & {
      currentVertex?: VertexId | null
      parentVertex?: VertexId | null
      activeEdge: TraversalEdge | null
    },
  ) => {
    pushCycleStep(steps, {
      ...fields,
      algorithm: ALGORITHM,
      graphSnapshot,
      states: new Map(states),
      parents: snapshotParents(),
      recursionStack: [...path],
      queue: [],
      visited: [...visitedList],
      cycle: [...cycle],
      examinedEdges: [...examined],
      hasCycle: found,
    })
  }

  for (const root of vertices) {
    if (found) break
    if ((states.get(root) ?? 'unvisited') !== 'unvisited') continue

    if (visitedList.length > 0) {
      pushFrame({
        id: nextId('next-component'),
        title: 'Next component',
        explanation: `Vertex ${root} is still unvisited. Directed DFS resumes there so disconnected parts are covered.`,
        phase: 'next-component',
        status: 'running',
        currentVertex: root,
        parentVertex: null,
        activeEdge: null,
        message: `Start component at ${root}.`,
        complete: false,
      })
    }

    frames.push({ vertex: root, nextNeighborIndex: 0, entered: false })

    while (frames.length > 0 && !found) {
      const frame = frames[frames.length - 1]!
      const vertex = frame.vertex

      if (!frame.entered) {
        frame.entered = true
        states.set(vertex, 'visiting')
        path.push(vertex)
        pushFrame({
          id: nextId('enter'),
          title: `Enter ${vertex}`,
          explanation: `Mark ${vertex} visiting and push it onto the recursion stack. Outgoing edges will be explored next.`,
          phase: 'enter',
          status: 'running',
          currentVertex: vertex,
          parentVertex: path.length >= 2 ? path[path.length - 2]! : null,
          activeEdge: null,
          message: `Recursion stack: ${path.join(' → ') || '[]'}`,
          complete: false,
        })
      }

      const neighbors = orderedNeighborIds(snapshot, vertex)
      if (frame.nextNeighborIndex >= neighbors.length) {
        path.pop()
        frames.pop()
        states.set(vertex, 'visited')
        visitedList.push(vertex)
        pushFrame({
          id: nextId('mark-visited'),
          title: `Finish ${vertex}`,
          explanation: `All outgoing edges of ${vertex} are done. Mark it visited and pop it from the recursion stack. A later edge into ${vertex} is not a cycle.`,
          phase: 'mark-visited',
          status: 'running',
          currentVertex: vertex,
          parentVertex: path.length > 0 ? path[path.length - 1]! : null,
          activeEdge: null,
          message: `${vertex} is fully processed.`,
          complete: false,
        })
        continue
      }

      const neighbor = neighbors[frame.nextNeighborIndex]!
      frame.nextNeighborIndex += 1
      const edge: TraversalEdge = { from: vertex, to: neighbor }
      examined.push(edge)
      const state = states.get(neighbor) ?? 'unvisited'

      if (state === 'visiting') {
        cycle = reconstructDirectedCycle(path, vertex, neighbor)
        found = true
        const phase = vertex === neighbor ? 'self-loop' : 'back-edge'
        pushFrame({
          id: nextId(phase),
          title: vertex === neighbor ? 'Self-loop' : 'Back edge',
          explanation:
            vertex === neighbor
              ? `${vertex} → ${vertex} is a directed cycle of length 1. The vertex is visiting while its own edge is explored.`
              : `${vertex} → ${neighbor} points at a vertex still on the recursion stack. That back edge closes a directed cycle.`,
          phase,
          status: 'cycle',
          currentVertex: vertex,
          parentVertex: path.length >= 2 ? path[path.length - 2]! : null,
          activeEdge: edge,
          message: cycleFoundMessage(cycle),
          complete: true,
        })
        break
      }

      if (state === 'visited') {
        pushFrame({
          id: nextId('skip-finished'),
          title: `Skip ${neighbor}`,
          explanation: `${neighbor} is already visited (black). An edge into a finished vertex is a forward or cross edge, not a directed cycle.`,
          phase: 'skip-finished',
          status: 'running',
          currentVertex: vertex,
          parentVertex: path.length >= 2 ? path[path.length - 2]! : null,
          activeEdge: edge,
          message: `${vertex} → ${neighbor} is safe.`,
          complete: false,
        })
        continue
      }

      pushFrame({
        id: nextId('explore'),
        title: `Explore ${vertex} → ${neighbor}`,
        explanation: `${neighbor} is unvisited. Descend into it before finishing ${vertex}.`,
        phase: 'explore',
        status: 'running',
        currentVertex: vertex,
        parentVertex: path.length >= 2 ? path[path.length - 2]! : null,
        activeEdge: edge,
        message: `Follow ${vertex} → ${neighbor}.`,
        complete: false,
      })
      frames.push({
        vertex: neighbor,
        nextNeighborIndex: 0,
        entered: false,
      })
    }
  }

  if (!found) {
    pushFrame({
      id: nextId('acyclic'),
      title: 'No directed cycle',
      explanation:
        'Every vertex was finished without a back edge into the recursion stack. The directed graph is acyclic.',
      phase: 'acyclic',
      status: 'acyclic',
      currentVertex: null,
      parentVertex: null,
      activeEdge: null,
      message: acyclicMessage(ALGORITHM),
      complete: true,
    })
  }

  return steps
}
