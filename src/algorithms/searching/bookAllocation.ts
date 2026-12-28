/**
 * Book Allocation Problem — Minimize the Maximum Pages.
 *
 * Allocate books to exactly k students. Books stay in original order, every
 * book is used once, and each student receives a contiguous non-empty
 * sequence. Minimize the maximum pages assigned to any student.
 *
 * The search space is the candidate maximum workload, not a book index.
 * A greedy scan answers "can the books be allocated with this page limit
 * using at most k students?" That check is monotonic: infeasible limits
 * are a false…false true…true prefix, so the first feasible value is the
 * answer.
 *
 * Public solvers never mutate the input array. Running totals use safe
 * integer addition so large page counts cannot silently overflow.
 */

import {
  findMinimumFeasibleSearch,
  lowerMidpoint,
} from './binarySearchOnAnswer'

export class BookAllocationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BookAllocationError'
  }
}

export type AllocationDecision = {
  readonly index: number
  readonly pages: number
  readonly student: number
  readonly previousTotal: number
  readonly runningTotal: number
  readonly remainingCapacity: number | null
  readonly startedNewGroup: boolean
  readonly fits: boolean
  readonly reason: string
}

export type StudentLoad = {
  readonly student: number
  readonly startIndex: number
  readonly endIndex: number
  readonly books: readonly number[]
  readonly total: number
}

export type GreedyAllocationResult = {
  readonly feasible: boolean
  readonly students: number
  readonly maxPages: number
  readonly studentsRequired: number
  readonly pages: readonly number[]
  readonly groups: readonly StudentLoad[]
  readonly decisions: readonly AllocationDecision[]
  readonly groupTriggerIndex: number | null
  readonly groupTriggerPages: number | null
  readonly reason: string
}

export type BookAllocationSearchDecision = {
  readonly iteration: number
  readonly low: number
  readonly high: number
  readonly mid: number
  readonly feasible: boolean
  readonly nextLow: number
  readonly nextHigh: number
  readonly bestCandidate: number | null
  readonly allocation: GreedyAllocationResult
}

export type BookAllocationResult = {
  readonly answer: number
  readonly students: number
  readonly pages: readonly number[]
  readonly low: number
  readonly high: number
  readonly groups: readonly StudentLoad[]
  readonly decisions: readonly BookAllocationSearchDecision[]
  readonly iterations: number
}

export type FeasibilitySample = {
  readonly maxPages: number
  readonly feasible: boolean
  readonly studentsRequired: number
  readonly groupTotals: readonly number[]
}

export const BOOK_ALLOCATION_DEFAULT_PAGES = [12, 34, 67, 90] as const
export const BOOK_ALLOCATION_DEFAULT_STUDENTS = 2
export const BOOK_ALLOCATION_SECOND_PAGES = [10, 20, 30, 40] as const

export const BOOK_ALLOCATION_PRESETS = [
  {
    id: 'lesson',
    label: 'Lesson [12, 34, 67, 90] · 2 students',
    pages: BOOK_ALLOCATION_DEFAULT_PAGES,
    students: BOOK_ALLOCATION_DEFAULT_STUDENTS,
  },
  {
    id: 'second',
    label: '[10, 20, 30, 40] · 2 students',
    pages: BOOK_ALLOCATION_SECOND_PAGES,
    students: 2,
  },
  {
    id: 'one-student',
    label: 'One student · k = 1',
    pages: BOOK_ALLOCATION_DEFAULT_PAGES,
    students: 1,
  },
  {
    id: 'one-book-each',
    label: 'One book each · k = 4',
    pages: BOOK_ALLOCATION_DEFAULT_PAGES,
    students: 4,
  },
  {
    id: 'zeros',
    label: 'Zero-page books [0, 0, 10] · 2 students',
    pages: [0, 0, 10] as const,
    students: 2,
  },
] as const

const UTILITY_SEARCH_SPAN = 1_000_000_000

function clone(values: readonly number[]): number[] {
  return [...values]
}

function assertSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new BookAllocationError(`${label} must be a safe integer.`)
  }
}

function safeAdd(left: number, right: number, label: string): number {
  const sum = left + right
  if (!Number.isSafeInteger(sum)) {
    throw new BookAllocationError(`Integer overflow while summing ${label}.`)
  }
  return sum
}

export function maxPagesInBooks(pages: readonly number[]): number {
  if (pages.length === 0) {
    throw new BookAllocationError('The book array must not be empty.')
  }
  let current = pages[0]!
  for (let i = 1; i < pages.length; i += 1) {
    const value = pages[i]!
    if (value > current) {
      current = value
    }
  }
  return current
}

export function sumPages(pages: readonly number[]): number {
  let total = 0
  for (const value of pages) {
    total = safeAdd(total, value, 'book pages')
  }
  return total
}

function assertPages(pages: readonly number[]): void {
  if (pages.length === 0) {
    throw new BookAllocationError('The book array must not be empty.')
  }
  for (const pagesValue of pages) {
    assertSafeInteger(pagesValue, 'Page count')
    if (pagesValue < 0) {
      throw new BookAllocationError(
        'Each book must have a non-negative integer page count.',
      )
    }
  }
}

function assertStudents(students: number, bookCount: number): void {
  assertSafeInteger(students, 'Student count')
  if (students < 1) {
    throw new BookAllocationError('k must be a positive integer.')
  }
  if (students > bookCount) {
    throw new BookAllocationError(
      `Cannot give ${students} students at least one book when there are only ${bookCount} book${bookCount === 1 ? '' : 's'}.`,
    )
  }
}

function assertMaxPages(maxPages: number): void {
  assertSafeInteger(maxPages, 'Candidate maximum pages')
  if (maxPages < 0) {
    throw new BookAllocationError(
      'Candidate maximum pages must be a non-negative integer.',
    )
  }
}

function formatPages(values: readonly number[]): string {
  return `[${values.join(', ')}]`
}

function toGroup(
  student: number,
  startIndex: number,
  books: readonly number[],
  total: number,
): StudentLoad {
  return {
    student,
    startIndex,
    endIndex: startIndex + books.length - 1,
    books: [...books],
    total,
  }
}

/**
 * Expand a feasible contiguous partition into exactly `students` non-empty
 * groups without increasing the maximum group sum. Extra students receive
 * a book split from a group that still holds more than one book.
 */
export function expandAllocationToExactlyK(
  groups: readonly StudentLoad[],
  students: number,
): StudentLoad[] {
  const next: {
    student: number
    startIndex: number
    endIndex: number
    books: number[]
    total: number
  }[] = groups.map((group) => ({
    student: group.student,
    startIndex: group.startIndex,
    endIndex: group.endIndex,
    books: [...group.books],
    total: group.total,
  }))

  while (next.length < students) {
    let splitAt = -1
    for (let i = next.length - 1; i >= 0; i -= 1) {
      if (next[i]!.books.length > 1) {
        splitAt = i
        break
      }
    }
    if (splitAt < 0) {
      throw new BookAllocationError(
        'Cannot form exactly k non-empty student groups from this allocation.',
      )
    }

    const source = next[splitAt]!
    const moved = source.books[source.books.length - 1]!
    const remainingBooks = source.books.slice(0, -1)
    const remainingTotal = source.total - moved
    next[splitAt] = {
      student: source.student,
      startIndex: source.startIndex,
      endIndex: source.startIndex + remainingBooks.length - 1,
      books: remainingBooks,
      total: remainingTotal,
    }
    next.splice(splitAt + 1, 0, {
      student: source.student + 1,
      startIndex: source.endIndex,
      endIndex: source.endIndex,
      books: [moved],
      total: moved,
    })
  }

  return next.map((group, index) =>
    toGroup(index + 1, group.startIndex, group.books, group.total),
  )
}

function allocateGreedy(
  pages: readonly number[],
  students: number,
  maxPages: number,
): GreedyAllocationResult {
  const snapshot = clone(pages)
  const decisions: AllocationDecision[] = []
  const groups: StudentLoad[] = []

  let currentBooks: number[] = []
  let currentStart = 0
  let currentTotal = 0
  let groupTriggerIndex: number | null = null
  let groupTriggerPages: number | null = null

  for (let index = 0; index < snapshot.length; index += 1) {
    const pagesValue = snapshot[index]!
    const student = groups.length + 1
    const previousTotal = currentTotal

    if (pagesValue > maxPages) {
      decisions.push({
        index,
        pages: pagesValue,
        student,
        previousTotal,
        runningTotal: previousTotal,
        remainingCapacity: maxPages - previousTotal,
        startedNewGroup: false,
        fits: false,
        reason: `Book ${index + 1} has ${pagesValue} pages, which is more than the candidate limit ${maxPages}. No student can take this book.`,
      })
      return {
        feasible: false,
        students,
        maxPages,
        studentsRequired: snapshot.length + 1,
        pages: snapshot,
        groups: [],
        decisions,
        groupTriggerIndex: index,
        groupTriggerPages: pagesValue,
        reason: `A single book with ${pagesValue} pages exceeds the candidate limit ${maxPages}.`,
      }
    }

    if (currentBooks.length === 0) {
      currentBooks = [pagesValue]
      currentStart = index
      currentTotal = pagesValue
      decisions.push({
        index,
        pages: pagesValue,
        student,
        previousTotal: 0,
        runningTotal: currentTotal,
        remainingCapacity: maxPages - currentTotal,
        startedNewGroup: groups.length > 0,
        fits: true,
        reason:
          groups.length === 0
            ? `Give book ${index + 1} (${pagesValue} pages) to student 1. Running total = ${currentTotal}. Remaining capacity = ${maxPages - currentTotal}.`
            : `Book ${index + 1} (${pagesValue} pages) starts student ${student} because it cannot join the previous student without exceeding ${maxPages}.`,
      })
      if (groups.length > 0 && groupTriggerIndex === null) {
        groupTriggerIndex = index
        groupTriggerPages = pagesValue
      }
      continue
    }

    const nextTotal = safeAdd(currentTotal, pagesValue, 'student workload')
    if (nextTotal <= maxPages) {
      currentBooks.push(pagesValue)
      currentTotal = nextTotal
      decisions.push({
        index,
        pages: pagesValue,
        student,
        previousTotal,
        runningTotal: currentTotal,
        remainingCapacity: maxPages - currentTotal,
        startedNewGroup: false,
        fits: true,
        reason: `Book ${index + 1} (${pagesValue} pages) fits with student ${student}: ${previousTotal} + ${pagesValue} = ${currentTotal} ≤ ${maxPages}. Remaining capacity = ${maxPages - currentTotal}.`,
      })
      continue
    }

    groups.push(toGroup(student, currentStart, currentBooks, currentTotal))
    currentBooks = [pagesValue]
    currentStart = index
    currentTotal = pagesValue
    if (groupTriggerIndex === null) {
      groupTriggerIndex = index
      groupTriggerPages = pagesValue
    }
    decisions.push({
      index,
      pages: pagesValue,
      student: student + 1,
      previousTotal: 0,
      runningTotal: currentTotal,
      remainingCapacity: maxPages - currentTotal,
      startedNewGroup: true,
      fits: false,
      reason: `Book ${index + 1} (${pagesValue} pages) does not fit: ${previousTotal} + ${pagesValue} = ${nextTotal} > ${maxPages}. Assign it to student ${student + 1}.`,
    })
  }

  if (currentBooks.length > 0) {
    groups.push(
      toGroup(groups.length + 1, currentStart, currentBooks, currentTotal),
    )
  }

  const studentsRequired = groups.length
  const feasible = studentsRequired <= students
  const reason = feasible
    ? studentsRequired === students
      ? `Greedy allocation uses ${studentsRequired} student${studentsRequired === 1 ? '' : 's'}, which matches k = ${students}. Candidate limit ${maxPages} is feasible.`
      : `Greedy allocation uses ${studentsRequired} student${studentsRequired === 1 ? '' : 's'}, which is at most k = ${students}. Because k ≤ n, those groups can be split into exactly ${students} non-empty groups without increasing the maximum workload. Candidate limit ${maxPages} is feasible.`
    : `Greedy allocation needs ${studentsRequired} students to keep every workload at most ${maxPages}, which is more than k = ${students}.`

  return {
    feasible,
    students,
    maxPages,
    studentsRequired,
    pages: snapshot,
    groups,
    decisions,
    groupTriggerIndex,
    groupTriggerPages,
    reason,
  }
}

/**
 * Greedy feasibility check for a candidate maximum workload.
 *
 * Feasible means the books can be packed into at most `students` contiguous
 * non-empty groups. Exactly `students` groups is not required: with k ≤ n
 * and non-negative pages, a feasible packing into fewer groups can be split
 * into exactly k groups without raising the maximum sum.
 */
export function canAllocateBooks(
  pages: readonly number[],
  students: number,
  maxPages: number,
): boolean {
  return inspectGreedyAllocation(pages, students, maxPages).feasible
}

export function inspectGreedyAllocation(
  pages: readonly number[],
  students: number,
  maxPages: number,
): GreedyAllocationResult {
  assertPages(pages)
  assertStudents(students, pages.length)
  assertMaxPages(maxPages)
  return allocateGreedy(pages, students, maxPages)
}

export function bookAllocationBounds(pages: readonly number[]): {
  low: number
  high: number
} {
  assertPages(pages)
  const snapshot = clone(pages)
  return { low: maxPagesInBooks(snapshot), high: sumPages(snapshot) }
}

function maxSearchIterations(low: number, high: number): number {
  const span = high - low + 1
  return Math.ceil(Math.log2(span + 1)) + 8
}

function searchMinimumWorkload(
  pages: readonly number[],
  students: number,
): BookAllocationResult {
  const snapshot = clone(pages)
  const { low: lowStart, high: highStart } = bookAllocationBounds(snapshot)
  let low = lowStart
  let high = highStart
  const decisions: BookAllocationSearchDecision[] = []
  const iterationLimit = maxSearchIterations(lowStart, highStart)
  let bestCandidate: number | null = null

  while (low < high) {
    if (decisions.length >= iterationLimit) {
      throw new BookAllocationError(
        'Search did not converge; a midpoint or bound update is looping.',
      )
    }

    const mid = lowerMidpoint(low, high)
    const allocation = allocateGreedy(snapshot, students, mid)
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
      allocateGreedy(snapshot, students, candidate).feasible,
    )
    if (!utility.found || utility.answer !== low) {
      throw new BookAllocationError(
        'Minimum-feasible search did not converge on the expected workload.',
      )
    }
  }

  const finalGreedy = allocateGreedy(snapshot, students, low)
  if (!finalGreedy.feasible) {
    throw new BookAllocationError(
      'No feasible maximum workload exists for this input.',
    )
  }

  return {
    answer: low,
    students,
    pages: snapshot,
    low,
    high,
    groups: expandAllocationToExactlyK(finalGreedy.groups, students),
    decisions,
    iterations: decisions.length,
  }
}

/**
 * Minimize the maximum pages assigned to any of `students` students.
 *
 * Special cases that still respect the search bounds:
 * - k = 1: one student receives every book, so the answer is the total sum.
 * - k = n: each student receives exactly one book, so the answer is the
 *   largest single book.
 */
export function allocateBooks(
  pages: readonly number[],
  students: number,
): number {
  return bookAllocationSearch(pages, students).answer
}

export function bookAllocationSearch(
  pages: readonly number[],
  students: number,
): BookAllocationResult {
  assertPages(pages)
  assertStudents(students, pages.length)
  return searchMinimumWorkload(clone(pages), students)
}

function prefixSums(pages: readonly number[]): number[] {
  const prefix = [0]
  let total = 0
  for (const value of pages) {
    total = safeAdd(total, value, 'prefix pages')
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
export function allocateBooksBruteForce(
  pages: readonly number[],
  students: number,
): number {
  assertPages(pages)
  assertStudents(students, pages.length)
  if (pages.length > 16) {
    throw new BookAllocationError(
      'Brute-force allocation is limited to at most 16 books.',
    )
  }

  const snapshot = clone(pages)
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

  walk(0, students, 0)
  if (!Number.isFinite(best)) {
    throw new BookAllocationError('No contiguous allocation exists.')
  }
  return best
}

export function monotonicFeasibilityTable(
  pages: readonly number[],
  students: number,
  limits?: readonly number[],
): FeasibilitySample[] {
  assertPages(pages)
  assertStudents(students, pages.length)
  const { low, high } = bookAllocationBounds(pages)
  const answer = allocateBooks(pages, students)
  const samples =
    limits && limits.length > 0
      ? [...limits]
      : defaultMonotonicLimits(low, high, answer)

  return samples.map((maxPages) => {
    const allocation = inspectGreedyAllocation(pages, students, maxPages)
    return {
      maxPages,
      feasible: allocation.feasible,
      studentsRequired: allocation.studentsRequired,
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

export function tryAllocateBooks(
  pages: readonly number[],
  students: number,
): { ok: true; result: number } | { ok: false; error: string } {
  try {
    return { ok: true, result: allocateBooks(pages, students) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : 'Invalid book-allocation input.',
    }
  }
}

export function tryInspectGreedyAllocation(
  pages: readonly number[],
  students: number,
  maxPages: number,
): { ok: true; result: GreedyAllocationResult } | { ok: false; error: string } {
  try {
    return {
      ok: true,
      result: inspectGreedyAllocation(pages, students, maxPages),
    }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Invalid greedy-allocation input.',
    }
  }
}

export function formatBookPages(values: readonly number[]): string {
  return formatPages(values)
}
