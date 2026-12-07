import { describe, expect, it } from 'vitest'
import {
  FenwickTree,
  build,
  clear,
  cloneSnapshot,
  countInversions,
  coveredInterval,
  getTreeArray,
  getTreeValues,
  getValues,
  lowbit,
  naivePrefixSum,
  naiveRangeSum,
  prefixSum,
  rangeSum,
  set,
  toBinary,
  update,
} from './fenwickTree'
import {
  buildFenwickTreeSteps,
  parseFenwickSnapshot,
  serializeFenwickSnapshot,
  valuesFromFinalStep,
} from './fenwickTreeSteps'

const SAMPLE = [2, 1, 3, 4, 5, 2, 1, 6] as const

describe('lowbit and intervals', () => {
  it('computes i & -i for positive indices', () => {
    expect(lowbit(1)).toBe(1)
    expect(lowbit(2)).toBe(2)
    expect(lowbit(3)).toBe(1)
    expect(lowbit(4)).toBe(4)
    expect(lowbit(5)).toBe(1)
    expect(lowbit(6)).toBe(2)
    expect(lowbit(7)).toBe(1)
    expect(lowbit(8)).toBe(8)
  })

  it('reports covered one-based intervals', () => {
    expect(coveredInterval(1)).toEqual({ left: 1, right: 1 })
    expect(coveredInterval(2)).toEqual({ left: 1, right: 2 })
    expect(coveredInterval(4)).toEqual({ left: 1, right: 4 })
    expect(coveredInterval(5)).toEqual({ left: 5, right: 5 })
    expect(coveredInterval(6)).toEqual({ left: 5, right: 6 })
    expect(coveredInterval(0)).toBeNull()
  })

  it('formats binary without leading zeros', () => {
    expect(toBinary(0)).toBe('0')
    expect(toBinary(5)).toBe('101')
    expect(toBinary(8)).toBe('1000')
  })
})

describe('empty and single-element trees', () => {
  it('builds an empty tree', () => {
    const empty = build([])
    expect(empty.values).toEqual([])
    expect(empty.tree).toEqual([0])
    expect(prefixSum(empty, 0).ok).toBe(false)
    expect(rangeSum(empty, 0, 0).ok).toBe(false)
    expect(update(empty, 0, 1).ok).toBe(false)
    expect(set(empty, 0, 1).ok).toBe(false)
  })

  it('builds a single-element tree', () => {
    const tree = build([42])
    expect(tree.values).toEqual([42])
    expect(getTreeValues(tree)).toEqual([42])
    expect(prefixSum(tree, 0).value).toBe(42)
    expect(rangeSum(tree, 0, 0).value).toBe(42)
  })
})

describe('tree construction', () => {
  it('matches linear construction against successive updates', () => {
    const linear = build(SAMPLE)
    let incremental = build(new Array(SAMPLE.length).fill(0))
    for (let i = 0; i < SAMPLE.length; i += 1) {
      incremental = update(incremental, i, SAMPLE[i]!).snapshot
    }
    expect(linear.tree).toEqual(incremental.tree)
    expect(linear.values).toEqual([...SAMPLE])
  })

  it('stores partial sums rather than raw copies only', () => {
    const tree = build(SAMPLE)
    // tree[4] covers [1..4] one-based → 2+1+3+4 = 10
    expect(tree.tree[4]).toBe(10)
    // tree[8] covers the whole array
    expect(tree.tree[8]).toBe(2 + 1 + 3 + 4 + 5 + 2 + 1 + 6)
    expect(getValues(tree)).toEqual([...SAMPLE])
    expect(getTreeArray(tree)[0]).toBe(0)
    expect(clear().values).toEqual([])
  })
})

describe('prefix sums', () => {
  it('matches prefixSum(5) lesson walk (zero-based index 4)', () => {
    const tree = build(SAMPLE)
    // Public zero-based index 4 → values[0..4] = 2+1+3+4+5 = 15
    const result = prefixSum(tree, 4)
    expect(result.ok).toBe(true)
    expect(result.value).toBe(15)
    expect(result.visited).toEqual([5, 4])
    expect(naivePrefixSum(SAMPLE, 4)).toBe(15)
  })

  it('answers every prefix against the naive oracle', () => {
    const tree = build(SAMPLE)
    for (let i = 0; i < SAMPLE.length; i += 1) {
      expect(prefixSum(tree, i).value).toBe(naivePrefixSum(SAMPLE, i))
    }
  })

  it('rejects invalid prefix indices', () => {
    const tree = build(SAMPLE)
    expect(prefixSum(tree, -1).ok).toBe(false)
    expect(prefixSum(tree, SAMPLE.length).ok).toBe(false)
    expect(prefixSum(tree, 1.5).ok).toBe(false)
  })
})

describe('range sums', () => {
  it('uses prefix(right) - prefix(left - 1)', () => {
    const tree = build(SAMPLE)
    expect(rangeSum(tree, 1, 4).value).toBe(1 + 3 + 4 + 5)
    expect(rangeSum(tree, 0, 7).value).toBe(naiveRangeSum(SAMPLE, 0, 7))
    expect(rangeSum(tree, 0, 0).value).toBe(2)
    expect(rangeSum(tree, 7, 7).value).toBe(6)
  })

  it('handles left = 0 without subtracting a left prefix', () => {
    const tree = build(SAMPLE)
    const result = rangeSum(tree, 0, 4)
    expect(result.ok).toBe(true)
    expect(result.leftPrefix).toBeNull()
    expect(result.value).toBe(prefixSum(tree, 4).value)
  })

  it('matches every inclusive range against the naive oracle', () => {
    const tree = build(SAMPLE)
    for (let left = 0; left < SAMPLE.length; left += 1) {
      for (let right = left; right < SAMPLE.length; right += 1) {
        expect(rangeSum(tree, left, right).value).toBe(
          naiveRangeSum(SAMPLE, left, right),
        )
      }
    }
  })

  it('rejects invalid ranges', () => {
    const tree = build(SAMPLE)
    expect(rangeSum(tree, 3, 2).ok).toBe(false)
    expect(rangeSum(tree, -1, 2).ok).toBe(false)
    expect(rangeSum(tree, 0, SAMPLE.length).ok).toBe(false)
  })
})

describe('point updates and set', () => {
  it('adds a delta and refreshes affected BIT positions', () => {
    const tree = build(SAMPLE)
    // Lesson example: add 3 at index 2 → [2, 1, 6, 4, 5, 2, 1, 6]
    const result = update(tree, 2, 3)
    expect(result.ok).toBe(true)
    expect(result.snapshot.values).toEqual([2, 1, 6, 4, 5, 2, 1, 6])
    expect(result.visited.length).toBeGreaterThan(0)
    expect(prefixSum(result.snapshot, 2).value).toBe(2 + 1 + 6)
    expect(rangeSum(result.snapshot, 0, 7).value).toBe(
      naiveRangeSum([2, 1, 6, 4, 5, 2, 1, 6], 0, 7),
    )
  })

  it('sets a value by computing the delta', () => {
    const tree = build(SAMPLE)
    const result = set(tree, 2, 6)
    expect(result.ok).toBe(true)
    expect(result.delta).toBe(3)
    expect(result.snapshot.values[2]).toBe(6)
  })

  it('supports negatives, zeros, and repeated updates', () => {
    let tree = build([-2, 0, 5])
    tree = update(tree, 0, -1).snapshot
    tree = set(tree, 1, 4).snapshot
    tree = update(tree, 2, 0).snapshot
    expect(tree.values).toEqual([-3, 4, 5])
    expect(prefixSum(tree, 2).value).toBe(6)
    expect(rangeSum(tree, 0, 1).value).toBe(1)
  })

  it('updates first and last indices', () => {
    let tree = build(SAMPLE)
    tree = update(tree, 0, 10).snapshot
    tree = set(tree, SAMPLE.length - 1, 100).snapshot
    expect(tree.values[0]).toBe(12)
    expect(tree.values[SAMPLE.length - 1]).toBe(100)
    expect(prefixSum(tree, 0).value).toBe(12)
    expect(rangeSum(tree, SAMPLE.length - 1, SAMPLE.length - 1).value).toBe(100)
  })

  it('rejects invalid updates', () => {
    const tree = build(SAMPLE)
    expect(update(tree, -1, 1).ok).toBe(false)
    expect(update(tree, SAMPLE.length, 1).ok).toBe(false)
    expect(update(tree, 0, Number.NaN).ok).toBe(false)
    expect(set(tree, 0, Number.POSITIVE_INFINITY).ok).toBe(false)
  })
})

describe('snapshot immutability', () => {
  it('does not mutate prior snapshots on update', () => {
    const original = build(SAMPLE)
    const before = cloneSnapshot(original)
    const next = update(original, 2, 3).snapshot
    expect(original).toEqual(before)
    expect(next.values).not.toEqual(original.values)
    expect(serializeFenwickSnapshot(original)).toBe(
      serializeFenwickSnapshot(before),
    )
  })

  it('keeps step history scrub-safe', () => {
    const snapshot = build(SAMPLE)
    const serialized = serializeFenwickSnapshot(snapshot)
    const steps = buildFenwickTreeSteps({
      operation: 'update',
      snapshot,
      index: 2,
      delta: 3,
    })
    expect(serializeFenwickSnapshot(snapshot)).toBe(serialized)
    expect(valuesFromFinalStep(steps)).toEqual([2, 1, 6, 4, 5, 2, 1, 6])
    expect(parseFenwickSnapshot(serialized).values).toEqual([...SAMPLE])
  })
})

describe('step generator', () => {
  it('emits build / prefix / range / update / set / clear steps', () => {
    expect(
      buildFenwickTreeSteps({ operation: 'build', values: SAMPLE }).length,
    ).toBeGreaterThan(2)

    const snapshot = build(SAMPLE)
    const prefixSteps = buildFenwickTreeSteps({
      operation: 'prefix',
      snapshot,
      index: 4,
    })
    expect(prefixSteps.some((step) => step.meta?.phase === 'accumulate')).toBe(
      true,
    )
    expect(prefixSteps.at(-1)?.meta?.result).toBe('15')

    const rangeSteps = buildFenwickTreeSteps({
      operation: 'range',
      snapshot,
      left: 1,
      right: 4,
    })
    expect(rangeSteps.at(-1)?.meta?.result).toBe(String(1 + 3 + 4 + 5))

    const updateSteps = buildFenwickTreeSteps({
      operation: 'update',
      snapshot,
      index: 2,
      delta: 3,
    })
    expect(updateSteps.at(-1)?.meta?.success).toBe(true)

    const setSteps = buildFenwickTreeSteps({
      operation: 'set',
      snapshot,
      index: 2,
      value: 6,
    })
    expect(valuesFromFinalStep(setSteps)).toEqual([2, 1, 6, 4, 5, 2, 1, 6])

    expect(
      buildFenwickTreeSteps({ operation: 'clear' }).at(-1)?.meta?.result,
    ).toBe('[]')
  })
})

describe('class API', () => {
  it('exposes build, update, set, prefixSum, rangeSum, getters, and clear', () => {
    const fenwick = new FenwickTree()
    fenwick.build(SAMPLE)
    expect(fenwick.prefixSum(4).value).toBe(15)
    fenwick.update(2, 3)
    expect(fenwick.getValues()).toEqual([2, 1, 6, 4, 5, 2, 1, 6])
    fenwick.set(0, 10)
    expect(fenwick.rangeSum(0, 1).value).toBe(10 + 1)
    expect(fenwick.getTreeArray()[0]).toBe(0)
    fenwick.clear()
    expect(fenwick.getValues()).toEqual([])
  })

  it('constructs from size or values', () => {
    expect(new FenwickTree(3).getValues()).toEqual([0, 0, 0])
    expect(new FenwickTree([1, 2]).getValues()).toEqual([1, 2])
  })
})

describe('inversion counting', () => {
  it('counts inversions on a small example', () => {
    // [3, 1, 2] → (3,1), (3,2) = 2
    expect(countInversions([3, 1, 2])).toBe(2)
    expect(countInversions([1, 2, 3])).toBe(0)
    expect(countInversions([5, 4, 3, 2, 1])).toBe(10)
    expect(countInversions([])).toBe(0)
    expect(countInversions([7])).toBe(0)
  })
})

describe('randomized oracle', () => {
  it('matches naive sums across random updates', () => {
    const n = 12
    const values = Array.from({ length: n }, (_, i) => (i % 5) - 2)
    let tree = build(values)
    const reference = [...values]

    for (let round = 0; round < 40; round += 1) {
      const index = round % n
      const delta = (round % 7) - 3
      reference[index] = reference[index]! + delta
      tree = update(tree, index, delta).snapshot

      const left = round % n
      const right = left + ((round * 3) % (n - left))
      expect(prefixSum(tree, right).value).toBe(naivePrefixSum(reference, right))
      expect(rangeSum(tree, left, right).value).toBe(
        naiveRangeSum(reference, left, right),
      )
    }
  })
})
