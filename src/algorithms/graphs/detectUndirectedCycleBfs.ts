/**
 * Undirected cycle detection via BFS with parent tracking.
 *
 * A FIFO queue expands the frontier level by level. When a neighbor is already
 * visited and is not the current vertex's parent, that edge closes a cycle.
 * Self-loops are cycles.
 *
 * Roots follow insertion order. Neighbors follow sorted id order.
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
  reconstructUndirectedCycle,
  wrongModeMessage,
  type CycleDetectionResult,
  type VertexVisitState,
} from './cycleDetectionShared'
import {
  orderedNeighborIds,
  serializeGraphSnapshot,
  type TraversalEdge,
} from './traversalShared'

const ALGORITHM = 'undirected-bfs' as const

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

export function hasUndirectedCycleBfs(snapshot: GraphSnapshot): boolean {
  return findUndirectedCycleBfs(snapshot).hasCycle
}

export function findUndirectedCycleBfs(
  snapshot: GraphSnapshot,
): CycleDetectionResult {
  const vertices = getVertices(snapshot)
  if (snapshot.directed) {
    return result(false, [], 'wrong-mode', wrongModeMessage(ALGORITHM))
  }
  if (vertices.length === 0) {
    return result(false, [], 'empty', 'Empty undirected graph. No cycle.')
  }

  const states = emptyStates(vertices)
  const parents = new Map<VertexId, VertexId | null>()
  let found: VertexId[] | null = null

  for (const root of vertices) {
    if (found) break
    if ((states.get(root) ?? 'unvisited') !== 'unvisited') continue

    const queue: VertexId[] = [root]
    states.set(root, 'visiting')
    parents.set(root, null)

    let head = 0
    while (head < queue.length && !found) {
      const vertex = queue[head]!
      head += 1
      const parent = parents.get(vertex) ?? null

      for (const neighbor of orderedNeighborIds(snapshot, vertex)) {
        if (neighbor === parent) continue
        const state = states.get(neighbor) ?? 'unvisited'
        if (state === 'unvisited') {
          states.set(neighbor, 'visiting')
          parents.set(neighbor, vertex)
          queue.push(neighbor)
        } else {
          found = reconstructUndirectedCycle(parents, vertex, neighbor)
          break
        }
      }

      states.set(vertex, 'visited')
    }
  }

  if (found) {
    return result(true, found, 'cycle', cycleFoundMessage(found))
  }
  return result(false, [], 'acyclic', acyclicMessage(ALGORITHM))
}

export function buildUndirectedCycleBfsSteps(
  snapshot: GraphSnapshot,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const vertices = getVertices(snapshot)
  const graphSnapshot = serializeGraphSnapshot(snapshot)
  let counter = 0
  const nextId = (phase: string) => {
    counter += 1
    return `undir-bfs-${phase}-${counter}`
  }

  if (snapshot.directed) {
    const message = wrongModeMessage(ALGORITHM)
    pushCycleStep(steps, {
      id: nextId('wrong-mode'),
      title: 'Undirected graph required',
      explanation:
        'Undirected BFS cycle detection uses a queue and parent map. Directed cycles need the recursion-stack DFS rule.',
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
  const parents = new Map<VertexId, VertexId | null>()
  const visitedList: VertexId[] = []
  const examined: TraversalEdge[] = []
  let cycle: VertexId[] = []
  let found = false

  pushCycleStep(steps, {
    id: nextId('initialize'),
    title: 'Undirected BFS cycle detection',
    explanation:
      'A FIFO queue expands neighbors level by level. Parent tracking skips the edge you arrived on. A visited non-parent neighbor means a cycle.',
    detail:
      vertices.length === 0
        ? 'The undirected graph has no vertices.'
        : 'Roots follow insertion order. Neighbors follow sorted id order.',
    algorithm: ALGORITHM,
    phase: 'initialize',
    status: 'running',
    graphSnapshot,
    states: new Map(states),
    parents: new Map(parents),
    recursionStack: [],
    queue: [],
    visited: [],
    cycle: [],
    activeEdge: null,
    examinedEdges: [],
    message: 'Queue + parent map.',
    hasCycle: false,
    complete: false,
  })

  if (vertices.length === 0) {
    pushCycleStep(steps, {
      id: nextId('acyclic'),
      title: 'Empty graph',
      explanation: 'An empty undirected graph has no cycle.',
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
      message: 'Empty undirected graph. No cycle.',
      hasCycle: false,
      complete: true,
    })
    return steps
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
      queue: readonly VertexId[]
    },
  ) => {
    pushCycleStep(steps, {
      ...fields,
      algorithm: ALGORITHM,
      graphSnapshot,
      states: new Map(states),
      parents: new Map(parents),
      recursionStack: [],
      visited: [...visitedList],
      cycle: [...cycle],
      examinedEdges: [...examined],
      hasCycle: found,
    })
  }

  for (const root of vertices) {
    if (found) break
    if ((states.get(root) ?? 'unvisited') !== 'unvisited') continue

    const queue: VertexId[] = []
    let head = 0

    if (visitedList.length > 0) {
      pushFrame({
        id: nextId('next-component'),
        title: 'Next component',
        explanation: `Resume BFS at unvisited vertex ${root}.`,
        phase: 'next-component',
        status: 'running',
        currentVertex: root,
        parentVertex: null,
        activeEdge: null,
        queue: [],
        message: `Start component at ${root}.`,
        complete: false,
      })
    }

    states.set(root, 'visiting')
    parents.set(root, null)
    queue.push(root)
    pushFrame({
      id: nextId('enqueue'),
      title: `Seed ${root}`,
      explanation: `Enqueue ${root} as the component root with no parent.`,
      phase: 'enqueue',
      status: 'running',
      currentVertex: root,
      parentVertex: null,
      activeEdge: null,
      queue: [...queue],
      message: `Queue: [${queue.join(', ')}]`,
      complete: false,
    })

    while (head < queue.length && !found) {
      const vertex = queue[head]!
      head += 1
      const liveQueue = queue.slice(head)
      const parent = parents.get(vertex) ?? null

      pushFrame({
        id: nextId('dequeue'),
        title: `Dequeue ${vertex}`,
        explanation:
          parent === null
            ? `Process ${vertex} from the front of the queue.`
            : `Process ${vertex}. Its parent is ${parent} — that edge is not a cycle.`,
        phase: 'dequeue',
        status: 'running',
        currentVertex: vertex,
        parentVertex: parent,
        activeEdge: null,
        queue: liveQueue,
        message: `Current: ${vertex}`,
        complete: false,
      })

      for (const neighbor of orderedNeighborIds(snapshot, vertex)) {
        const edge: TraversalEdge = { from: vertex, to: neighbor }
        examined.push(edge)

        if (neighbor === parent) {
          pushFrame({
            id: nextId('skip-parent'),
            title: `Skip parent ${neighbor}`,
            explanation: `${vertex} — ${neighbor} is the arrival edge. Ignore it.`,
            phase: 'skip-parent',
            status: 'running',
            currentVertex: vertex,
            parentVertex: parent,
            activeEdge: edge,
            queue: queue.slice(head),
            message: 'Parent edge ignored.',
            complete: false,
          })
          continue
        }

        const state = states.get(neighbor) ?? 'unvisited'
        if (state === 'unvisited') {
          states.set(neighbor, 'visiting')
          parents.set(neighbor, vertex)
          queue.push(neighbor)
          pushFrame({
            id: nextId('enqueue'),
            title: `Enqueue ${neighbor}`,
            explanation: `${neighbor} is new. Set parent(${neighbor}) = ${vertex} and enqueue it.`,
            phase: 'enqueue',
            status: 'running',
            currentVertex: vertex,
            parentVertex: parent,
            activeEdge: edge,
            queue: queue.slice(head),
            message: `parent(${neighbor}) = ${vertex}`,
            complete: false,
          })
        } else {
          cycle = reconstructUndirectedCycle(parents, vertex, neighbor)
          found = true
          const phase = vertex === neighbor ? 'self-loop' : 'back-edge'
          pushFrame({
            id: nextId(phase),
            title: vertex === neighbor ? 'Self-loop' : 'Cycle-forming edge',
            explanation:
              vertex === neighbor
                ? `${vertex} — ${vertex} is a self-loop.`
                : `${neighbor} is already visited and is not the parent of ${vertex}. The edge ${vertex} — ${neighbor} closes a cycle.`,
            phase,
            status: 'cycle',
            currentVertex: vertex,
            parentVertex: parent,
            activeEdge: edge,
            queue: queue.slice(head),
            message: cycleFoundMessage(cycle),
            complete: true,
          })
          break
        }
      }

      if (found) break
      states.set(vertex, 'visited')
      visitedList.push(vertex)
      pushFrame({
        id: nextId('mark-visited'),
        title: `Finish ${vertex}`,
        explanation: `All neighbors of ${vertex} are handled. Mark it visited.`,
        phase: 'mark-visited',
        status: 'running',
        currentVertex: vertex,
        parentVertex: parent,
        activeEdge: null,
        queue: queue.slice(head),
        message: `${vertex} is fully processed.`,
        complete: false,
      })
    }
  }

  if (!found) {
    pushFrame({
      id: nextId('acyclic'),
      title: 'No undirected cycle',
      explanation:
        'The queue emptied in every component without finding a non-parent visited neighbor.',
      phase: 'acyclic',
      status: 'acyclic',
      currentVertex: null,
      parentVertex: null,
      activeEdge: null,
      queue: [],
      message: acyclicMessage(ALGORITHM),
      complete: true,
    })
  }

  return steps
}
