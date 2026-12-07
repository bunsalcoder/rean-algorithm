import { describe, expect, it } from 'vitest'
import {
  SparseTable,
  build,
  buildLogTable,
  clear,
  cloneSnapshot,
  floorLog2,
  gcd,
  getLevels,
  getLogs,
  getTable,
  getValues,
  intervalForCell,
  isValidRange,
  levelCount,
  mergeValues,
  naiveRangeQuery,
  query,
  queryIntervals,
  withKind,
  type SparseTableKind,
} from './sparseTable'
import {
  buildSparseTableSteps,
  parseSparseSnapshot,
  serializeSparseSnapshot,
  valuesFromFinalStep,
} from './sparseTableSteps'

const SAMPLE = [4, 6, 1, 5, 7, 3, 2, 8] as const
const KINDS: SparseTableKind[] = ['min', 'max', 'gcd']

describe('gcd and merge helpers', () => {
  it('computes gcd with negatives and zeros', () => {
    expect(gcd(12, 18)).toBe(6)
    expect(gcd(-12, 18)).toBe(6)
    expect(gcd(-12, -18)).toBe(6)
    expect(gcd(0, 5)).toBe(5)
    expect(gcd(5, 0)).toBe(5)
    expect(gcd(0, 0)).toBe(0)
  })

  it('merges by kind', () => {
    expect(mergeValues('min', 3, -1)).toBe(-1)
    expect(mergeValues('max', 3, -1)).toBe(3)
    expect(mergeValues('gcd', 12, 18)).toBe(6)
  })
})

describe('logarithm lookup', () => {
  it('computes floor(log2) for lengths', () => {
    expect(floorLog2(0)).toBe(0)
    expect(floorLog2(1)).toBe(0)
    expect(floorLog2(2)).toBe(1)
    expect(floorLog2(3)).toBe(1)
    expect(floorLog2(4)).toBe(2)
    expect(floorLog2(7)).toBe(2)
    expect(floorLog2(8)).toBe(3)
  })

  it('builds log2[i] = log2[i/2] + 1', () => {
    const logs = buildLogTable(8)
    expect(logs).toEqual([0, 0, 1, 1, 2, 2, 2, 2, 3])
    for (let i = 2; i <= 8; i += 1) {
      expect(logs[i]).toBe(logs[Math.floor(i / 2)]! + 1)
    }
  })

  it('reports level counts', () => {
    expect(levelCount(0)).toBe(0)
    expect(levelCount(1)).toBe(1)
    expect(levelCount(8)).toBe(4)
    expect(levelCount(5)).toBe(3)
  })
})

describe('empty and single-element tables', () => {
  it('builds an empty table', () => {
    const empty = build([])
    expect(empty.values).toEqual([])
    expect(empty.table).toEqual([])
    expect(getLevels(empty)).toBe(0)
    expect(query(empty, 0, 0).ok).toBe(false)
    expect(clear().values).toEqual([])
  })

  it('builds a single-element table', () => {
    const table = build([42], 'min')
    expect(table.values).toEqual([42])
    expect(getLevels(table)).toBe(1)
    expect(table.table[0]).toEqual([42])
    expect(query(table, 0, 0).value).toBe(42)
  })
})

describe('preprocessing levels', () => {
  it('fills levels for the lesson array with minimum', () => {
    const table = build(SAMPLE, 'min')
    expect(getValues(table)).toEqual([...SAMPLE])
    expect(getLevels(table)).toBe(4)
    expect(table.table[0]).toEqual([...SAMPLE])
    // length 2
    expect(table.table[1]).toEqual([4, 1, 1, 5, 3, 2, 2])
    // length 4
    expect(table.table[2]).toEqual([1, 1, 1, 2, 2])
    // length 8
    expect(table.table[3]).toEqual([1])
    expect(getLogs(table)[8]).toBe(3)
  })

  it('omits incomplete intervals near the end', () => {
    const table = build([1, 2, 3, 4, 5], 'min')
    expect(getLevels(table)).toBe(3)
    expect(table.table[0]).toHaveLength(5)
    expect(table.table[1]).toHaveLength(4) // 5 - 2 + 1
    expect(table.table[2]).toHaveLength(2) // 5 - 4 + 1
  })

  it('reports interval boundaries for cells', () => {
    expect(intervalForCell(0, 3)).toEqual({ left: 3, right: 3 })
    expect(intervalForCell(1, 2)).toEqual({ left: 2, right: 3 })
    expect(intervalForCell(2, 1)).toEqual({ left: 1, right: 4 })
    expect(intervalForCell(3, 0)).toEqual({ left: 0, right: 7 })
  })
})

describe('range queries', () => {
  it('answers full-range, single-element, and partial ranges for min', () => {
    const table = build(SAMPLE, 'min')
    expect(query(table, 0, 7).value).toBe(1)
    expect(query(table, 3, 3).value).toBe(5)
    expect(query(table, 1, 5).value).toBe(1)
    expect(query(table, 4, 6).value).toBe(2)
  })

  it('answers maximum queries', () => {
    const table = build(SAMPLE, 'max')
    expect(query(table, 0, 7).value).toBe(8)
    expect(query(table, 1, 5).value).toBe(7)
    expect(query(table, 5, 6).value).toBe(3)
  })

  it('answers gcd queries including negatives', () => {
    const table = build([12, 18, 24, 30], 'gcd')
    expect(query(table, 0, 3).value).toBe(6)
    expect(query(table, 0, 1).value).toBe(6)
    expect(query(table, 2, 3).value).toBe(6)

    const withNeg = build([-12, 18, -24, 30], 'gcd')
    expect(query(withNeg, 0, 3).value).toBe(6)
    expect(query(withNeg, 0, 0).value).toBe(12)
  })

  it('handles duplicates and negatives for min/max', () => {
    const duplicates = build([3, 3, 7, 1, 7, 2], 'min')
    expect(query(duplicates, 0, 5).value).toBe(1)
    expect(query(duplicates, 0, 1).value).toBe(3)

    const negatives = build([-3, 5, -1, 8, 0, -4], 'max')
    expect(query(negatives, 0, 5).value).toBe(8)
    expect(query(negatives, 4, 5).value).toBe(0)
    expect(query(build([-3, 5, -1, 8, 0, -4], 'min'), 0, 5).value).toBe(-4)
  })

  it('exposes overlapping interval metadata', () => {
    const table = build(SAMPLE, 'min')
    const result = query(table, 1, 5)
    expect(result.ok).toBe(true)
    expect(result.k).toBe(2)
    expect(result.intervalA).toEqual({ left: 1, right: 4 })
    expect(result.intervalB).toEqual({ left: 2, right: 5 })
    expect(result.value).toBe(1)

    const intervals = queryIntervals(8, 1, 5, table.logs)
    expect(intervals).toEqual({
      k: 2,
      intervalA: { left: 1, right: 4 },
      intervalB: { left: 2, right: 5 },
    })
  })

  it('rejects invalid indices and ranges', () => {
    const table = build(SAMPLE, 'min')
    expect(isValidRange(SAMPLE, -1, 2)).toBe(false)
    expect(isValidRange(SAMPLE, 2, 1)).toBe(false)
    expect(isValidRange(SAMPLE, 0, 8)).toBe(false)
    expect(query(table, -1, 2).ok).toBe(false)
    expect(query(table, 3, 2).ok).toBe(false)
    expect(query(table, 0, 8).ok).toBe(false)
    expect(query(table, 1.5, 2).ok).toBe(false)
  })
})

describe('oracle comparisons', () => {
  it('matches naive queries for every range and kind on SAMPLE', () => {
    for (const kind of KINDS) {
      const table = build(SAMPLE, kind)
      for (let left = 0; left < SAMPLE.length; left += 1) {
        for (let right = left; right < SAMPLE.length; right += 1) {
          expect(query(table, left, right).value).toBe(
            naiveRangeQuery(SAMPLE, left, right, kind),
          )
        }
      }
    }
  })

  it('matches naive queries on randomized arrays', () => {
    for (let trial = 0; trial < 40; trial += 1) {
      const n = 1 + (trial % 12)
      const values = Array.from({ length: n }, (_, index) => {
        const seed = (trial * 31 + index * 17) % 21
        return seed - 10
      })
      for (const kind of KINDS) {
        const table = build(values, kind)
        for (let left = 0; left < n; left += 1) {
          for (let right = left; right < n; right += 1) {
            expect(query(table, left, right).value).toBe(
              naiveRangeQuery(values, left, right, kind),
            )
          }
        }
      }
    }
  })
})

describe('immutability and withKind', () => {
  it('clones snapshots so mutations do not rewrite history', () => {
    const original = build(SAMPLE, 'min')
    const cloned = cloneSnapshot(original)
    ;(cloned.values as number[])[0] = 999
    ;(cloned.table[0] as number[])[0] = 999
    ;(cloned.logs as number[])[2] = 99
    expect(original.values[0]).toBe(4)
    expect(original.table[0]![0]).toBe(4)
    expect(original.logs[2]).toBe(1)
  })

  it('rebuilds when changing kind', () => {
    const minTable = build(SAMPLE, 'min')
    const maxTable = withKind(minTable, 'max')
    expect(maxTable.kind).toBe('max')
    expect(query(maxTable, 0, 7).value).toBe(8)
    expect(minTable.kind).toBe('min')
  })
})

describe('class façade', () => {
  it('exposes build, query, getTable, getLogs, getLevels, clear', () => {
    const st = new SparseTable('min')
    st.build(SAMPLE)
    expect(st.getLevels()).toBe(4)
    expect(st.getLogs()[8]).toBe(3)
    expect(st.getTable()[0]).toEqual([...SAMPLE])
    expect(st.query(1, 5).value).toBe(1)
    expect(st.getValues()).toEqual([...SAMPLE])
    st.clear()
    expect(st.getLevels()).toBe(0)
    expect(st.query(0, 0).ok).toBe(false)
  })
})

describe('step generator', () => {
  it('serializes and parses snapshots', () => {
    const snapshot = build(SAMPLE, 'gcd')
    const roundTrip = parseSparseSnapshot(serializeSparseSnapshot(snapshot))
    expect(roundTrip).toEqual(snapshot)
  })

  it('builds preprocessing steps and recovers final values', () => {
    const steps = buildSparseTableSteps({
      operation: 'build',
      values: SAMPLE,
      kind: 'min',
    })
    expect(steps.length).toBeGreaterThan(5)
    expect(valuesFromFinalStep(steps)).toEqual([...SAMPLE])
    expect(steps[steps.length - 1]?.operation).toBe('complete')
  })

  it('steps through a query with overlapping intervals', () => {
    const snapshot = build(SAMPLE, 'min')
    const steps = buildSparseTableSteps({
      operation: 'query',
      snapshot,
      left: 1,
      right: 5,
    })
    const last = steps[steps.length - 1]!
    expect(last.meta?.success).toBe(true)
    expect(last.meta?.result).toBe('1')
    expect(last.meta?.intervalALeft).toBe(1)
    expect(last.meta?.intervalBLeft).toBe(2)
  })

  it('handles invalid query steps', () => {
    const snapshot = build(SAMPLE, 'min')
    const steps = buildSparseTableSteps({
      operation: 'query',
      snapshot,
      left: 5,
      right: 1,
    })
    expect(steps[steps.length - 1]?.meta?.success).toBe(false)
  })
})
