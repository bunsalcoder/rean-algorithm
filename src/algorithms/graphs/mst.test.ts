import { describe, expect, it } from 'vitest'
import {
  snapshotFromSeed,
  type GraphEdge,
  type GraphSeed,
  type GraphSnapshot,
} from '../data-structures/graph'
import { buildKruskalSteps, kruskal } from './kruskal'
import {
  MST_DISCONNECTED,
  MST_EMPTY,
  MST_EQUAL_WEIGHTS,
  MST_NEGATIVE_WEIGHT,
  MST_SEVERAL_TREES,
  MST_SIMPLE_CONNECTED,
  MST_SINGLE,
  compareMstEdges,
  edgeUndirectedKey,
  parseWeightedEdges,
  sortEdgesForKruskal,
} from './mstShared'
import { buildPrimSteps, prim } from './prim'

function edgeSet(edges: readonly GraphEdge[]): Set<string> {
  return new Set(
    edges.map(
      (edge) =>
        `${edgeUndirectedKey(edge.from, edge.to)}:${edge.weight}`,
    ),
  )
}

function totalWeight(edges: readonly GraphEdge[]): number {
  return edges.reduce((sum, edge) => sum + edge.weight, 0)
}

function assertAcyclicConnectedForest(
  snapshot: GraphSnapshot,
  edges: readonly GraphEdge[],
): void {
  const parent = new Map<string, string>()
  const find = (vertex: string): string => {
    let root = vertex
    while (parent.get(root) !== root) {
      root = parent.get(root)!
    }
    return root
  }
  for (const vertex of snapshot.vertices) {
    parent.set(vertex, vertex)
  }
  for (const edge of edges) {
    const a = find(edge.from)
    const b = find(edge.to)
    expect(a).not.toBe(b)
    parent.set(a, b)
  }
}

function lastStepMeta(steps: ReturnType<typeof buildKruskalSteps>) {
  const last = steps[steps.length - 1]
  expect(last).toBeDefined()
  return last!.meta
}

describe('Kruskal MST', () => {
  it('finds the basic MST on a simple connected graph', () => {
    const snapshot = snapshotFromSeed(MST_SIMPLE_CONNECTED)
    const result = kruskal(snapshot)
    expect(result.ok).toBe(true)
    expect(result.status).toBe('tree')
    expect(result.isSpanningTree).toBe(true)
    expect(result.edges).toHaveLength(3)
    expect(result.totalWeight).toBe(10)
    expect(edgeSet(result.edges)).toEqual(
      edgeSet([
        { from: 'B', to: 'C', weight: 2 },
        { from: 'A', to: 'C', weight: 3 },
        { from: 'B', to: 'D', weight: 5 },
      ]),
    )
    assertAcyclicConnectedForest(snapshot, result.edges)
  })

  it('rejects cycle-forming edges', () => {
    const snapshot = snapshotFromSeed(MST_SIMPLE_CONNECTED)
    const result = kruskal(snapshot)
    expect(result.rejectedEdges.length).toBeGreaterThan(0)
    expect(
      result.rejectedEdges.some(
        (edge) =>
          edgeUndirectedKey(edge.from, edge.to) ===
            edgeUndirectedKey('A', 'B') && edge.weight === 4,
      ),
    ).toBe(true)
  })

  it('handles equal-weight edges with deterministic tie-breaking', () => {
    const snapshot = snapshotFromSeed(MST_EQUAL_WEIGHTS)
    const first = kruskal(snapshot)
    const second = kruskal(snapshot)
    expect(first.edges).toEqual(second.edges)
    expect(first.totalWeight).toBe(4)
    expect(edgeSet(first.edges)).toEqual(
      edgeSet([
        { from: 'A', to: 'B', weight: 1 },
        { from: 'A', to: 'C', weight: 1 },
        { from: 'A', to: 'D', weight: 2 },
      ]),
    )
  })

  it('accepts negative edge weights', () => {
    const snapshot = snapshotFromSeed(MST_NEGATIVE_WEIGHT)
    const result = kruskal(snapshot)
    expect(result.ok).toBe(true)
    expect(result.totalWeight).toBe(1)
    expect(edgeSet(result.edges)).toEqual(
      edgeSet([
        { from: 'A', to: 'B', weight: -2 },
        { from: 'B', to: 'C', weight: 3 },
      ]),
    )
  })

  it('returns a minimum spanning forest on disconnected graphs', () => {
    const snapshot = snapshotFromSeed(MST_DISCONNECTED)
    const result = kruskal(snapshot)
    expect(result.ok).toBe(true)
    expect(result.isSpanningTree).toBe(false)
    expect(result.status).toBe('forest')
    expect(result.componentsCount).toBe(2)
    expect(result.totalWeight).toBe(6)
    expect(result.edges).toHaveLength(3)
    expect(result.message.toLowerCase()).toContain('forest')
  })

  it('handles a single vertex and an empty graph', () => {
    const single = kruskal(snapshotFromSeed(MST_SINGLE))
    expect(single.ok).toBe(true)
    expect(single.isSpanningTree).toBe(true)
    expect(single.edges).toHaveLength(0)
    expect(single.totalWeight).toBe(0)

    const empty = kruskal(snapshotFromSeed(MST_EMPTY))
    expect(empty.ok).toBe(true)
    expect(empty.status).toBe('empty')
    expect(empty.edges).toHaveLength(0)
  })

  it('rejects directed graphs', () => {
    const directed: GraphSeed = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 1 }],
    }
    const result = kruskal(snapshotFromSeed(directed))
    expect(result.ok).toBe(false)
    expect(result.status).toBe('wrong-mode')
    expect(result.reason?.toLowerCase()).toContain('undirected')
  })

  it('does not mutate the original graph', () => {
    const snapshot = snapshotFromSeed(MST_SIMPLE_CONNECTED)
    const before = JSON.stringify(snapshot)
    kruskal(snapshot)
    expect(JSON.stringify(snapshot)).toBe(before)
  })

  it('builds immutable visualization snapshots that scrub consistently', () => {
    const snapshot = snapshotFromSeed(MST_SIMPLE_CONNECTED)
    const steps = buildKruskalSteps(snapshot)
    expect(steps.length).toBeGreaterThan(3)
    const mid = steps[Math.floor(steps.length / 2)]!
    const selectedMid = parseWeightedEdges(
      typeof mid.meta?.selectedEdges === 'string'
        ? mid.meta.selectedEdges
        : '',
    )
    const again = buildKruskalSteps(snapshot)
    const midAgain = again[Math.floor(again.length / 2)]!
    expect(midAgain.meta?.selectedEdges).toBe(mid.meta?.selectedEdges)
    expect(selectedMid).toEqual(
      parseWeightedEdges(
        typeof midAgain.meta?.selectedEdges === 'string'
          ? midAgain.meta.selectedEdges
          : '',
      ),
    )
    const last = lastStepMeta(steps)
    expect(last?.complete).toBe(true)
    expect(last?.isSpanningTree).toBe(true)
    expect(last?.totalWeight).toBe(10)
  })
})

describe('Prim MST', () => {
  it('finds the basic MST from a start vertex', () => {
    const snapshot = snapshotFromSeed(MST_SIMPLE_CONNECTED)
    const result = prim(snapshot, { start: 'A' })
    expect(result.ok).toBe(true)
    expect(result.status).toBe('tree')
    expect(result.isSpanningTree).toBe(true)
    expect(result.edges).toHaveLength(3)
    expect(result.totalWeight).toBe(10)
    expect(result.startVertex).toBe('A')
    assertAcyclicConnectedForest(snapshot, result.edges)
  })

  it('matches Kruskal total weight on connected graphs', () => {
    const seeds = [MST_SIMPLE_CONNECTED, MST_SEVERAL_TREES, MST_EQUAL_WEIGHTS, MST_NEGATIVE_WEIGHT]
    for (const seed of seeds) {
      const snapshot = snapshotFromSeed(seed)
      const k = kruskal(snapshot)
      const p = prim(snapshot, { start: seed.vertices[0]! })
      expect(p.totalWeight).toBe(k.totalWeight)
      expect(p.isSpanningTree).toBe(true)
      expect(p.edges).toHaveLength(seed.vertices.length - 1)
    }
  })

  it('allows different valid MST edge sets with equal total weight', () => {
    // A diamond where two MSTs both weigh 6: A-B, B-C, C-D vs A-B, A-C, C-D, etc.
    // Our several-trees sample has a unique MST; use equal-weight triangle+hub.
    const seed: GraphSeed = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: 1 },
        { from: 'B', to: 'C', weight: 1 },
        { from: 'A', to: 'C', weight: 1 },
      ],
    }
    const snapshot = snapshotFromSeed(seed)
    const fromA = prim(snapshot, { start: 'A' })
    const fromB = prim(snapshot, { start: 'B' })
    expect(fromA.totalWeight).toBe(2)
    expect(fromB.totalWeight).toBe(2)
    expect(fromA.edges).toHaveLength(2)
    expect(fromB.edges).toHaveLength(2)
    // Different starts can select different edges while staying optimal.
    expect(fromA.isSpanningTree).toBe(true)
    expect(fromB.isSpanningTree).toBe(true)
  })

  it('handles equal-weight edges deterministically', () => {
    const snapshot = snapshotFromSeed(MST_EQUAL_WEIGHTS)
    const first = prim(snapshot, { start: 'A' })
    const second = prim(snapshot, { start: 'A' })
    expect(first.edges).toEqual(second.edges)
    expect(first.totalWeight).toBe(4)
  })

  it('accepts negative edge weights', () => {
    const snapshot = snapshotFromSeed(MST_NEGATIVE_WEIGHT)
    const result = prim(snapshot, { start: 'A' })
    expect(result.ok).toBe(true)
    expect(result.totalWeight).toBe(1)
  })

  it('returns a minimum spanning forest on disconnected graphs', () => {
    const snapshot = snapshotFromSeed(MST_DISCONNECTED)
    const result = prim(snapshot, { start: 'A' })
    expect(result.ok).toBe(true)
    expect(result.isSpanningTree).toBe(false)
    expect(result.status).toBe('forest')
    expect(result.componentsCount).toBe(2)
    expect(result.totalWeight).toBe(6)
    expect(result.message.toLowerCase()).toContain('forest')
  })

  it('handles a single vertex and an empty graph', () => {
    const single = prim(snapshotFromSeed(MST_SINGLE), { start: 'A' })
    expect(single.ok).toBe(true)
    expect(single.isSpanningTree).toBe(true)
    expect(single.edges).toHaveLength(0)

    const empty = prim(snapshotFromSeed(MST_EMPTY))
    expect(empty.ok).toBe(true)
    expect(empty.status).toBe('empty')
  })

  it('rejects directed graphs and missing starts', () => {
    const directed: GraphSeed = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 2 }],
    }
    const directedResult = prim(snapshotFromSeed(directed), { start: 'A' })
    expect(directedResult.ok).toBe(false)
    expect(directedResult.status).toBe('wrong-mode')

    const missing = prim(snapshotFromSeed(MST_SIMPLE_CONNECTED), {
      start: 'Z',
    })
    expect(missing.ok).toBe(false)
    expect(missing.status).toBe('invalid-start')
  })

  it('does not mutate the original graph', () => {
    const snapshot = snapshotFromSeed(MST_SEVERAL_TREES)
    const before = JSON.stringify(snapshot)
    prim(snapshot, { start: 'A' })
    expect(JSON.stringify(snapshot)).toBe(before)
  })

  it('builds immutable visualization snapshots', () => {
    const snapshot = snapshotFromSeed(MST_SEVERAL_TREES)
    const steps = buildPrimSteps(snapshot, 'A')
    expect(steps.length).toBeGreaterThan(3)
    const last = steps[steps.length - 1]!
    expect(last.meta?.complete).toBe(true)
    expect(last.meta?.isSpanningTree).toBe(true)
    expect(last.meta?.totalWeight).toBe(6)
    expect(last.meta?.startVertex).toBe('A')

    const again = buildPrimSteps(snapshot, 'A')
    expect(again.map((step) => step.id)).toEqual(steps.map((step) => step.id))
  })
})

describe('MST shared helpers', () => {
  it('sorts edges deterministically for Kruskal', () => {
    const edges: GraphEdge[] = [
      { from: 'B', to: 'C', weight: 1 },
      { from: 'A', to: 'C', weight: 1 },
      { from: 'A', to: 'B', weight: 1 },
      { from: 'A', to: 'D', weight: 0 },
    ]
    const sorted = sortEdgesForKruskal(edges)
    expect(sorted.map((edge) => `${edge.from}-${edge.to}:${edge.weight}`)).toEqual([
      'A-D:0',
      'A-B:1',
      'A-C:1',
      'B-C:1',
    ])
    expect(compareMstEdges(sorted[0]!, sorted[1]!)).toBeLessThan(0)
  })

  it('verifies V-1 edges and minimum weight on connected samples', () => {
    const snapshot = snapshotFromSeed(MST_SEVERAL_TREES)
    const k = kruskal(snapshot)
    const p = prim(snapshot, { start: 'A' })
    expect(k.edges).toHaveLength(3)
    expect(p.edges).toHaveLength(3)
    expect(k.totalWeight).toBe(6)
    expect(p.totalWeight).toBe(6)
    expect(totalWeight(k.edges)).toBe(6)
  })
})
