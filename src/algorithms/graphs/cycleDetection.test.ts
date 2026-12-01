import { describe, expect, it } from 'vitest'
import {
  addEdge,
  addVertex,
  cloneSnapshot,
  createEmpty,
  getEdges,
  snapshotFromSeed,
  type GraphSnapshot,
} from '../data-structures/graph'
import {
  buildDirectedCycleSteps,
  findDirectedCycle,
  hasDirectedCycle,
} from './detectDirectedCycle'
import {
  buildUndirectedCycleBfsSteps,
  findUndirectedCycleBfs,
  hasUndirectedCycleBfs,
} from './detectUndirectedCycleBfs'
import {
  buildUndirectedCycleDfsSteps,
  findUndirectedCycleDfs,
  hasUndirectedCycleDfs,
} from './detectUndirectedCycleDfs'
import {
  CYCLE_DIRECTED_ACYCLIC,
  CYCLE_DIRECTED_CYCLE,
  CYCLE_DIRECTED_SELF_LOOP,
  CYCLE_EMPTY,
  CYCLE_ISOLATED,
  CYCLE_SINGLE,
  CYCLE_UNDIRECTED_DISCONNECTED,
  CYCLE_UNDIRECTED_SELF_LOOP,
  CYCLE_UNDIRECTED_TREE,
  CYCLE_UNDIRECTED_TRIANGLE,
  reconstructDirectedCycle,
  reconstructUndirectedCycle,
} from './cycleDetectionShared'
import {
  buildUnionFindCycleSteps,
  findUndirectedCycleUnionFind,
  hasUndirectedCycleUnionFind,
  UnionFind,
} from './unionFind'
import {
  parseGraphSnapshot,
  parseStringList,
  serializeGraphSnapshot,
} from './traversalShared'
import type { VisualizationStep } from '../../components/visualizations/types'

function graph(seed: Parameters<typeof snapshotFromSeed>[0]): GraphSnapshot {
  return snapshotFromSeed(seed)
}

function lastStep(steps: readonly VisualizationStep[]): VisualizationStep {
  const step = steps[steps.length - 1]
  expect(step).toBeDefined()
  return step!
}

function metaString(step: VisualizationStep, key: string): string {
  const value = step.meta?.[key]
  expect(typeof value).toBe('string')
  return value as string
}

function expectCycleCloses(cycle: readonly string[]) {
  expect(cycle.length).toBeGreaterThanOrEqual(2)
  expect(cycle[0]).toBe(cycle[cycle.length - 1])
}

describe('directed cycle detection', () => {
  it('finds a directed cycle and returns the cycle path', () => {
    const snapshot = graph(CYCLE_DIRECTED_CYCLE)
    const result = findDirectedCycle(snapshot)
    expect(result.hasCycle).toBe(true)
    expect(hasDirectedCycle(snapshot)).toBe(true)
    expect(result.status).toBe('cycle')
    expectCycleCloses(result.cycle)
    expect(result.cycle).toEqual(['A', 'B', 'C', 'A'])
  })

  it('reports acyclic for a directed DAG', () => {
    const snapshot = graph(CYCLE_DIRECTED_ACYCLIC)
    const result = findDirectedCycle(snapshot)
    expect(result.hasCycle).toBe(false)
    expect(result.cycle).toEqual([])
    expect(result.status).toBe('acyclic')
  })

  it('detects a directed self-loop', () => {
    const snapshot = graph(CYCLE_DIRECTED_SELF_LOOP)
    const result = findDirectedCycle(snapshot)
    expect(result.hasCycle).toBe(true)
    expect(result.cycle).toEqual(['Loop', 'Loop'])
  })

  it('rejects undirected input', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_TRIANGLE)
    const result = findDirectedCycle(snapshot)
    expect(result.hasCycle).toBe(false)
    expect(result.status).toBe('wrong-mode')
  })

  it('handles empty and single-vertex directed graphs', () => {
    const empty = createEmpty({ directed: true })
    expect(findDirectedCycle(empty).status).toBe('empty')
    expect(findDirectedCycle(empty).hasCycle).toBe(false)

    let single = createEmpty({ directed: true })
    single = addVertex(single, 'A').snapshot
    expect(findDirectedCycle(single).hasCycle).toBe(false)
    expect(findDirectedCycle(single).status).toBe('acyclic')
  })

  it('handles disconnected directed components', () => {
    let snapshot = createEmpty({ directed: true })
    for (const vertex of ['A', 'B', 'C', 'D']) {
      snapshot = addVertex(snapshot, vertex).snapshot
    }
    snapshot = addEdge(snapshot, 'A', 'B').snapshot
    snapshot = addEdge(snapshot, 'C', 'D').snapshot
    snapshot = addEdge(snapshot, 'D', 'C').snapshot
    const result = findDirectedCycle(snapshot)
    expect(result.hasCycle).toBe(true)
    expect(result.cycle).toEqual(['C', 'D', 'C'])
  })

  it('does not mutate the original graph', () => {
    const snapshot = graph(CYCLE_DIRECTED_CYCLE)
    const before = serializeGraphSnapshot(snapshot)
    findDirectedCycle(snapshot)
    buildDirectedCycleSteps(snapshot)
    expect(serializeGraphSnapshot(snapshot)).toBe(before)
  })

  it('builds immutable visualization steps that detect the cycle', () => {
    const snapshot = graph(CYCLE_DIRECTED_CYCLE)
    const steps = buildDirectedCycleSteps(snapshot)
    expect(steps.length).toBeGreaterThan(2)
    const final = lastStep(steps)
    expect(final.meta?.hasCycle).toBe(true)
    expect(final.meta?.complete).toBe(true)
    expect(parseStringList(metaString(final, 'cycle'))).toEqual([
      'A',
      'B',
      'C',
      'A',
    ])
    const parsed = parseGraphSnapshot(metaString(final, 'graphSnapshot'))
    expect(parsed.vertices).toEqual(snapshot.vertices)
    expect(cloneSnapshot(snapshot)).toEqual(snapshot)
  })
})

describe('undirected DFS cycle detection', () => {
  it('finds a triangle cycle', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_TRIANGLE)
    const result = findUndirectedCycleDfs(snapshot)
    expect(result.hasCycle).toBe(true)
    expect(hasUndirectedCycleDfs(snapshot)).toBe(true)
    expectCycleCloses(result.cycle)
  })

  it('reports acyclic for a tree', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_TREE)
    const result = findUndirectedCycleDfs(snapshot)
    expect(result.hasCycle).toBe(false)
    expect(result.status).toBe('acyclic')
  })

  it('detects a self-loop', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_SELF_LOOP)
    const result = findUndirectedCycleDfs(snapshot)
    expect(result.hasCycle).toBe(true)
    expect(result.cycle).toEqual(['A', 'A'])
  })

  it('finds a cycle in a disconnected graph', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_DISCONNECTED)
    expect(findUndirectedCycleDfs(snapshot).hasCycle).toBe(true)
  })

  it('handles isolated vertices, single vertex, and empty graph', () => {
    expect(findUndirectedCycleDfs(graph(CYCLE_ISOLATED)).hasCycle).toBe(false)
    expect(findUndirectedCycleDfs(graph(CYCLE_SINGLE)).hasCycle).toBe(false)
    expect(findUndirectedCycleDfs(graph(CYCLE_EMPTY)).status).toBe('empty')
  })

  it('rejects directed input', () => {
    expect(findUndirectedCycleDfs(graph(CYCLE_DIRECTED_CYCLE)).status).toBe(
      'wrong-mode',
    )
  })

  it('does not treat the parent edge as a cycle', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_TREE)
    expect(findUndirectedCycleDfs(snapshot).hasCycle).toBe(false)
    const steps = buildUndirectedCycleDfsSteps(snapshot)
    const skippedParent = steps.some((step) => step.meta?.phase === 'skip-parent')
    expect(skippedParent).toBe(true)
    expect(lastStep(steps).meta?.hasCycle).toBe(false)
  })

  it('reconstructs a cycle path for a triangle', () => {
    const snapshot = graph(CYCLE_UNDIRECTED_TRIANGLE)
    const result = findUndirectedCycleDfs(snapshot)
    expectCycleCloses(result.cycle)
    expect(new Set(result.cycle)).toEqual(new Set(['A', 'B', 'C']))
  })
})

describe('undirected BFS cycle detection', () => {
  it('agrees with DFS on triangle, tree, self-loop, and disconnected', () => {
    const cases = [
      CYCLE_UNDIRECTED_TRIANGLE,
      CYCLE_UNDIRECTED_TREE,
      CYCLE_UNDIRECTED_SELF_LOOP,
      CYCLE_UNDIRECTED_DISCONNECTED,
      CYCLE_ISOLATED,
      CYCLE_SINGLE,
      CYCLE_EMPTY,
    ]
    for (const seed of cases) {
      const snapshot = graph(seed)
      expect(hasUndirectedCycleBfs(snapshot)).toBe(
        hasUndirectedCycleDfs(snapshot),
      )
    }
  })

  it('returns a closed cycle path for a triangle', () => {
    const result = findUndirectedCycleBfs(graph(CYCLE_UNDIRECTED_TRIANGLE))
    expect(result.hasCycle).toBe(true)
    expectCycleCloses(result.cycle)
  })

  it('rejects directed input', () => {
    expect(findUndirectedCycleBfs(graph(CYCLE_DIRECTED_CYCLE)).status).toBe(
      'wrong-mode',
    )
  })

  it('builds steps that enqueue and dequeue', () => {
    const steps = buildUndirectedCycleBfsSteps(graph(CYCLE_UNDIRECTED_TRIANGLE))
    expect(steps.some((step) => step.meta?.phase === 'enqueue')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'dequeue')).toBe(true)
    expect(lastStep(steps).meta?.hasCycle).toBe(true)
  })
})

describe('Union-Find', () => {
  it('tracks connectivity, components, and parent array', () => {
    const dsu = new UnionFind(['A', 'B', 'C', 'D'])
    expect(dsu.getComponentsCount()).toBe(4)
    expect(dsu.connected('A', 'B')).toBe(false)
    expect(dsu.union('A', 'B')).toBe(true)
    expect(dsu.connected('A', 'B')).toBe(true)
    expect(dsu.getComponentsCount()).toBe(3)
    expect(dsu.union('A', 'B')).toBe(false)
    dsu.union('C', 'D')
    dsu.union('B', 'C')
    expect(dsu.getComponentsCount()).toBe(1)
    expect(dsu.connected('A', 'D')).toBe(true)
    const parents = dsu.getParentArray()
    expect(Object.keys(parents).sort()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('applies path compression on find', () => {
    const dsu = new UnionFind(['A', 'B', 'C'])
    dsu.union('A', 'B')
    dsu.union('B', 'C')
    const root = dsu.find('C')
    const parents = dsu.getParentArray()
    expect(parents.C).toBe(root)
    expect(parents.A === root || parents.B === root).toBe(true)
  })

  it('unions by rank without creating unnecessary tall trees', () => {
    const dsu = new UnionFind(['A', 'B', 'C', 'D'])
    dsu.union('A', 'B')
    const ranksAfterFirst = dsu.getRankArray()
    expect(ranksAfterFirst.A === 1 || ranksAfterFirst.B === 1).toBe(true)
    dsu.union('C', 'D')
    dsu.union('A', 'C')
    expect(dsu.getComponentsCount()).toBe(1)
  })

  it('detects undirected cycles including self-loops and triangles', () => {
    expect(hasUndirectedCycleUnionFind(graph(CYCLE_UNDIRECTED_TRIANGLE))).toBe(
      true,
    )
    expect(hasUndirectedCycleUnionFind(graph(CYCLE_UNDIRECTED_TREE))).toBe(
      false,
    )
    const selfLoop = findUndirectedCycleUnionFind(
      graph(CYCLE_UNDIRECTED_SELF_LOOP),
    )
    expect(selfLoop.hasCycle).toBe(true)
    expect(selfLoop.cycle).toEqual(['A', 'A'])
  })

  it('rejects directed input for Union-Find cycle detection', () => {
    expect(
      findUndirectedCycleUnionFind(graph(CYCLE_DIRECTED_CYCLE)).status,
    ).toBe('wrong-mode')
  })

  it('handles duplicate undirected edges according to graph semantics', () => {
    let snapshot = createEmpty({ directed: false })
    snapshot = addVertex(snapshot, 'A').snapshot
    snapshot = addVertex(snapshot, 'B').snapshot
    snapshot = addEdge(snapshot, 'A', 'B').snapshot
    snapshot = addEdge(snapshot, 'A', 'B').snapshot
    expect(getEdges(snapshot)).toHaveLength(1)
    expect(hasUndirectedCycleUnionFind(snapshot)).toBe(false)
  })

  it('builds step frames for find, union, and same-set', () => {
    const steps = buildUnionFindCycleSteps(graph(CYCLE_UNDIRECTED_TRIANGLE))
    expect(steps.some((step) => step.meta?.phase === 'initialize')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'find')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'union')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'same-set')).toBe(true)
    expect(lastStep(steps).meta?.hasCycle).toBe(true)
    expect(lastStep(steps).meta?.complete).toBe(true)
  })
})

describe('cycle path helpers', () => {
  it('reconstructs a directed cycle from the recursion path', () => {
    expect(reconstructDirectedCycle(['A', 'B', 'C'], 'C', 'A')).toEqual([
      'A',
      'B',
      'C',
      'A',
    ])
    expect(reconstructDirectedCycle(['X'], 'X', 'X')).toEqual(['X', 'X'])
  })

  it('reconstructs an undirected cycle from parents', () => {
    const parents = new Map<string, string | null>([
      ['A', null],
      ['B', 'A'],
      ['C', 'B'],
    ])
    expect(reconstructUndirectedCycle(parents, 'C', 'A')).toEqual([
      'C',
      'B',
      'A',
      'C',
    ])
  })
})

describe('visualization snapshot immutability', () => {
  it('keeps serialized graph snapshots stable across algorithms', () => {
    const undirected = graph(CYCLE_UNDIRECTED_TRIANGLE)
    const directed = graph(CYCLE_DIRECTED_CYCLE)
    const beforeU = serializeGraphSnapshot(undirected)
    const beforeD = serializeGraphSnapshot(directed)

    buildUndirectedCycleDfsSteps(undirected)
    buildUndirectedCycleBfsSteps(undirected)
    buildUnionFindCycleSteps(undirected)
    buildDirectedCycleSteps(directed)

    expect(serializeGraphSnapshot(undirected)).toBe(beforeU)
    expect(serializeGraphSnapshot(directed)).toBe(beforeD)
  })
})
