/**
 * Step generators for Book Allocation visualizations.
 *
 * Steps are produced from actual algorithm execution. Each frame stores
 * immutable snapshots so playback scrubbing is safe. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  BOOK_ALLOCATION_DEFAULT_PAGES,
  BOOK_ALLOCATION_DEFAULT_STUDENTS,
  BookAllocationError,
  bookAllocationBounds,
  bookAllocationSearch,
  expandAllocationToExactlyK,
  inspectGreedyAllocation,
  monotonicFeasibilityTable,
  type AllocationDecision,
  type GreedyAllocationResult,
  type StudentLoad,
} from './bookAllocation'

export type BookAllocationPhase =
  | 'initialize'
  | 'choose-mid'
  | 'allocate'
  | 'check'
  | 'discard'
  | 'complete'
  | 'invalid'

export type BookAllocationStepOptions = {
  pages: readonly number[]
  students: number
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

function serializeGroups(groups: readonly StudentLoad[]): string {
  return JSON.stringify(
    groups.map((group) => ({
      student: group.student,
      books: group.books,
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
      id: 'books-invalid',
      title: 'Invalid input',
      explanation: message,
      detail: 'Fix the page array or student count, then run the visualization again.',
      array: [...values],
      meta: {
        phase: 'invalid',
        error: message,
      },
    },
  ]
}

function allocationMeta(
  allocation: GreedyAllocationResult | null,
  decision: AllocationDecision | null,
  groups: readonly StudentLoad[] | null,
): Record<string, string | number | boolean | null> {
  if (!allocation) {
    return {
      candidate: null,
      currentIndex: null,
      currentPages: null,
      currentStudent: null,
      runningTotal: null,
      remainingCapacity: null,
      startedNewGroup: null,
      fits: null,
      studentsRequired: 0,
      groupTriggerIndex: null,
      groupTriggerPages: null,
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
    candidate: allocation.maxPages,
    currentIndex: decision?.index ?? null,
    currentPages: decision?.pages ?? null,
    currentStudent: decision?.student ?? null,
    runningTotal: decision?.runningTotal ?? null,
    remainingCapacity: decision?.remainingCapacity ?? null,
    startedNewGroup: decision?.startedNewGroup ?? null,
    fits: decision?.fits ?? null,
    studentsRequired:
      decision === null
        ? allocation.studentsRequired
        : visibleGroups.length,
    groupTriggerIndex: allocation.groupTriggerIndex,
    groupTriggerPages: allocation.groupTriggerPages,
    groups: serializeGroups(visibleGroups),
    feasible: allocation.feasible,
    reason: decision?.reason ?? allocation.reason,
  }
}

function groupsFromDecisions(
  decisions: readonly AllocationDecision[],
  throughIndex: number,
): StudentLoad[] {
  const groups: StudentLoad[] = []
  let currentBooks: number[] = []
  let currentStart = 0
  let currentTotal = 0
  let currentStudent = 1

  for (const decision of decisions) {
    if (decision.index > throughIndex) {
      break
    }
    if (!decision.fits && !decision.startedNewGroup) {
      break
    }
    if (decision.startedNewGroup && currentBooks.length > 0) {
      groups.push({
        student: currentStudent,
        startIndex: currentStart,
        endIndex: currentStart + currentBooks.length - 1,
        books: [...currentBooks],
        total: currentTotal,
      })
      currentStudent = decision.student
      currentBooks = [decision.pages]
      currentStart = decision.index
      currentTotal = decision.runningTotal
      continue
    }
    if (currentBooks.length === 0) {
      currentStart = decision.index
      currentStudent = decision.student
    }
    currentBooks.push(decision.pages)
    currentTotal = decision.runningTotal
  }

  if (currentBooks.length > 0) {
    groups.push({
      student: currentStudent,
      startIndex: currentStart,
      endIndex: currentStart + currentBooks.length - 1,
      books: [...currentBooks],
      total: currentTotal,
    })
  }

  return groups
}

function baseMeta(
  options: BookAllocationStepOptions,
  pages: readonly number[],
  extra: Record<string, string | number | boolean | null>,
): VisualizationStep['meta'] {
  return {
    pages: serializeNumberList(pages),
    students: options.students,
    ...extra,
  }
}

export function buildBookAllocationSteps(
  options: BookAllocationStepOptions = {
    pages: BOOK_ALLOCATION_DEFAULT_PAGES,
    students: BOOK_ALLOCATION_DEFAULT_STUDENTS,
  },
): VisualizationStep[] {
  try {
    const original = clone(options.pages)
    const result = bookAllocationSearch(original, options.students)
    const { low: boundLow, high: boundHigh } = bookAllocationBounds(original)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'books-init',
      title: 'Search the minimum feasible maximum workload',
      explanation: `Lower bound = max(pages) = ${boundLow}. Upper bound = sum(pages) = ${boundHigh}. The search keeps the first feasible page limit.`,
      detail:
        'The answer cannot be smaller than the thickest book, and giving every book to one student always works when k = 1. For larger k the total sum is still a safe upper bound.',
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
        id: `books-mid-${decision.iteration}`,
        title: `Choose lower midpoint ${decision.mid}`,
        explanation: `low = ${decision.low}, high = ${decision.high}. Lower midpoint = ${decision.low} + floor((${decision.high} − ${decision.low}) / 2) = ${decision.mid}.`,
        detail:
          'The next greedy scan tests whether the books can be allocated with this maximum workload using at most k students.',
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
          group.books.map((_, bookOffset) => group.startIndex + bookOffset),
        )
        steps.push({
          id: `books-allocate-${decision.iteration}-${place.index}`,
          title: place.fits
            ? place.startedNewGroup
              ? `Start student ${place.student} with book ${place.index + 1}`
              : `Assign book ${place.index + 1} to student ${place.student}`
            : place.startedNewGroup
              ? `Book ${place.index + 1} starts student ${place.student}`
              : `Book ${place.index + 1} cannot fit`,
          explanation: place.reason,
          detail: `Candidate limit ${decision.mid}. Student ${place.student} now holds ${place.runningTotal} pages.`,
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
        id: `books-check-${decision.iteration}`,
        title: decision.feasible
          ? `Limit ${decision.mid} is feasible`
          : `Limit ${decision.mid} is infeasible`,
        explanation: decision.allocation.reason,
        detail: `Greedy packing used ${decision.allocation.studentsRequired} student${decision.allocation.studentsRequired === 1 ? '' : 's'}; k = ${options.students}. Feasibility requires at most k groups.`,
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
        id: `books-discard-${decision.iteration}`,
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

    const finalGreedy = inspectGreedyAllocation(
      original,
      options.students,
      result.answer,
    )
    const exactGroups = expandAllocationToExactlyK(
      finalGreedy.groups,
      options.students,
    )
    steps.push({
      id: 'books-complete',
      title: `Minimum maximum pages = ${result.answer}`,
      explanation: `The first feasible limit is ${result.answer}. One optimal allocation uses exactly ${options.students} student${options.students === 1 ? '' : 's'}.`,
      detail: exactGroups
        .map(
          (group) =>
            `Student ${group.student}: ${JSON.stringify(group.books)} → ${group.total} pages.`,
        )
        .join(' '),
      array: original,
      found: original.map((_, index) => index),
      meta: baseMeta(options, original, {
        phase: 'complete',
        ...allocationMeta(finalGreedy, null, exactGroups),
        feasible: true,
        reason: finalGreedy.reason,
        studentsRequired: exactGroups.length,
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
      error instanceof BookAllocationError || error instanceof Error
        ? error.message
        : 'Invalid book-allocation input.'
    return invalidSteps(message, options.pages)
  }
}

export function buildFeasibilityExplorerSteps(
  pages: readonly number[],
  students: number,
  maxPages: number,
): VisualizationStep[] {
  try {
    const original = clone(pages)
    const allocation = inspectGreedyAllocation(original, students, maxPages)
    const steps: VisualizationStep[] = []

    steps.push({
      id: 'books-explore-start',
      title: `Test candidate limit ${maxPages}`,
      explanation: `Allocate ${JSON.stringify(original)} with at most ${students} students and maximum workload ${maxPages}.`,
      detail: 'This explorer runs the greedy check only. It does not search.',
      array: original,
      meta: {
        phase: 'initialize',
        pages: serializeNumberList(original),
        students,
        candidate: maxPages,
        currentIndex: null,
        currentPages: null,
        currentStudent: null,
        runningTotal: null,
        remainingCapacity: maxPages,
        startedNewGroup: null,
        fits: null,
        studentsRequired: 0,
        groupTriggerIndex: null,
        groupTriggerPages: null,
        groups: serializeGroups([]),
        feasible: null,
        reason: 'Start with student 1 and the first book.',
      },
    })

    for (const place of allocation.decisions) {
      const visibleGroups = groupsFromDecisions(
        allocation.decisions,
        place.index,
      )
      steps.push({
        id: `books-explore-allocate-${place.index}`,
        title: place.fits
          ? `Assign book ${place.index + 1}`
          : place.startedNewGroup
            ? `Open a new student for book ${place.index + 1}`
            : `Book ${place.index + 1} exceeds the limit`,
        explanation: place.reason,
        array: original,
        active: [place.index],
        meta: {
          phase: 'allocate',
          pages: serializeNumberList(original),
          students,
          candidate: maxPages,
          currentIndex: place.index,
          currentPages: place.pages,
          currentStudent: place.student,
          runningTotal: place.runningTotal,
          remainingCapacity: place.remainingCapacity,
          startedNewGroup: place.startedNewGroup,
          fits: place.fits,
          studentsRequired: visibleGroups.length,
          groupTriggerIndex: allocation.groupTriggerIndex,
          groupTriggerPages: allocation.groupTriggerPages,
          groups: serializeGroups(visibleGroups),
          feasible: null,
          reason: place.reason,
        },
      })
    }

    steps.push({
      id: 'books-explore-result',
      title: allocation.feasible
        ? `Limit ${maxPages} is feasible`
        : `Limit ${maxPages} is infeasible`,
      explanation: allocation.reason,
      array: original,
      meta: {
        phase: 'complete',
        pages: serializeNumberList(original),
        students,
        candidate: maxPages,
        currentIndex: null,
        currentPages: null,
        currentStudent: null,
        runningTotal: null,
        remainingCapacity: null,
        startedNewGroup: null,
        fits: null,
        studentsRequired: allocation.studentsRequired,
        groupTriggerIndex: allocation.groupTriggerIndex,
        groupTriggerPages: allocation.groupTriggerPages,
        groups: serializeGroups(allocation.groups),
        feasible: allocation.feasible,
        reason: allocation.reason,
      },
    })

    return steps
  } catch (error) {
    const message =
      error instanceof BookAllocationError || error instanceof Error
        ? error.message
        : 'Invalid feasibility-explorer input.'
    return invalidSteps(message, pages)
  }
}

export function runFeasibilityExplorer(
  pages: readonly number[],
  students: number,
  maxPages: number,
): {
  allocation: GreedyAllocationResult
  table: ReturnType<typeof monotonicFeasibilityTable>
} {
  const allocation = inspectGreedyAllocation(pages, students, maxPages)
  return {
    allocation,
    table: monotonicFeasibilityTable(pages, students),
  }
}
