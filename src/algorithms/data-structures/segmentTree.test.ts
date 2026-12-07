import { describe, expect, it } from 'vitest'
import {
  SegmentTree,
  build,
  clear,
  cloneSnapshot,
  getValues,
  identityFor,
  isValidRange,
  mergeValues,
  naiveRangeQuery,
  query,
  update,
  withKind,
  type SegmentTreeKind,
} from './segmentTree'
import {
  buildSegmentTreeSteps,
  parseTreeSnapshot,
  serializeTreeSnapshot,
  valuesFromFinalStep,
} from './segmentTreeSteps'

const SAMPLE = [2, 4, 5, 7, 8, 9] as const
const KINDS: SegmentTreeKind[] = ['sum', 'min', 'max']

describe('merge and identity', () => {
  it('uses exhaustive merge rules', () => {
    expect(mergeValues('sum', 2, 3)).toBe(5)
    expect(mergeValues('min', 2, 3)).toBe(2)
    expect(mergeValues('max', 2, 3)).toBe(3)
    expect(identityFor('sum')).toBe(0)
    expect(identityFor('min')).toBe(Number.POSITIVE_INFINITY)
    expect(identityFor('max')).toBe(Number.NEGATIVE_INFINITY)
  })
})

describe('empty and single-element trees', () => {
  it('builds an empty tree', () => {
    const empty = build([], 'sum')
    expect(empty.values).toEqual([])
    expect(empty.rootId).toBeNull()
    expect(empty.nodes).toEqual([])
    expect(query(empty, 0, 0).ok).toBe(false)
    expect(update(empty, 0, 1).ok).toBe(false)
  })

  it('builds a single-element tree for each kind', () => {
    for (const kind of KINDS) {
      const tree = build([42], kind)
      expect(tree.values).toEqual([42])
      expect(tree.nodes).toHaveLength(1)
      expect(tree.nodes[0]?.rangeLeft).toBe(0)
      expect(tree.nodes[0]?.rangeRight).toBe(0)
      expect(tree.nodes[0]?.value).toBe(42)
      expect(query(tree, 0, 0).value).toBe(42)
    }
  })
})

describe('tree construction', () => {
  it('covers the full array at the root', () => {
    const tree = build(SAMPLE, 'sum')
    const root = tree.nodes.find((node) => node.id === tree.rootId)
    expect(root?.rangeLeft).toBe(0)
    expect(root?.rangeRight).toBe(SAMPLE.length - 1)
    expect(root?.value).toBe(2 + 4 + 5 + 7 + 8 + 9)
  })

  it('creates a leaf for every array index', () => {
    const tree = build(SAMPLE, 'sum')
    const leaves = tree.nodes.filter((node) => !node.leftId && !node.rightId)
    expect(leaves).toHaveLength(SAMPLE.length)
    for (let i = 0; i < SAMPLE.length; i += 1) {
      const leaf = leaves.find(
        (node) => node.rangeLeft === i && node.rangeRight === i,
      )
      expect(leaf?.value).toBe(SAMPLE[i])
    }
  })

  it('preserves values via getValues and clear', () => {
    const tree = build(SAMPLE, 'min')
    expect(getValues(tree)).toEqual([...SAMPLE])
    expect(clear('min').values).toEqual([])
  })
})

describe('range sum queries', () => {
  it('matches the lesson example sumRange(1, 4) = 24', () => {
    const tree = build(SAMPLE, 'sum')
    const result = query(tree, 1, 4)
    expect(result.ok).toBe(true)
    expect(result.value).toBe(24)
    expect(naiveRangeQuery(SAMPLE, 1, 4, 'sum')).toBe(24)
  })

  it('answers full-range, single-index, and partial queries', () => {
    const tree = build(SAMPLE, 'sum')
    expect(query(tree, 0, 5).value).toBe(35)
    expect(query(tree, 3, 3).value).toBe(7)
    expect(query(tree, 0, 1).value).toBe(6)
    expect(query(tree, 4, 5).value).toBe(17)
  })
})

describe('range minimum and maximum queries', () => {
  it('matches naive min/max across ranges', () => {
    for (const kind of ['min', 'max'] as const) {
      const tree = build(SAMPLE, kind)
      for (let left = 0; left < SAMPLE.length; left += 1) {
        for (let right = left; right < SAMPLE.length; right += 1) {
          const result = query(tree, left, right)
          expect(result.ok).toBe(true)
          expect(result.value).toBe(naiveRangeQuery(SAMPLE, left, right, kind))
        }
      }
    }
  })

  it('rebuilds aggregates when switching kind', () => {
    const sumTree = build(SAMPLE, 'sum')
    const minTree = withKind(sumTree, 'min')
    expect(minTree.kind).toBe('min')
    expect(query(minTree, 1, 4).value).toBe(4)
    expect(query(withKind(sumTree, 'max'), 1, 4).value).toBe(8)
  })
})

describe('point updates', () => {
  it('applies the lesson update(2, 10) example', () => {
    const tree = build(SAMPLE, 'sum')
    const result = update(tree, 2, 10)
    expect(result.ok).toBe(true)
    expect(result.snapshot.values).toEqual([2, 4, 10, 7, 8, 9])
    expect(query(result.snapshot, 1, 4).value).toBe(29)
    expect(result.updatedIds.length).toBeGreaterThan(0)
  })

  it('supports multiple updates and keeps queries correct', () => {
    let tree = build(SAMPLE, 'sum')
    tree = update(tree, 0, 100).snapshot
    tree = update(tree, 5, -1).snapshot
    tree = update(tree, 2, 0).snapshot
    expect(tree.values).toEqual([100, 4, 0, 7, 8, -1])
    expect(query(tree, 0, 5).value).toBe(naiveRangeQuery(tree.values, 0, 5, 'sum'))
    expect(query(tree, 2, 4).value).toBe(15)
  })

  it('updates min and max trees correctly', () => {
    const minTree = update(build(SAMPLE, 'min'), 2, 10).snapshot
    expect(query(minTree, 0, 5).value).toBe(2)
    expect(query(minTree, 2, 4).value).toBe(7)

    const maxTree = update(build(SAMPLE, 'max'), 2, 10).snapshot
    expect(query(maxTree, 0, 5).value).toBe(10)
    expect(query(maxTree, 0, 1).value).toBe(4)
  })
})

describe('negatives and duplicates', () => {
  it('handles negative numbers', () => {
    const values = [-3, 5, -1, 8, 0, -4]
    for (const kind of KINDS) {
      const tree = build(values, kind)
      expect(query(tree, 0, 5).value).toBe(naiveRangeQuery(values, 0, 5, kind))
      expect(query(tree, 1, 3).value).toBe(naiveRangeQuery(values, 1, 3, kind))
    }
  })

  it('handles duplicate values', () => {
    const values = [3, 3, 7, 1, 7, 2]
    for (const kind of KINDS) {
      const tree = build(values, kind)
      expect(query(tree, 0, 1).value).toBe(naiveRangeQuery(values, 0, 1, kind))
      expect(query(tree, 2, 4).value).toBe(naiveRangeQuery(values, 2, 4, kind))
    }
  })
})

describe('validation', () => {
  it('rejects invalid indices and ranges', () => {
    const tree = build(SAMPLE, 'sum')
    expect(isValidRange(SAMPLE, -1, 2)).toBe(false)
    expect(isValidRange(SAMPLE, 2, 1)).toBe(false)
    expect(isValidRange(SAMPLE, 0, 6)).toBe(false)
    expect(query(tree, -1, 2).ok).toBe(false)
    expect(query(tree, 2, 1).ok).toBe(false)
    expect(query(tree, 0, 6).ok).toBe(false)
    expect(update(tree, -1, 1).ok).toBe(false)
    expect(update(tree, 6, 1).ok).toBe(false)
    expect(update(tree, 1, Number.NaN).ok).toBe(false)
  })
})

describe('snapshot immutability', () => {
  it('does not mutate historical snapshots on update', () => {
    const original = build(SAMPLE, 'sum')
    const cloned = cloneSnapshot(original)
    const next = update(original, 2, 10).snapshot

    expect(original.values).toEqual([...SAMPLE])
    expect(cloned.values).toEqual([...SAMPLE])
    expect(next.values).toEqual([2, 4, 10, 7, 8, 9])

    const originalRoot = original.nodes.find((node) => node.id === original.rootId)
    const nextRoot = next.nodes.find((node) => node.id === next.rootId)
    expect(originalRoot?.value).toBe(35)
    expect(nextRoot?.value).toBe(40)
  })

  it('round-trips serialize / parse without sharing mutable state', () => {
    const tree = build(SAMPLE, 'max')
    const raw = serializeTreeSnapshot(tree)
    const parsed = parseTreeSnapshot(raw)
    expect(parsed.values).toEqual([...SAMPLE])
    expect(parsed.kind).toBe('max')
    expect(parsed.nodes).toHaveLength(tree.nodes.length)

    const mutated = update(parsed, 0, 99).snapshot
    expect(tree.values[0]).toBe(2)
    expect(mutated.values[0]).toBe(99)
  })
})

describe('SegmentTree class API', () => {
  it('supports build, query, update, getValues, getTreeSnapshot, and clear', () => {
    const tree = new SegmentTree('sum')
    tree.build(SAMPLE)
    expect(tree.getValues()).toEqual([...SAMPLE])
    expect(tree.query(1, 4).value).toBe(24)
    tree.update(2, 10)
    expect(tree.getValues()).toEqual([2, 4, 10, 7, 8, 9])
    const snap = tree.getTreeSnapshot()
    expect(snap.values).toEqual([2, 4, 10, 7, 8, 9])
    tree.clear()
    expect(tree.getValues()).toEqual([])
    expect(snap.values).toEqual([2, 4, 10, 7, 8, 9])
  })
})

describe('step generator', () => {
  it('builds scrub-safe query steps for the lesson example', () => {
    const snapshot = build(SAMPLE, 'sum')
    const steps = buildSegmentTreeSteps({
      operation: 'query',
      snapshot,
      left: 1,
      right: 4,
    })
    expect(steps.length).toBeGreaterThan(3)
    const last = steps[steps.length - 1]!
    expect(last.operation).toBe('complete')
    expect(last.meta?.result).toBe('24')
    expect(valuesFromFinalStep(steps)).toEqual([...SAMPLE])
  })

  it('records update path without mutating the input snapshot', () => {
    const snapshot = build(SAMPLE, 'sum')
    const before = serializeTreeSnapshot(snapshot)
    const steps = buildSegmentTreeSteps({
      operation: 'update',
      snapshot,
      index: 2,
      value: 10,
    })
    expect(serializeTreeSnapshot(snapshot)).toBe(before)
    expect(valuesFromFinalStep(steps)).toEqual([2, 4, 10, 7, 8, 9])
    expect(steps.some((step) => step.meta?.phase === 'update-leaf')).toBe(true)
  })

  it('handles empty build and clear', () => {
    const emptySteps = buildSegmentTreeSteps({
      operation: 'build',
      values: [],
      kind: 'sum',
    })
    expect(valuesFromFinalStep(emptySteps)).toEqual([])

    const clearSteps = buildSegmentTreeSteps({
      operation: 'clear',
      kind: 'min',
    })
    expect(valuesFromFinalStep(clearSteps)).toEqual([])
  })
})

describe('exhaustive kind coverage vs naive', () => {
  it('matches naive queries for every kind on the sample array', () => {
    for (const kind of KINDS) {
      const tree = build(SAMPLE, kind)
      for (let left = 0; left < SAMPLE.length; left += 1) {
        for (let right = left; right < SAMPLE.length; right += 1) {
          expect(query(tree, left, right).value).toBe(
            naiveRangeQuery(SAMPLE, left, right, kind),
          )
        }
      }
    }
  })
})
