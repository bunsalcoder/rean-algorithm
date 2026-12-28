import { describe, expect, it } from 'vitest'
import {
  findMinimumFeasible,
  lowerMidpoint,
} from './binarySearchOnAnswer'
import {
  BOOK_ALLOCATION_DEFAULT_PAGES,
  BOOK_ALLOCATION_DEFAULT_STUDENTS,
  BOOK_ALLOCATION_SECOND_PAGES,
  BookAllocationError,
  allocateBooks,
  allocateBooksBruteForce,
  bookAllocationBounds,
  bookAllocationSearch,
  canAllocateBooks,
  expandAllocationToExactlyK,
  inspectGreedyAllocation,
  maxPagesInBooks,
  monotonicFeasibilityTable,
  sumPages,
} from './bookAllocation'
import {
  buildBookAllocationSteps,
  buildFeasibilityExplorerSteps,
} from './bookAllocationSteps'

function expectInvalid(fn: () => unknown) {
  expect(fn).toThrow(BookAllocationError)
}

function randomPages(size: number, seed: number, max = 40): number[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state
  }
  return Array.from({ length: size }, () => next() % (max + 1))
}

describe('bounds and helpers', () => {
  it('computes lower and upper bounds without spreading large arrays', () => {
    expect(bookAllocationBounds(BOOK_ALLOCATION_DEFAULT_PAGES)).toEqual({
      low: 90,
      high: 203,
    })
    expect(maxPagesInBooks([12, 34, 67, 90])).toBe(90)
    expect(sumPages([12, 34, 67, 90])).toBe(203)
  })

  it('uses the project lower midpoint', () => {
    expect(lowerMidpoint(90, 203)).toBe(146)
    expect(lowerMidpoint(2, 3)).toBe(2)
    expect(lowerMidpoint(3, 3)).toBe(3)
  })
})

describe('greedy feasibility', () => {
  it('packs the lesson example with candidate 113', () => {
    const result = inspectGreedyAllocation(
      BOOK_ALLOCATION_DEFAULT_PAGES,
      BOOK_ALLOCATION_DEFAULT_STUDENTS,
      113,
    )
    expect(result.feasible).toBe(true)
    expect(result.studentsRequired).toBe(2)
    expect(result.groups.map((group) => group.books)).toEqual([
      [12, 34, 67],
      [90],
    ])
    expect(result.groups.map((group) => group.total)).toEqual([113, 90])
    expect(result.groupTriggerPages).toBe(90)
    expect(canAllocateBooks(BOOK_ALLOCATION_DEFAULT_PAGES, 2, 113)).toBe(true)
    expect(canAllocateBooks(BOOK_ALLOCATION_DEFAULT_PAGES, 2, 112)).toBe(false)
  })

  it('accepts at most k groups instead of requiring exactly k', () => {
    expect(canAllocateBooks([10, 20, 30], 3, 60)).toBe(true)
    const packed = inspectGreedyAllocation([10, 20, 30], 3, 60)
    expect(packed.studentsRequired).toBe(1)
    expect(packed.feasible).toBe(true)
    const exact = expandAllocationToExactlyK(packed.groups, 3)
    expect(exact).toHaveLength(3)
    expect(exact.every((group) => group.books.length > 0)).toBe(true)
    expect(Math.max(...exact.map((group) => group.total))).toBeLessThanOrEqual(60)
  })

  it('rejects a limit smaller than a single book', () => {
    const result = inspectGreedyAllocation([12, 34, 67, 90], 2, 80)
    expect(result.feasible).toBe(false)
    expect(result.groupTriggerPages).toBe(90)
  })
})

describe('allocateBooks', () => {
  it('solves the lesson example', () => {
    expect(
      allocateBooks(
        BOOK_ALLOCATION_DEFAULT_PAGES,
        BOOK_ALLOCATION_DEFAULT_STUDENTS,
      ),
    ).toBe(113)
    expect(allocateBooksBruteForce([12, 34, 67, 90], 2)).toBe(113)
  })

  it('solves the second example', () => {
    expect(allocateBooks(BOOK_ALLOCATION_SECOND_PAGES, 2)).toBe(60)
  })

  it('handles one book, one student, and k equal to n', () => {
    expect(allocateBooks([42], 1)).toBe(42)
    expect(allocateBooks([12, 34, 67, 90], 1)).toBe(203)
    expect(allocateBooks([12, 34, 67, 90], 4)).toBe(90)
  })

  it('rejects empty input and invalid student counts', () => {
    expectInvalid(() => allocateBooks([], 1))
    expectInvalid(() => allocateBooks([12, 34], 3))
    expectInvalid(() => allocateBooks([12, 34], 0))
    expectInvalid(() => allocateBooks([12, 34], -1))
    expectInvalid(() => allocateBooks([12, 34], 1.5))
  })

  it('allows zero-page books and duplicate page counts', () => {
    expect(allocateBooks([0, 0, 10], 2)).toBe(10)
    expect(allocateBooks([10, 10, 10, 10], 2)).toBe(20)
    expect(allocateBooks([5, 5, 5], 3)).toBe(5)
  })

  it('handles already balanced and highly unbalanced allocations', () => {
    expect(allocateBooks([10, 10, 10, 10], 2)).toBe(20)
    expect(allocateBooks([1, 1, 1, 100], 2)).toBe(100)
  })

  it('handles large page counts with safe integer sums', () => {
    const large = Number.MAX_SAFE_INTEGER
    expect(allocateBooks([large], 1)).toBe(large)
    expect(allocateBooks([large - 10, 10], 2)).toBe(large - 10)
    expectInvalid(() => allocateBooks([large, 1], 1))
  })

  it('rejects negative and non-integer page values', () => {
    expectInvalid(() => allocateBooks([12, -1, 8], 2))
    expectInvalid(() => allocateBooks([12, 3.5, 8], 2))
    expectInvalid(() => allocateBooks([Number.NaN], 1))
  })

  it('does not mutate the input array', () => {
    const pages = [12, 34, 67, 90]
    const snapshot = [...pages]
    expect(allocateBooks(pages, 2)).toBe(113)
    expect(pages).toEqual(snapshot)
    canAllocateBooks(pages, 2, 113)
    expect(pages).toEqual(snapshot)
  })

  it('converges with the minimum-feasible lower-midpoint loop', () => {
    const search = bookAllocationSearch([12, 34, 67, 90], 2)
    expect(search.answer).toBe(113)
    expect(search.iterations).toBeGreaterThan(0)
    expect(search.low).toBe(search.high)
    expect(search.groups).toHaveLength(2)
    expect(search.groups.every((group) => group.books.length > 0)).toBe(true)
    expect(
      findMinimumFeasible(90, 203, (mid) =>
        canAllocateBooks([12, 34, 67, 90], 2, mid),
      ),
    ).toBe(113)
  })

  it('returns exactly k non-empty groups for the optimal limit', () => {
    const search = bookAllocationSearch([10, 20, 30, 40], 3)
    expect(search.groups).toHaveLength(3)
    expect(search.groups.every((group) => group.books.length >= 1)).toBe(true)
    const covered = search.groups.flatMap((group) => [...group.books])
    expect(covered).toEqual([10, 20, 30, 40])
  })

  it('matches brute force on small random arrays', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const size = 1 + (seed % 8)
      const pages = randomPages(size, seed)
      const students = 1 + (seed % size)
      expect(allocateBooks(pages, students)).toBe(
        allocateBooksBruteForce(pages, students),
      )
    }
  })
})

describe('monotonic feasibility', () => {
  it('switches from false to true once as the candidate grows', () => {
    const table = monotonicFeasibilityTable(
      [12, 34, 67, 90],
      2,
      [90, 100, 112, 113, 114, 203],
    )
    const labels = table.map((sample) => sample.feasible)
    const firstTrue = labels.indexOf(true)
    expect(labels[0]).toBe(false)
    expect(table[firstTrue]?.maxPages).toBe(113)
    expect(labels.slice(0, firstTrue).every((value) => value === false)).toBe(
      true,
    )
    expect(labels.slice(firstTrue).every(Boolean)).toBe(true)
  })
})

describe('visualization steps', () => {
  it('builds lesson steps from actual execution and ends on the answer', () => {
    const steps = buildBookAllocationSteps({
      pages: BOOK_ALLOCATION_DEFAULT_PAGES,
      students: BOOK_ALLOCATION_DEFAULT_STUDENTS,
    })
    expect(steps.length).toBeGreaterThan(6)
    expect(steps[0]?.meta?.phase).toBe('initialize')
    expect(steps.some((step) => step.meta?.phase === 'allocate')).toBe(true)
    expect(steps.some((step) => step.meta?.phase === 'check')).toBe(true)
    const last = steps[steps.length - 1]
    expect(last?.meta?.phase).toBe('complete')
    expect(last?.meta?.answer).toBe(113)
  })

  it('emits a single invalid step for impossible k', () => {
    const steps = buildBookAllocationSteps({
      pages: [12, 34],
      students: 5,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]?.meta?.phase).toBe('invalid')
  })

  it('builds explorer steps that explain fit and overflow decisions', () => {
    const steps = buildFeasibilityExplorerSteps([12, 34, 67, 90], 2, 113)
    expect(steps.some((step) => step.meta?.startedNewGroup === true)).toBe(true)
    expect(steps[steps.length - 1]?.meta?.feasible).toBe(true)
    expect(steps[steps.length - 1]?.meta?.studentsRequired).toBe(2)
  })
})
