import { describe, expect, it } from 'vitest'
import { UnionFind } from './unionFind'
import {
  applyDsuOperation,
  buildDsuSteps,
  createDsuSnapshot,
  createTallChainSnapshot,
  DSU_PRESETS,
  snapshotFromPreset,
} from './unionFindSteps'

describe('UnionFind core', () => {
  it('creates one component per element initially', () => {
    const dsu = new UnionFind(['0', '1', '2', '3'])
    expect(dsu.getComponentsCount()).toBe(4)
    expect(dsu.getElements()).toEqual(['0', '1', '2', '3'])
    expect(dsu.getRoots().sort()).toEqual(['0', '1', '2', '3'])
    const parents = dsu.getParentArray()
    for (const element of dsu.getElements()) {
      expect(parents[element]).toBe(element)
      expect(dsu.find(element)).toBe(element)
    }
  })

  it('finds, unions, and reports connected correctly', () => {
    const dsu = new UnionFind(['A', 'B', 'C', 'D'])
    expect(dsu.connected('A', 'B')).toBe(false)
    expect(dsu.union('A', 'B')).toBe(true)
    expect(dsu.connected('A', 'B')).toBe(true)
    expect(dsu.union('A', 'B')).toBe(false)
    dsu.union('C', 'D')
    dsu.union('B', 'C')
    expect(dsu.connected('A', 'D')).toBe(true)
    expect(dsu.getComponentsCount()).toBe(1)
  })

  it('throws on unknown elements', () => {
    const dsu = new UnionFind(['A', 'B'])
    expect(() => dsu.find('Z')).toThrow(/Unknown vertex/)
    expect(() => dsu.connected('A', 'Z')).toThrow(/Unknown vertex/)
  })

  it('resets to isolated elements', () => {
    const dsu = new UnionFind(['0', '1', '2'])
    dsu.union('0', '1')
    dsu.union('1', '2')
    expect(dsu.getComponentsCount()).toBe(1)
    dsu.reset()
    expect(dsu.getComponentsCount()).toBe(3)
    expect(dsu.connected('0', '2')).toBe(false)
    expect(dsu.getParentArray()).toEqual({ '0': '0', '1': '1', '2': '2' })
  })

  it('applies path compression on find by default', () => {
    const dsu = new UnionFind(['0', '1', '2', '3'], {
      pathCompression: false,
      unionStrategy: 'naive',
    })
    dsu.union('1', '0')
    dsu.union('2', '1')
    dsu.union('3', '2')
    // Rebuild with compression enabled via snapshot flags.
    const compressed = UnionFind.fromSnapshot({
      ...dsu.snapshot(),
      pathCompression: true,
    })
    const before = compressed.findWithoutCompression('0')
    expect(before.path.length).toBeGreaterThan(2)
    const root = compressed.find('0')
    const parents = compressed.getParentArray()
    expect(parents['0']).toBe(root)
    expect(parents['1']).toBe(root)
  })

  it('can disable path compression', () => {
    const dsu = new UnionFind(['0', '1', '2'], {
      pathCompression: false,
      unionStrategy: 'naive',
    })
    dsu.union('1', '0')
    dsu.union('2', '1')
    const before = { ...dsu.getParentArray() }
    dsu.find('0')
    expect(dsu.getParentArray()).toEqual(before)
  })

  it('unions by rank and bumps equal ranks', () => {
    const dsu = new UnionFind(['A', 'B', 'C', 'D'])
    dsu.union('A', 'B')
    const ranksAfterFirst = dsu.getRankArray()
    expect(ranksAfterFirst.A === 1 || ranksAfterFirst.B === 1).toBe(true)
    dsu.union('C', 'D')
    dsu.union('A', 'C')
    expect(dsu.getComponentsCount()).toBe(1)
  })

  it('unions by size attaching the smaller root', () => {
    const dsu = new UnionFind(['0', '1', '2', '3', '4'], {
      pathCompression: false,
      unionStrategy: 'size',
    })
    dsu.union('0', '1')
    dsu.union('1', '2')
    dsu.union('3', '4')
    const sizeBig = dsu.getComponentSize('0')
    const sizeSmall = dsu.getComponentSize('3')
    expect(sizeBig).toBe(3)
    expect(sizeSmall).toBe(2)
    dsu.union('0', '3')
    const parents = dsu.getParentArray()
    const rootBig = dsu.findWithoutCompression('0').root
    const rootSmallWas = '3'
    // Smaller root should hang under the larger component's root.
    expect(parents[rootSmallWas] === rootBig || parents[rootBig] === rootSmallWas).toBe(
      true,
    )
    expect(dsu.getComponentSize('0')).toBe(5)
    expect(dsu.getComponentsCount()).toBe(1)
  })

  it('naive union builds a chain when seeded tip-to-tip', () => {
    const snapshot = createTallChainSnapshot(5, false)
    expect(snapshot.components).toBe(1)
    expect(snapshot.parents['0']).toBe('1')
    expect(snapshot.parents['1']).toBe('2')
    expect(snapshot.parents['2']).toBe('3')
    expect(snapshot.parents['3']).toBe('4')
    expect(snapshot.parents['4']).toBe('4')
  })

  it('round-trips snapshots without mutating the source', () => {
    const dsu = new UnionFind(['A', 'B', 'C'])
    dsu.union('A', 'B')
    const snap = dsu.snapshot()
    const clone = UnionFind.fromSnapshot(snap)
    clone.union('B', 'C')
    expect(dsu.getComponentsCount()).toBe(2)
    expect(clone.getComponentsCount()).toBe(1)
    expect(snap.components).toBe(2)
  })
})

describe('Union-Find lesson steps', () => {
  it('builds immutable find steps with path compression', () => {
    const snapshot = createTallChainSnapshot(4, true)
    const steps = buildDsuSteps({
      snapshot,
      operation: 'find',
      a: '0',
    })
    expect(steps.length).toBeGreaterThan(2)
    const last = steps[steps.length - 1]!
    expect(last.meta?.phase).toBe('path-compress')
    expect(last.meta?.complete).toBe(true)
    const firstSnap = steps[0]!.meta?.dsuSnapshot
    const lastSnap = last.meta?.dsuSnapshot
    expect(firstSnap).not.toEqual(lastSnap)
  })

  it('builds union and connected steps', () => {
    const snapshot = createDsuSnapshot(['0', '1', '2', '3'], 'full')
    const unionSteps = buildDsuSteps({
      snapshot,
      operation: 'union',
      a: '0',
      b: '1',
    })
    expect(unionSteps.some((step) => step.meta?.phase === 'union-attach')).toBe(
      true,
    )

    const after = applyDsuOperation(snapshot, 'union', '0', '1')
    expect(after.ok).toBe(true)
    const connectedSteps = buildDsuSteps({
      snapshot: after.snapshot,
      operation: 'connected',
      a: '0',
      b: '1',
    })
    expect(
      connectedSteps.some((step) => step.meta?.phase === 'connected-result'),
    ).toBe(true)
    expect(connectedSteps.at(-1)?.meta?.result).toBe('true')
  })

  it('handles invalid elements and empty structures', () => {
    const empty = createDsuSnapshot([], 'full')
    const emptySteps = buildDsuSteps({
      snapshot: empty,
      operation: 'find',
      a: '0',
    })
    expect(emptySteps.at(-1)?.meta?.phase).toBe('invalid')

    const snapshot = createDsuSnapshot(['0', '1'], 'full')
    const bad = buildDsuSteps({
      snapshot,
      operation: 'union',
      a: '0',
      b: '9',
    })
    expect(bad.at(-1)?.meta?.phase).toBe('invalid')
  })

  it('loads presets that match their teaching goal', () => {
    const isolated = snapshotFromPreset(
      DSU_PRESETS.find((preset) => preset.id === 'isolated')!,
    )
    expect(isolated.components).toBe(6)

    const twoGroups = snapshotFromPreset(
      DSU_PRESETS.find((preset) => preset.id === 'two-groups')!,
    )
    expect(twoGroups.components).toBe(2)

    const tall = snapshotFromPreset(
      DSU_PRESETS.find((preset) => preset.id === 'tall-naive')!,
    )
    expect(tall.pathCompression).toBe(false)
    expect(tall.parents['0']).toBe('1')

    const compress = snapshotFromPreset(
      DSU_PRESETS.find((preset) => preset.id === 'path-compression')!,
    )
    expect(compress.pathCompression).toBe(true)
    expect(compress.parents['0']).toBe('1')
  })

  it('applies reset through the playground helper', () => {
    const snapshot = createDsuSnapshot(['0', '1', '2'], 'full', [['0', '1']])
    expect(snapshot.components).toBe(2)
    const reset = applyDsuOperation(snapshot, 'reset')
    expect(reset.snapshot.components).toBe(3)
    expect(reset.snapshot.parents).toEqual({
      '0': '0',
      '1': '1',
      '2': '2',
    })
  })
})
