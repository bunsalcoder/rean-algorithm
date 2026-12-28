/**
 * Binary Search on Answer.
 *
 * Ordinary binary search looks up a value or position in an ordered collection.
 * Binary search on answer searches a range of possible answers and uses a
 * feasibility function `can(mid)` to discard half of that range.
 *
 * Minimum-feasible pattern (false…false true…true):
 *   if can(mid): high = mid
 *   else:        low  = mid + 1
 *
 * Maximum-feasible pattern (true…true false…false):
 *   if can(mid): low  = mid
 *   else:        high = mid − 1
 *   The upper midpoint prevents an infinite loop when low and high are adjacent.
 *
 * Public solvers never mutate their input arrays. Integer answers use
 * overflow-safe midpoints: low + floor((high − low) / 2) or
 * low + ceil((high − low) / 2).
 */

export class BinarySearchOnAnswerError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BinarySearchOnAnswerError'
  }
}

export type FeasibilityFn = (candidate: number) => boolean

export type SearchPattern = 'minimum-feasible' | 'maximum-feasible'

export type MonotonicPattern =
  | 'false-to-true'
  | 'true-to-false'
  | 'non-monotonic'

export type BinarySearchOnAnswerDemo =
  | 'min-eating-speed'
  | 'shipping-capacity'
  | 'split-array'
  | 'generic-monotonic'

export type SearchDecision = {
  readonly iteration: number
  readonly low: number
  readonly high: number
  readonly mid: number
  readonly feasible: boolean
  readonly nextLow: number
  readonly nextHigh: number
  readonly eliminatedFrom: number | null
  readonly eliminatedTo: number | null
  readonly bestCandidate: number | null
}

export type FeasibilitySearchResult = {
  readonly found: boolean
  readonly answer: number | null
  readonly low: number
  readonly high: number
  readonly pattern: SearchPattern
  readonly decisions: readonly SearchDecision[]
  readonly iterations: number
}

export type EatingSpeedCheck = {
  readonly speed: number
  readonly hours: number
  readonly allowedHours: number
  readonly feasible: boolean
  readonly pileHours: readonly number[]
  readonly calculation: string
  readonly reason: string
}

export type ShippingCapacityCheck = {
  readonly capacity: number
  readonly days: number
  readonly allowedDays: number
  readonly feasible: boolean
  readonly dayLoads: readonly number[]
  readonly calculation: string
  readonly reason: string
}

export type SplitArrayCheck = {
  readonly maxSum: number
  readonly groups: number
  readonly allowedGroups: number
  readonly feasible: boolean
  readonly groupSums: readonly number[]
  readonly calculation: string
  readonly reason: string
}

export type GenericMonotonicCheck = {
  readonly candidate: number
  readonly feasible: boolean
  readonly pattern: MonotonicPattern
  readonly threshold: number
  readonly reason: string
}

export const EATING_DEFAULT_PILES = [3, 6, 7, 11] as const
export const EATING_DEFAULT_HOURS = 8
export const SHIPPING_DEFAULT_WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
export const SHIPPING_DEFAULT_DAYS = 5
export const SPLIT_DEFAULT_VALUES = [7, 2, 5, 10, 8] as const
export const SPLIT_DEFAULT_GROUPS = 2
export const GENERIC_DEFAULT_LOW = 1
export const GENERIC_DEFAULT_HIGH = 16
export const GENERIC_DEFAULT_THRESHOLD = 10

export const EATING_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson [3, 6, 7, 11] · 8 h',
    piles: EATING_DEFAULT_PILES,
    hours: EATING_DEFAULT_HOURS,
  },
  {
    id: 'one-hour-each',
    label: 'One pile per hour [30, 11, 23, 4, 20] · 5 h',
    piles: [30, 11, 23, 4, 20] as const,
    hours: 5,
  },
  {
    id: 'extra-hours',
    label: '[30, 11, 23, 4, 20] · 6 h',
    piles: [30, 11, 23, 4, 20] as const,
    hours: 6,
  },
  {
    id: 'single-pile',
    label: 'Single pile [12] · 4 h',
    piles: [12] as const,
    hours: 4,
  },
] as const

export const SHIPPING_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson 1…10 · 5 days',
    weights: SHIPPING_DEFAULT_WEIGHTS,
    days: SHIPPING_DEFAULT_DAYS,
  },
  {
    id: 'three-days',
    label: '1…10 · 3 days',
    weights: SHIPPING_DEFAULT_WEIGHTS,
    days: 3,
  },
  {
    id: 'one-day',
    label: '1…10 · 1 day',
    weights: SHIPPING_DEFAULT_WEIGHTS,
    days: 1,
  },
  {
    id: 'ten-days',
    label: '1…10 · 10 days',
    weights: SHIPPING_DEFAULT_WEIGHTS,
    days: 10,
  },
] as const

export const SPLIT_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson [7, 2, 5, 10, 8] · k = 2',
    values: SPLIT_DEFAULT_VALUES,
    groups: SPLIT_DEFAULT_GROUPS,
  },
  {
    id: 'three-groups',
    label: '[7, 2, 5, 10, 8] · k = 3',
    values: SPLIT_DEFAULT_VALUES,
    groups: 3,
  },
  {
    id: 'one-group',
    label: 'k = 1 uses the total sum',
    values: SPLIT_DEFAULT_VALUES,
    groups: 1,
  },
  {
    id: 'all-groups',
    label: 'k = n uses the maximum element',
    values: SPLIT_DEFAULT_VALUES,
    groups: SPLIT_DEFAULT_VALUES.length,
  },
] as const

export const GENERIC_PRESETS = [
  {
    id: 'days-machine',
    label: 'False → true · first day that works',
    low: 1,
    high: 16,
    threshold: 10,
    pattern: 'false-to-true' as const,
  },
  {
    id: 'budget',
    label: 'True → false · last feasible budget',
    low: 1,
    high: 16,
    threshold: 7,
    pattern: 'true-to-false' as const,
  },
  {
    id: 'non-monotonic',
    label: 'Non-monotonic · binary search is invalid',
    low: 1,
    high: 12,
    threshold: 8,
    pattern: 'non-monotonic' as const,
  },
] as const

const MAX_SEARCH_SPAN = 1_000_000_000

function clone(values: readonly number[]): number[] {
  return [...values]
}

function isSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value)
}

function assertSafeInteger(value: number, label: string): void {
  if (!isSafeInteger(value)) {
    throw new BinarySearchOnAnswerError(
      `${label} must be a safe integer.`,
    )
  }
}

export function lowerMidpoint(low: number, high: number): number {
  return low + Math.floor((high - low) / 2)
}

export function upperMidpoint(low: number, high: number): number {
  return low + Math.ceil((high - low) / 2)
}

export function ceilDiv(numerator: number, denominator: number): number {
  assertSafeInteger(numerator, 'Numerator')
  assertSafeInteger(denominator, 'Denominator')
  if (denominator <= 0) {
    throw new BinarySearchOnAnswerError('Denominator must be a positive integer.')
  }
  if (numerator < 0) {
    throw new BinarySearchOnAnswerError(
      'Integer ceiling division in this lesson expects a non-negative numerator.',
    )
  }
  const quotient = Math.trunc(numerator / denominator)
  return numerator % denominator === 0 ? quotient : quotient + 1
}

function safeAdd(left: number, right: number, label: string): number {
  const sum = left + right
  if (!Number.isSafeInteger(sum)) {
    throw new BinarySearchOnAnswerError(
      `Integer overflow while summing ${label}.`,
    )
  }
  return sum
}

function maxOf(values: readonly number[]): number {
  let current = values[0]!
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! > current) {
      current = values[i]!
    }
  }
  return current
}

export function sumValues(values: readonly number[]): number {
  let total = 0
  for (const value of values) {
    total = safeAdd(total, value, 'array values')
  }
  return total
}

function assertSearchRange(low: number, high: number): void {
  assertSafeInteger(low, 'Lower bound')
  assertSafeInteger(high, 'Upper bound')
  if (low > high) {
    throw new BinarySearchOnAnswerError(
      'Search range is empty: lower bound is greater than upper bound.',
    )
  }
  if (high - low > MAX_SEARCH_SPAN) {
    throw new BinarySearchOnAnswerError(
      'Search range is too large for this lesson implementation.',
    )
  }
}

function maxSearchIterations(low: number, high: number): number {
  const span = high - low + 1
  return Math.ceil(Math.log2(span + 1)) + 8
}

function recordElimination(
  previousLow: number,
  previousHigh: number,
  nextLow: number,
  nextHigh: number,
): { eliminatedFrom: number | null; eliminatedTo: number | null } {
  if (nextLow > previousLow) {
    return { eliminatedFrom: previousLow, eliminatedTo: nextLow - 1 }
  }
  if (nextHigh < previousHigh) {
    return { eliminatedFrom: nextHigh + 1, eliminatedTo: previousHigh }
  }
  return { eliminatedFrom: null, eliminatedTo: null }
}

function searchFeasible(
  low: number,
  high: number,
  can: FeasibilityFn,
  pattern: SearchPattern,
): FeasibilitySearchResult {
  assertSearchRange(low, high)

  let left = low
  let right = high
  const decisions: SearchDecision[] = []
  const iterationLimit = maxSearchIterations(low, high)
  let bestCandidate: number | null = null

  while (left < right) {
    if (decisions.length >= iterationLimit) {
      throw new BinarySearchOnAnswerError(
        'Search did not converge; a midpoint or bound update is looping.',
      )
    }

    const mid =
      pattern === 'minimum-feasible'
        ? lowerMidpoint(left, right)
        : upperMidpoint(left, right)
    const feasible = can(mid)
    const previousLow = left
    const previousHigh = right

    if (pattern === 'minimum-feasible') {
      if (feasible) {
        bestCandidate = mid
        right = mid
      } else {
        left = mid + 1
      }
    } else if (feasible) {
      bestCandidate = mid
      left = mid
    } else {
      right = mid - 1
    }

    const eliminated = recordElimination(
      previousLow,
      previousHigh,
      left,
      right,
    )
    decisions.push({
      iteration: decisions.length + 1,
      low: previousLow,
      high: previousHigh,
      mid,
      feasible,
      nextLow: left,
      nextHigh: right,
      eliminatedFrom: eliminated.eliminatedFrom,
      eliminatedTo: eliminated.eliminatedTo,
      bestCandidate,
    })
  }

  const found = can(left)
  if (found) {
    bestCandidate = left
  }

  return {
    found,
    answer: found ? left : null,
    low: left,
    high: right,
    pattern,
    decisions,
    iterations: decisions.length,
  }
}

/**
 * Find the smallest integer in [low, high] for which `can` is true.
 *
 * Loop invariant: every feasible candidate, if any exists, lies in [low, high].
 * `high = mid` keeps a feasible mid. `low = mid + 1` discards an infeasible mid.
 * If no candidate in the range is feasible, `found` is false and `answer` is null.
 */
export function findMinimumFeasibleSearch(
  low: number,
  high: number,
  can: FeasibilityFn,
): FeasibilitySearchResult {
  return searchFeasible(low, high, can, 'minimum-feasible')
}

/**
 * Find the largest integer in [low, high] for which `can` is true.
 *
 * Uses the upper midpoint so that `low = mid` still makes progress when
 * only two candidates remain.
 */
export function findMaximumFeasibleSearch(
  low: number,
  high: number,
  can: FeasibilityFn,
): FeasibilitySearchResult {
  return searchFeasible(low, high, can, 'maximum-feasible')
}

export function findMinimumFeasible(
  low: number,
  high: number,
  can: FeasibilityFn,
): number {
  const result = findMinimumFeasibleSearch(low, high, can)
  if (!result.found || result.answer === null) {
    throw new BinarySearchOnAnswerError(
      'No feasible candidate exists in the search range.',
    )
  }
  return result.answer
}

export function findMaximumFeasible(
  low: number,
  high: number,
  can: FeasibilityFn,
): number {
  const result = findMaximumFeasibleSearch(low, high, can)
  if (!result.found || result.answer === null) {
    throw new BinarySearchOnAnswerError(
      'No feasible candidate exists in the search range.',
    )
  }
  return result.answer
}

function assertPositiveIntegerArray(
  values: readonly number[],
  label: string,
): void {
  if (values.length === 0) {
    throw new BinarySearchOnAnswerError(`${label} must not be empty.`)
  }
  for (const value of values) {
    assertSafeInteger(value, `${label} value`)
    if (value <= 0) {
      throw new BinarySearchOnAnswerError(
        `${label} values must be positive integers.`,
      )
    }
  }
}

function assertNonNegativeIntegerArray(
  values: readonly number[],
  label: string,
): void {
  if (values.length === 0) {
    throw new BinarySearchOnAnswerError(`${label} must not be empty.`)
  }
  for (const value of values) {
    assertSafeInteger(value, `${label} value`)
    if (value < 0) {
      throw new BinarySearchOnAnswerError(
        `${label} requires non-negative integer values.`,
      )
    }
  }
}

export function hoursNeededAtSpeed(
  piles: readonly number[],
  speed: number,
): { hours: number; pileHours: number[] } {
  assertSafeInteger(speed, 'Eating speed')
  if (speed <= 0) {
    throw new BinarySearchOnAnswerError('Eating speed must be a positive integer.')
  }
  const pileHours: number[] = []
  let hours = 0
  for (const pile of piles) {
    const needed = ceilDiv(pile, speed)
    pileHours.push(needed)
    hours = safeAdd(hours, needed, 'eating hours')
  }
  return { hours, pileHours }
}

export function checkEatingSpeed(
  piles: readonly number[],
  hours: number,
  speed: number,
): EatingSpeedCheck {
  const snapshot = clone(piles)
  const { hours: needed, pileHours } = hoursNeededAtSpeed(snapshot, speed)
  const feasible = needed <= hours
  const parts = snapshot
    .map((pile, index) => `ceil(${pile}/${speed})=${pileHours[index]}`)
    .join(' + ')
  return {
    speed,
    hours: needed,
    allowedHours: hours,
    feasible,
    pileHours,
    calculation: `${parts} = ${needed}`,
    reason: feasible
      ? `Speed ${speed} finishes in ${needed} hour${needed === 1 ? '' : 's'}, which is within the ${hours}-hour limit.`
      : `Speed ${speed} needs ${needed} hours, which exceeds the ${hours}-hour limit.`,
  }
}

export function eatingSpeedBounds(piles: readonly number[]): {
  low: number
  high: number
} {
  assertPositiveIntegerArray(piles, 'Piles')
  return { low: 1, high: maxOf(piles) }
}

function assertEatingInput(piles: readonly number[], hours: number): void {
  assertPositiveIntegerArray(piles, 'Piles')
  assertSafeInteger(hours, 'Available hours')
  if (hours < piles.length) {
    throw new BinarySearchOnAnswerError(
      'Available hours must be at least the number of piles, because each pile needs at least one hour.',
    )
  }
}

export function minEatingSpeed(
  piles: readonly number[],
  hours: number,
): number {
  assertEatingInput(piles, hours)
  const snapshot = clone(piles)
  const { low, high } = eatingSpeedBounds(snapshot)
  return findMinimumFeasible(low, high, (speed) => {
    return hoursNeededAtSpeed(snapshot, speed).hours <= hours
  })
}

export function minEatingSpeedBruteForce(
  piles: readonly number[],
  hours: number,
): number {
  assertEatingInput(piles, hours)
  const snapshot = clone(piles)
  const { low, high } = eatingSpeedBounds(snapshot)
  for (let speed = low; speed <= high; speed += 1) {
    if (hoursNeededAtSpeed(snapshot, speed).hours <= hours) {
      return speed
    }
  }
  throw new BinarySearchOnAnswerError(
    'No feasible eating speed exists in the search range.',
  )
}

export function daysNeededForCapacity(
  weights: readonly number[],
  capacity: number,
): { days: number; dayLoads: number[] } {
  assertSafeInteger(capacity, 'Capacity')
  if (weights.length === 0) {
    throw new BinarySearchOnAnswerError('Weights must not be empty.')
  }
  if (capacity < maxOf(weights)) {
    return { days: Number.POSITIVE_INFINITY, dayLoads: [] }
  }

  const dayLoads: number[] = []
  let current = 0
  for (const weight of weights) {
    if (current + weight > capacity) {
      dayLoads.push(current)
      current = weight
    } else {
      current = safeAdd(current, weight, 'daily load')
    }
  }
  dayLoads.push(current)
  return { days: dayLoads.length, dayLoads }
}

export function shippingCapacityBounds(weights: readonly number[]): {
  low: number
  high: number
} {
  assertPositiveIntegerArray(weights, 'Weights')
  return { low: maxOf(weights), high: sumValues(weights) }
}

function assertShippingInput(weights: readonly number[], days: number): void {
  assertPositiveIntegerArray(weights, 'Weights')
  assertSafeInteger(days, 'Available days')
  if (days < 1) {
    throw new BinarySearchOnAnswerError('Available days must be at least 1.')
  }
}

export function checkShippingCapacity(
  weights: readonly number[],
  days: number,
  capacity: number,
): ShippingCapacityCheck {
  const snapshot = clone(weights)
  const { days: needed, dayLoads } = daysNeededForCapacity(snapshot, capacity)
  const feasible = Number.isFinite(needed) && needed <= days
  const loadText =
    dayLoads.length === 0
      ? 'capacity cannot carry the heaviest package'
      : dayLoads.map((load, index) => `day ${index + 1}: ${load}`).join(', ')
  return {
    capacity,
    days: Number.isFinite(needed) ? needed : snapshot.length + 1,
    allowedDays: days,
    feasible,
    dayLoads,
    calculation: loadText,
    reason: feasible
      ? `Capacity ${capacity} ships the packages in ${needed} day${needed === 1 ? '' : 's'}, within the ${days}-day limit.`
      : Number.isFinite(needed)
        ? `Capacity ${capacity} needs ${needed} days, which exceeds the ${days}-day limit.`
        : `Capacity ${capacity} is smaller than the heaviest package, so shipping is impossible.`,
  }
}

export function minShippingCapacity(
  weights: readonly number[],
  days: number,
): number {
  assertShippingInput(weights, days)
  const snapshot = clone(weights)
  const { low, high } = shippingCapacityBounds(snapshot)
  return findMinimumFeasible(low, high, (capacity) => {
    const needed = daysNeededForCapacity(snapshot, capacity).days
    return Number.isFinite(needed) && needed <= days
  })
}

export function minShippingCapacityBruteForce(
  weights: readonly number[],
  days: number,
): number {
  assertShippingInput(weights, days)
  const snapshot = clone(weights)
  const { low, high } = shippingCapacityBounds(snapshot)
  for (let capacity = low; capacity <= high; capacity += 1) {
    const needed = daysNeededForCapacity(snapshot, capacity).days
    if (Number.isFinite(needed) && needed <= days) {
      return capacity
    }
  }
  throw new BinarySearchOnAnswerError(
    'No feasible shipping capacity exists in the search range.',
  )
}

export function subarraysNeededForMaxSum(
  values: readonly number[],
  maxSum: number,
): { groups: number; groupSums: number[] } {
  assertSafeInteger(maxSum, 'Candidate largest sum')
  if (values.length === 0) {
    throw new BinarySearchOnAnswerError('Array must not be empty.')
  }
  if (maxSum < maxOf(values)) {
    return { groups: Number.POSITIVE_INFINITY, groupSums: [] }
  }

  const groupSums: number[] = []
  let current = 0
  for (const value of values) {
    if (current + value > maxSum) {
      groupSums.push(current)
      current = value
    } else {
      current = safeAdd(current, value, 'subarray sum')
    }
  }
  groupSums.push(current)
  return { groups: groupSums.length, groupSums }
}

export function splitArrayBounds(values: readonly number[]): {
  low: number
  high: number
} {
  assertNonNegativeIntegerArray(values, 'Array')
  return { low: maxOf(values), high: sumValues(values) }
}

function assertSplitInput(values: readonly number[], groups: number): void {
  assertNonNegativeIntegerArray(values, 'Array')
  assertSafeInteger(groups, 'k')
  if (groups < 1 || groups > values.length) {
    throw new BinarySearchOnAnswerError(
      'k must satisfy 1 ≤ k ≤ array length so every subarray can be non-empty.',
    )
  }
}

export function checkSplitArray(
  values: readonly number[],
  groups: number,
  maxSum: number,
): SplitArrayCheck {
  const snapshot = clone(values)
  const { groups: needed, groupSums } = subarraysNeededForMaxSum(
    snapshot,
    maxSum,
  )
  const feasible = Number.isFinite(needed) && needed <= groups
  const groupText =
    groupSums.length === 0
      ? 'candidate sum is smaller than the largest element'
      : groupSums.map((sum, index) => `part ${index + 1}: ${sum}`).join(', ')
  return {
    maxSum,
    groups: Number.isFinite(needed) ? needed : snapshot.length + 1,
    allowedGroups: groups,
    feasible,
    groupSums,
    calculation: groupText,
    reason: feasible
      ? `Largest sum ${maxSum} needs ${needed} contiguous part${needed === 1 ? '' : 's'}, which is at most k = ${groups}.`
      : Number.isFinite(needed)
        ? `Largest sum ${maxSum} needs ${needed} parts, which is more than k = ${groups}.`
        : `Largest sum ${maxSum} cannot hold the largest element.`,
  }
}

export function splitArrayLargestSum(
  values: readonly number[],
  groups: number,
): number {
  assertSplitInput(values, groups)
  const snapshot = clone(values)
  if (groups === 1) {
    return sumValues(snapshot)
  }
  if (groups === snapshot.length) {
    return maxOf(snapshot)
  }
  const { low, high } = splitArrayBounds(snapshot)
  return findMinimumFeasible(low, high, (maxSum) => {
    const needed = subarraysNeededForMaxSum(snapshot, maxSum).groups
    return Number.isFinite(needed) && needed <= groups
  })
}

export function splitArrayLargestSumBruteForce(
  values: readonly number[],
  groups: number,
): number {
  assertSplitInput(values, groups)
  const snapshot = clone(values)
  if (groups === 1) {
    return sumValues(snapshot)
  }
  if (groups === snapshot.length) {
    return maxOf(snapshot)
  }
  const { low, high } = splitArrayBounds(snapshot)
  for (let maxSum = low; maxSum <= high; maxSum += 1) {
    const needed = subarraysNeededForMaxSum(snapshot, maxSum).groups
    if (Number.isFinite(needed) && needed <= groups) {
      return maxSum
    }
  }
  throw new BinarySearchOnAnswerError(
    'No feasible largest-sum candidate exists in the search range.',
  )
}

export function evaluateMonotonicCandidate(
  pattern: MonotonicPattern,
  candidate: number,
  threshold: number,
): GenericMonotonicCheck {
  assertSafeInteger(candidate, 'Candidate')
  assertSafeInteger(threshold, 'Threshold')

  if (pattern === 'false-to-true') {
    const feasible = candidate >= threshold
    return {
      candidate,
      feasible,
      pattern,
      threshold,
      reason: feasible
        ? `${candidate} is at least ${threshold}, so the machine finishes in time. Every larger value is also feasible.`
        : `${candidate} is below ${threshold}, so the machine is too slow. Every smaller value is also infeasible.`,
    }
  }

  if (pattern === 'true-to-false') {
    const feasible = candidate <= threshold
    return {
      candidate,
      feasible,
      pattern,
      threshold,
      reason: feasible
        ? `${candidate} stays within the limit ${threshold}. Every smaller value is also feasible.`
        : `${candidate} exceeds the limit ${threshold}. Every larger value is also infeasible.`,
    }
  }

  // Non-monotonic demo: feasible only at the threshold, and again from threshold+3 onward.
  const island = candidate === threshold
  const later = candidate >= threshold + 3
  const feasible = island || later
  return {
    candidate,
    feasible,
    pattern,
    threshold,
    reason: feasible
      ? `${candidate} happens to be feasible, but nearby values are not monotonically ordered. Binary search cannot discard a half-range safely.`
      : `${candidate} is infeasible, yet a smaller value may still be feasible. The false/true labels are not a single switch.`,
  }
}

export function monotonicCan(
  pattern: MonotonicPattern,
  threshold: number,
): FeasibilityFn {
  return (candidate) =>
    evaluateMonotonicCandidate(pattern, candidate, threshold).feasible
}

export function searchGenericMonotonic(
  low: number,
  high: number,
  threshold: number,
  pattern: MonotonicPattern,
): FeasibilitySearchResult {
  const can = monotonicCan(pattern, threshold)
  if (pattern === 'true-to-false') {
    return findMaximumFeasibleSearch(low, high, can)
  }
  return findMinimumFeasibleSearch(low, high, can)
}

export function describeSearchPattern(pattern: SearchPattern): string {
  return pattern === 'minimum-feasible'
    ? 'Find the first feasible answer: false…false true…true'
    : 'Find the last feasible answer: true…true false…false'
}

export function tryMinEatingSpeed(
  piles: readonly number[],
  hours: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: minEatingSpeed(piles, hours) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid minimum-eating-speed input.',
    }
  }
}

export function tryMinShippingCapacity(
  weights: readonly number[],
  days: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: minShippingCapacity(weights, days) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid shipping-capacity input.',
    }
  }
}

export function trySplitArrayLargestSum(
  values: readonly number[],
  groups: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: splitArrayLargestSum(values, groups) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid split-array input.',
    }
  }
}

export function formatFeasibilityPattern(
  low: number,
  high: number,
  can: FeasibilityFn,
  limit = 24,
): string {
  assertSearchRange(low, high)
  const labels: string[] = []
  const span = high - low + 1
  const shown = Math.min(span, limit)
  for (let i = 0; i < shown; i += 1) {
    labels.push(can(low + i) ? 'true' : 'false')
  }
  if (span > limit) {
    labels.push('…')
  }
  return labels.join(' ')
}
