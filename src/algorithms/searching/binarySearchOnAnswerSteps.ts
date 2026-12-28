/**
 * Step generators for Binary Search on Answer visualizations.
 *
 * Steps are produced from actual algorithm execution. Each frame stores
 * immutable snapshots so playback scrubbing is safe. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  BinarySearchOnAnswerError,
  checkEatingSpeed,
  checkShippingCapacity,
  checkSplitArray,
  describeSearchPattern,
  eatingSpeedBounds,
  evaluateMonotonicCandidate,
  findMaximumFeasibleSearch,
  findMinimumFeasibleSearch,
  hoursNeededAtSpeed,
  minEatingSpeed,
  minShippingCapacity,
  monotonicCan,
  searchGenericMonotonic,
  shippingCapacityBounds,
  splitArrayBounds,
  splitArrayLargestSum,
  type BinarySearchOnAnswerDemo,
  type FeasibilitySearchResult,
  type MonotonicPattern,
  type SearchDecision,
  type SearchPattern,
} from './binarySearchOnAnswer'

export type BinarySearchOnAnswerPhase =
  | 'initialize'
  | 'choose-mid'
  | 'check'
  | 'discard'
  | 'complete'
  | 'invalid'
  | 'none-feasible'

export type BinarySearchOnAnswerStepOptions =
  | {
      demo: 'min-eating-speed'
      piles: readonly number[]
      hours: number
    }
  | {
      demo: 'shipping-capacity'
      weights: readonly number[]
      days: number
    }
  | {
      demo: 'split-array'
      values: readonly number[]
      groups: number
    }
  | {
      demo: 'generic-monotonic'
      low: number
      high: number
      threshold: number
      pattern: MonotonicPattern
    }

export type MonotonicExplorerStepOptions = {
  low: number
  high: number
  threshold: number
  pattern: MonotonicPattern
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

function rangeArray(low: number, high: number): number[] {
  const span = high - low + 1
  if (span <= 0 || span > 48) {
    return []
  }
  return Array.from({ length: span }, (_, index) => low + index)
}

function clone(values: readonly number[]): number[] {
  return [...values]
}

function invalidSteps(message: string, values: readonly number[] = []): VisualizationStep[] {
  return [
    {
      id: 'bsa-invalid',
      title: 'Invalid input',
      explanation: message,
      detail: 'Fix the inputs, then run the visualization again.',
      array: [...values],
      meta: {
        demo: 'invalid',
        phase: 'invalid',
        error: message,
      },
    },
  ]
}

type CheckPayload = {
  feasible: boolean
  calculation: string
  reason: string
  required: number | null
  allowed: number | null
}

function evaluateDemoCandidate(
  options: BinarySearchOnAnswerStepOptions,
  candidate: number,
): CheckPayload {
  if (options.demo === 'min-eating-speed') {
    const check = checkEatingSpeed(options.piles, options.hours, candidate)
    return {
      feasible: check.feasible,
      calculation: check.calculation,
      reason: check.reason,
      required: check.hours,
      allowed: check.allowedHours,
    }
  }
  if (options.demo === 'shipping-capacity') {
    const check = checkShippingCapacity(options.weights, options.days, candidate)
    return {
      feasible: check.feasible,
      calculation: check.calculation,
      reason: check.reason,
      required: check.days,
      allowed: check.allowedDays,
    }
  }
  if (options.demo === 'split-array') {
    const check = checkSplitArray(options.values, options.groups, candidate)
    return {
      feasible: check.feasible,
      calculation: check.calculation,
      reason: check.reason,
      required: check.groups,
      allowed: check.allowedGroups,
    }
  }
  const check = evaluateMonotonicCandidate(
    options.pattern,
    candidate,
    options.threshold,
  )
  return {
    feasible: check.feasible,
    calculation:
      options.pattern === 'false-to-true'
        ? `can(${candidate}) = ${candidate} ≥ ${options.threshold} → ${check.feasible}`
        : options.pattern === 'true-to-false'
          ? `can(${candidate}) = ${candidate} ≤ ${options.threshold} → ${check.feasible}`
          : `can(${candidate}) is ${check.feasible} (non-monotonic demo)`,
    reason: check.reason,
    required: null,
    allowed: options.threshold,
  }
}

function demoLabel(demo: BinarySearchOnAnswerDemo): string {
  if (demo === 'min-eating-speed') {
    return 'Minimum Eating Speed'
  }
  if (demo === 'shipping-capacity') {
    return 'Shipping Capacity'
  }
  if (demo === 'split-array') {
    return 'Split Array Largest Sum'
  }
  return 'Generic monotonic function'
}

function baseMeta(
  options: BinarySearchOnAnswerStepOptions,
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  const common = {
    demo: options.demo,
    ...extra,
  }
  if (options.demo === 'min-eating-speed') {
    return {
      ...common,
      piles: serializeNumberList(options.piles),
      hours: options.hours,
    }
  }
  if (options.demo === 'shipping-capacity') {
    return {
      ...common,
      weights: serializeNumberList(options.weights),
      days: options.days,
    }
  }
  if (options.demo === 'split-array') {
    return {
      ...common,
      values: serializeNumberList(options.values),
      groups: options.groups,
    }
  }
  return {
    ...common,
    threshold: options.threshold,
    monotonicPattern: options.pattern,
  }
}

function highlightedIndices(
  values: readonly number[],
  from: number | null,
  to: number | null,
): number[] {
  if (from === null || to === null) {
    return []
  }
  const indices: number[] = []
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i]!
    if (value >= from && value <= to) {
      indices.push(i)
    }
  }
  return indices
}

function buildSearchSteps(
  options: BinarySearchOnAnswerStepOptions,
  search: FeasibilitySearchResult,
  initialLow: number,
  initialHigh: number,
  problemValues: readonly number[],
  answerLabel: string,
): VisualizationStep[] {
  const candidates = rangeArray(initialLow, initialHigh)
  const pattern = search.pattern
  const steps: VisualizationStep[] = []

  steps.push({
    id: 'bsa-init',
    title: `Start ${demoLabel(options.demo)}`,
    explanation: `Search answers in [${initialLow}..${initialHigh}]. ${describeSearchPattern(pattern)}.`,
    detail:
      options.demo === 'generic-monotonic' && options.pattern === 'non-monotonic'
        ? 'This demo is non-monotonic, so the same binary-search moves are shown only to illustrate why the method is unsafe.'
        : `Feasibility is monotonic, so each check discards about half of the remaining answers.`,
    array: candidates.length > 0 ? candidates : [...problemValues],
    highlighted:
      candidates.length > 0
        ? candidates.map((_, index) => index)
        : undefined,
    meta: baseMeta(options, {
      phase: 'initialize',
      searchPattern: pattern,
      low: initialLow,
      high: initialHigh,
      mid: null,
      candidate: null,
      feasible: null,
      bestCandidate: null,
      answer: null,
      calculation: null,
      reason: 'Establish the search bounds from the problem, not from an arbitrary limit.',
      eliminatedFrom: null,
      eliminatedTo: null,
      remainingFrom: initialLow,
      remainingTo: initialHigh,
      validSearch: !(
        options.demo === 'generic-monotonic' &&
        options.pattern === 'non-monotonic'
      ),
    }),
  })

  for (const decision of search.decisions) {
    const check = evaluateDemoCandidate(options, decision.mid)
    const remainingValues =
      candidates.length > 0 ? candidates : [...problemValues]
    const midIndex =
      candidates.length > 0 ? decision.mid - initialLow : undefined

    steps.push({
      id: `bsa-mid-${decision.iteration}`,
      title: `Choose midpoint ${decision.mid}`,
      explanation: `low = ${decision.low}, high = ${decision.high}. ${
        pattern === 'minimum-feasible'
          ? `Lower midpoint = ${decision.low} + floor((${decision.high} − ${decision.low}) / 2) = ${decision.mid}.`
          : `Upper midpoint = ${decision.low} + ceil((${decision.high} − ${decision.low}) / 2) = ${decision.mid}.`
      }`,
      detail: 'The next feasibility check uses this candidate answer.',
      array: remainingValues,
      highlighted:
        candidates.length > 0
          ? highlightedIndices(candidates, decision.low, decision.high)
          : undefined,
      active: midIndex === undefined ? undefined : [midIndex],
      meta: baseMeta(options, {
        phase: 'choose-mid',
        searchPattern: pattern,
        low: decision.low,
        high: decision.high,
        mid: decision.mid,
        candidate: decision.mid,
        feasible: null,
        bestCandidate: decision.bestCandidate,
        answer: null,
        calculation: null,
        reason: 'Probe the middle of the remaining answer range.',
        eliminatedFrom: null,
        eliminatedTo: null,
        remainingFrom: decision.low,
        remainingTo: decision.high,
        iteration: decision.iteration,
        validSearch: !(
          options.demo === 'generic-monotonic' &&
          options.pattern === 'non-monotonic'
        ),
      }),
    })

    steps.push({
      id: `bsa-check-${decision.iteration}`,
      title: `Check can(${decision.mid})`,
      explanation: check.reason,
      detail: check.calculation,
      array: remainingValues,
      highlighted:
        candidates.length > 0
          ? highlightedIndices(candidates, decision.low, decision.high)
          : undefined,
      compared: midIndex === undefined ? undefined : [midIndex],
      found: check.feasible && midIndex !== undefined ? [midIndex] : undefined,
      meta: baseMeta(options, {
        phase: 'check',
        searchPattern: pattern,
        low: decision.low,
        high: decision.high,
        mid: decision.mid,
        candidate: decision.mid,
        feasible: check.feasible,
        bestCandidate: check.feasible ? decision.mid : decision.bestCandidate,
        answer: null,
        calculation: check.calculation,
        reason: check.reason,
        required: check.required,
        allowed: check.allowed,
        eliminatedFrom: null,
        eliminatedTo: null,
        remainingFrom: decision.low,
        remainingTo: decision.high,
        iteration: decision.iteration,
        validSearch: !(
          options.demo === 'generic-monotonic' &&
          options.pattern === 'non-monotonic'
        ),
      }),
    })

    steps.push({
      id: `bsa-discard-${decision.iteration}`,
      title: check.feasible
        ? pattern === 'minimum-feasible'
          ? `Keep ${decision.mid} and search smaller`
          : `Keep ${decision.mid} and search larger`
        : pattern === 'minimum-feasible'
          ? `Discard ${decision.mid} and smaller`
          : `Discard ${decision.mid} and larger`,
      explanation: discardExplanation(pattern, decision, check.feasible),
      detail:
        decision.eliminatedFrom === null || decision.eliminatedTo === null
          ? `Remaining range is [${decision.nextLow}..${decision.nextHigh}].`
          : `Eliminated [${decision.eliminatedFrom}..${decision.eliminatedTo}]. Remaining [${decision.nextLow}..${decision.nextHigh}].`,
      array: remainingValues,
      highlighted:
        candidates.length > 0
          ? highlightedIndices(candidates, decision.nextLow, decision.nextHigh)
          : undefined,
      eliminated:
        candidates.length > 0 &&
        decision.eliminatedFrom !== null &&
        decision.eliminatedTo !== null
          ? highlightedIndices(
              candidates,
              decision.eliminatedFrom,
              decision.eliminatedTo,
            )
          : undefined,
      meta: baseMeta(options, {
        phase: 'discard',
        searchPattern: pattern,
        low: decision.nextLow,
        high: decision.nextHigh,
        mid: decision.mid,
        candidate: decision.mid,
        feasible: check.feasible,
        bestCandidate: decision.bestCandidate,
        answer: null,
        calculation: check.calculation,
        reason: discardExplanation(pattern, decision, check.feasible),
        eliminatedFrom: decision.eliminatedFrom,
        eliminatedTo: decision.eliminatedTo,
        remainingFrom: decision.nextLow,
        remainingTo: decision.nextHigh,
        iteration: decision.iteration,
        validSearch: !(
          options.demo === 'generic-monotonic' &&
          options.pattern === 'non-monotonic'
        ),
      }),
    })
  }

  const answerIndex =
    search.answer !== null && candidates.length > 0
      ? search.answer - initialLow
      : undefined

  if (!search.found || search.answer === null) {
    steps.push({
      id: 'bsa-none',
      title: 'No feasible answer',
      explanation:
        'The search range collapsed, and the remaining candidate is not feasible. No answer exists inside the chosen bounds.',
      detail: `Checked the final candidate ${search.low}.`,
      array: candidates.length > 0 ? candidates : [...problemValues],
      meta: baseMeta(options, {
        phase: 'none-feasible',
        searchPattern: pattern,
        low: search.low,
        high: search.high,
        mid: search.low,
        candidate: search.low,
        feasible: false,
        bestCandidate: null,
        answer: null,
        calculation: null,
        reason: 'No feasible candidate exists in the search range.',
        eliminatedFrom: null,
        eliminatedTo: null,
        remainingFrom: search.low,
        remainingTo: search.high,
        validSearch: true,
      }),
    })
    return steps
  }

  const finalCheck = evaluateDemoCandidate(options, search.answer)
  const nonMonotonic =
    options.demo === 'generic-monotonic' && options.pattern === 'non-monotonic'

  steps.push({
    id: 'bsa-complete',
    title: nonMonotonic
      ? `Binary search stopped at ${search.answer}`
      : `${answerLabel} = ${search.answer}`,
    explanation: nonMonotonic
      ? `The procedure returned ${search.answer}, but the feasibility labels are not monotonic, so this value may not be the true boundary.`
      : `${finalCheck.reason} The search converged after ${search.iterations} decision${search.iterations === 1 ? '' : 's'}.`,
    detail: finalCheck.calculation,
    array: candidates.length > 0 ? candidates : [...problemValues],
    found: answerIndex === undefined ? undefined : [answerIndex],
    highlighted:
      candidates.length > 0 && answerIndex !== undefined
        ? [answerIndex]
        : undefined,
    meta: baseMeta(options, {
      phase: 'complete',
      searchPattern: pattern,
      low: search.low,
      high: search.high,
      mid: search.answer,
      candidate: search.answer,
      feasible: finalCheck.feasible,
      bestCandidate: search.answer,
      answer: search.answer,
      calculation: finalCheck.calculation,
      reason: finalCheck.reason,
      required: finalCheck.required,
      allowed: finalCheck.allowed,
      eliminatedFrom: null,
      eliminatedTo: null,
      remainingFrom: search.low,
      remainingTo: search.high,
      iterations: search.iterations,
      validSearch: !nonMonotonic,
    }),
  })

  return steps
}

function discardExplanation(
  pattern: SearchPattern,
  decision: SearchDecision,
  feasible: boolean,
): string {
  if (pattern === 'minimum-feasible') {
    return feasible
      ? `${decision.mid} is feasible, so the first feasible answer is ${decision.mid} or smaller. Set high = ${decision.mid}.`
      : `${decision.mid} is infeasible, so every smaller value is also infeasible. Set low = ${decision.mid + 1}.`
  }
  return feasible
    ? `${decision.mid} is feasible, so the last feasible answer is ${decision.mid} or larger. Set low = ${decision.mid}.`
    : `${decision.mid} is infeasible, so every larger value is also infeasible. Set high = ${decision.mid - 1}.`
}

export function buildBinarySearchOnAnswerSteps(
  options: BinarySearchOnAnswerStepOptions,
): VisualizationStep[] {
  try {
    if (options.demo === 'min-eating-speed') {
      const piles = clone(options.piles)
      minEatingSpeed(piles, options.hours)
      const { low, high } = eatingSpeedBounds(piles)
      const search = findMinimumFeasibleSearch(low, high, (speed) => {
        return hoursNeededAtSpeed(piles, speed).hours <= options.hours
      })
      return buildSearchSteps(
        { ...options, piles },
        search,
        low,
        high,
        piles,
        'Minimum eating speed',
      )
    }

    if (options.demo === 'shipping-capacity') {
      const weights = clone(options.weights)
      minShippingCapacity(weights, options.days)
      const { low, high } = shippingCapacityBounds(weights)
      const search = findMinimumFeasibleSearch(low, high, (capacity) => {
        const check = checkShippingCapacity(weights, options.days, capacity)
        return check.feasible
      })
      return buildSearchSteps(
        { ...options, weights },
        search,
        low,
        high,
        weights,
        'Minimum shipping capacity',
      )
    }

    if (options.demo === 'split-array') {
      const values = clone(options.values)
      splitArrayLargestSum(values, options.groups)
      const { low, high } = splitArrayBounds(values)
      const search = findMinimumFeasibleSearch(low, high, (maxSum) => {
        return checkSplitArray(values, options.groups, maxSum).feasible
      })
      return buildSearchSteps(
        { ...options, values },
        search,
        low,
        high,
        values,
        'Minimum largest sum',
      )
    }

    const search = searchGenericMonotonic(
      options.low,
      options.high,
      options.threshold,
      options.pattern,
    )
    return buildSearchSteps(
      options,
      search,
      options.low,
      options.high,
      rangeArray(options.low, options.high),
      options.pattern === 'true-to-false'
        ? 'Last feasible answer'
        : 'First feasible answer',
    )
  } catch (error) {
    const message =
      error instanceof BinarySearchOnAnswerError || error instanceof Error
        ? error.message
        : 'Invalid binary-search-on-answer input.'
    if (options.demo === 'min-eating-speed') {
      return invalidSteps(message, options.piles)
    }
    if (options.demo === 'shipping-capacity') {
      return invalidSteps(message, options.weights)
    }
    if (options.demo === 'split-array') {
      return invalidSteps(message, options.values)
    }
    return invalidSteps(message)
  }
}

export function buildMonotonicExplorerSteps(
  options: MonotonicExplorerStepOptions,
): VisualizationStep[] {
  return buildBinarySearchOnAnswerSteps({
    demo: 'generic-monotonic',
    low: options.low,
    high: options.high,
    threshold: options.threshold,
    pattern: options.pattern,
  })
}

export function runMonotonicExplorer(
  options: MonotonicExplorerStepOptions,
): {
  search: FeasibilitySearchResult
  valid: boolean
  patternLabels: string
  note: string
} {
  const can = monotonicCan(options.pattern, options.threshold)
  const search =
    options.pattern === 'true-to-false'
      ? findMaximumFeasibleSearch(options.low, options.high, can)
      : findMinimumFeasibleSearch(options.low, options.high, can)

  const labels: string[] = []
  for (let value = options.low; value <= options.high; value += 1) {
    labels.push(can(value) ? 'T' : 'F')
  }

  if (options.pattern === 'false-to-true') {
    return {
      search,
      valid: true,
      patternLabels: labels.join(' '),
      note: 'Feasibility switches from false to true once. Binary search can find the first true value.',
    }
  }
  if (options.pattern === 'true-to-false') {
    return {
      search,
      valid: true,
      patternLabels: labels.join(' '),
      note: 'Feasibility switches from true to false once. Binary search can find the last true value.',
    }
  }
  return {
    search,
    valid: false,
    patternLabels: labels.join(' '),
    note: 'Feasibility changes more than once. Binary search is not valid for this pattern because a discarded half may still contain the answer.',
  }
}
