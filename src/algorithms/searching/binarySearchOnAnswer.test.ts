import { describe, expect, it } from 'vitest'
import {
  BinarySearchOnAnswerError,
  EATING_DEFAULT_HOURS,
  EATING_DEFAULT_PILES,
  SHIPPING_DEFAULT_DAYS,
  SHIPPING_DEFAULT_WEIGHTS,
  SPLIT_DEFAULT_GROUPS,
  SPLIT_DEFAULT_VALUES,
  ceilDiv,
  checkEatingSpeed,
  daysNeededForCapacity,
  eatingSpeedBounds,
  findMaximumFeasible,
  findMaximumFeasibleSearch,
  findMinimumFeasible,
  findMinimumFeasibleSearch,
  hoursNeededAtSpeed,
  lowerMidpoint,
  minEatingSpeed,
  minEatingSpeedBruteForce,
  minShippingCapacity,
  minShippingCapacityBruteForce,
  monotonicCan,
  shippingCapacityBounds,
  splitArrayBounds,
  splitArrayLargestSum,
  splitArrayLargestSumBruteForce,
  subarraysNeededForMaxSum,
  upperMidpoint,
} from './binarySearchOnAnswer'
import {
  buildBinarySearchOnAnswerSteps,
  buildMonotonicExplorerSteps,
  runMonotonicExplorer,
} from './binarySearchOnAnswerSteps'

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(BinarySearchOnAnswerError)
}

function randomPositiveArray(size: number, seed: number, max = 20): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => (next() % max) + 1)
}

function randomNonNegativeArray(size: number, seed: number, max = 20): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => next() % (max + 1))
}

describe('midpoint calculations', () => {
  it('computes overflow-safe lower and upper midpoints', () => {
    expect(lowerMidpoint(1, 11)).toBe(6)
    expect(upperMidpoint(1, 11)).toBe(6)
    expect(lowerMidpoint(4, 5)).toBe(4)
    expect(upperMidpoint(4, 5)).toBe(5)
    expect(lowerMidpoint(8, 8)).toBe(8)
    expect(upperMidpoint(8, 8)).toBe(8)
    expect(lowerMidpoint(1_000_000_000, 1_000_000_006)).toBe(1_000_000_003)
  })
})

describe('minimum and maximum feasible patterns', () => {
  it('finds the first true in a false-to-true pattern', () => {
    const can = (value: number) => value >= 10
    expect(findMinimumFeasible(1, 16, can)).toBe(10)
  })

  it('finds the last true in a true-to-false pattern', () => {
    const can = (value: number) => value <= 7
    expect(findMaximumFeasible(1, 16, can)).toBe(7)
  })

  it('handles a single-value search space', () => {
    expect(findMinimumFeasible(4, 4, (value) => value === 4)).toBe(4)
    expect(findMaximumFeasible(4, 4, (value) => value === 4)).toBe(4)
  })

  it('handles lower bound equal to upper bound when the value is infeasible', () => {
    expectInvalid(() => findMinimumFeasible(4, 4, () => false))
    expectInvalid(() => findMaximumFeasible(4, 4, () => false))
    expect(findMinimumFeasibleSearch(4, 4, () => false).found).toBe(false)
  })

  it('returns the lower bound when every candidate is feasible for a minimum search', () => {
    expect(findMinimumFeasible(3, 9, () => true)).toBe(3)
  })

  it('returns the upper bound when every candidate is feasible for a maximum search', () => {
    expect(findMaximumFeasible(3, 9, () => true)).toBe(9)
  })

  it('reports no feasible candidate', () => {
    expectInvalid(() => findMinimumFeasible(1, 8, () => false))
    expectInvalid(() => findMaximumFeasible(1, 8, () => false))
    expect(findMaximumFeasibleSearch(1, 8, () => false).answer).toBeNull()
  })

  it('rejects an empty search range', () => {
    expectInvalid(() => findMinimumFeasible(5, 4, () => true))
    expectInvalid(() => findMaximumFeasible(5, 4, () => true))
  })

  it('does not loop forever on adjacent bounds', () => {
    expect(findMinimumFeasible(4, 5, (value) => value >= 5)).toBe(5)
    expect(findMaximumFeasible(4, 5, (value) => value <= 4)).toBe(4)
    expect(findMaximumFeasible(4, 5, () => true)).toBe(5)
  })
})

describe('minimum eating speed', () => {
  it('solves the lesson example', () => {
    expect(minEatingSpeed(EATING_DEFAULT_PILES, EATING_DEFAULT_HOURS)).toBe(4)
    expect(
      minEatingSpeedBruteForce(EATING_DEFAULT_PILES, EATING_DEFAULT_HOURS),
    ).toBe(4)
  })

  it('uses integer-safe ceiling division', () => {
    expect(ceilDiv(7, 4)).toBe(2)
    expect(ceilDiv(8, 4)).toBe(2)
    expect(hoursNeededAtSpeed([3, 6, 7, 11], 4).hours).toBe(8)
    expect(checkEatingSpeed([3, 6, 7, 11], 8, 4).feasible).toBe(true)
    expect(checkEatingSpeed([3, 6, 7, 11], 8, 3).feasible).toBe(false)
  })

  it('derives bounds from the piles rather than an arbitrary limit', () => {
    expect(eatingSpeedBounds([3, 6, 7, 11])).toEqual({ low: 1, high: 11 })
  })

  it('handles a single pile', () => {
    expect(minEatingSpeed([12], 4)).toBe(3)
  })

  it('rejects impossible hour counts', () => {
    expectInvalid(() => minEatingSpeed([3, 6, 7, 11], 3))
  })

  it('rejects empty, zero, and negative piles', () => {
    expectInvalid(() => minEatingSpeed([], 8))
    expectInvalid(() => minEatingSpeed([3, 0, 7], 8))
    expectInvalid(() => minEatingSpeed([3, -6, 7], 8))
  })

  it('does not mutate the input piles', () => {
    const piles = [3, 6, 7, 11]
    const snapshot = [...piles]
    Object.freeze(piles)
    expect(minEatingSpeed(piles, 8)).toBe(4)
    expect(piles).toEqual(snapshot)
  })

  it('agrees with brute force on small random cases', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const piles = randomPositiveArray(4, seed)
      const hours = piles.length + (seed % 6)
      expect(minEatingSpeed(piles, hours)).toBe(
        minEatingSpeedBruteForce(piles, hours),
      )
    }
  })

  it('handles large safe integer piles', () => {
    expect(minEatingSpeed([1_000_000_000, 1], 3)).toBe(500_000_000)
  })
})

describe('shipping capacity', () => {
  it('solves the lesson example', () => {
    expect(
      minShippingCapacity(SHIPPING_DEFAULT_WEIGHTS, SHIPPING_DEFAULT_DAYS),
    ).toBe(15)
    expect(
      minShippingCapacityBruteForce(
        SHIPPING_DEFAULT_WEIGHTS,
        SHIPPING_DEFAULT_DAYS,
      ),
    ).toBe(15)
  })

  it('uses the heaviest package and the total sum as bounds', () => {
    expect(shippingCapacityBounds(SHIPPING_DEFAULT_WEIGHTS)).toEqual({
      low: 10,
      high: 55,
    })
  })

  it('simulates shipping in original order', () => {
    expect(daysNeededForCapacity(SHIPPING_DEFAULT_WEIGHTS, 15).days).toBe(5)
    expect(daysNeededForCapacity(SHIPPING_DEFAULT_WEIGHTS, 14).days).toBeGreaterThan(
      5,
    )
  })

  it('handles one day and one package per day', () => {
    expect(minShippingCapacity(SHIPPING_DEFAULT_WEIGHTS, 1)).toBe(55)
    expect(minShippingCapacity(SHIPPING_DEFAULT_WEIGHTS, 10)).toBe(10)
  })

  it('rejects empty, zero, negative, and impossible day counts', () => {
    expectInvalid(() => minShippingCapacity([], 5))
    expectInvalid(() => minShippingCapacity([1, 0, 3], 2))
    expectInvalid(() => minShippingCapacity([1, -2, 3], 2))
    expectInvalid(() => minShippingCapacity([1, 2, 3], 0))
  })

  it('does not mutate the input weights', () => {
    const weights = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const snapshot = [...weights]
    Object.freeze(weights)
    expect(minShippingCapacity(weights, 5)).toBe(15)
    expect(weights).toEqual(snapshot)
  })

  it('agrees with brute force on small random cases', () => {
    for (let seed = 1; seed <= 16; seed += 1) {
      const weights = randomPositiveArray(5, seed + 11, 9)
      const days = 1 + (seed % weights.length)
      expect(minShippingCapacity(weights, days)).toBe(
        minShippingCapacityBruteForce(weights, days),
      )
    }
  })
})

describe('split array largest sum', () => {
  it('solves the lesson example', () => {
    expect(splitArrayLargestSum(SPLIT_DEFAULT_VALUES, SPLIT_DEFAULT_GROUPS)).toBe(
      18,
    )
    expect(
      splitArrayLargestSumBruteForce(SPLIT_DEFAULT_VALUES, SPLIT_DEFAULT_GROUPS),
    ).toBe(18)
  })

  it('uses the maximum element and the total sum as bounds', () => {
    expect(splitArrayBounds(SPLIT_DEFAULT_VALUES)).toEqual({
      low: 10,
      high: 32,
    })
  })

  it('handles k = 1 and k = n', () => {
    expect(splitArrayLargestSum(SPLIT_DEFAULT_VALUES, 1)).toBe(32)
    expect(splitArrayLargestSum(SPLIT_DEFAULT_VALUES, 5)).toBe(10)
  })

  it('greedily counts required contiguous parts', () => {
    expect(subarraysNeededForMaxSum(SPLIT_DEFAULT_VALUES, 18).groups).toBe(2)
    expect(
      subarraysNeededForMaxSum(SPLIT_DEFAULT_VALUES, 17).groups,
    ).toBeGreaterThan(2)
  })

  it('rejects invalid k and negative values', () => {
    expectInvalid(() => splitArrayLargestSum(SPLIT_DEFAULT_VALUES, 0))
    expectInvalid(() => splitArrayLargestSum(SPLIT_DEFAULT_VALUES, 6))
    expectInvalid(() => splitArrayLargestSum([7, -2, 5], 2))
    expectInvalid(() => splitArrayLargestSum([], 1))
  })

  it('allows zeros because split-array values are non-negative', () => {
    expect(splitArrayLargestSum([0, 0, 0], 2)).toBe(0)
  })

  it('does not mutate the input array', () => {
    const values = [7, 2, 5, 10, 8]
    const snapshot = [...values]
    Object.freeze(values)
    expect(splitArrayLargestSum(values, 2)).toBe(18)
    expect(values).toEqual(snapshot)
  })

  it('agrees with brute force on small random cases', () => {
    for (let seed = 1; seed <= 16; seed += 1) {
      const values = randomNonNegativeArray(5, seed + 21, 12)
      const groups = 1 + (seed % values.length)
      expect(splitArrayLargestSum(values, groups)).toBe(
        splitArrayLargestSumBruteForce(values, groups),
      )
    }
  })
})

describe('monotonic explorer and visualization steps', () => {
  it('marks false-to-true and true-to-false as valid binary-search patterns', () => {
    expect(
      runMonotonicExplorer({
        low: 1,
        high: 16,
        threshold: 10,
        pattern: 'false-to-true',
      }).valid,
    ).toBe(true)
    expect(
      runMonotonicExplorer({
        low: 1,
        high: 16,
        threshold: 7,
        pattern: 'true-to-false',
      }).valid,
    ).toBe(true)
  })

  it('does not present a non-monotonic function as a valid binary-search target', () => {
    const result = runMonotonicExplorer({
      low: 1,
      high: 12,
      threshold: 8,
      pattern: 'non-monotonic',
    })
    expect(result.valid).toBe(false)
    expect(result.note).toMatch(/not valid/i)
  })

  it('builds eating-speed steps that end on the lesson answer', () => {
    const steps = buildBinarySearchOnAnswerSteps({
      demo: 'min-eating-speed',
      piles: EATING_DEFAULT_PILES,
      hours: EATING_DEFAULT_HOURS,
    })
    expect(steps.length).toBeGreaterThan(3)
    const last = steps[steps.length - 1]
    expect(last?.meta?.phase).toBe('complete')
    expect(last?.meta?.answer).toBe(4)
    expect(steps.some((step) => step.meta?.phase === 'check')).toBe(true)
  })

  it('builds shipping and split steps from actual execution', () => {
    const shipping = buildBinarySearchOnAnswerSteps({
      demo: 'shipping-capacity',
      weights: SHIPPING_DEFAULT_WEIGHTS,
      days: SHIPPING_DEFAULT_DAYS,
    })
    const split = buildBinarySearchOnAnswerSteps({
      demo: 'split-array',
      values: SPLIT_DEFAULT_VALUES,
      groups: SPLIT_DEFAULT_GROUPS,
    })
    expect(shipping[shipping.length - 1]?.meta?.answer).toBe(15)
    expect(split[split.length - 1]?.meta?.answer).toBe(18)
  })

  it('emits a single invalid step for impossible constraints', () => {
    const steps = buildBinarySearchOnAnswerSteps({
      demo: 'min-eating-speed',
      piles: [3, 6, 7, 11],
      hours: 2,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })

  it('keeps explorer steps aligned with the selected pattern', () => {
    const steps = buildMonotonicExplorerSteps({
      low: 1,
      high: 16,
      threshold: 10,
      pattern: 'false-to-true',
    })
    expect(steps[steps.length - 1]?.meta?.answer).toBe(10)
    expect(monotonicCan('false-to-true', 10)(9)).toBe(false)
    expect(monotonicCan('false-to-true', 10)(10)).toBe(true)
  })
})
