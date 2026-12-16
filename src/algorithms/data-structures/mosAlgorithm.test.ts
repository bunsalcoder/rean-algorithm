import { describe, expect, it } from 'vitest'
import {
  MOS_DEFAULT_ARRAY,
  MOS_DEFAULT_QUERIES,
  MOS_DISJOINT_QUERIES,
  MOS_OVERLAPPING_QUERIES,
  MOS_REVERSE_ORDER_QUERIES,
  MOS_WITH_NEGATIVES,
  MosAlgorithm,
  cloneSnapshot,
  compareOrderings,
  defaultBlockSize,
  emptySnapshot,
  getQuerySteps,
  isValidRange,
  naiveDistinct,
  naiveSum,
  processQueries,
  sortQueries,
  validateQueries,
  withOriginalIndices,
  type MosQuery,
} from './mosAlgorithm'
import {
  answersFromFinalStep,
  buildMosAlgorithmSteps,
  parseMosSnapshot,
  serializeMosSnapshot,
} from './mosAlgorithmSteps'
import { build as buildSqrt } from './sqrtDecomposition'

function answersFor(
  values: readonly number[],
  queries: readonly MosQuery[],
  statistic: 'distinct' | 'sum' = 'distinct',
): number[] {
  return queries.map((query) =>
    statistic === 'sum'
      ? naiveSum(values, query.left, query.right)
      : naiveDistinct(values, query.left, query.right),
  )
}

describe('block size helpers', () => {
  it('uses floor(sqrt(n)) with a minimum of 1', () => {
    expect(defaultBlockSize(0)).toBe(1)
    expect(defaultBlockSize(1)).toBe(1)
    expect(defaultBlockSize(8)).toBe(2)
    expect(defaultBlockSize(9)).toBe(3)
    expect(defaultBlockSize(16)).toBe(4)
  })
})

describe('empty arrays and edge cases', () => {
  it('handles an empty query list', () => {
    const result = processQueries(MOS_DEFAULT_ARRAY, [])
    expect(result.ok).toBe(true)
    expect(result.answers).toEqual([])
    expect(result.movementCount).toBe(0)
  })

  it('rejects queries against an empty array', () => {
    const queries = withOriginalIndices([{ left: 0, right: 0 }])
    const result = processQueries([], queries)
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/empty array/i)
  })

  it('handles a single query', () => {
    const queries = withOriginalIndices([{ left: 2, right: 5 }])
    const result = processQueries(MOS_DEFAULT_ARRAY, queries)
    expect(result.ok).toBe(true)
    expect(result.answers).toEqual([naiveDistinct(MOS_DEFAULT_ARRAY, 2, 5)])
  })

  it('handles left boundary zero and right at the final element', () => {
    const queries = withOriginalIndices([
      { left: 0, right: 0 },
      { left: 7, right: 7 },
      { left: 0, right: 7 },
    ])
    const result = processQueries(MOS_DEFAULT_ARRAY, queries)
    expect(result.ok).toBe(true)
    expect(result.answers).toEqual(answersFor(MOS_DEFAULT_ARRAY, queries))
  })

  it('handles single-element and full-array ranges', () => {
    const queries = withOriginalIndices([
      { left: 3, right: 3 },
      { left: 0, right: MOS_DEFAULT_ARRAY.length - 1 },
    ])
    const result = processQueries(MOS_DEFAULT_ARRAY, queries)
    expect(result.answers).toEqual(answersFor(MOS_DEFAULT_ARRAY, queries))
  })
})

describe("query sorting by Mo's order", () => {
  it('sorts by left block then right ascending (ordinary)', () => {
    const queries = withOriginalIndices([
      { left: 5, right: 7 },
      { left: 0, right: 4 },
      { left: 1, right: 3 },
      { left: 2, right: 7 },
    ])
    const B = 3
    const sorted = sortQueries(queries, B, 'ordinary')
    expect(sorted.ok).toBe(true)
    // Block 0: (1,3), (0,4), (2,7) by right; block 1: (5,7)
    expect(sorted.sorted.map((q) => q.originalIndex)).toEqual([2, 1, 3, 0])
  })

  it('uses snake ordering (descending right on odd blocks)', () => {
    const queries = withOriginalIndices([
      { left: 3, right: 4 },
      { left: 3, right: 7 },
      { left: 4, right: 5 },
      { left: 0, right: 2 },
    ])
    const B = 3
    const ordinary = sortQueries(queries, B, 'ordinary')
    const snake = sortQueries(queries, B, 'snake')
    expect(ordinary.sorted.map((q) => q.originalIndex)).toEqual([3, 0, 2, 1])
    // Block 1 (left 3..5) is odd → right descending: 7, then 5, then 4
    expect(snake.sorted.map((q) => q.originalIndex)).toEqual([3, 1, 2, 0])
  })

  it('rejects non-positive block sizes', () => {
    const result = sortQueries(withOriginalIndices([{ left: 0, right: 1 }]), 0)
    expect(result.ok).toBe(false)
  })
})

describe('process queries - oracle comparisons', () => {
  it('preserves original query order for the lesson example', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const result = processQueries(MOS_DEFAULT_ARRAY, queries)
    expect(result.ok).toBe(true)
    expect(result.answers).toEqual(answersFor(MOS_DEFAULT_ARRAY, queries))
    // [0,4]→{1,2,3}=3; [1,3]→3; [2,7]→4; [5,7]→3; [0,7]→4
    expect(result.answers).toEqual([3, 3, 4, 3, 4])
  })

  it('matches overlapping, disjoint, and reverse-order presets', () => {
    for (const raw of [
      MOS_OVERLAPPING_QUERIES,
      MOS_DISJOINT_QUERIES,
      MOS_REVERSE_ORDER_QUERIES,
    ]) {
      const queries = withOriginalIndices(raw)
      const result = processQueries(MOS_DEFAULT_ARRAY, queries)
      expect(result.answers).toEqual(answersFor(MOS_DEFAULT_ARRAY, queries))
    }
  })

  it('supports duplicate and negative values', () => {
    const values = MOS_WITH_NEGATIVES
    const queries = withOriginalIndices([
      { left: 0, right: 3 },
      { left: 2, right: 6 },
      { left: 4, right: 5 },
      { left: 0, right: 0 },
    ])
    const distinct = processQueries(values, queries, { statistic: 'distinct' })
    const sum = processQueries(values, queries, { statistic: 'sum' })
    expect(distinct.answers).toEqual(answersFor(values, queries, 'distinct'))
    expect(sum.answers).toEqual(answersFor(values, queries, 'sum'))
  })

  it('supports ordinary and snake ordering with the same answers', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const comparison = compareOrderings(MOS_DEFAULT_ARRAY, queries, 2)
    expect(comparison.ordinary.ok).toBe(true)
    expect(comparison.snake.ok).toBe(true)
    expect(comparison.ordinary.answers).toEqual(comparison.snake.answers)
    expect(comparison.ordinary.answers).toEqual(
      answersFor(MOS_DEFAULT_ARRAY, queries),
    )
  })

  it('supports custom block sizes', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    for (const B of [1, 2, 3, 4, 8]) {
      const result = processQueries(MOS_DEFAULT_ARRAY, queries, {
        blockSize: B,
      })
      expect(result.ok).toBe(true)
      expect(result.blockSize).toBe(B)
      expect(result.answers).toEqual(answersFor(MOS_DEFAULT_ARRAY, queries))
    }
  })
})

describe('frequency state and add/remove consistency', () => {
  it('keeps distinct count consistent with naive after every recorded answer', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const { steps, result } = getQuerySteps(MOS_DEFAULT_ARRAY, queries)
    expect(result.ok).toBe(true)

    for (const step of steps) {
      if (step.action !== 'record-answer') {
        continue
      }
      const { queryLeft, queryRight, snapshot } = step
      expect(queryLeft).not.toBeNull()
      expect(queryRight).not.toBeNull()
      expect(snapshot.distinctCount).toBe(
        naiveDistinct(MOS_DEFAULT_ARRAY, queryLeft!, queryRight!),
      )
      expect(snapshot.currentL).toBe(queryLeft)
      expect(snapshot.currentR).toBe(queryRight)
    }
  })

  it('increments movement count once per add/remove', () => {
    const queries = withOriginalIndices([{ left: 0, right: 3 }])
    const result = processQueries(MOS_DEFAULT_ARRAY, queries)
    // Empty → [0,3] expands right four times
    expect(result.movementCount).toBe(4)
  })
})

describe('immutability and snapshots', () => {
  it('cloneSnapshot isolates frequency entries', () => {
    const base = emptySnapshot(MOS_DEFAULT_ARRAY)
    const clone = cloneSnapshot(base)
    expect(clone.values).toEqual(base.values)
    ;(clone.values as number[])[0] = 999
    expect(base.values[0]).toBe(1)
  })

  it('serialize/parse round-trips snapshots', () => {
    const result = processQueries(
      MOS_DEFAULT_ARRAY,
      withOriginalIndices(MOS_DEFAULT_QUERIES),
    )
    const raw = serializeMosSnapshot(result.finalSnapshot)
    const parsed = parseMosSnapshot(raw)
    expect(parsed.values).toEqual([...MOS_DEFAULT_ARRAY])
    expect(parsed.distinctCount).toBe(result.finalSnapshot.distinctCount)
    expect(parsed.movementCount).toBe(result.finalSnapshot.movementCount)
  })

  it('getQuerySteps snapshots are independent across frames', () => {
    const { steps } = getQuerySteps(
      MOS_DEFAULT_ARRAY,
      withOriginalIndices([{ left: 0, right: 2 }]),
    )
    const first = steps[0]!
    const mid = steps.find((step) => step.action === 'expand-right')!
    ;(mid.snapshot.frequencies as { value: number; count: number }[]).push({
      value: -1,
      count: 99,
    })
    expect(first.snapshot.frequencies.some((e) => e.value === -1)).toBe(false)
  })
})

describe('validation', () => {
  it('rejects invalid query boundaries', () => {
    expect(isValidRange(8, -1, 2)).toBe(false)
    expect(isValidRange(8, 3, 2)).toBe(false)
    expect(isValidRange(8, 0, 8)).toBe(false)
    expect(isValidRange(8, 0, 7)).toBe(true)

    const bad = withOriginalIndices([{ left: 2, right: 1 }])
    expect(validateQueries(8, bad)).toMatch(/Invalid query/)
    expect(processQueries(MOS_DEFAULT_ARRAY, bad).ok).toBe(false)
  })
})

describe('randomized oracle checks', () => {
  it('matches naive distinct and sum on random static inputs', () => {
    for (let trial = 0; trial < 40; trial += 1) {
      const n = 1 + (trial % 12)
      const values = Array.from({ length: n }, (_, i) => ((trial * 17 + i * 3) % 11) - 5)
      const q = 1 + (trial % 8)
      const raw: { left: number; right: number }[] = []
      for (let i = 0; i < q; i += 1) {
        const left = (trial + i * 5) % n
        const right = left + ((trial + i) % (n - left))
        raw.push({ left, right })
      }
      const queries = withOriginalIndices(raw)
      const B = 1 + (trial % Math.max(1, n))
      for (const ordering of ['ordinary', 'snake'] as const) {
        for (const statistic of ['distinct', 'sum'] as const) {
          const result = processQueries(values, queries, {
            blockSize: B,
            ordering,
            statistic,
          })
          expect(result.ok).toBe(true)
          expect(result.answers).toEqual(answersFor(values, queries, statistic))
        }
      }
    }
  })
})

describe('class façade', () => {
  it('processQueries / getResults / getQuerySteps / reset', () => {
    const mos = new MosAlgorithm()
    const result = mos.processQueries(
      MOS_DEFAULT_ARRAY,
      withOriginalIndices(MOS_DEFAULT_QUERIES),
      { ordering: 'snake', statistic: 'distinct' },
    )
    expect(result.ok).toBe(true)
    expect(mos.getResults()).toEqual(result.answers)
    expect(mos.getQuerySteps().length).toBeGreaterThan(0)
    expect(mos.getMovementCount()).toBe(result.movementCount)
    mos.reset()
    expect(mos.getResults()).toEqual([])
    expect(mos.getMovementCount()).toBe(0)
  })
})

describe('step generator', () => {
  it('embeds answers in original order on the final process step', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const steps = buildMosAlgorithmSteps({
      operation: 'process',
      values: MOS_DEFAULT_ARRAY,
      queries,
      ordering: 'ordinary',
      statistic: 'distinct',
    })
    expect(answersFromFinalStep(steps)).toEqual(
      answersFor(MOS_DEFAULT_ARRAY, queries),
    )
    const last = steps[steps.length - 1]!
    expect(last.meta?.phase).toBe('complete')
    expect(last.meta?.success).toBe(true)
  })

  it('sort-only and compare-orderings complete successfully', () => {
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const sortSteps = buildMosAlgorithmSteps({
      operation: 'sort-only',
      values: MOS_DEFAULT_ARRAY,
      queries,
      ordering: 'snake',
    })
    expect(sortSteps[sortSteps.length - 1]?.meta?.phase).toBe('complete')

    const compareSteps = buildMosAlgorithmSteps({
      operation: 'compare-orderings',
      values: MOS_DEFAULT_ARRAY,
      queries,
    })
    expect(compareSteps[compareSteps.length - 1]?.meta?.success).toBe(true)
  })

  it('marks invalid queries with an invalid phase', () => {
    const steps = buildMosAlgorithmSteps({
      operation: 'process',
      values: MOS_DEFAULT_ARRAY,
      queries: withOriginalIndices([{ left: 5, right: 2 }]),
    })
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })

  it('does not mutate input arrays while generating steps', () => {
    const values = [...MOS_DEFAULT_ARRAY]
    const queries = withOriginalIndices(MOS_DEFAULT_QUERIES)
    const before = serializeMosSnapshot(
      processQueries(values, queries).finalSnapshot,
    )
    buildMosAlgorithmSteps({
      operation: 'process',
      values,
      queries,
    })
    const after = serializeMosSnapshot(
      processQueries(values, queries).finalSnapshot,
    )
    expect(after).toBe(before)
    expect(values).toEqual([...MOS_DEFAULT_ARRAY])
  })
})

describe('Step 69 compatibility', () => {
  it('preserves Square Root Decomposition build contract', () => {
    const snapshot = buildSqrt(MOS_DEFAULT_ARRAY)
    expect(snapshot.values).toEqual([...MOS_DEFAULT_ARRAY])
    expect(snapshot.blockSize).toBe(defaultBlockSize(MOS_DEFAULT_ARRAY.length))
  })
})
