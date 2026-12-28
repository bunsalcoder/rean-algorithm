/**
 * Aggressive Cows / Maximum Minimum Distance.
 *
 * Place exactly k objects into distinct stalls so that the smallest
 * pairwise distance is as large as possible.
 *
 * The search space is the candidate minimum distance, not a stall index.
 * After sorting a copy of the positions, a greedy scan answers
 * "can k objects be placed with at least this distance?" That check is
 * monotonic: feasible distances are a true…true false…false prefix, so
 * the last feasible value is the answer.
 *
 * Public solvers never mutate the input array. Distances use BigInt
 * comparisons so large coordinates cannot overflow a subtraction.
 */

import { upperMidpoint } from './binarySearchOnAnswer'

export class AggressiveCowsError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AggressiveCowsError'
  }
}

export type PlacementDecision = {
  readonly index: number
  readonly position: number
  readonly previousPosition: number | null
  readonly distanceFromPrevious: number | null
  readonly accepted: boolean
  readonly reason: string
  readonly placedCount: number
  readonly placedPositions: readonly number[]
}

export type GreedyPlacementResult = {
  readonly feasible: boolean
  readonly k: number
  readonly distance: number
  readonly placedCount: number
  readonly placedPositions: readonly number[]
  readonly placedIndices: readonly number[]
  readonly originalPositions: readonly number[]
  readonly sortedPositions: readonly number[]
  readonly decisions: readonly PlacementDecision[]
  readonly reason: string
}

export type AggressiveCowsSearchDecision = {
  readonly iteration: number
  readonly low: number
  readonly high: number
  readonly mid: number
  readonly feasible: boolean
  readonly nextLow: number
  readonly nextHigh: number
  readonly bestCandidate: number | null
  readonly placement: GreedyPlacementResult
}

export type AggressiveCowsResult = {
  readonly answer: number
  readonly k: number
  readonly originalPositions: readonly number[]
  readonly sortedPositions: readonly number[]
  readonly low: number
  readonly high: number
  readonly placedPositions: readonly number[]
  readonly decisions: readonly AggressiveCowsSearchDecision[]
  readonly iterations: number
}

export type FeasibilitySample = {
  readonly distance: number
  readonly feasible: boolean
  readonly placedCount: number
  readonly placedPositions: readonly number[]
}

export const AGGRESSIVE_COWS_DEFAULT_POSITIONS = [1, 2, 4, 8, 9] as const
export const AGGRESSIVE_COWS_DEFAULT_K = 3
export const AGGRESSIVE_COWS_SECOND_POSITIONS = [1, 2, 8, 12, 17] as const

export const AGGRESSIVE_COWS_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson [1, 2, 4, 8, 9] · k = 3',
    positions: AGGRESSIVE_COWS_DEFAULT_POSITIONS,
    k: AGGRESSIVE_COWS_DEFAULT_K,
  },
  {
    id: 'second',
    label: '[1, 2, 8, 12, 17] · k = 3',
    positions: AGGRESSIVE_COWS_SECOND_POSITIONS,
    k: 3,
  },
  {
    id: 'duplicates',
    label: 'Duplicates [1, 1, 4, 8] · k = 3',
    positions: [1, 1, 4, 8] as const,
    k: 3,
  },
  {
    id: 'negatives',
    label: 'Negatives [-10, -5, 0, 6] · k = 3',
    positions: [-10, -5, 0, 6] as const,
    k: 3,
  },
  {
    id: 'reverse',
    label: 'Reverse [9, 8, 4, 2, 1] · k = 3',
    positions: [9, 8, 4, 2, 1] as const,
    k: 3,
  },
] as const

function clone(values: readonly number[]): number[] {
  return [...values]
}

function assertSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new AggressiveCowsError(`${label} must be a safe integer.`)
  }
}

function assertPositions(positions: readonly number[]): void {
  if (positions.length === 0) {
    throw new AggressiveCowsError('Stall positions must not be empty.')
  }
  for (const position of positions) {
    assertSafeInteger(position, 'Stall position')
  }
}

function assertK(k: number, stallCount: number): void {
  assertSafeInteger(k, 'k')
  if (k < 1) {
    throw new AggressiveCowsError('k must be at least 1.')
  }
  if (k > stallCount) {
    throw new AggressiveCowsError(
      `Cannot place ${k} objects in ${stallCount} stall${stallCount === 1 ? '' : 's'}.`,
    )
  }
}

function assertDistance(distance: number): void {
  assertSafeInteger(distance, 'Candidate distance')
  if (distance < 0) {
    throw new AggressiveCowsError(
      'Candidate minimum distance must be a non-negative integer.',
    )
  }
}

/** Integer-safe distance. Returns a safe integer or throws on overflow. */
export function coordinateDistance(left: number, right: number): number {
  assertSafeInteger(left, 'Left coordinate')
  assertSafeInteger(right, 'Right coordinate')
  const delta = BigInt(right) - BigInt(left)
  const absolute = delta < 0n ? -delta : delta
  if (absolute > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AggressiveCowsError(
      'Coordinate distance is outside the safe integer range.',
    )
  }
  return Number(absolute)
}

/**
 * True when `later - earlier >= minDistance`, using BigInt so large
 * opposite-sign coordinates cannot overflow.
 */
export function isAtLeastDistance(
  earlier: number,
  later: number,
  minDistance: number,
): boolean {
  assertSafeInteger(earlier, 'Earlier coordinate')
  assertSafeInteger(later, 'Later coordinate')
  assertSafeInteger(minDistance, 'Minimum distance')
  return BigInt(later) - BigInt(earlier) >= BigInt(minDistance)
}

export function sortedPositionsCopy(positions: readonly number[]): number[] {
  return clone(positions).sort((left, right) => left - right)
}

export function coordinateSpan(positions: readonly number[]): number {
  assertPositions(positions)
  let min = positions[0]!
  let max = positions[0]!
  for (let i = 1; i < positions.length; i += 1) {
    const value = positions[i]!
    if (value < min) {
      min = value
    }
    if (value > max) {
      max = value
    }
  }
  return coordinateDistance(min, max)
}

function formatPositions(values: readonly number[]): string {
  return `[${values.join(', ')}]`
}

function placeGreedyOnSorted(
  originalPositions: readonly number[],
  sortedPositions: readonly number[],
  k: number,
  distance: number,
): GreedyPlacementResult {
  const decisions: PlacementDecision[] = []
  const placedPositions: number[] = []
  const placedIndices: number[] = []

  if (sortedPositions.length === 0) {
    return {
      feasible: false,
      k,
      distance,
      placedCount: 0,
      placedPositions,
      placedIndices,
      originalPositions: clone(originalPositions),
      sortedPositions: clone(sortedPositions),
      decisions,
      reason: 'There are no stalls.',
    }
  }

  // Place the first object at the leftmost stall. That choice leaves the
  // largest remaining suffix for every later object.
  placedPositions.push(sortedPositions[0]!)
  placedIndices.push(0)
  decisions.push({
    index: 0,
    position: sortedPositions[0]!,
    previousPosition: null,
    distanceFromPrevious: null,
    accepted: true,
    reason: `Place object 1 at the first sorted stall ${sortedPositions[0]}.`,
    placedCount: 1,
    placedPositions: [...placedPositions],
  })

  for (let index = 1; index < sortedPositions.length; index += 1) {
    if (placedPositions.length >= k) {
      break
    }

    const position = sortedPositions[index]!
    const previousPosition = placedPositions[placedPositions.length - 1]!
    const gap = coordinateDistance(previousPosition, position)
    const accepted = isAtLeastDistance(previousPosition, position, distance)

    if (accepted) {
      placedPositions.push(position)
      placedIndices.push(index)
      decisions.push({
        index,
        position,
        previousPosition,
        distanceFromPrevious: gap,
        accepted: true,
        reason:
          gap === 0 && distance === 0
            ? `Stall ${position} is distance 0 from ${previousPosition}, which meets the candidate distance 0. Place object ${placedPositions.length}.`
            : `Distance from ${previousPosition} to ${position} is ${gap}, which is at least ${distance}. Place object ${placedPositions.length}.`,
        placedCount: placedPositions.length,
        placedPositions: [...placedPositions],
      })
    } else {
      decisions.push({
        index,
        position,
        previousPosition,
        distanceFromPrevious: gap,
        accepted: false,
        reason:
          gap === 0
            ? `Stall ${position} shares a coordinate with the previous placed object, so the distance is 0, which is less than ${distance}. Two objects cannot occupy the same stall.`
            : `Distance from ${previousPosition} to ${position} is ${gap}, which is less than ${distance}. Skip this stall.`,
        placedCount: placedPositions.length,
        placedPositions: [...placedPositions],
      })
    }
  }

  const placedCount = placedPositions.length
  const feasible = placedCount >= k
  const reason = feasible
    ? placedCount === k
      ? `Placed ${placedCount} objects at ${formatPositions(placedPositions)}. Candidate distance ${distance} is feasible.`
      : `Placed ${placedCount} objects, which is at least k = ${k}. Any k of those stalls are enough, so candidate distance ${distance} is feasible.`
    : `Only ${placedCount} object${placedCount === 1 ? '' : 's'} fit with minimum distance ${distance}, which is fewer than k = ${k}.`

  return {
    feasible,
    k,
    distance,
    placedCount,
    placedPositions,
    placedIndices,
    originalPositions: clone(originalPositions),
    sortedPositions: clone(sortedPositions),
    decisions,
    reason,
  }
}

/**
 * Greedy feasibility check. Sorts a copy of the input, then places each
 * next object at the earliest stall that stays at least `distance` away
 * from the previous placement.
 *
 * Feasible means at least k objects can be placed. Extra placements may
 * be ignored.
 */
export function canPlaceWithDistance(
  positions: readonly number[],
  k: number,
  distance: number,
): boolean {
  return inspectGreedyPlacement(positions, k, distance).feasible
}

export function inspectGreedyPlacement(
  positions: readonly number[],
  k: number,
  distance: number,
): GreedyPlacementResult {
  assertPositions(positions)
  assertK(k, positions.length)
  assertDistance(distance)
  const original = clone(positions)
  const sorted = sortedPositionsCopy(original)
  return placeGreedyOnSorted(original, sorted, k, distance)
}

function maxSearchIterations(low: number, high: number): number {
  const span = high - low + 1
  return Math.ceil(Math.log2(span + 1)) + 8
}

function searchMaximumDistance(
  sorted: readonly number[],
  original: readonly number[],
  k: number,
): AggressiveCowsResult {
  const lowStart = 0
  const highStart = coordinateSpan(sorted)
  let low = lowStart
  let high = highStart
  const decisions: AggressiveCowsSearchDecision[] = []
  const iterationLimit = maxSearchIterations(lowStart, highStart)
  let bestCandidate: number | null = 0

  while (low < high) {
    if (decisions.length >= iterationLimit) {
      throw new AggressiveCowsError(
        'Search did not converge; a midpoint or bound update is looping.',
      )
    }

    const mid = upperMidpoint(low, high)
    const placement = placeGreedyOnSorted(original, sorted, k, mid)
    const previousLow = low
    const previousHigh = high

    if (placement.feasible) {
      bestCandidate = mid
      low = mid
    } else {
      high = mid - 1
    }

    decisions.push({
      iteration: decisions.length + 1,
      low: previousLow,
      high: previousHigh,
      mid,
      feasible: placement.feasible,
      nextLow: low,
      nextHigh: high,
      bestCandidate,
      placement,
    })
  }

  const finalPlacement = placeGreedyOnSorted(original, sorted, k, low)
  if (!finalPlacement.feasible) {
    throw new AggressiveCowsError(
      'No feasible minimum distance exists for this input.',
    )
  }

  return {
    answer: low,
    k,
    originalPositions: clone(original),
    sortedPositions: clone(sorted),
    low,
    high,
    placedPositions: [...finalPlacement.placedPositions.slice(0, k)],
    decisions,
    iterations: decisions.length,
  }
}

/**
 * Maximize the minimum distance between k objects placed in distinct stalls.
 *
 * Special cases:
 * - k = 1: there is no pair, so the minimum pairwise distance is defined as 0.
 * - Duplicate coordinates remain in the sorted copy. Two objects cannot
 *   share a stall; two stalls at the same coordinate have distance 0.
 */
export function aggressiveCows(
  positions: readonly number[],
  k: number,
): number {
  return aggressiveCowsSearch(positions, k).answer
}

export function aggressiveCowsSearch(
  positions: readonly number[],
  k: number,
): AggressiveCowsResult {
  assertPositions(positions)
  assertK(k, positions.length)
  const original = clone(positions)
  const sorted = sortedPositionsCopy(original)

  if (k === 1) {
    return {
      answer: 0,
      k,
      originalPositions: original,
      sortedPositions: sorted,
      low: 0,
      high: 0,
      placedPositions: [sorted[0]!],
      decisions: [],
      iterations: 0,
    }
  }

  return searchMaximumDistance(sorted, original, k)
}

function combinations(indices: readonly number[], choose: number): number[][] {
  const results: number[][] = []

  function walk(start: number, chosen: number[]) {
    if (chosen.length === choose) {
      results.push([...chosen])
      return
    }
    for (let i = start; i < indices.length; i += 1) {
      chosen.push(indices[i]!)
      walk(i + 1, chosen)
      chosen.pop()
    }
  }

  walk(0, [])
  return results
}

function minAdjacentGap(sortedSelection: readonly number[]): number {
  if (sortedSelection.length <= 1) {
    return 0
  }
  let best = coordinateDistance(sortedSelection[0]!, sortedSelection[1]!)
  for (let i = 2; i < sortedSelection.length; i += 1) {
    const gap = coordinateDistance(sortedSelection[i - 1]!, sortedSelection[i]!)
    if (gap < best) {
      best = gap
    }
  }
  return best
}

/**
 * Enumerate every combination of k stalls. Practical only for small n.
 */
export function aggressiveCowsBruteForce(
  positions: readonly number[],
  k: number,
): number {
  assertPositions(positions)
  assertK(k, positions.length)
  if (k === 1) {
    return 0
  }
  if (positions.length > 16) {
    throw new AggressiveCowsError(
      'Brute-force placement is limited to at most 16 stalls.',
    )
  }

  const original = clone(positions)
  const indices = original.map((_, index) => index)
  let best = -1

  for (const chosen of combinations(indices, k)) {
    const selected = chosen.map((index) => original[index]!).sort((a, b) => a - b)
    const minGap = minAdjacentGap(selected)
    if (minGap > best) {
      best = minGap
    }
  }

  if (best < 0) {
    throw new AggressiveCowsError('No placement combination exists.')
  }
  return best
}

export function monotonicFeasibilityTable(
  positions: readonly number[],
  k: number,
  distances?: readonly number[],
): FeasibilitySample[] {
  assertPositions(positions)
  assertK(k, positions.length)
  const span = coordinateSpan(positions)
  const samples =
    distances && distances.length > 0
      ? [...distances]
      : defaultMonotonicDistances(span, aggressiveCows(positions, k))

  return samples.map((distance) => {
    const placement = inspectGreedyPlacement(positions, k, distance)
    return {
      distance,
      feasible: placement.feasible,
      placedCount: placement.placedCount,
      placedPositions: placement.placedPositions,
    }
  })
}

function defaultMonotonicDistances(span: number, answer: number): number[] {
  if (span <= 24) {
    return Array.from({ length: span + 1 }, (_, index) => index)
  }
  const values = new Set<number>([0, 1, answer, answer + 1, span])
  if (answer > 1) {
    values.add(answer - 1)
  }
  if (answer + 2 <= span) {
    values.add(answer + 2)
  }
  const mid = Math.floor(span / 2)
  values.add(mid)
  return [...values]
    .filter((value) => value >= 0 && value <= span)
    .sort((left, right) => left - right)
}

export function tryAggressiveCows(
  positions: readonly number[],
  k: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: aggressiveCows(positions, k) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid aggressive-cows input.',
    }
  }
}

export function tryInspectGreedyPlacement(
  positions: readonly number[],
  k: number,
  distance: number,
): { ok: true; result: GreedyPlacementResult } | { ok: false; error: string } {
  try {
    return { ok: true, result: inspectGreedyPlacement(positions, k, distance) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid greedy-placement input.',
    }
  }
}
