/**
 * Disjoint Set Union (Union-Find) with configurable optimizations.
 *
 * Default configuration matches the classic production setup used by
 * Cycle Detection and Kruskal: path compression + union by rank.
 *
 * Educational modes can disable path compression and switch the union
 * strategy to naive attach or union by size — without changing the default
 * API that existing algorithms already call.
 *
 * Standard Union-Find cycle detection is for undirected graphs: walk each
 * undirected edge once; if both endpoints already share a root, that edge
 * closes a cycle; otherwise unite the sets.
 *
 * Directed cycle detection needs DFS with a recursion stack — Union-Find does
 * not replace that. Path compression and union by rank/size make a sequence of
 * operations nearly O(α(V)), where α is the inverse Ackermann function.
 *
 * Independent of React. Does not mutate the input graph.
 */

import {
  getEdges,
  getVertices,
  type GraphSnapshot,
  type VertexId,
} from '../data-structures/graph'
import type { VisualizationStep } from '../../components/visualizations/types'
import {
  acyclicMessage,
  cycleFoundMessage,
  pushCycleStep,
  wrongModeMessage,
  type CycleDetectionResult,
} from './cycleDetectionShared'
import { serializeGraphSnapshot, type TraversalEdge } from './traversalShared'

const ALGORITHM = 'union-find' as const

/** How roots are chosen when two sets merge. */
export type UnionStrategy = 'rank' | 'size' | 'naive'

export type UnionFindOptions = {
  /**
   * When true (default), `find` flattens parent pointers toward the root.
   * Disable to demonstrate tall trees and path compression contrasts.
   */
  readonly pathCompression?: boolean
  /**
   * Merge policy. Default `'rank'` preserves Cycle Detection / Kruskal behavior.
   * `'size'` attaches the smaller component under the larger.
   * `'naive'` always attaches the second root under the first (no balancing).
   */
  readonly unionStrategy?: UnionStrategy
}

export type UnionFindSnapshot = {
  readonly parents: Readonly<Record<string, string>>
  readonly ranks: Readonly<Record<string, number>>
  readonly sizes: Readonly<Record<string, number>>
  readonly components: number
  readonly pathCompression: boolean
  readonly unionStrategy: UnionStrategy
  readonly elements: readonly string[]
}

/**
 * Mutable Union-Find structure. Create one per run; do not share across graphs.
 */
export class UnionFind {
  private readonly parent = new Map<VertexId, VertexId>()
  private readonly rank = new Map<VertexId, number>()
  private readonly size = new Map<VertexId, number>()
  private readonly elements: VertexId[]
  private components: number
  private readonly pathCompression: boolean
  private readonly unionStrategy: UnionStrategy

  constructor(
    vertices: readonly VertexId[],
    options: UnionFindOptions = {},
  ) {
    this.pathCompression = options.pathCompression ?? true
    this.unionStrategy = options.unionStrategy ?? 'rank'
    this.elements = [...vertices]
    this.components = vertices.length
    for (const vertex of vertices) {
      this.parent.set(vertex, vertex)
      this.rank.set(vertex, 0)
      this.size.set(vertex, 1)
    }
  }

  getPathCompression(): boolean {
    return this.pathCompression
  }

  getUnionStrategy(): UnionStrategy {
    return this.unionStrategy
  }

  getElements(): readonly VertexId[] {
    return this.elements
  }

  /** Root of `vertex`. Applies path compression when enabled. */
  find(vertex: VertexId): VertexId {
    const parent = this.parent.get(vertex)
    if (parent === undefined) {
      throw new Error(`Unknown vertex: ${vertex}`)
    }
    if (parent === vertex) return vertex
    const root = this.find(parent)
    if (this.pathCompression) {
      this.parent.set(vertex, root)
    }
    return root
  }

  /**
   * Find without mutating parent pointers — used to show the path before
   * compression in educational step builders.
   */
  findWithoutCompression(vertex: VertexId): {
    root: VertexId
    path: VertexId[]
  } {
    const path: VertexId[] = []
    let cursor = vertex
    while (true) {
      path.push(cursor)
      const parent = this.parent.get(cursor)
      if (parent === undefined) {
        throw new Error(`Unknown vertex: ${cursor}`)
      }
      if (parent === cursor) {
        return { root: cursor, path }
      }
      cursor = parent
    }
  }

  /**
   * Unite the sets of `a` and `b`. Returns true when a merge happened.
   * Strategy depends on constructor options (default: union by rank).
   */
  union(a: VertexId, b: VertexId): boolean {
    const rootA = this.find(a)
    const rootB = this.find(b)
    if (rootA === rootB) return false

    const sizeA = this.size.get(rootA) ?? 1
    const sizeB = this.size.get(rootB) ?? 1

    if (this.unionStrategy === 'naive') {
      // Always attach the second root under the first — can build tall chains.
      this.parent.set(rootB, rootA)
      this.size.set(rootA, sizeA + sizeB)
    } else if (this.unionStrategy === 'size') {
      if (sizeA < sizeB) {
        this.parent.set(rootA, rootB)
        this.size.set(rootB, sizeA + sizeB)
      } else {
        this.parent.set(rootB, rootA)
        this.size.set(rootA, sizeA + sizeB)
      }
    } else {
      // Union by rank (default). Size is kept in sync for educational snapshots.
      const rankA = this.rank.get(rootA) ?? 0
      const rankB = this.rank.get(rootB) ?? 0
      if (rankA < rankB) {
        this.parent.set(rootA, rootB)
        this.size.set(rootB, sizeA + sizeB)
      } else if (rankA > rankB) {
        this.parent.set(rootB, rootA)
        this.size.set(rootA, sizeA + sizeB)
      } else {
        this.parent.set(rootB, rootA)
        this.rank.set(rootA, rankA + 1)
        this.size.set(rootA, sizeA + sizeB)
      }
    }

    this.components -= 1
    return true
  }

  connected(a: VertexId, b: VertexId): boolean {
    return this.find(a) === this.find(b)
  }

  getParentArray(): Readonly<Record<string, string>> {
    const record: Record<string, string> = {}
    for (const [vertex, parent] of this.parent) {
      record[vertex] = parent
    }
    return record
  }

  getRankArray(): Readonly<Record<string, number>> {
    const record: Record<string, number> = {}
    for (const [vertex, value] of this.rank) {
      record[vertex] = value
    }
    return record
  }

  /** Component sizes keyed by element. Meaningful at roots; children keep stale leaf sizes. */
  getSizeArray(): Readonly<Record<string, number>> {
    const record: Record<string, number> = {}
    for (const [vertex, value] of this.size) {
      record[vertex] = value
    }
    return record
  }

  /** Size of the component containing `vertex` (looks up the root’s size). */
  getComponentSize(vertex: VertexId): number {
    const root = this.findWithoutCompression(vertex).root
    return this.size.get(root) ?? 1
  }

  getComponentsCount(): number {
    return this.components
  }

  /** Current root representatives (one per component). */
  getRoots(): VertexId[] {
    const roots: VertexId[] = []
    for (const vertex of this.elements) {
      const { root } = this.findWithoutCompression(vertex)
      if (root === vertex) roots.push(vertex)
    }
    return roots
  }

  /** All members of the component that contains `vertex`. */
  getComponentMembers(vertex: VertexId): VertexId[] {
    const { root } = this.findWithoutCompression(vertex)
    const members: VertexId[] = []
    for (const element of this.elements) {
      if (this.findWithoutCompression(element).root === root) {
        members.push(element)
      }
    }
    return members
  }

  /** Restore every element to its own set without reallocating the instance. */
  reset(): void {
    this.components = this.elements.length
    for (const vertex of this.elements) {
      this.parent.set(vertex, vertex)
      this.rank.set(vertex, 0)
      this.size.set(vertex, 1)
    }
  }

  snapshot(): UnionFindSnapshot {
    return {
      parents: this.getParentArray(),
      ranks: this.getRankArray(),
      sizes: this.getSizeArray(),
      components: this.components,
      pathCompression: this.pathCompression,
      unionStrategy: this.unionStrategy,
      elements: [...this.elements],
    }
  }

  /** Rebuild a mutable structure from an immutable educational snapshot. */
  static fromSnapshot(snapshot: UnionFindSnapshot): UnionFind {
    const dsu = new UnionFind(snapshot.elements, {
      pathCompression: snapshot.pathCompression,
      unionStrategy: snapshot.unionStrategy,
    })
    for (const element of snapshot.elements) {
      const parent = snapshot.parents[element]
      if (parent !== undefined) {
        dsu.parent.set(element, parent)
      }
      const rank = snapshot.ranks[element]
      if (rank !== undefined) {
        dsu.rank.set(element, rank)
      }
      const size = snapshot.sizes[element]
      if (size !== undefined) {
        dsu.size.set(element, size)
      }
    }
    dsu.components = snapshot.components
    return dsu
  }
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
 * Undirected Union-Find cycle detection.
 * Returns a two-vertex cycle `[u, v, u]` for the first redundant edge, or
 * `[v, v]` for a self-loop.
 */
export function findUndirectedCycleUnionFind(
  snapshot: GraphSnapshot,
): CycleDetectionResult {
  const vertices = getVertices(snapshot)
  if (snapshot.directed) {
    return result(false, [], 'wrong-mode', wrongModeMessage(ALGORITHM))
  }
  if (vertices.length === 0) {
    return result(false, [], 'empty', 'Empty undirected graph. No cycle.')
  }

  const dsu = new UnionFind(vertices)
  for (const edge of getEdges(snapshot)) {
    if (edge.from === edge.to) {
      const cycle = [edge.from, edge.to]
      return result(true, cycle, 'cycle', cycleFoundMessage(cycle))
    }
    if (dsu.connected(edge.from, edge.to)) {
      const cycle = [edge.from, edge.to, edge.from]
      return result(true, cycle, 'cycle', cycleFoundMessage(cycle))
    }
    dsu.union(edge.from, edge.to)
  }

  return result(false, [], 'acyclic', acyclicMessage(ALGORITHM))
}

export function hasUndirectedCycleUnionFind(snapshot: GraphSnapshot): boolean {
  return findUndirectedCycleUnionFind(snapshot).hasCycle
}

/**
 * Educational step-by-step Union-Find cycle detection on an undirected graph.
 * Each find shows the parent climb; union shows the merge by rank.
 */
export function buildUnionFindCycleSteps(
  snapshot: GraphSnapshot,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const vertices = getVertices(snapshot)
  const graphSnapshot = serializeGraphSnapshot(snapshot)
  let counter = 0
  const nextId = (phase: string) => {
    counter += 1
    return `uf-cycle-${phase}-${counter}`
  }

  if (snapshot.directed) {
    const message = wrongModeMessage(ALGORITHM)
    pushCycleStep(steps, {
      id: nextId('wrong-mode'),
      title: 'Undirected graph required',
      explanation:
        'Standard Union-Find cycle detection walks undirected edges. A directed cycle needs DFS with a recursion stack — Union-Find does not detect directed cycles in general.',
      detail: message,
      algorithm: ALGORITHM,
      phase: 'wrong-mode',
      status: 'wrong-mode',
      graphSnapshot,
      states: {},
      parents: {},
      ranks: {},
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: null,
      examinedEdges: [],
      message,
      hasCycle: false,
      componentsCount: 0,
      complete: true,
    })
    return steps
  }

  const dsu = new UnionFind(vertices)
  const examined: TraversalEdge[] = []
  let cycle: VertexId[] = []
  let found = false

  const parentRecord = () => dsu.getParentArray()
  const rankRecord = () => dsu.getRankArray()

  pushCycleStep(steps, {
    id: nextId('initialize'),
    title: 'Initialize disjoint sets',
    explanation:
      vertices.length === 0
        ? 'No vertices. There are no sets to unite.'
        : 'Each vertex starts in its own set: parent[v] = v and rank[v] = 0. Components equal the number of vertices.',
    detail:
      'Union-Find cycle detection is for undirected graphs. Path compression and union by rank keep operations nearly constant time — O(α(V)).',
    algorithm: ALGORITHM,
    phase: 'initialize',
    status: 'running',
    graphSnapshot,
    states: {},
    parents: parentRecord(),
    ranks: rankRecord(),
    recursionStack: [],
    queue: [],
    visited: [],
    cycle: [],
    activeEdge: null,
    examinedEdges: [],
    message:
      vertices.length === 0
        ? 'Empty graph.'
        : `${vertices.length} components: ${vertices.join(', ')}`,
    hasCycle: false,
    componentsCount: dsu.getComponentsCount(),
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
      ranks: {},
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: null,
      examinedEdges: [],
      message: 'Empty undirected graph. No cycle.',
      hasCycle: false,
      componentsCount: 0,
      complete: true,
    })
    return steps
  }

  for (const edge of getEdges(snapshot)) {
    const active: TraversalEdge = { from: edge.from, to: edge.to }
    examined.push(active)

    if (edge.from === edge.to) {
      cycle = [edge.from, edge.to]
      found = true
      pushCycleStep(steps, {
        id: nextId('self-loop'),
        title: 'Self-loop',
        explanation: `${edge.from} — ${edge.from} is already a cycle. Union-Find does not need a find.`,
        algorithm: ALGORITHM,
        phase: 'self-loop',
        status: 'cycle',
        currentVertex: edge.from,
        parentVertex: null,
        graphSnapshot,
        states: {},
        parents: parentRecord(),
        ranks: rankRecord(),
        recursionStack: [],
        queue: [],
        visited: [],
        cycle,
        activeEdge: active,
        examinedEdges: [...examined],
        message: cycleFoundMessage(cycle),
        hasCycle: true,
        componentsCount: dsu.getComponentsCount(),
        complete: true,
      })
      break
    }

    const beforeA = dsu.findWithoutCompression(edge.from)
    pushCycleStep(steps, {
      id: nextId('find'),
      title: `Find(${edge.from})`,
      explanation: `Climb parents from ${edge.from}: ${beforeA.path.join(' → ')}. Root is ${beforeA.root}.`,
      detail: 'Path compression will point every node on this climb at the root on the live find.',
      algorithm: ALGORITHM,
      phase: 'find',
      status: 'running',
      currentVertex: edge.from,
      parentVertex: null,
      graphSnapshot,
      states: {},
      parents: parentRecord(),
      ranks: rankRecord(),
      recursionStack: beforeA.path,
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: active,
      examinedEdges: [...examined],
      message: `find(${edge.from}) = ${beforeA.root}`,
      hasCycle: false,
      componentsCount: dsu.getComponentsCount(),
      complete: false,
    })
    const rootA = dsu.find(edge.from)
    if (beforeA.path.length > 1) {
      pushCycleStep(steps, {
        id: nextId('path-compress'),
        title: `Path compress ${edge.from}`,
        explanation: `Point every vertex on the find path at root ${rootA}. Later finds are shorter.`,
        algorithm: ALGORITHM,
        phase: 'path-compress',
        status: 'running',
        currentVertex: edge.from,
        parentVertex: rootA,
        graphSnapshot,
        states: {},
        parents: parentRecord(),
        ranks: rankRecord(),
        recursionStack: beforeA.path,
        queue: [],
        visited: [],
        cycle: [],
        activeEdge: active,
        examinedEdges: [...examined],
        message: `parent[*] → ${rootA} along the path`,
        hasCycle: false,
        componentsCount: dsu.getComponentsCount(),
        complete: false,
      })
    }

    const beforeB = dsu.findWithoutCompression(edge.to)
    pushCycleStep(steps, {
      id: nextId('find'),
      title: `Find(${edge.to})`,
      explanation: `Climb parents from ${edge.to}: ${beforeB.path.join(' → ')}. Root is ${beforeB.root}.`,
      detail: 'Path compression will point every node on this climb at the root on the live find.',
      algorithm: ALGORITHM,
      phase: 'find',
      status: 'running',
      currentVertex: edge.to,
      parentVertex: null,
      graphSnapshot,
      states: {},
      parents: parentRecord(),
      ranks: rankRecord(),
      recursionStack: beforeB.path,
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: active,
      examinedEdges: [...examined],
      message: `find(${edge.to}) = ${beforeB.root}`,
      hasCycle: false,
      componentsCount: dsu.getComponentsCount(),
      complete: false,
    })
    const rootB = dsu.find(edge.to)
    if (beforeB.path.length > 1) {
      pushCycleStep(steps, {
        id: nextId('path-compress'),
        title: `Path compress ${edge.to}`,
        explanation: `Compress the path to root ${rootB}.`,
        algorithm: ALGORITHM,
        phase: 'path-compress',
        status: 'running',
        currentVertex: edge.to,
        parentVertex: rootB,
        graphSnapshot,
        states: {},
        parents: parentRecord(),
        ranks: rankRecord(),
        recursionStack: beforeB.path,
        queue: [],
        visited: [],
        cycle: [],
        activeEdge: active,
        examinedEdges: [...examined],
        message: `parent[*] → ${rootB} along the path`,
        hasCycle: false,
        componentsCount: dsu.getComponentsCount(),
        complete: false,
      })
    }

    if (rootA === rootB) {
      cycle = [edge.from, edge.to, edge.from]
      found = true
      pushCycleStep(steps, {
        id: nextId('same-set'),
        title: 'Same set — cycle',
        explanation: `${edge.from} and ${edge.to} already share root ${rootA}. Adding ${edge.from} — ${edge.to} would connect a component to itself: a cycle.`,
        algorithm: ALGORITHM,
        phase: 'same-set',
        status: 'cycle',
        currentVertex: edge.from,
        parentVertex: edge.to,
        graphSnapshot,
        states: {},
        parents: parentRecord(),
        ranks: rankRecord(),
        recursionStack: [],
        queue: [],
        visited: [],
        cycle,
        activeEdge: active,
        examinedEdges: [...examined],
        message: cycleFoundMessage(cycle),
        hasCycle: true,
        componentsCount: dsu.getComponentsCount(),
        complete: true,
      })
      break
    }

    const rankA = dsu.getRankArray()[rootA] ?? 0
    const rankB = dsu.getRankArray()[rootB] ?? 0
    dsu.union(edge.from, edge.to)
    const newParents = parentRecord()
    const attached =
      newParents[rootA] === rootB
        ? rootA
        : newParents[rootB] === rootA
          ? rootB
          : rootB
    const keeper = attached === rootA ? rootB : rootA

    pushCycleStep(steps, {
      id: nextId('union'),
      title: `Union(${edge.from}, ${edge.to})`,
      explanation:
        rankA === rankB
          ? `Roots ${rootA} and ${rootB} had equal rank ${rankA}. Attach ${rootB} under ${rootA} and bump rank(${rootA}) to ${rankA + 1}.`
          : rankA < rankB
            ? `Rank(${rootA})=${rankA} < rank(${rootB})=${rankB}. Attach ${rootA} under ${rootB}.`
            : `Rank(${rootA})=${rankA} > rank(${rootB})=${rankB}. Attach ${rootB} under ${rootA}.`,
      detail: `Components: ${dsu.getComponentsCount()}. Keeper root: ${keeper}.`,
      algorithm: ALGORITHM,
      phase: 'union',
      status: 'running',
      currentVertex: edge.from,
      parentVertex: edge.to,
      graphSnapshot,
      states: {},
      parents: newParents,
      ranks: rankRecord(),
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: active,
      examinedEdges: [...examined],
      message: `United into root ${keeper}.`,
      hasCycle: false,
      componentsCount: dsu.getComponentsCount(),
      complete: false,
    })
  }

  if (!found) {
    pushCycleStep(steps, {
      id: nextId('acyclic'),
      title: 'No cycle',
      explanation:
        'Every edge united two different sets. The undirected graph is a forest.',
      algorithm: ALGORITHM,
      phase: 'acyclic',
      status: 'acyclic',
      graphSnapshot,
      states: {},
      parents: parentRecord(),
      ranks: rankRecord(),
      recursionStack: [],
      queue: [],
      visited: [],
      cycle: [],
      activeEdge: null,
      examinedEdges: [...examined],
      message: acyclicMessage(ALGORITHM),
      hasCycle: false,
      componentsCount: dsu.getComponentsCount(),
      complete: true,
    })
  }

  return steps
}
