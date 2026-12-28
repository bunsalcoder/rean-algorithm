/**
 * Step generators for Aggressive Cows visualizations.
 *
 * Steps are produced from actual algorithm execution. Each frame stores
 * immutable snapshots so playback scrubbing is safe. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  AGGRESSIVE_COWS_DEFAULT_K,
  AGGRESSIVE_COWS_DEFAULT_POSITIONS,
  AggressiveCowsError,
  aggressiveCowsSearch,
  inspectGreedyPlacement,
  monotonicFeasibilityTable,
  sortedPositionsCopy,
  type AggressiveCowsSearchDecision,
  type GreedyPlacementResult,
  type PlacementDecision,
} from './aggressiveCows'

export type AggressiveCowsPhase =
  | 'sort'
  | 'initialize'
  | 'choose-mid'
  | 'place'
  | 'check'
  | 'discard'
  | 'complete'
  | 'invalid'

export type AggressiveCowsStepOptions = {
  positions: readonly number[]
  k: number
}

function serializeNumberList(values: readonly number[]): string {
  return JSON.stringify(values)
}

export function parseNumberList(raw: string | null | undefined): number[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter((value): value is number => typeof value === 'number')
  } catch {
    return []
  }
}

function clone(values: readonly number[]): number[] {
  return [...values]
}

function indicesCsv(values: readonly number[]): string {
  return values.join(',')
}

function invalidSteps(
  message: string,
  values: readonly number[] = [],
): VisualizationStep[] {
  return [
    {
      id: 'cows-invalid',
      title: 'Invalid input',
      explanation: message,
      detail: 'Fix the stall positions or k, then run the visualization again.',
      array: [...values],
      meta: {
        phase: 'invalid',
        error: message,
      },
    },
  ]
}

function baseMeta(
  options: AggressiveCowsStepOptions,
  original: readonly number[],
  sorted: readonly number[],
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return {
    original: serializeNumberList(original),
    sorted: serializeNumberList(sorted),
    k: options.k,
    ...extra,
  }
}

function placementMeta(
  placement: GreedyPlacementResult | null,
  decision: PlacementDecision | null,
): Record<string, string | number | boolean | null> {
  if (!placement) {
    return {
      candidate: null,
      previousPosition: null,
      currentPosition: null,
      gap: null,
      accepted: null,
      placedCount: 0,
      placedPositions: serializeNumberList([]),
      placedIndices: '',
      currentIndex: null,
      feasible: null,
      reason: null,
    }
  }

  return {
    candidate: placement.distance,
    previousPosition: decision?.previousPosition ?? null,
    currentPosition: decision?.position ?? null,
    gap: decision?.distanceFromPrevious ?? null,
    accepted: decision?.accepted ?? null,
    placedCount: decision?.placedCount ?? placement.placedCount,
    placedPositions: serializeNumberList(
      decision?.placedPositions ?? placement.placedPositions,
    ),
    placedIndices: indicesCsv(
      decision
        ? placement.placedIndices.filter((index) => index <= decision.index)
        : placement.placedIndices,
    ),
    currentIndex: decision?.index ?? null,
    feasible: placement.feasible,
    reason: decision?.reason ?? placement.reason,
  }
}

function searchMeta(
  decision: AggressiveCowsSearchDecision | null,
  bestCandidate: number | null,
  answer: number | null,
): Record<string, string | number | boolean | null> {
  if (!decision) {
    return {
      low: null,
      high: null,
      mid: null,
      nextLow: null,
      nextHigh: null,
      bestCandidate,
      answer,
    }
  }
  return {
    low: decision.low,
    high: decision.high,
    mid: decision.mid,
    nextLow: decision.nextLow,
    nextHigh: decision.nextHigh,
    bestCandidate,
    answer,
  }
}

export function buildAggressiveCowsSteps(
  options: AggressiveCowsStepOptions = {
    positions: AGGRESSIVE_COWS_DEFAULT_POSITIONS,
    k: AGGRESSIVE_COWS_DEFAULT_K,
  },
): VisualizationStep[] {
  try {
    const original = clone(options.positions)
    const result = aggressiveCowsSearch(original, options.k)
    const sorted = clone(result.sortedPositions)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'cows-sort',
      title: 'Sort a copy of the stall positions',
      explanation: `Original ${JSON.stringify(original)} becomes sorted ${JSON.stringify(sorted)}. The original array is not mutated.`,
      detail:
        'Greedy placement walks stalls from left to right, so the coordinates must be ordered first. Duplicate values stay in the copy.',
      array: sorted,
      highlighted: sorted.map((_, index) => index),
      meta: baseMeta(options, original, sorted, {
        phase: 'sort',
        ...placementMeta(null, null),
        ...searchMeta(null, null, null),
        low: 0,
        high: result.high === 0 && result.answer === 0 ? 0 : null,
      }),
    })

    if (options.k === 1) {
      steps.push({
        id: 'cows-k-one',
        title: 'One object needs no pair distance',
        explanation:
          'With k = 1 there is no second object, so the minimum pairwise distance is defined as 0.',
        detail: `Place the single object at stall ${sorted[0]}.`,
        array: sorted,
        found: [0],
        meta: baseMeta(options, original, sorted, {
          phase: 'complete',
          ...placementMeta(
            inspectGreedyPlacement(original, 1, 0),
            null,
          ),
          ...searchMeta(null, 0, 0),
          low: 0,
          high: 0,
        }),
      })
      return steps
    }

    const initialHigh = result.decisions[0]?.high ?? result.answer
    steps.push({
      id: 'cows-init',
      title: 'Search the maximum feasible minimum distance',
      explanation: `Lower bound = 0. Upper bound = max − min = ${initialHigh}. The search keeps the last feasible distance.`,
      detail:
        'If a candidate distance is feasible, every smaller distance is also feasible. If it is infeasible, every larger distance is also infeasible.',
      array: sorted,
      meta: baseMeta(options, original, sorted, {
        phase: 'initialize',
        ...placementMeta(null, null),
        low: 0,
        high: initialHigh,
        mid: null,
        nextLow: 0,
        nextHigh: initialHigh,
        bestCandidate: 0,
        answer: null,
      }),
    })

    for (const decision of result.decisions) {
      steps.push({
        id: `cows-mid-${decision.iteration}`,
        title: `Choose upper midpoint ${decision.mid}`,
        explanation: `low = ${decision.low}, high = ${decision.high}. Upper midpoint = ${decision.low} + ceil((${decision.high} − ${decision.low}) / 2) = ${decision.mid}.`,
        detail:
          'The next greedy scan tests whether k objects can stay at least this far apart.',
        array: sorted,
        meta: baseMeta(options, original, sorted, {
          phase: 'choose-mid',
          ...placementMeta(null, null),
          candidate: decision.mid,
          low: decision.low,
          high: decision.high,
          mid: decision.mid,
          nextLow: decision.low,
          nextHigh: decision.high,
          bestCandidate: decision.bestCandidate,
          answer: null,
        }),
      })

      for (const place of decision.placement.decisions) {
        const acceptedIndices = decision.placement.decisions
          .filter((item) => item.accepted && item.index <= place.index)
          .map((item) => item.index)
        const previousIndex =
          place.previousPosition === null
            ? null
            : decision.placement.decisions.find(
                (item) =>
                  item.accepted && item.position === place.previousPosition,
              )?.index ?? null

        steps.push({
          id: `cows-place-${decision.iteration}-${place.index}`,
          title: place.accepted
            ? `Place an object at stall ${place.position}`
            : `Skip stall ${place.position}`,
          explanation: place.reason,
          detail: `Candidate distance ${decision.mid}. Objects placed so far: ${JSON.stringify(place.placedPositions)}.`,
          array: sorted,
          active: [place.index],
          found: acceptedIndices,
          highlighted: acceptedIndices,
          compared:
            previousIndex === null
              ? undefined
              : [previousIndex, place.index],
          meta: baseMeta(options, original, sorted, {
            phase: 'place',
            ...placementMeta(decision.placement, place),
            feasible: null,
            low: decision.low,
            high: decision.high,
            mid: decision.mid,
            nextLow: decision.low,
            nextHigh: decision.high,
            bestCandidate: decision.bestCandidate,
            answer: null,
          }),
        })
      }

      steps.push({
        id: `cows-check-${decision.iteration}`,
        title: decision.feasible
          ? `Distance ${decision.mid} is feasible`
          : `Distance ${decision.mid} is infeasible`,
        explanation: decision.placement.reason,
        detail: `Placed ${decision.placement.placedCount} object${decision.placement.placedCount === 1 ? '' : 's'}; k = ${options.k}. Feasibility requires at least k placements.`,
        array: sorted,
        found: decision.placement.placedIndices.slice(0, options.k),
        meta: baseMeta(options, original, sorted, {
          phase: 'check',
          ...placementMeta(decision.placement, null),
          feasible: decision.feasible,
          reason: decision.placement.reason,
          low: decision.low,
          high: decision.high,
          mid: decision.mid,
          nextLow: decision.low,
          nextHigh: decision.high,
          bestCandidate: decision.bestCandidate,
          answer: null,
        }),
      })

      steps.push({
        id: `cows-discard-${decision.iteration}`,
        title: decision.feasible
          ? `Keep ${decision.mid} and try a larger distance`
          : `Discard ${decision.mid} and try a smaller distance`,
        explanation: decision.feasible
          ? `${decision.mid} works, so the last feasible distance is ${decision.mid} or larger. Set low = ${decision.mid}.`
          : `${decision.mid} fails, so every larger distance also fails. Set high = ${decision.mid - 1}.`,
        detail: `Updated interval [${decision.nextLow}..${decision.nextHigh}]. Current best = ${decision.bestCandidate ?? 0}.`,
        array: sorted,
        meta: baseMeta(options, original, sorted, {
          phase: 'discard',
          ...placementMeta(decision.placement, null),
          feasible: decision.feasible,
          reason: decision.placement.reason,
          low: decision.nextLow,
          high: decision.nextHigh,
          mid: decision.mid,
          nextLow: decision.nextLow,
          nextHigh: decision.nextHigh,
          bestCandidate: decision.bestCandidate,
          answer: null,
        }),
      })
    }

    const finalPlacement = inspectGreedyPlacement(
      original,
      options.k,
      result.answer,
    )
    steps.push({
      id: 'cows-complete',
      title: `Maximum minimum distance = ${result.answer}`,
      explanation: `The last feasible distance is ${result.answer}. One optimal placement is ${JSON.stringify(finalPlacement.placedPositions.slice(0, options.k))}.`,
      detail:
        'The objective is the largest possible smallest gap, not the largest total distance.',
      array: sorted,
      found: finalPlacement.placedIndices.slice(0, options.k),
      meta: baseMeta(options, original, sorted, {
        phase: 'complete',
        ...placementMeta(finalPlacement, null),
        feasible: true,
        reason: finalPlacement.reason,
        low: result.low,
        high: result.high,
        mid: result.answer,
        nextLow: result.low,
        nextHigh: result.high,
        bestCandidate: result.answer,
        answer: result.answer,
      }),
    })

    return steps
  } catch (error) {
    const message =
      error instanceof AggressiveCowsError || error instanceof Error
        ? error.message
        : 'Invalid aggressive-cows input.'
    return invalidSteps(message, options.positions)
  }
}

export function buildFeasibilityExplorerSteps(
  positions: readonly number[],
  k: number,
  distance: number,
): VisualizationStep[] {
  try {
    const original = clone(positions)
    const placement = inspectGreedyPlacement(original, k, distance)
    const sorted = clone(placement.sortedPositions)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'cows-explore-start',
      title: `Test candidate distance ${distance}`,
      explanation: `Sorted stalls ${JSON.stringify(sorted)}. Place k = ${k} objects with minimum distance ${distance}.`,
      detail: 'This explorer runs the greedy check only. It does not search.',
      array: sorted,
      meta: {
        phase: 'initialize',
        original: serializeNumberList(original),
        sorted: serializeNumberList(sorted),
        k,
        candidate: distance,
        placedCount: 0,
        placedPositions: serializeNumberList([]),
        placedIndices: '',
        currentIndex: null,
        feasible: null,
        reason: 'Start at the leftmost stall.',
        previousPosition: null,
        currentPosition: null,
        gap: null,
        accepted: null,
      },
    })

    for (const place of placement.decisions) {
      const acceptedIndices = placement.decisions
        .filter((item) => item.accepted && item.index <= place.index)
        .map((item) => item.index)
      steps.push({
        id: `cows-explore-place-${place.index}`,
        title: place.accepted
          ? `Accept stall ${place.position}`
          : `Reject stall ${place.position}`,
        explanation: place.reason,
        array: sorted,
        active: [place.index],
        found: acceptedIndices,
        meta: {
          phase: 'place',
          original: serializeNumberList(original),
          sorted: serializeNumberList(sorted),
          k,
          candidate: distance,
          placedCount: place.placedCount,
          placedPositions: serializeNumberList(place.placedPositions),
          placedIndices: indicesCsv(acceptedIndices),
          currentIndex: place.index,
          feasible: null,
          reason: place.reason,
          previousPosition: place.previousPosition,
          currentPosition: place.position,
          gap: place.distanceFromPrevious,
          accepted: place.accepted,
        },
      })
    }

    steps.push({
      id: 'cows-explore-result',
      title: placement.feasible
        ? `Distance ${distance} is feasible`
        : `Distance ${distance} is infeasible`,
      explanation: placement.reason,
      array: sorted,
      found: placement.placedIndices.slice(0, k),
      meta: {
        phase: 'complete',
        original: serializeNumberList(original),
        sorted: serializeNumberList(sorted),
        k,
        candidate: distance,
        placedCount: placement.placedCount,
        placedPositions: serializeNumberList(placement.placedPositions),
        placedIndices: indicesCsv(placement.placedIndices),
        currentIndex: null,
        feasible: placement.feasible,
        reason: placement.reason,
        previousPosition: null,
        currentPosition: null,
        gap: null,
        accepted: null,
      },
    })

    return steps
  } catch (error) {
    const message =
      error instanceof AggressiveCowsError || error instanceof Error
        ? error.message
        : 'Invalid feasibility-explorer input.'
    return invalidSteps(message, positions)
  }
}

export function runFeasibilityExplorer(
  positions: readonly number[],
  k: number,
  distance: number,
): {
  placement: GreedyPlacementResult
  table: ReturnType<typeof monotonicFeasibilityTable>
  sorted: number[]
} {
  const placement = inspectGreedyPlacement(positions, k, distance)
  return {
    placement,
    table: monotonicFeasibilityTable(positions, k),
    sorted: sortedPositionsCopy(positions),
  }
}
