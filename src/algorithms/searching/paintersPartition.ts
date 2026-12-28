/**
 * Painter's Partition Problem — Minimize the Maximum Workload.
 *
 * Assign boards to exactly k painters. Boards stay in original order, every
 * board is used once, and each painter receives a contiguous non-empty
 * sequence. Painters work at the same constant rate, so a board's length is
 * its painting time. Minimize the maximum workload assigned to any painter.
 *
 * The search space is the candidate maximum workload, not a board index.
 * A greedy scan answers "can the boards be painted with this workload limit
 * using at most k painters?" That check is monotonic: infeasible limits
 * are a false…false true…true prefix, so the first feasible value is the
 * answer.
 *
 * Public solvers never mutate the input array. Running totals use safe
 * integer addition so large board lengths cannot silently overflow.
 */

import {
  findMinimumFeasibleSearch,
  lowerMidpoint,
} from './binarySearchOnAnswer'

export class PaintersPartitionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PaintersPartitionError'
  }
}

export type PaintDecision = {
  readonly index: number
  readonly length: number
  readonly painter: number
  readonly previousTotal: number
  readonly runningTotal: number
  readonly remainingCapacity: number | null
  readonly startedNewGroup: boolean
  readonly fits: boolean
  readonly reason: string
}

export type PainterLoad = {
  readonly painter: number
  readonly startIndex: number
  readonly endIndex: number
  readonly boards: readonly number[]
  readonly total: number
}

export type GreedyPaintResult = {
  readonly feasible: boolean
  readonly painters: number
  readonly maxWorkload: number
  readonly paintersRequired: number
  readonly boards: readonly number[]
  readonly groups: readonly PainterLoad[]
  readonly decisions: readonly PaintDecision[]
  readonly groupTriggerIndex: number | null
  readonly groupTriggerLength: number | null
  readonly reason: string
}

export type PaintersPartitionSearchDecision = {
  readonly iteration: number
  readonly low: number
  readonly high: number
  readonly mid: number
  readonly feasible: boolean
  readonly nextLow: number
  readonly nextHigh: number
  readonly bestCandidate: number | null
  readonly allocation: GreedyPaintResult
}

export type PaintersPartitionResult = {
  readonly answer: number
  readonly painters: number
  readonly boards: readonly number[]
  readonly low: number
  readonly high: number
  readonly groups: readonly PainterLoad[]
  readonly decisions: readonly PaintersPartitionSearchDecision[]
  readonly iterations: number
}

export type FeasibilitySample = {
  readonly maxWorkload: number
  readonly feasible: boolean
  readonly paintersRequired: number
  readonly groupTotals: readonly number[]
}

export const PAINTERS_PARTITION_DEFAULT_BOARDS = [10, 20, 30, 40] as const
export const PAINTERS_PARTITION_DEFAULT_PAINTERS = 2
export const PAINTERS_PARTITION_SECOND_BOARDS = [5, 10, 30, 20, 15] as const

export const PAINTERS_PARTITION_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson [10, 20, 30, 40] · 2 painters',
    boards: PAINTERS_PARTITION_DEFAULT_BOARDS,
    painters: PAINTERS_PARTITION_DEFAULT_PAINTERS,
  },
  {
    id: 'second',
    label: '[5, 10, 30, 20, 15] · 3 painters',
    boards: PAINTERS_PARTITION_SECOND_BOARDS,
    painters: 3,
  },
  {
    id: 'one-painter',
    label: 'One painter · k = 1',
    boards: PAINTERS_PARTITION_DEFAULT_BOARDS,
    painters: 1,
  },
  {
    id: 'one-board-each',
    label: 'One board each · k = 4',
    boards: PAINTERS_PARTITION_DEFAULT_BOARDS,
    painters: 4,
  },
  {
    id: 'zeros',
    label: 'Zero-length boards [0, 0, 10] · 2 painters',
    boards: [0, 0, 10] as const,
    painters: 2,
  },
] as const

const UTILITY_SEARCH_SPAN = 1_000_000_000

function clone(values: readonly number[]): number[] {
  return [...values]
}

function assertSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new PaintersPartitionError(`${label} must be a safe integer.`)
  }
}

function safeAdd(left: number, right: number, label: string): number {
  const sum = left + right
  if (!Number.isSafeInteger(sum)) {
    throw new PaintersPartitionError(`Integer overflow while summing ${label}.`)
  }
  return sum
}

export function maxBoardLength(boards: readonly number[]): number {
  if (boards.length === 0) {
    throw new PaintersPartitionError('The board list must not be empty.')
  }
  let current = boards[0]!
  for (let i = 1; i < boards.length; i += 1) {
    const value = boards[i]!
    if (value > current) {
      current = value
    }
  }
  return current
}

export function sumBoardLengths(boards: readonly number[]): number {
  let total = 0
  for (const value of boards) {
    total = safeAdd(total, value, 'board lengths')
  }
  return total
}

function assertBoards(boards: readonly number[]): void {
  if (boards.length === 0) {
    throw new PaintersPartitionError('The board list must not be empty.')
  }
  for (const length of boards) {
    assertSafeInteger(length, 'Board length')
    if (length < 0) {
      throw new PaintersPartitionError(
        'Each board must have a non-negative integer length.',
      )
    }
  }
}

function assertPainters(painters: number, boardCount: number): void {
  assertSafeInteger(painters, 'Painter count')
  if (painters < 1) {
    throw new PaintersPartitionError('Painter count must be a positive integer.')
  }
  if (painters > boardCount) {
    throw new PaintersPartitionError(
      `Cannot give ${painters} painters at least one board when there are only ${boardCount} board${boardCount === 1 ? '' : 's'}.`,
    )
  }
}

function assertMaxWorkload(maxWorkload: number): void {
  assertSafeInteger(maxWorkload, 'Candidate maximum workload')
  if (maxWorkload < 0) {
    throw new PaintersPartitionError(
      'Candidate maximum workload must be a non-negative integer.',
    )
  }
}

function formatBoards(values: readonly number[]): string {
  return `[${values.join(', ')}]`
}

function toGroup(
  painter: number,
  startIndex: number,
  boards: readonly number[],
  total: number,
): PainterLoad {
  return {
    painter,
    startIndex,
    endIndex: startIndex + boards.length - 1,
    boards: [...boards],
    total,
  }
}

/**
 * Expand a feasible contiguous partition into exactly `painters` non-empty
 * groups without increasing the maximum group sum. Extra painters receive
 * a board split from a group that still holds more than one board.
 */
export function expandPaintToExactlyK(
  groups: readonly PainterLoad[],
  painters: number,
): PainterLoad[] {
  const next: {
    painter: number
    startIndex: number
    endIndex: number
    boards: number[]
    total: number
  }[] = groups.map((group) => ({
    painter: group.painter,
    startIndex: group.startIndex,
    endIndex: group.endIndex,
    boards: [...group.boards],
    total: group.total,
  }))

  while (next.length < painters) {
    let splitAt = -1
    for (let i = next.length - 1; i >= 0; i -= 1) {
      if (next[i]!.boards.length > 1) {
        splitAt = i
        break
      }
    }
    if (splitAt < 0) {
      throw new PaintersPartitionError(
        'Cannot form exactly k non-empty painter groups from this allocation.',
      )
    }

    const source = next[splitAt]!
    const moved = source.boards[source.boards.length - 1]!
    const remainingBoards = source.boards.slice(0, -1)
    const remainingTotal = source.total - moved
    next[splitAt] = {
      painter: source.painter,
      startIndex: source.startIndex,
      endIndex: source.startIndex + remainingBoards.length - 1,
      boards: remainingBoards,
      total: remainingTotal,
    }
    next.splice(splitAt + 1, 0, {
      painter: source.painter + 1,
      startIndex: source.endIndex,
      endIndex: source.endIndex,
      boards: [moved],
      total: moved,
    })
  }

  return next.map((group, index) =>
    toGroup(index + 1, group.startIndex, group.boards, group.total),
  )
}

function paintGreedy(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): GreedyPaintResult {
  const snapshot = clone(boards)
  const decisions: PaintDecision[] = []
  const groups: PainterLoad[] = []

  let currentBoards: number[] = []
  let currentStart = 0
  let currentTotal = 0
  let groupTriggerIndex: number | null = null
  let groupTriggerLength: number | null = null

  for (let index = 0; index < snapshot.length; index += 1) {
    const length = snapshot[index]!
    const painter = groups.length + 1
    const previousTotal = currentTotal

    if (length > maxWorkload) {
      decisions.push({
        index,
        length,
        painter,
        previousTotal,
        runningTotal: previousTotal,
        remainingCapacity: maxWorkload - previousTotal,
        startedNewGroup: false,
        fits: false,
        reason: `Board ${index + 1} has length ${length}, which is more than the candidate limit ${maxWorkload}. No painter can take this board, and a board cannot be split.`,
      })
      return {
        feasible: false,
        painters,
        maxWorkload,
        paintersRequired: snapshot.length + 1,
        boards: snapshot,
        groups: [],
        decisions,
        groupTriggerIndex: index,
        groupTriggerLength: length,
        reason: `A single board of length ${length} exceeds the candidate limit ${maxWorkload}.`,
      }
    }

    if (currentBoards.length === 0) {
      currentBoards = [length]
      currentStart = index
      currentTotal = length
      decisions.push({
        index,
        length,
        painter,
        previousTotal: 0,
        runningTotal: currentTotal,
        remainingCapacity: maxWorkload - currentTotal,
        startedNewGroup: groups.length > 0,
        fits: true,
        reason:
          groups.length === 0
            ? `Give board ${index + 1} (length ${length}) to painter 1. Running total = ${currentTotal}. Remaining capacity = ${maxWorkload - currentTotal}.`
            : `Board ${index + 1} (length ${length}) starts painter ${painter} because it cannot join the previous painter without exceeding ${maxWorkload}.`,
      })
      if (groups.length > 0 && groupTriggerIndex === null) {
        groupTriggerIndex = index
        groupTriggerLength = length
      }
      continue
    }

    const nextTotal = safeAdd(currentTotal, length, 'painter workload')
    if (nextTotal <= maxWorkload) {
      currentBoards.push(length)
      currentTotal = nextTotal
      decisions.push({
        index,
        length,
        painter,
        previousTotal,
        runningTotal: currentTotal,
        remainingCapacity: maxWorkload - currentTotal,
        startedNewGroup: false,
        fits: true,
        reason: `Board ${index + 1} (length ${length}) fits with painter ${painter}: ${previousTotal} + ${length} = ${currentTotal} ≤ ${maxWorkload}. Remaining capacity = ${maxWorkload - currentTotal}.`,
      })
      continue
    }

    groups.push(toGroup(painter, currentStart, currentBoards, currentTotal))
    currentBoards = [length]
    currentStart = index
    currentTotal = length
    if (groupTriggerIndex === null) {
      groupTriggerIndex = index
      groupTriggerLength = length
    }
    decisions.push({
      index,
      length,
      painter: painter + 1,
      previousTotal: 0,
      runningTotal: currentTotal,
      remainingCapacity: maxWorkload - currentTotal,
      startedNewGroup: true,
      fits: false,
      reason: `Board ${index + 1} (length ${length}) does not fit: ${previousTotal} + ${length} = ${nextTotal} > ${maxWorkload}. Assign it to painter ${painter + 1}.`,
    })
  }

  if (currentBoards.length > 0) {
    groups.push(
      toGroup(groups.length + 1, currentStart, currentBoards, currentTotal),
    )
  }

  const paintersRequired = groups.length
  const feasible = paintersRequired <= painters
  const reason = feasible
    ? paintersRequired === painters
      ? `Greedy painting uses ${paintersRequired} painter${paintersRequired === 1 ? '' : 's'}, which matches k = ${painters}. Candidate limit ${maxWorkload} is feasible.`
      : `Greedy painting uses ${paintersRequired} painter${paintersRequired === 1 ? '' : 's'}, which is at most k = ${painters}. Because k ≤ n, those groups can be split into exactly ${painters} non-empty groups without increasing the maximum workload. Candidate limit ${maxWorkload} is feasible.`
    : `Greedy painting needs ${paintersRequired} painters to keep every workload at most ${maxWorkload}, which is more than k = ${painters}.`

  return {
    feasible,
    painters,
    maxWorkload,
    paintersRequired,
    boards: snapshot,
    groups,
    decisions,
    groupTriggerIndex,
    groupTriggerLength,
    reason,
  }
}

/**
 * Greedy feasibility check for a candidate maximum workload.
 *
 * Process boards from left to right. Keep giving boards to the current
 * painter while the running total stays within `maxWorkload`. Open the next
 * painter only when adding the next board would exceed the limit. The check
 * is feasible when that packing uses at most `painters` groups.
 *
 * Exactly `painters` groups is not required: with k ≤ n and non-negative
 * lengths, a feasible packing into fewer groups can be split into exactly k
 * groups without raising the maximum sum. Splitting a contiguous group
 * never increases any painter's workload.
 *
 * Why greedy works for a fixed limit: boards cannot be reordered or split,
 * so the only decision is where each contiguous run ends. Giving the
 * current painter as many boards as still fit never uses more painters than
 * a packing that stopped earlier. Any feasible assignment therefore needs
 * at least as many painters as this greedy packing.
 */
export function canPaintWithin(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): boolean {
  return inspectGreedyPainting(boards, painters, maxWorkload).feasible
}

export function inspectGreedyPainting(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): GreedyPaintResult {
  assertBoards(boards)
  assertPainters(painters, boards.length)
  assertMaxWorkload(maxWorkload)
  return paintGreedy(boards, painters, maxWorkload)
}

export function paintersPartitionBounds(boards: readonly number[]): {
  low: number
  high: number
} {
  assertBoards(boards)
  const snapshot = clone(boards)
  return { low: maxBoardLength(snapshot), high: sumBoardLengths(snapshot) }
}

function maxSearchIterations(low: number, high: number): number {
  const span = high - low + 1
  return Math.ceil(Math.log2(span + 1)) + 8
}

function searchMinimumWorkload(
  boards: readonly number[],
  painters: number,
): PaintersPartitionResult {
  const snapshot = clone(boards)
  const { low: lowStart, high: highStart } = paintersPartitionBounds(snapshot)
  let low = lowStart
  let high = highStart
  const decisions: PaintersPartitionSearchDecision[] = []
  const iterationLimit = maxSearchIterations(lowStart, highStart)
  let bestCandidate: number | null = null

  while (low < high) {
    if (decisions.length >= iterationLimit) {
      throw new PaintersPartitionError(
        'Search did not converge; a midpoint or bound update is looping.',
      )
    }

    const mid = lowerMidpoint(low, high)
    const allocation = paintGreedy(snapshot, painters, mid)
    const previousLow = low
    const previousHigh = high

    if (allocation.feasible) {
      bestCandidate = mid
      high = mid
    } else {
      low = mid + 1
    }

    decisions.push({
      iteration: decisions.length + 1,
      low: previousLow,
      high: previousHigh,
      mid,
      feasible: allocation.feasible,
      nextLow: low,
      nextHigh: high,
      bestCandidate,
      allocation,
    })
  }

  if (highStart - lowStart <= UTILITY_SEARCH_SPAN) {
    const utility = findMinimumFeasibleSearch(lowStart, highStart, (candidate) =>
      paintGreedy(snapshot, painters, candidate).feasible,
    )
    if (!utility.found || utility.answer !== low) {
      throw new PaintersPartitionError(
        'Minimum-feasible search did not converge on the expected workload.',
      )
    }
  }

  const finalGreedy = paintGreedy(snapshot, painters, low)
  if (!finalGreedy.feasible) {
    throw new PaintersPartitionError(
      'No feasible maximum workload exists for this input.',
    )
  }

  return {
    answer: low,
    painters,
    boards: snapshot,
    low,
    high,
    groups: expandPaintToExactlyK(finalGreedy.groups, painters),
    decisions,
    iterations: decisions.length,
  }
}

/**
 * Minimize the maximum workload assigned to any of `painters` painters.
 *
 * Special cases that still respect the search bounds:
 * - k = 1: one painter receives every board, so the answer is the total sum.
 * - k = n: each painter receives exactly one board, so the answer is the
 *   longest board.
 */
export function paintersPartition(
  boards: readonly number[],
  painters: number,
): number {
  return paintersPartitionSearch(boards, painters).answer
}

export function paintersPartitionSearch(
  boards: readonly number[],
  painters: number,
): PaintersPartitionResult {
  assertBoards(boards)
  assertPainters(painters, boards.length)
  return searchMinimumWorkload(clone(boards), painters)
}

function prefixSums(boards: readonly number[]): number[] {
  const prefix = [0]
  let total = 0
  for (const value of boards) {
    total = safeAdd(total, value, 'prefix lengths')
    prefix.push(total)
  }
  return prefix
}

function rangeSum(prefix: readonly number[], start: number, end: number): number {
  return prefix[end]! - prefix[start]!
}

/**
 * Enumerate every contiguous partition into exactly k non-empty groups.
 * Practical only for small n.
 */
export function paintersPartitionBruteForce(
  boards: readonly number[],
  painters: number,
): number {
  assertBoards(boards)
  assertPainters(painters, boards.length)
  if (boards.length > 16) {
    throw new PaintersPartitionError(
      'Brute-force painting is limited to at most 16 boards.',
    )
  }

  const snapshot = clone(boards)
  const prefix = prefixSums(snapshot)
  const n = snapshot.length
  let best = Number.POSITIVE_INFINITY

  function walk(start: number, groupsLeft: number, currentMax: number) {
    if (groupsLeft === 1) {
      const last = rangeSum(prefix, start, n)
      const candidate = Math.max(currentMax, last)
      if (candidate < best) {
        best = candidate
      }
      return
    }

    const lastStart = n - (groupsLeft - 1)
    for (let end = start + 1; end <= lastStart; end += 1) {
      const group = rangeSum(prefix, start, end)
      walk(end, groupsLeft - 1, Math.max(currentMax, group))
    }
  }

  walk(0, painters, 0)
  if (!Number.isFinite(best)) {
    throw new PaintersPartitionError('No contiguous painting exists.')
  }
  return best
}

export function monotonicFeasibilityTable(
  boards: readonly number[],
  painters: number,
  limits?: readonly number[],
): FeasibilitySample[] {
  assertBoards(boards)
  assertPainters(painters, boards.length)
  const { low, high } = paintersPartitionBounds(boards)
  const answer = paintersPartition(boards, painters)
  const samples =
    limits && limits.length > 0
      ? [...limits]
      : defaultMonotonicLimits(low, high, answer)

  return samples.map((maxWorkload) => {
    const allocation = inspectGreedyPainting(boards, painters, maxWorkload)
    return {
      maxWorkload,
      feasible: allocation.feasible,
      paintersRequired: allocation.paintersRequired,
      groupTotals: allocation.groups.map((group) => group.total),
    }
  })
}

function defaultMonotonicLimits(
  low: number,
  high: number,
  answer: number,
): number[] {
  const span = high - low
  if (span <= 120) {
    return Array.from({ length: span + 1 }, (_, index) => low + index)
  }
  const values = new Set<number>([low, answer, high])
  if (answer > low) {
    values.add(answer - 1)
  }
  if (answer + 1 <= high) {
    values.add(answer + 1)
  }
  if (low + 1 < answer) {
    values.add(low + 1)
  }
  const mid = low + Math.floor(span / 2)
  values.add(mid)
  return [...values]
    .filter((value) => value >= low && value <= high)
    .sort((left, right) => left - right)
}

export function tryPaintersPartition(
  boards: readonly number[],
  painters: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: paintersPartition(boards, painters) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid painter-partition input.',
    }
  }
}

export function tryInspectGreedyPainting(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): { ok: true; result: GreedyPaintResult } | { ok: false; error: string } {
  try {
    return {
      ok: true,
      result: inspectGreedyPainting(boards, painters, maxWorkload),
    }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid greedy-painting input.',
    }
  }
}

export function formatBoardLengths(values: readonly number[]): string {
  return formatBoards(values)
}
