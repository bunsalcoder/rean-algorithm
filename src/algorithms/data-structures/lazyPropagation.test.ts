import { describe, expect, it } from 'vitest'
import {
  LazySegmentTree,
  build,
  clear,
  cloneSnapshot,
  composeLazy,
  flushAll,
  formatLazyTag,
  getValues,
  isValidRange,
  naiveRangeAdd,
  naiveRangeAssign,
  naiveRangeQuery,
  rangeAdd,
  rangeAssign,
  rangeMax,
  rangeMin,
  rangeQuery,
  rangeSum,
  type LazyTag,
  type SegmentTreeKind,
} from './lazyPropagation'
import {
  buildLazyPropagationSteps,
  parseTreeSnapshot,
  serializeTreeSnapshot,
  valuesFromFinalStep,
} from './lazyPropagationSteps'
import {
  build as buildPointTree,
  query as pointQuery,
  update as pointUpdate,
} from './segmentTree'

const SAMPLE = [1, 2, 3, 4, 5, 6, 7, 8] as const
const KINDS: SegmentTreeKind[] = ['sum', 'min', 'max']

describe('lazy tag composition', () => {
  it('formats and composes typed tags without sentinels', () => {
    expect(formatLazyTag({ type: 'none' })).toBe('—')
    expect(formatLazyTag({ type: 'add', delta: 3 })).toBe('+3')
    expect(formatLazyTag({ type: 'assign', value: 10 })).toBe('=10')

    const none: LazyTag = { type: 'none' }
    const add3: LazyTag = { type: 'add', delta: 3 }
    const add2: LazyTag = { type: 'add', delta: 2 }
    const assign10: LazyTag = { type: 'assign', value: 10 }

    expect(composeLazy(none, add3)).toEqual({ type: 'add', delta: 3 })
    expect(composeLazy(add3, add2)).toEqual({ type: 'add', delta: 5 })
    expect(composeLazy(add3, assign10)).toEqual({ type: 'assign', value: 10 })
    expect(composeLazy(assign10, add2)).toEqual({ type: 'assign', value: 12 })
    expect(composeLazy(assign10, assign10)).toEqual({
      type: 'assign',
      value: 10,
    })
  })
})

describe('construction', () => {
  it('builds empty and single-element trees', () => {
    const empty = build([], 'sum')
    expect(empty.values).toEqual([])
    expect(empty.rootId).toBeNull()
    expect(rangeSum(empty, 0, 0).ok).toBe(false)
    expect(rangeAdd(empty, 0, 0, 1).ok).toBe(false)

    for (const kind of KINDS) {
      const tree = build([42], kind)
      expect(tree.nodes).toHaveLength(1)
      expect(tree.nodes[0]?.lazy.type).toBe('none')
      expect(rangeQuery(tree, 0, 0).value).toBe(42)
    }
  })

  it('covers the full array at the root with no pending tags', () => {
    const tree = build(SAMPLE, 'sum')
    const root = tree.nodes.find((node) => node.id === tree.rootId)
    expect(root?.rangeLeft).toBe(0)
    expect(root?.rangeRight).toBe(7)
    expect(root?.value).toBe(36)
    expect(tree.nodes.every((node) => node.lazy.type === 'none')).toBe(true)
    expect(getValues(tree)).toEqual([...SAMPLE])
    expect(clear('sum').values).toEqual([])
  })
})

describe('range addition', () => {
  it('matches the lesson example rangeAdd(2, 5, 3)', () => {
    const tree = build(SAMPLE, 'sum')
    const result = rangeAdd(tree, 2, 5, 3)
    expect(result.ok).toBe(true)
    expect(getValues(result.snapshot)).toEqual([1, 2, 6, 7, 8, 9, 7, 8])
    expect(rangeSum(result.snapshot, 0, 7).value).toBe(48)
    expect(rangeSum(result.snapshot, 2, 5).value).toBe(30)
  })

  it('handles full-range, partial-range, and single-index adds', () => {
    let tree = build(SAMPLE, 'sum')

    tree = rangeAdd(tree, 0, 7, 1).snapshot
    expect(getValues(tree)).toEqual(naiveRangeAdd(SAMPLE, 0, 7, 1))

    tree = rangeAdd(tree, 3, 6, 5).snapshot
    expect(getValues(tree)).toEqual(
      naiveRangeAdd(naiveRangeAdd(SAMPLE, 0, 7, 1), 3, 6, 5),
    )

    tree = rangeAdd(tree, 4, 4, -2).snapshot
    const expected = naiveRangeAdd(
      naiveRangeAdd(naiveRangeAdd(SAMPLE, 0, 7, 1), 3, 6, 5),
      4,
      4,
      -2,
    )
    expect(getValues(tree)).toEqual(expected)
    expect(rangeSum(tree, 0, 7).value).toBe(naiveRangeQuery(expected, 0, 7, 'sum'))
  })

  it('rejects invalid ranges and non-finite deltas', () => {
    const tree = build(SAMPLE, 'sum')
    expect(rangeAdd(tree, -1, 3, 1).ok).toBe(false)
    expect(rangeAdd(tree, 5, 2, 1).ok).toBe(false)
    expect(rangeAdd(tree, 0, 7, Number.NaN).ok).toBe(false)
    expect(isValidRange(SAMPLE, 2, 5)).toBe(true)
  })
})

describe('range assignment', () => {
  it('matches the lesson example rangeAssign(2, 5, 10)', () => {
    const tree = build(SAMPLE, 'sum')
    const result = rangeAssign(tree, 2, 5, 10)
    expect(result.ok).toBe(true)
    expect(getValues(result.snapshot)).toEqual([1, 2, 10, 10, 10, 10, 7, 8])
    expect(rangeSum(result.snapshot, 2, 5).value).toBe(40)
  })

  it('handles full-range and single-index assignment', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAssign(tree, 0, 7, 0).snapshot
    expect(getValues(tree)).toEqual([0, 0, 0, 0, 0, 0, 0, 0])
    expect(rangeSum(tree, 0, 7).value).toBe(0)

    tree = rangeAssign(tree, 3, 3, 9).snapshot
    expect(getValues(tree)).toEqual([0, 0, 0, 9, 0, 0, 0, 0])
  })
})

describe('overlapping add and assign order', () => {
  it('preserves add → assign → add composition', () => {
    let tree = build(SAMPLE, 'sum')
    // 1. Add 3 to [2, 5] → [1, 2, 6, 7, 8, 9, 7, 8]
    tree = rangeAdd(tree, 2, 5, 3).snapshot
    // 2. Assign 10 to [3, 6] → [1, 2, 6, 10, 10, 10, 10, 8]
    tree = rangeAssign(tree, 3, 6, 10).snapshot
    // 3. Add 2 to [4, 7] → [1, 2, 6, 10, 12, 12, 12, 10]
    tree = rangeAdd(tree, 4, 7, 2).snapshot

    const expected = naiveRangeAdd(
      naiveRangeAssign(naiveRangeAdd(SAMPLE, 2, 5, 3), 3, 6, 10),
      4,
      7,
      2,
    )
    expect(getValues(tree)).toEqual(expected)
    expect(rangeSum(tree, 0, 7).value).toBe(naiveRangeQuery(expected, 0, 7, 'sum'))
    expect(rangeSum(tree, 4, 6).value).toBe(naiveRangeQuery(expected, 4, 6, 'sum'))
  })

  it('assignment after addition replaces prior pending adds on covered nodes', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAdd(tree, 0, 7, 5).snapshot
    tree = rangeAssign(tree, 0, 7, 1).snapshot
    expect(getValues(tree)).toEqual([1, 1, 1, 1, 1, 1, 1, 1])
    expect(rangeSum(tree, 0, 7).value).toBe(8)
  })

  it('addition after assignment increments the assigned values', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAssign(tree, 2, 5, 10).snapshot
    tree = rangeAdd(tree, 2, 5, 2).snapshot
    expect(getValues(tree)).toEqual([1, 2, 12, 12, 12, 12, 7, 8])
  })
})

describe('range queries with pending updates', () => {
  it('answers sum/min/max after multiple pending updates', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAdd(tree, 1, 6, 2).snapshot
    tree = rangeAssign(tree, 3, 4, -1).snapshot

    const values = getValues(tree)
    expect(rangeSum(tree, 0, 7).value).toBe(naiveRangeQuery(values, 0, 7, 'sum'))
    expect(rangeSum(tree, 2, 5).value).toBe(naiveRangeQuery(values, 2, 5, 'sum'))

    const minTree = build(values, 'min')
    expect(rangeMin(minTree, 0, 7).value).toBe(naiveRangeQuery(values, 0, 7, 'min'))
    expect(rangeMin(minTree, 3, 4).value).toBe(-1)

    const maxTree = build(values, 'max')
    expect(rangeMax(maxTree, 0, 7).value).toBe(naiveRangeQuery(values, 0, 7, 'max'))
  })

  it('supports negative and zero values', () => {
    const base = [-3, 0, 5, -1, 8]
    let tree = build(base, 'sum')
    tree = rangeAdd(tree, 0, 4, -2).snapshot
    tree = rangeAssign(tree, 1, 2, 0).snapshot
    const values = getValues(tree)
    expect(values).toEqual(
      naiveRangeAssign(naiveRangeAdd(base, 0, 4, -2), 1, 2, 0),
    )
    expect(rangeSum(tree, 0, 4).value).toBe(naiveRangeQuery(values, 0, 4, 'sum'))
  })
})

describe('snapshot immutability', () => {
  it('does not mutate prior snapshots on update or query', () => {
    const original = build(SAMPLE, 'sum')
    const frozen = cloneSnapshot(original)
    const afterAdd = rangeAdd(original, 2, 5, 3)
    expect(afterAdd.ok).toBe(true)
    expect(original).toEqual(frozen)
    expect(getValues(original)).toEqual([...SAMPLE])

    const beforeQuery = cloneSnapshot(afterAdd.snapshot)
    rangeSum(afterAdd.snapshot, 2, 5)
    expect(afterAdd.snapshot).toEqual(beforeQuery)
  })

  it('serialize/parse round-trips lazy tags', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAdd(tree, 2, 5, 3).snapshot
    const raw = serializeTreeSnapshot(tree)
    const parsed = parseTreeSnapshot(raw)
    expect(parsed.values).toEqual(tree.values)
    expect(parsed.nodes.map((node) => node.lazy)).toEqual(
      tree.nodes.map((node) => node.lazy),
    )
    expect(getValues(parsed)).toEqual(getValues(tree))
  })
})

describe('flush and pending inspection', () => {
  it('flushAll clears pending tags while preserving values', () => {
    let tree = build(SAMPLE, 'sum')
    tree = rangeAdd(tree, 0, 7, 1).snapshot
    const pendingBefore = tree.nodes.filter((node) => node.lazy.type !== 'none')
    expect(pendingBefore.length).toBeGreaterThan(0)

    const flushed = flushAll(tree)
    expect(flushed.nodes.every((node) => node.lazy.type === 'none')).toBe(true)
    expect(getValues(flushed)).toEqual(getValues(tree))
  })
})

describe('class façade', () => {
  it('exposes the lesson API', () => {
    const tree = new LazySegmentTree('sum')
    tree.build(SAMPLE)
    tree.rangeAdd(2, 5, 3)
    expect([...tree.getValues()]).toEqual([1, 2, 6, 7, 8, 9, 7, 8])
    tree.rangeAssign(2, 5, 10)
    expect(tree.rangeSum(2, 5).value).toBe(40)
    tree.clear()
    expect(tree.getValues()).toEqual([])
  })
})

describe('randomized sequences vs reference model', () => {
  it('matches naive array ops for random add/assign/query mixes', () => {
    const n = 8
    for (let trial = 0; trial < 40; trial += 1) {
      let values = Array.from({ length: n }, (_, i) => (i % 5) - 2)
      let tree = build(values, 'sum')

      for (let op = 0; op < 12; op += 1) {
        const left = Math.floor(Math.random() * n)
        const right = left + Math.floor(Math.random() * (n - left))
        const roll = Math.random()

        if (roll < 0.4) {
          const delta = Math.floor(Math.random() * 11) - 5
          values = naiveRangeAdd(values, left, right, delta)
          tree = rangeAdd(tree, left, right, delta).snapshot
        } else if (roll < 0.7) {
          const value = Math.floor(Math.random() * 11) - 5
          values = naiveRangeAssign(values, left, right, value)
          tree = rangeAssign(tree, left, right, value).snapshot
        } else {
          const got = rangeSum(tree, left, right)
          expect(got.ok).toBe(true)
          expect(got.value).toBe(naiveRangeQuery(values, left, right, 'sum'))
          tree = got.snapshot
        }

        expect(getValues(tree)).toEqual(values)
      }
    }
  })
})

describe('Step 64 compatibility', () => {
  it('leaves point-update Segment Tree behavior intact', () => {
    const point = buildPointTree(SAMPLE, 'sum')
    expect(pointQuery(point, 2, 5).value).toBe(3 + 4 + 5 + 6)
    const updated = pointUpdate(point, 2, 10)
    expect(updated.ok).toBe(true)
    expect(updated.snapshot.values).toEqual([1, 2, 10, 4, 5, 6, 7, 8])
    expect(pointQuery(updated.snapshot, 2, 5).value).toBe(10 + 4 + 5 + 6)
  })
})

describe('visualization steps', () => {
  it('builds scrub-safe steps for add, assign, and query', () => {
    const tree = build(SAMPLE, 'sum')
    const addSteps = buildLazyPropagationSteps({
      operation: 'range-add',
      snapshot: tree,
      left: 2,
      right: 5,
      value: 3,
    })
    expect(addSteps.length).toBeGreaterThan(3)
    expect(valuesFromFinalStep(addSteps)).toEqual([1, 2, 6, 7, 8, 9, 7, 8])

    const firstSnap = addSteps[0]?.meta?.treeSnapshot
    const mid = Math.floor(addSteps.length / 2)
    // Scrubbing earlier frames must not change serialized history.
    expect(addSteps[0]?.meta?.treeSnapshot).toBe(firstSnap)
    expect(typeof addSteps[mid]?.meta?.treeSnapshot).toBe('string')

    const after = rangeAdd(tree, 2, 5, 3).snapshot
    const querySteps = buildLazyPropagationSteps({
      operation: 'range-sum',
      snapshot: after,
      left: 2,
      right: 5,
    })
    const last = querySteps[querySteps.length - 1]
    expect(last?.meta?.result).toBe('30')
    expect(last?.meta?.success).toBe(true)
  })

  it('records invalid operations without throwing', () => {
    const tree = build(SAMPLE, 'sum')
    const steps = buildLazyPropagationSteps({
      operation: 'range-assign',
      snapshot: tree,
      left: 5,
      right: 2,
      value: 1,
    })
    expect(steps.some((step) => step.meta?.phase === 'invalid')).toBe(true)
  })
})
