/**
 * Step generators for Painter's Partition visualizations.
 *
 * Steps are produced from actual algorithm execution. Each frame stores
 * immutable snapshots so playback scrubbing is safe. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  PAINTERS_PARTITION_DEFAULT_BOARDS,
  PAINTERS_PARTITION_DEFAULT_PAINTERS,
  PaintersPartitionError,
  expandPaintToExactlyK,
  inspectGreedyPainting,
  monotonicFeasibilityTable,
  paintersPartitionBounds,
  paintersPartitionSearch,
  type GreedyPaintResult,
  type PaintDecision,
  type PainterLoad,
} from './paintersPartition'

export type PaintersPartitionPhase =
  | 'initialize'
  | 'choose-mid'
  | 'allocate'
  | 'check'
  | 'discard'
  | 'complete'
  | 'invalid'

export type PaintersPartitionStepOptions = {
  boards: readonly number[]
  painters: number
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

function serializeGroups(groups: readonly PainterLoad[]): string {
  return JSON.stringify(
    groups.map((group) => ({
      painter: group.painter,
      boards: group.boards,
      total: group.total,
      startIndex: group.startIndex,
      endIndex: group.endIndex,
    })),
  )
}

function invalidSteps(
  message: string,
  values: readonly number[] = [],
): VisualizationStep[] {
  return [
    {
      id: 'paint-invalid',
      title: 'Invalid input',
      explanation: message,
      detail: 'Fix the board list or painter count, then run the visualization again.',
      array: [...values],
      meta: {
        phase: 'invalid',
        error: message,
      },
    },
  ]
}

function allocationMeta(
  allocation: GreedyPaintResult | null,
  decision: PaintDecision | null,
  groups: readonly PainterLoad[] | null,
): Record<string, string | number | boolean | null> {
  if (!allocation) {
    return {
      candidate: null,
      currentIndex: null,
      currentLength: null,
      currentPainter: null,
      runningTotal: null,
      remainingCapacity: null,
      startedNewGroup: null,
      fits: null,
      paintersRequired: 0,
      groupTriggerIndex: null,
      groupTriggerLength: null,
      groups: serializeGroups([]),
      feasible: null,
      reason: null,
    }
  }

  const visibleGroups =
    groups ??
    (decision
      ? groupsFromDecisions(allocation.decisions, decision.index)
      : allocation.groups)

  return {
    candidate: allocation.maxWorkload,
    currentIndex: decision?.index ?? null,
    currentLength: decision?.length ?? null,
    currentPainter: decision?.painter ?? null,
    runningTotal: decision?.runningTotal ?? null,
    remainingCapacity: decision?.remainingCapacity ?? null,
    startedNewGroup: decision?.startedNewGroup ?? null,
    fits: decision?.fits ?? null,
    paintersRequired:
      decision === null ? allocation.paintersRequired : visibleGroups.length,
    groupTriggerIndex: allocation.groupTriggerIndex,
    groupTriggerLength: allocation.groupTriggerLength,
    groups: serializeGroups(visibleGroups),
    feasible: allocation.feasible,
    reason: decision?.reason ?? allocation.reason,
  }
}

function groupsFromDecisions(
  decisions: readonly PaintDecision[],
  throughIndex: number,
): PainterLoad[] {
  const groups: PainterLoad[] = []
  let currentBoards: number[] = []
  let currentStart = 0
  let currentTotal = 0
  let currentPainter = 1

  for (const decision of decisions) {
    if (decision.index > throughIndex) {
      break
    }
    if (!decision.fits && !decision.startedNewGroup) {
      break
    }
    if (decision.startedNewGroup && currentBoards.length > 0) {
      groups.push({
        painter: currentPainter,
        startIndex: currentStart,
        endIndex: currentStart + currentBoards.length - 1,
        boards: [...currentBoards],
        total: currentTotal,
      })
      currentPainter = decision.painter
      currentBoards = [decision.length]
      currentStart = decision.index
      currentTotal = decision.runningTotal
      continue
    }
    if (currentBoards.length === 0) {
      currentStart = decision.index
      currentPainter = decision.painter
    }
    currentBoards.push(decision.length)
    currentTotal = decision.runningTotal
  }

  if (currentBoards.length > 0) {
    groups.push({
      painter: currentPainter,
      startIndex: currentStart,
      endIndex: currentStart + currentBoards.length - 1,
      boards: [...currentBoards],
      total: currentTotal,
    })
  }

  return groups
}

function baseMeta(
  options: PaintersPartitionStepOptions,
  boards: readonly number[],
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return {
    boards: serializeNumberList(boards),
    painters: options.painters,
    ...extra,
  }
}

export function buildPaintersPartitionSteps(
  options: PaintersPartitionStepOptions = {
    boards: PAINTERS_PARTITION_DEFAULT_BOARDS,
    painters: PAINTERS_PARTITION_DEFAULT_PAINTERS,
  },
): VisualizationStep[] {
  try {
    const original = clone(options.boards)
    const result = paintersPartitionSearch(original, options.painters)
    const { low: boundLow, high: boundHigh } = paintersPartitionBounds(original)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'paint-init',
      title: 'Search the minimum feasible maximum workload',
      explanation: `Lower bound = max(boards) = ${boundLow}. Upper bound = sum(boards) = ${boundHigh}. The search keeps the first feasible workload limit.`,
      detail:
        'The answer cannot be smaller than the longest board, and giving every board to one painter always works when k = 1. For larger k the total sum is still a safe upper bound.',
      array: original,
      meta: baseMeta(options, original, {
        phase: 'initialize',
        ...allocationMeta(null, null, null),
        low: boundLow,
        high: boundHigh,
        mid: null,
        nextLow: boundLow,
        nextHigh: boundHigh,
        bestCandidate: null,
        answer: null,
      }),
    })

    for (const decision of result.decisions) {
      steps.push({
        id: `paint-mid-${decision.iteration}`,
        title: `Choose lower midpoint ${decision.mid}`,
        explanation: `low = ${decision.low}, high = ${decision.high}. Lower midpoint = ${decision.low} + floor((${decision.high} − ${decision.low}) / 2) = ${decision.mid}.`,
        detail:
          'The next greedy scan tests whether the boards can be painted with this maximum workload using at most k painters.',
        array: original,
        meta: baseMeta(options, original, {
          phase: 'choose-mid',
          ...allocationMeta(null, null, null),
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

      for (const place of decision.allocation.decisions) {
        const visibleGroups = groupsFromDecisions(
          decision.allocation.decisions,
          place.index,
        )
        const assigned = visibleGroups.flatMap((group) =>
          group.boards.map((_, boardOffset) => group.startIndex + boardOffset),
        )
        steps.push({
          id: `paint-allocate-${decision.iteration}-${place.index}`,
          title: place.fits
            ? place.startedNewGroup
              ? `Start painter ${place.painter} with board ${place.index + 1}`
              : `Assign board ${place.index + 1} to painter ${place.painter}`
            : place.startedNewGroup
              ? `Board ${place.index + 1} starts painter ${place.painter}`
              : `Board ${place.index + 1} cannot fit`,
          explanation: place.reason,
          detail: `Candidate limit ${decision.mid}. Painter ${place.painter} now holds workload ${place.runningTotal}.`,
          array: original,
          active: [place.index],
          found: assigned,
          highlighted: assigned,
          meta: baseMeta(options, original, {
            phase: 'allocate',
            ...allocationMeta(decision.allocation, place, visibleGroups),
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
        id: `paint-check-${decision.iteration}`,
        title: decision.feasible
          ? `Limit ${decision.mid} is feasible`
          : `Limit ${decision.mid} is infeasible`,
        explanation: decision.allocation.reason,
        detail: `Greedy painting used ${decision.allocation.paintersRequired} painter${decision.allocation.paintersRequired === 1 ? '' : 's'}; k = ${options.painters}. Feasibility requires at most k groups.`,
        array: original,
        found: original.map((_, index) => index),
        meta: baseMeta(options, original, {
          phase: 'check',
          ...allocationMeta(
            decision.allocation,
            null,
            decision.allocation.groups,
          ),
          feasible: decision.feasible,
          reason: decision.allocation.reason,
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
        id: `paint-discard-${decision.iteration}`,
        title: decision.feasible
          ? `Keep ${decision.mid} and try a smaller limit`
          : `Discard ${decision.mid} and try a larger limit`,
        explanation: decision.feasible
          ? `${decision.mid} works, so the first feasible limit is ${decision.mid} or smaller. Set high = ${decision.mid}.`
          : `${decision.mid} fails, so every smaller limit also fails. Set low = ${decision.mid + 1}.`,
        detail: `Updated interval [${decision.nextLow}..${decision.nextHigh}]. Current best = ${decision.bestCandidate ?? 'none yet'}.`,
        array: original,
        meta: baseMeta(options, original, {
          phase: 'discard',
          ...allocationMeta(
            decision.allocation,
            null,
            decision.allocation.groups,
          ),
          feasible: decision.feasible,
          reason: decision.allocation.reason,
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

    const finalGreedy = inspectGreedyPainting(
      original,
      options.painters,
      result.answer,
    )
    const exactGroups = expandPaintToExactlyK(
      finalGreedy.groups,
      options.painters,
    )
    steps.push({
      id: 'paint-complete',
      title: `Minimum maximum workload = ${result.answer}`,
      explanation: `The first feasible limit is ${result.answer}. One optimal partition uses exactly ${options.painters} painter${options.painters === 1 ? '' : 's'}.`,
      detail: exactGroups
        .map(
          (group) =>
            `Painter ${group.painter}: ${JSON.stringify(group.boards)} → ${group.total}.`,
        )
        .join(' '),
      array: original,
      found: original.map((_, index) => index),
      meta: baseMeta(options, original, {
        phase: 'complete',
        ...allocationMeta(finalGreedy, null, exactGroups),
        feasible: true,
        reason: finalGreedy.reason,
        paintersRequired: exactGroups.length,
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
      error instanceof PaintersPartitionError || error instanceof Error
        ? error.message
        : 'Invalid painter-partition input.'
    return invalidSteps(message, options.boards)
  }
}

export function buildFeasibilityExplorerSteps(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): VisualizationStep[] {
  try {
    const original = clone(boards)
    const allocation = inspectGreedyPainting(original, painters, maxWorkload)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'paint-explore-start',
      title: `Test candidate limit ${maxWorkload}`,
      explanation: `Paint ${JSON.stringify(original)} with at most ${painters} painters and maximum workload ${maxWorkload}.`,
      detail: 'This explorer runs the greedy check only. It does not search.',
      array: original,
      meta: {
        phase: 'initialize',
        boards: serializeNumberList(original),
        painters,
        candidate: maxWorkload,
        currentIndex: null,
        currentLength: null,
        currentPainter: null,
        runningTotal: null,
        remainingCapacity: maxWorkload,
        startedNewGroup: null,
        fits: null,
        paintersRequired: 0,
        groupTriggerIndex: null,
        groupTriggerLength: null,
        groups: serializeGroups([]),
        feasible: null,
        reason: 'Start with painter 1 and the first board.',
      },
    })

    for (const place of allocation.decisions) {
      const visibleGroups = groupsFromDecisions(
        allocation.decisions,
        place.index,
      )
      steps.push({
        id: `paint-explore-allocate-${place.index}`,
        title: place.fits
          ? `Assign board ${place.index + 1}`
          : place.startedNewGroup
            ? `Open a new painter for board ${place.index + 1}`
            : `Board ${place.index + 1} exceeds the limit`,
        explanation: place.reason,
        array: original,
        active: [place.index],
        meta: {
          phase: 'allocate',
          boards: serializeNumberList(original),
          painters,
          candidate: maxWorkload,
          currentIndex: place.index,
          currentLength: place.length,
          currentPainter: place.painter,
          runningTotal: place.runningTotal,
          remainingCapacity: place.remainingCapacity,
          startedNewGroup: place.startedNewGroup,
          fits: place.fits,
          paintersRequired: visibleGroups.length,
          groupTriggerIndex: allocation.groupTriggerIndex,
          groupTriggerLength: allocation.groupTriggerLength,
          groups: serializeGroups(visibleGroups),
          feasible: null,
          reason: place.reason,
        },
      })
    }

    steps.push({
      id: 'paint-explore-result',
      title: allocation.feasible
        ? `Limit ${maxWorkload} is feasible`
        : `Limit ${maxWorkload} is infeasible`,
      explanation: allocation.reason,
      array: original,
      meta: {
        phase: 'complete',
        boards: serializeNumberList(original),
        painters,
        candidate: maxWorkload,
        currentIndex: null,
        currentLength: null,
        currentPainter: null,
        runningTotal: null,
        remainingCapacity: null,
        startedNewGroup: null,
        fits: null,
        paintersRequired: allocation.paintersRequired,
        groupTriggerIndex: allocation.groupTriggerIndex,
        groupTriggerLength: allocation.groupTriggerLength,
        groups: serializeGroups(allocation.groups),
        feasible: allocation.feasible,
        reason: allocation.reason,
      },
    })

    return steps
  } catch (error) {
    const message =
      error instanceof PaintersPartitionError || error instanceof Error
        ? error.message
        : 'Invalid feasibility-explorer input.'
    return invalidSteps(message, boards)
  }
}

export function runFeasibilityExplorer(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): {
  allocation: GreedyPaintResult
  table: ReturnType<typeof monotonicFeasibilityTable>
} {
  const allocation = inspectGreedyPainting(boards, painters, maxWorkload)
  return {
    allocation,
    table: monotonicFeasibilityTable(boards, painters),
  }
}
