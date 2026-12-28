import { describe, expect, it } from 'vitest'
import {
  findMinimumFeasible,
  lowerMidpoint,
} from './binarySearchOnAnswer'
import {
  PAINTERS_PARTITION_DEFAULT_BOARDS,
  PAINTERS_PARTITION_DEFAULT_PAINTERS,
  PAINTERS_PARTITION_SECOND_BOARDS,
  PaintersPartitionError,
  canPaintWithin,
  expandPaintToExactlyK,
  inspectGreedyPainting,
  maxBoardLength,
  monotonicFeasibilityTable,
  paintersPartition,
  paintersPartitionBounds,
  paintersPartitionBruteForce,
  paintersPartitionSearch,
  sumBoardLengths,
} from './paintersPartition'
import {
  buildFeasibilityExplorerSteps,
  buildPaintersPartitionSteps,
} from './paintersPartitionSteps'

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(PaintersPartitionError)
}

function randomBoards(size: number, seed: number, max = 40): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => next() % (max + 1))
}

describe('bounds and helpers', () => {
  it('computes lower and upper bounds without spreading large arrays', () => {
    expect(paintersPartitionBounds(PAINTERS_PARTITION_DEFAULT_BOARDS)).toEqual({
      low: 40,
      high: 100,
    })
    expect(maxBoardLength([10, 20, 30, 40])).toBe(40)
    expect(sumBoardLengths([10, 20, 30, 40])).toBe(100)
  })

  it('uses the project lower midpoint', () => {
    expect(lowerMidpoint(40, 100)).toBe(70)
    expect(lowerMidpoint(2, 3)).toBe(2)
    expect(lowerMidpoint(3, 3)).toBe(3)
  })
})

describe('greedy feasibility', () => {
  it('packs the lesson example with candidate 60', () => {
    const result = inspectGreedyPainting(
      PAINTERS_PARTITION_DEFAULT_BOARDS,
      PAINTERS_PARTITION_DEFAULT_PAINTERS,
      60,
    )
    expect(result.feasible).toBe(true)
    expect(result.paintersRequired).toBe(2)
    expect(result.groups.map((group) => group.boards)).toEqual([
      [10, 20, 30],
      [40],
    ])
    expect(result.groups.map((group) => group.total)).toEqual([60, 40])
    expect(result.groupTriggerLength).toBe(40)
    expect(canPaintWithin(PAINTERS_PARTITION_DEFAULT_BOARDS, 2, 60)).toBe(true)
    expect(canPaintWithin(PAINTERS_PARTITION_DEFAULT_BOARDS, 2, 59)).toBe(false)
  })

  it('accepts at most k groups instead of requiring exactly k', () => {
    expect(canPaintWithin([10, 20, 30], 3, 60)).toBe(true)
    const packed = inspectGreedyPainting([10, 20, 30], 3, 60)
    expect(packed.paintersRequired).toBe(1)
    expect(packed.feasible).toBe(true)
    const exact = expandPaintToExactlyK(packed.groups, 3)
    expect(exact).toHaveLength(3)
    expect(exact.every((group) => group.boards.length > 0)).toBe(true)
    let maxTotal = exact[0]!.total
    for (const group of exact) {
      if (group.total > maxTotal) {
        maxTotal = group.total
      }
    }
    expect(maxTotal).toBeLessThanOrEqual(60)
  })

  it('rejects a limit smaller than a single board', () => {
    const result = inspectGreedyPainting([10, 20, 30, 40], 2, 35)
    expect(result.feasible).toBe(false)
    expect(result.groupTriggerLength).toBe(40)
  })

  it('records succeeding and failing checks', () => {
    expect(canPaintWithin([10, 20, 30, 40], 2, 100)).toBe(true)
    expect(canPaintWithin([10, 20, 30, 40], 2, 40)).toBe(false)
  })
})

describe('paintersPartition', () => {
  it('solves the lesson example', () => {
    expect(
      paintersPartition(
        PAINTERS_PARTITION_DEFAULT_BOARDS,
        PAINTERS_PARTITION_DEFAULT_PAINTERS,
      ),
    ).toBe(60)
    expect(paintersPartitionBruteForce([10, 20, 30, 40], 2)).toBe(60)
  })

  it('solves the second example', () => {
    expect(paintersPartition(PAINTERS_PARTITION_SECOND_BOARDS, 3)).toBe(35)
  })

  it('handles one board, one painter, and k equal to n', () => {
    expect(paintersPartition([42], 1)).toBe(42)
    expect(paintersPartition([10, 20, 30, 40], 1)).toBe(100)
    expect(paintersPartition([10, 20, 30, 40], 4)).toBe(40)
  })

  it('rejects empty input and invalid painter counts', () => {
    expectInvalid(() => paintersPartition([], 1))
    expectInvalid(() => paintersPartition([10, 20], 3))
    expectInvalid(() => paintersPartition([10, 20], 0))
    expectInvalid(() => paintersPartition([10, 20], -1))
    expectInvalid(() => paintersPartition([10, 20], 1.5))
  })

  it('allows zero-length boards and duplicate lengths', () => {
    expect(paintersPartition([0, 0, 10], 2)).toBe(10)
    expect(paintersPartition([10, 10, 10, 10], 2)).toBe(20)
    expect(paintersPartition([5, 5, 5], 3)).toBe(5)
  })

  it('handles already balanced and highly unbalanced partitions', () => {
    expect(paintersPartition([10, 10, 10, 10], 2)).toBe(20)
    expect(paintersPartition([1, 1, 1, 100], 2)).toBe(100)
  })

  it('handles large board lengths with safe integer sums', () => {
    const large = Number.MAX_SAFE_INTEGER
    expect(paintersPartition([large], 1)).toBe(large)
    expect(paintersPartition([large - 10, 10], 2)).toBe(large - 10)
    expectInvalid(() => paintersPartition([large, 1], 1))
  })

  it('rejects negative and non-integer board lengths', () => {
    expectInvalid(() => paintersPartition([10, -1, 8], 2))
    expectInvalid(() => paintersPartition([10, 3.5, 8], 2))
    expectInvalid(() => paintersPartition([Number.NaN], 1))
  })

  it('does not mutate the input array', () => {
    const boards = [10, 20, 30, 40]
    const snapshot = [...boards]
    expect(paintersPartition(boards, 2)).toBe(60)
    expect(boards).toEqual(snapshot)
    canPaintWithin(boards, 2, 60)
    expect(boards).toEqual(snapshot)
  })

  it('converges with the minimum-feasible lower-midpoint loop', () => {
    const search = paintersPartitionSearch([10, 20, 30, 40], 2)
    expect(search.answer).toBe(60)
    expect(search.iterations).toBeGreaterThan(0)
    expect(search.low).toBe(search.high)
    expect(search.groups).toHaveLength(2)
    expect(search.groups.every((group) => group.boards.length > 0)).toBe(true)
    expect(
      findMinimumFeasible(40, 100, (mid) =>
        canPaintWithin([10, 20, 30, 40], 2, mid),
      ),
    ).toBe(60)
  })

  it('returns exactly k non-empty groups for the optimal limit', () => {
    const search = paintersPartitionSearch([10, 20, 30, 40], 3)
    expect(search.groups).toHaveLength(3)
    expect(search.groups.every((group) => group.boards.length >= 1)).toBe(true)
    const covered = search.groups.flatMap((group) => [...group.boards])
    expect(covered).toEqual([10, 20, 30, 40])
  })

  it('matches brute force on small random arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const size = 1 + (seed % 8)
      const boards = randomBoards(size, seed)
      const painters = 1 + (seed % size)
      expect(paintersPartition(boards, painters)).toBe(
        paintersPartitionBruteForce(boards, painters),
      )
    }
  })
})

describe('monotonic feasibility', () => {
  it('switches from false to true once as the candidate grows', () => {
    const table = monotonicFeasibilityTable(
      [10, 20, 30, 40],
      2,
      [40, 50, 59, 60, 61, 100],
    )
    const labels = table.map((sample) => sample.feasible)
    const firstTrue = labels.indexOf(true)
    expect(labels[0]).toBe(false)
    expect(table[firstTrue]?.maxWorkload).toBe(60)
    expect(labels.slice(0, firstTrue).every((value) => value === false)).toBe(
      true,
    )
    expect(labels.slice(firstTrue).every(Boolean)).toBe(true)
  })
})

describe('visualization steps', () => {
  it('builds lesson steps from actual execution and ends on the answer', () => {
    const steps = buildPaintersPartitionSteps({
      boards: PAINTERS_PARTITION_DEFAULT_BOARDS,
      painters: PAINTERS_PARTITION_DEFAULT_PAINTERS,
    })
    expect(steps.length).toBeGreaterThan(6)
    expect(steps[0]?.meta?.phase).toBe('initialize')
    expect(steps.some((step) => step.meta?.phase === 'allocate')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'check')).toBe(true)
    const last = steps[steps.length - 1]
    expect(last?.meta?.phase).toBe('complete')
    expect(last?.meta?.answer).toBe(60)
  })

  it('emits a single invalid step for impossible k', () => {
    const steps = buildPaintersPartitionSteps({
      boards: [10, 20],
      painters: 5,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })

  it('builds explorer steps that explain fit and overflow decisions', () => {
    const steps = buildFeasibilityExplorerSteps([10, 20, 30, 40], 2, 60)
    expect(steps.some((step) => step.meta?.startedNewGroup === true)).toBe(true)
    expect(steps[steps.length - 1]?.meta?.feasible).toBe(true)
    expect(steps[steps.length - 1]?.meta?.paintersRequired).toBe(2)
  })
})
