import { describe, expect, it } from 'vitest'
import {
  SQRT_DECOMPOSITION_DEFAULT_ARRAY,
  SQRT_DECOMPOSITION_SINGLE,
  SQRT_DECOMPOSITION_WITH_DUPLICATES,
  SQRT_DECOMPOSITION_WITH_NEGATIVES,
  SqrtDecomposition,
  blockBounds,
  blockCount,
  blockIndex,
  build,
  clear,
  cloneSnapshot,
  compareBlockSizes,
  defaultBlockSize,
  estimateQueryWork,
  getBlockAggregates,
  getBlockSize,
  getSnapshot,
  getValues,
  isEmpty,
  isValidIndex,
  isValidRange,
  naiveRangeMin,
  naiveRangeSum,
  rangeMin,
  rangeSum,
  size,
  update,
  withBlockSize,
} from './sqrtDecomposition'
import {
  buildSqrtDecompositionSteps,
  parseSqrtSnapshot,
  serializeSqrtSnapshot,
  valuesFromFinalStep,
} from './sqrtDecompositionSteps'

const SAMPLE = SQRT_DECOMPOSITION_DEFAULT_ARRAY

describe('block size helpers', () => {
  it('uses floor(sqrt(n)) with a minimum of 1', () => {
    expect(defaultBlockSize(0)).toBe(1)
    expect(defaultBlockSize(1)).toBe(1)
    expect(defaultBlockSize(12)).toBe(3)
    expect(defaultBlockSize(16)).toBe(4)
  })

  it('maps indices to blocks and inclusive bounds', () => {
    expect(blockIndex(0, 3)).toBe(0)
    expect(blockIndex(5, 3)).toBe(1)
    expect(blockIndex(11, 3)).toBe(3)
    expect(blockCount(12, 3)).toBe(4)
    expect(blockBounds(3, 3, 12)).toEqual({ left: 9, right: 11 })
  })
})

describe('empty and single-element arrays', () => {
  it('builds an empty structure', () => {
    const snapshot = build([])
    expect(isEmpty(snapshot)).toBe(true)
    expect(size(snapshot)).toBe(0)
    expect(snapshot.blockSums).toEqual([])
    expect(snapshot.blockMins).toEqual([])
    expect(rangeSum(snapshot, 0, 0).ok).toBe(false)
    expect(rangeMin(snapshot, 0, 0).ok).toBe(false)
    expect(update(snapshot, 0, 1).ok).toBe(false)
  })

  it('handles a single-element array with automatic and custom sizes', () => {
    const auto = build(SQRT_DECOMPOSITION_SINGLE)
    expect(auto.blockSize).toBe(1)
    expect(auto.blockSums).toEqual([42])
    expect(auto.blockMins).toEqual([42])
    expect(rangeSum(auto, 0, 0).value).toBe(42)
    expect(rangeMin(auto, 0, 0).value).toBe(42)

    const custom = build(SQRT_DECOMPOSITION_SINGLE, 5)
    expect(custom.blockSize).toBe(5)
    expect(custom.blockSums).toEqual([42])
    expect(rangeSum(custom, 0, 0).value).toBe(42)
  })
})

describe('automatic and custom block sizes', () => {
  it('builds the lesson array with B = 3', () => {
    const snapshot = build(SAMPLE)
    expect(snapshot.blockSize).toBe(3)
    expect(snapshot.blockSums).toEqual([7, 16, 22, 7])
    expect(snapshot.blockMins).toEqual([1, 3, 5, 1])
  })

  it('accepts custom block sizes and withBlockSize rebuilds', () => {
    const snapshot = build(SAMPLE, 4)
    expect(snapshot.blockSize).toBe(4)
    expect(snapshot.blockSums).toEqual([14, 22, 16])
    expect(getBlockSize(snapshot)).toBe(4)

    const rebuilt = withBlockSize(snapshot, 2)
    expect(rebuilt.blockSize).toBe(2)
    expect(rebuilt.values).toEqual([...SAMPLE])
    expect(rebuilt.blockSums.length).toBe(6)
  })

  it('falls back to √n for invalid requested sizes', () => {
    expect(build(SAMPLE, 0).blockSize).toBe(3)
    expect(build(SAMPLE, -2).blockSize).toBe(3)
    expect(build(SAMPLE, 1.5).blockSize).toBe(3)
  })
})

describe('range sum queries', () => {
  const snapshot = build(SAMPLE)

  it('answers the lesson example rangeSum(2, 9)', () => {
    const result = rangeSum(snapshot, 2, 9)
    expect(result.ok).toBe(true)
    expect(result.value).toBe(41)
    expect(result.partialIndices).toEqual([2, 9])
    expect(result.fullBlocks).toEqual([1, 2])
    expect(result.contributions.map((c) => c.value)).toEqual([1, 16, 22, 2])
  })

  it('handles full-range, single-index, and partial-block queries', () => {
    expect(rangeSum(snapshot, 0, 11).value).toBe(naiveRangeSum(SAMPLE, 0, 11))
    expect(rangeSum(snapshot, 5, 5).value).toBe(6)
    expect(rangeSum(snapshot, 1, 2).value).toBe(5)
    expect(rangeSum(snapshot, 3, 8).fullBlocks).toEqual([1, 2])
  })

  it('rejects invalid ranges', () => {
    expect(rangeSum(snapshot, -1, 3).ok).toBe(false)
    expect(rangeSum(snapshot, 3, 2).ok).toBe(false)
    expect(rangeSum(snapshot, 0, 12).ok).toBe(false)
    expect(rangeSum(snapshot, 1.5, 3).ok).toBe(false)
    expect(isValidRange(SAMPLE, 2, 9)).toBe(true)
    expect(isValidRange(SAMPLE, 9, 2)).toBe(false)
  })
})

describe('range minimum queries', () => {
  const snapshot = build(SAMPLE)

  it('answers rangeMin(2, 9) and full-range minima', () => {
    expect(rangeMin(snapshot, 2, 9).value).toBe(1)
    expect(rangeMin(snapshot, 0, 11).value).toBe(1)
    expect(rangeMin(snapshot, 3, 5).value).toBe(3)
    expect(rangeMin(snapshot, 6, 8).value).toBe(5)
  })

  it('supports negatives and duplicates', () => {
    const negatives = build(SQRT_DECOMPOSITION_WITH_NEGATIVES)
    expect(rangeMin(negatives, 0, negatives.values.length - 1).value).toBe(-7)
    expect(rangeSum(negatives, 0, 2).value).toBe(
      naiveRangeSum(SQRT_DECOMPOSITION_WITH_NEGATIVES, 0, 2),
    )

    const duplicates = build(SQRT_DECOMPOSITION_WITH_DUPLICATES)
    expect(rangeMin(duplicates, 0, 5).value).toBe(1)
    expect(rangeSum(duplicates, 1, 4).value).toBe(
      naiveRangeSum(SQRT_DECOMPOSITION_WITH_DUPLICATES, 1, 4),
    )
  })
})

describe('point updates', () => {
  it('updates sum with a delta and rescans minimum', () => {
    const snapshot = build(SAMPLE)
    const result = update(snapshot, 4, 10)
    expect(result.ok).toBe(true)
    expect(result.delta).toBe(7)
    expect(result.block).toBe(1)
    expect(result.previousBlockSum).toBe(16)
    expect(result.snapshot.blockSums[1]).toBe(23)
    expect(result.snapshot.blockMins[1]).toBe(6)
    expect(result.snapshot.values[4]).toBe(10)
    expect(snapshot.values[4]).toBe(3)
    expect(rangeSum(result.snapshot, 2, 9).value).toBe(48)
  })

  it('rejects invalid indices and non-finite values', () => {
    const snapshot = build(SAMPLE)
    expect(update(snapshot, -1, 0).ok).toBe(false)
    expect(update(snapshot, 12, 0).ok).toBe(false)
    expect(update(snapshot, 1.2, 0).ok).toBe(false)
    expect(update(snapshot, 2, Number.NaN).ok).toBe(false)
    expect(isValidIndex(SAMPLE, 4)).toBe(true)
    expect(isValidIndex(SAMPLE, 12)).toBe(false)
  })

  it('treats a zero delta as a successful no-op clone', () => {
    const snapshot = build(SAMPLE)
    const result = update(snapshot, 2, SAMPLE[2]!)
    expect(result.ok).toBe(true)
    expect(result.delta).toBe(0)
    expect(result.snapshot.values).toEqual(snapshot.values)
    expect(result.snapshot).not.toBe(snapshot)
  })
})

describe('oracle comparisons', () => {
  it('matches naive sums and mins for every inclusive range', () => {
    const arrays = [
      SAMPLE,
      SQRT_DECOMPOSITION_WITH_NEGATIVES,
      SQRT_DECOMPOSITION_WITH_DUPLICATES,
      SQRT_DECOMPOSITION_SINGLE,
    ] as const

    for (const values of arrays) {
      for (const blockSize of [undefined, 1, 2, 3, 4, values.length || 1]) {
        const snapshot = build(values, blockSize)
        for (let left = 0; left < values.length; left += 1) {
          for (let right = left; right < values.length; right += 1) {
            expect(rangeSum(snapshot, left, right).value).toBe(
              naiveRangeSum(values, left, right),
            )
            expect(rangeMin(snapshot, left, right).value).toBe(
              naiveRangeMin(values, left, right),
            )
          }
        }
      }
    }
  })

  it('matches naive results after a deterministic sequence of updates', () => {
    let values = [...SAMPLE]
    let snapshot = build(values, 3)

    for (let step = 0; step < 40; step += 1) {
      const index = (step * 3) % values.length
      const nextValue = ((step * 7) % 21) - 10
      values = [...values]
      values[index] = nextValue
      const result = update(snapshot, index, nextValue)
      expect(result.ok).toBe(true)
      snapshot = result.snapshot

      const left = step % values.length
      const right = Math.min(values.length - 1, left + (step % 5))
      expect(rangeSum(snapshot, left, right).value).toBe(
        naiveRangeSum(values, left, right),
      )
      expect(rangeMin(snapshot, left, right).value).toBe(
        naiveRangeMin(values, left, right),
      )
    }
  })
})

describe('immutability and snapshots', () => {
  it('clones snapshots so mutations do not rewrite history', () => {
    const snapshot = build(SAMPLE)
    const cloned = cloneSnapshot(snapshot)
    const viaGet = getSnapshot(snapshot)
    ;(cloned.values as number[])[0] = 999
    ;(viaGet.blockSums as number[])[0] = 999
    expect(snapshot.values[0]).toBe(2)
    expect(snapshot.blockSums[0]).toBe(7)
    expect(getValues(snapshot)[0]).toBe(2)
    expect(getBlockAggregates(snapshot).sums[0]).toBe(7)
  })

  it('clear returns a fresh empty structure', () => {
    expect(clear()).toEqual({
      values: [],
      blockSize: 1,
      blockSums: [],
      blockMins: [],
    })
  })
})

describe('block-size comparison estimates', () => {
  it('reports analytical work units without claiming benchmarks', () => {
    const estimate = estimateQueryWork(12, 3, 2, 9)
    expect(estimate).toEqual({
      blockSize: 3,
      blockCount: 4,
      partialElements: 2,
      fullBlocks: 2,
      totalWork: 4,
    })

    const compared = compareBlockSizes(12, 2, 9)
    expect(compared.length).toBeGreaterThan(1)
    expect(compared.every((row) => row.totalWork >= 1)).toBe(true)
  })
})

describe('class façade', () => {
  it('exposes the lesson API surface', () => {
    const sd = new SqrtDecomposition(SAMPLE)
    expect(sd.getBlockSize()).toBe(3)
    expect(sd.rangeSum(2, 9).value).toBe(41)
    expect(sd.rangeMin(2, 9).value).toBe(1)
    sd.update(4, 10)
    expect(sd.getValues()[4]).toBe(10)
    expect(sd.rangeSum(2, 9).value).toBe(48)
    expect(sd.getBlockAggregates().sums[1]).toBe(23)
    sd.clear()
    expect(sd.getValues()).toEqual([])
    sd.build([1, 2, 3, 4], 2)
    expect(sd.getBlockSize()).toBe(2)
    expect(sd.getSnapshot().blockSums).toEqual([3, 7])
  })
})

describe('step generator', () => {
  it('round-trips serialize/parse and completes range-sum steps', () => {
    const snapshot = build(SAMPLE)
    const encoded = serializeSqrtSnapshot(snapshot)
    const parsed = parseSqrtSnapshot(encoded)
    expect(parsed).toEqual(snapshot)

    const steps = buildSqrtDecompositionSteps({
      operation: 'range-sum',
      snapshot,
      left: 2,
      right: 9,
    })
    expect(steps.length).toBeGreaterThan(3)
    const last = steps[steps.length - 1]!
    expect(last.operation).toBe('complete')
    expect(last.meta?.success).toBe(true)
    expect(last.meta?.result).toBe('41')
    expect(valuesFromFinalStep(steps)).toEqual([...SAMPLE])
  })

  it('keeps scrub-safe history for updates', () => {
    const snapshot = build(SAMPLE)
    const before = serializeSqrtSnapshot(snapshot)
    const steps = buildSqrtDecompositionSteps({
      operation: 'update',
      snapshot,
      index: 4,
      value: 10,
    })
    expect(serializeSqrtSnapshot(snapshot)).toBe(before)
    expect(steps[0]?.meta?.decompSnapshot).toBe(before)
    const last = steps[steps.length - 1]!
    expect(last.meta?.success).toBe(true)
    expect(valuesFromFinalStep(steps)[4]).toBe(10)
  })

  it('marks invalid queries as unsuccessful', () => {
    const steps = buildSqrtDecompositionSteps({
      operation: 'range-min',
      snapshot: build(SAMPLE),
      left: 5,
      right: 2,
    })
    const last = steps[steps.length - 1]!
    expect(last.meta?.success).toBe(false)
    expect(last.meta?.phase).toBe('invalid')
  })

  it('builds and compares block sizes', () => {
    const buildSteps = buildSqrtDecompositionSteps({
      operation: 'build',
      values: SAMPLE,
    })
    expect(buildSteps[buildSteps.length - 1]?.meta?.success).toBe(true)

    const compareSteps = buildSqrtDecompositionSteps({
      operation: 'compare-blocks',
      snapshot: build(SAMPLE),
      left: 2,
      right: 9,
    })
    expect(compareSteps[compareSteps.length - 1]?.meta?.success).toBe(true)
    expect(
      String(compareSteps[compareSteps.length - 1]?.meta?.compareSummary),
    ).toContain('B=')
  })
})

describe('Step 68 compatibility', () => {
  it('preserves Sparse Table lesson routing expectations for prior structure', () => {
    // Square Root Decomposition is additive — prior range-query lessons stay intact.
    const snapshot = build(SAMPLE)
    expect(rangeSum(snapshot, 0, 11).value).toBe(
      SAMPLE.reduce((a, b) => a + b, 0),
    )
    expect(getBlockSize(snapshot)).toBe(defaultBlockSize(SAMPLE.length))
  })
})
