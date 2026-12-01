/**
 * Undirected cycle detection via DFS with parent tracking.
 *
 * An undirected edge back to the DFS parent is the walk you just took — not a
 * cycle. A visited neighbor that is not the parent is a cycle-forming edge.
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

const ALGORITHM = 'undirected-dfs' as const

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

export function hasUndirectedCycleDfs(snapshot: GraphSnapshot): boolean {
  return findUndirectedCycleDfs(snapshot).hasCycle
}

export function findUndirectedCycleDfs(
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

  const visit = (vertex: VertexId, parent: VertexId | null) => {
    states.set(vertex, 'visiting')
    parents.set(vertex, parent)

    for (const neighbor of orderedNeighborIds(snapshot, vertex)) {
      if (found) return
      if (neighbor === parent) continue

      const state = states.get(neighbor) ?? 'unvisited'
      if (state === 'unvisited') {
        visit(neighbor, vertex)
        if (found) return
      } else {
        found = reconstructUndirectedCycle(parents, vertex, neighbor)
        return
      }
    }

    states.set(vertex, 'visited')
  }

  for (const vertex of vertices) {
    if (found) break
    if ((states.get(vertex) ?? 'unvisited') === 'unvisited') {
      visit(vertex, null)
    }
  }

  if (found) {
    return result(true, found, 'cycle', cycleFoundMessage(found))
  }
  return result(false, [], 'acyclic', acyclicMessage(ALGORITHM))
}

type Frame = {
  vertex: VertexId
  parent: VertexId | null
  nextNeighborIndex: number
  entered: boolean
}

export function buildUndirectedCycleDfsSteps(
  snapshot: GraphSnapshot,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const vertices = getVertices(snapshot)
  const graphSnapshot = serializeGraphSnapshot(snapshot)
  let counter = 0
  const nextId = (phase: string) => {
    counter += 1
    return `undir-dfs-${phase}-${counter}`
  }

  if (snapshot.directed) {
    const message = wrongModeMessage(ALGORITHM)
    pushCycleStep(steps, {
      id: nextId('wrong-mode'),
      title: 'Undirected graph required',
      explanation:
        'Undirected DFS cycle detection uses parent tracking. A directed graph needs the three-state recursion-stack rule instead.',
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
  const path: VertexId[] = []
  const visitedList: VertexId[] = []
  const examined: TraversalEdge[] = []
  let cycle: VertexId[] = []
  let found = false

  pushCycleStep(steps, {
    id: nextId('initialize'),
    title: 'Undirected DFS cycle detection',
    explanation:
      'Walk the undirected graph depth-first. The edge back to the parent is not a cycle. A visited neighbor that is not the parent closes a cycle.',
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
    message: 'Parent tracking distinguishes the walk-back from a real cycle.',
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
    },
  ) => {
    pushCycleStep(steps, {
      ...fields,
      algorithm: ALGORITHM,
      graphSnapshot,
      states: new Map(states),
      parents: new Map(parents),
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
        explanation: `Resume at unvisited vertex ${root} so disconnected components are checked.`,
        phase: 'next-component',
        status: 'running',
        currentVertex: root,
        parentVertex: null,
        activeEdge: null,
        message: `Start component at ${root}.`,
        complete: false,
      })
    }

    const frames: Frame[] = [
      { vertex: root, parent: null, nextNeighborIndex: 0, entered: false },
    ]

    while (frames.length > 0 && !found) {
      const frame = frames[frames.length - 1]!
      const { vertex, parent } = frame

      if (!frame.entered) {
        frame.entered = true
        states.set(vertex, 'visiting')
        parents.set(vertex, parent)
        path.push(vertex)
        pushFrame({
          id: nextId('enter'),
          title: `Enter ${vertex}`,
          explanation:
            parent === null
              ? `Start DFS at ${vertex} with no parent.`
              : `Arrive at ${vertex} from parent ${parent}. Mark ${vertex} visiting.`,
          phase: 'enter',
          status: 'running',
          currentVertex: vertex,
          parentVertex: parent,
          activeEdge: parent ? { from: parent, to: vertex } : null,
          message:
            parent === null
              ? `${vertex} is a component root.`
              : `parent(${vertex}) = ${parent}`,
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
          explanation: `Every neighbor of ${vertex} is handled. Mark it visited and backtrack.`,
          phase: 'mark-visited',
          status: 'running',
          currentVertex: vertex,
          parentVertex: parent,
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

      if (neighbor === parent) {
        pushFrame({
          id: nextId('skip-parent'),
          title: `Skip parent ${neighbor}`,
          explanation: `${vertex} — ${neighbor} is the edge back to the parent. That is the walk you took, not a cycle.`,
          phase: 'skip-parent',
          status: 'running',
          currentVertex: vertex,
          parentVertex: parent,
          activeEdge: edge,
          message: 'Parent edge ignored.',
          complete: false,
        })
        continue
      }

      const state = states.get(neighbor) ?? 'unvisited'
      if (state !== 'unvisited') {
        cycle = reconstructUndirectedCycle(parents, vertex, neighbor)
        found = true
        const phase = vertex === neighbor ? 'self-loop' : 'back-edge'
        pushFrame({
          id: nextId(phase),
          title: vertex === neighbor ? 'Self-loop' : 'Cycle-forming edge',
          explanation:
            vertex === neighbor
              ? `${vertex} — ${vertex} is a self-loop: a cycle of length 1.`
              : `${vertex} — ${neighbor} reaches a visited vertex that is not the parent. That closes an undirected cycle.`,
          phase,
          status: 'cycle',
          currentVertex: vertex,
          parentVertex: parent,
          activeEdge: edge,
          message: cycleFoundMessage(cycle),
          complete: true,
        })
        break
      }

      pushFrame({
        id: nextId('explore'),
        title: `Explore ${vertex} — ${neighbor}`,
        explanation: `${neighbor} is unvisited. Descend with parent ${vertex}.`,
        phase: 'explore',
        status: 'running',
        currentVertex: vertex,
        parentVertex: parent,
        activeEdge: edge,
        message: `Follow ${vertex} — ${neighbor}.`,
        complete: false,
      })
      frames.push({
        vertex: neighbor,
        parent: vertex,
        nextNeighborIndex: 0,
        entered: false,
      })
    }
  }

  if (!found) {
    pushFrame({
      id: nextId('acyclic'),
      title: 'No undirected cycle',
      explanation:
        'Every component was explored. The only revisited edges were parent edges, so the graph is a forest.',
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
