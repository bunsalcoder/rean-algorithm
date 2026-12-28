import { describe, expect, it } from 'vitest'
import { upperMidpoint } from './binarySearchOnAnswer'
import {
  AGGRESSIVE_COWS_DEFAULT_K,
  AGGRESSIVE_COWS_DEFAULT_POSITIONS,
  AGGRESSIVE_COWS_SECOND_POSITIONS,
  AggressiveCowsError,
  aggressiveCows,
  aggressiveCowsBruteForce,
  aggressiveCowsSearch,
  canPlaceWithDistance,
  coordinateDistance,
  coordinateSpan,
  inspectGreedyPlacement,
  isAtLeastDistance,
  monotonicFeasibilityTable,
  sortedPositionsCopy,
} from './aggressiveCows'
import {
  buildAggressiveCowsSteps,
  buildFeasibilityExplorerSteps,
} from './aggressiveCowsSteps'

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(AggressiveCowsError)
}

function randomPositions(
  size: number,
  seed: number,
  min = -20,
  max = 40,
): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  const span = max - min + 1
  return Array.from({ length: size }, () => min + (next() % span))
}

describe('sorting and distance helpers', () => {
  it('sorts a copy and never mutates the original array', () => {
    const original = [9, -2, 4, 4, 1]
    const snapshot = [...original]
    const sorted = sortedPositionsCopy(original)
    expect(sorted).toEqual([-2, 1, 4, 4, 9])
    expect(original).toEqual(snapshot)
    sorted[0] = 99
    expect(original).toEqual(snapshot)
  })

  it('computes integer-safe distances across negative coordinates', () => {
    expect(coordinateDistance(-10, 6)).toBe(16)
    expect(isAtLeastDistance(-10, -5, 5)).toBe(true)
    expect(isAtLeastDistance(-10, -5, 6)).toBe(false)
    expect(coordinateSpan([-10, -5, 0, 6])).toBe(16)
  })

  it('uses the project upper midpoint', () => {
    expect(upperMidpoint(0, 8)).toBe(4)
    expect(upperMidpoint(2, 3)).toBe(3)
    expect(upperMidpoint(3, 3)).toBe(3)
  })
})

describe('greedy feasibility', () => {
  it('places objects at the earliest valid stalls', () => {
    const result = inspectGreedyPlacement(
      AGGRESSIVE_COWS_DEFAULT_POSITIONS,
      3,
      3,
    )
    expect(result.feasible).toBe(true)
    expect(result.placedPositions).toEqual([1, 4, 8])
    expect(canPlaceWithDistance(AGGRESSIVE_COWS_DEFAULT_POSITIONS, 3, 3)).toBe(
      true,
    )
    expect(canPlaceWithDistance(AGGRESSIVE_COWS_DEFAULT_POSITIONS, 3, 4)).toBe(
      false,
    )
  })

  it('treats an exact candidate distance as acceptable', () => {
    expect(canPlaceWithDistance([0, 3, 6], 3, 3)).toBe(true)
    expect(canPlaceWithDistance([0, 3, 6], 3, 4)).toBe(false)
  })

  it('accepts a candidate when more than k objects fit', () => {
    const result = inspectGreedyPlacement([1, 3, 5, 7, 9], 3, 2)
    expect(result.placedCount).toBeGreaterThanOrEqual(3)
    expect(result.feasible).toBe(true)
  })

  it('does not place two objects in the same stall', () => {
    const result = inspectGreedyPlacement([5, 5], 2, 1)
    expect(result.feasible).toBe(false)
    expect(result.placedCount).toBe(1)
    expect(canPlaceWithDistance([5, 5], 2, 0)).toBe(true)
  })

  it('sorts unsorted input before scanning', () => {
    expect(canPlaceWithDistance([9, 1, 8, 2, 4], 3, 3)).toBe(true)
  })
})

describe('aggressive cows search', () => {
  it('solves the lesson example', () => {
    expect(
      aggressiveCows(AGGRESSIVE_COWS_DEFAULT_POSITIONS, AGGRESSIVE_COWS_DEFAULT_K),
    ).toBe(3)
    expect(aggressiveCowsBruteForce([1, 2, 4, 8, 9], 3)).toBe(3)
  })

  it('solves the second example', () => {
    expect(aggressiveCows(AGGRESSIVE_COWS_SECOND_POSITIONS, 3)).toBe(7)
  })

  it('returns 0 when k = 1 because there is no pair', () => {
    expect(aggressiveCows([1, 2, 4], 1)).toBe(0)
    expect(aggressiveCows([5], 1)).toBe(0)
  })

  it('uses every stall when k equals the stall count', () => {
    expect(aggressiveCows([1, 2, 4, 8, 9], 5)).toBe(1)
    expect(aggressiveCows([1, 4, 9], 3)).toBe(3)
  })

  it('rejects empty positions, one stall with k > 1, and k larger than n', () => {
    expectInvalid(() => aggressiveCows([], 1))
    expectInvalid(() => aggressiveCows([7], 2))
    expectInvalid(() => aggressiveCows([1, 2, 4], 4))
    expectInvalid(() => aggressiveCows([1, 2, 4], 0))
  })

  it('supports duplicate and identical positions', () => {
    expect(aggressiveCows([1, 1, 4, 8], 3)).toBe(3)
    expect(aggressiveCows([4, 4, 4, 4], 2)).toBe(0)
    expect(aggressiveCows([4, 4, 4, 4], 4)).toBe(0)
  })

  it('supports negative coordinates', () => {
    expect(aggressiveCows([-10, -5, 0, 6], 3)).toBe(
      aggressiveCowsBruteForce([-10, -5, 0, 6], 3),
    )
  })

  it('handles already sorted and reverse-sorted positions', () => {
    expect(aggressiveCows([1, 2, 4, 8, 9], 3)).toBe(3)
    expect(aggressiveCows([9, 8, 4, 2, 1], 3)).toBe(3)
  })

  it('supports the maximum coordinate range', () => {
    const min = Number.MIN_SAFE_INTEGER
    const max = Number.MAX_SAFE_INTEGER
    expect(aggressiveCows([min, 0], 2)).toBe(max)
    expect(aggressiveCows([0, max], 2)).toBe(max)
  })

  it('rejects a span that cannot be represented as a safe integer', () => {
    expectInvalid(() =>
      aggressiveCows([Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER], 2),
    )
  })

  it('does not mutate the input array', () => {
    const positions = [9, 1, 8, 2, 4]
    const snapshot = [...positions]
    expect(aggressiveCows(positions, 3)).toBe(3)
    expect(positions).toEqual(snapshot)
  })

  it('converges with the maximum-feasible upper-midpoint loop', () => {
    const search = aggressiveCowsSearch([1, 2, 4, 8, 9], 3)
    expect(search.answer).toBe(3)
    expect(search.iterations).toBeGreaterThan(0)
    expect(search.decisions.every((decision) => decision.mid >= decision.low)).toBe(
      true,
    )
    const last = search.decisions[search.decisions.length - 1]
    expect(search.low).toBe(search.high)
    expect(last?.nextLow).toBe(3)
    expect(search.placedPositions).toEqual([1, 4, 8])
  })

  it('matches brute force on small random arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const size = 2 + (seed % 7)
      const positions = randomPositions(size, seed)
      const k = 2 + (seed % Math.max(1, size - 1))
      if (k > size) {
        continue
      }
      expect(aggressiveCows(positions, k)).toBe(
        aggressiveCowsBruteForce(positions, k),
      )
    }
  })
})

describe('monotonic feasibility', () => {
  it('switches from true to false once as the candidate grows', () => {
    const table = monotonicFeasibilityTable([1, 2, 4, 8, 9], 3)
    const labels = table.map((sample) => sample.feasible)
    const firstFalse = labels.indexOf(false)
    expect(labels[0]).toBe(true)
    expect(firstFalse).toBe(4)
    expect(labels.slice(0, firstFalse).every(Boolean)).toBe(true)
    expect(labels.slice(firstFalse).every((value) => value === false)).toBe(true)
  })
})

describe('visualization steps', () => {
  it('builds lesson steps from actual execution and ends on the answer', () => {
    const steps = buildAggressiveCowsSteps({
      positions: AGGRESSIVE_COWS_DEFAULT_POSITIONS,
      k: AGGRESSIVE_COWS_DEFAULT_K,
    })
    expect(steps.length).toBeGreaterThan(6)
    expect(steps[0]?.meta?.phase).toBe('sort')
    expect(steps.some((step) => step.meta?.phase === 'place')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'check')).toBe(true)
    const last = steps[steps.length - 1]
    expect(last?.meta?.phase).toBe('complete')
    expect(last?.meta?.answer).toBe(3)
  })

  it('emits a single invalid step for impossible k', () => {
    const steps = buildAggressiveCowsSteps({
      positions: [1, 2, 4],
      k: 5,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })

  it('builds explorer steps that explain accept and reject decisions', () => {
    const steps = buildFeasibilityExplorerSteps([1, 2, 4, 8, 9], 3, 3)
    expect(steps.some((step) => step.meta?.accepted === false)).toBe(true)
    expect(steps[steps.length - 1]?.meta?.feasible).toBe(true)
    expect(steps[steps.length - 1]?.meta?.placedCount).toBe(3)
  })
})
