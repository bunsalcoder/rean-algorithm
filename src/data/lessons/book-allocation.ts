import type { Lesson } from './types'

export const bookAllocation: Lesson = {
  slug: 'book-allocation',
  title: 'Book Allocation: Minimize the Maximum Pages',
  description:
    'Allocate books to k students in original contiguous order so the busiest student receives as few pages as possible. Test a candidate workload with a greedy scan, then binary-search the first feasible limit.',
  category: 'Searching',
  difficulty: 'Intermediate',
  estimatedTime: '40–50 min',
  tags: [
    'Binary Search',
    'Binary Search on Answer',
    'Greedy',
    'Minimum Feasible',
    'Book Allocation',
  ],

  objectives: [
    'State the Book Allocation objective: minimize the maximum contiguous workload, not the total pages.',
    'Keep books in original order and give every student a non-empty contiguous sequence.',
    'Build the search range from max(pages) to sum(pages).',
    'Implement canAllocateBooks with greedy packing that succeeds when at most k students are needed.',
    'Binary-search the first feasible maximum workload with a lower midpoint.',
    'Trace visualization steps and recognize common bound, order, and feasibility mistakes.',
  ],

  overview: [
    'You are given page counts and a number of students k. Allocate every book to exactly one student. Each student must receive at least one book, and that student’s books must be a contiguous segment of the original sequence. Minimize the maximum number of pages assigned to any student.',
    'The lesson example uses pages [12, 34, 67, 90] and 2 students. One optimal allocation is [12, 34, 67] for student 1 and [90] for student 2. The workloads are 113 and 90, so the maximum is 113. No other contiguous split makes that maximum smaller.',
    'Trying every way to place k − 1 cuts is correct and quickly becomes expensive. The efficient method guesses a candidate maximum workload and asks a greedy check whether the books can be packed without exceeding that limit.',
    'Feasibility is monotonic: if a page limit works, every larger limit also works. Binary search can therefore keep the first feasible limit instead of enumerating partitions.',
  ],

  whyItMatters: [
    'Minimum-maximum allocation appears when a shared resource must be split fairly without reordering the work: books, packages, tasks on a line, or jobs that must stay contiguous.',
    'The same pattern solves other “smallest acceptable limit” problems: guess a value, simulate the constraint, then search the side that can still improve.',
    'The greedy check is easy to get slightly wrong. Keeping original order, opening a new student only when the next book would overflow, and accepting at most k groups are the details that make the search reliable.',
    'Learning this problem after Binary Search on Answer and Aggressive Cows shows the minimum-feasible template on a concrete contiguous-partition constraint.',
  ],

  visualization: {
    title: 'Book allocation in action',
    description:
      'Watch greedy packing for each candidate page limit, then follow low, high, the lower midpoint, and the current best answer. A separate explorer tests one candidate limit and shows why feasibility stays false until it switches to true.',
    type: 'book-allocation',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'The answer is a page limit, not a book index. You cannot look that limit up in the input. You can test a guessed workload, then use the yes/no result to search a numeric range of possible answers.',
    },
    {
      title: 'Understanding the Problem',
      description:
        'Given pages and k, allocate every book to exactly one of k students. Every student receives at least one book. Books stay in original order, so each student receives a contiguous sequence. Minimize the maximum pages assigned to any student. In [12, 34, 67, 90] with 2 students, [12, 34, 67] | [90] has maximum 113. Reordering books or giving one student non-contiguous books would change the problem and is not allowed. The classic problem requires exactly k students, so k cannot exceed the number of books.',
    },
    {
      title: 'Allocation Constraints',
      description:
        'Page counts must be non-negative integers. k must be a positive integer and cannot exceed the number of books. An empty book array is invalid because there is nothing to allocate and every student must still receive a book. Zero-page books are allowed. When k equals the number of books, each student receives exactly one book, so the answer is the largest single book. When k = 1, one student receives every book, so the answer is the total sum.',
    },
    {
      title: 'Greedy Feasibility',
      description:
        'For a candidate maximum workload, give books to the first student in original order. Keep adding books while the running total does not exceed the limit. When the next book would overflow, start the next student. Continue until every book is assigned or more than k students would be required. The check is feasible when the greedy packing uses at most k non-empty groups. Requiring exactly k groups is unnecessary: under k ≤ n, a feasible contiguous partition into fewer than k groups can be split into exactly k non-empty groups without increasing the maximum group sum.',
    },
    {
      title: 'Binary Search on Answer',
      description:
        'Search workloads from low = max(pages) to high = sum(pages). The lower bound is valid because some student must receive the thickest book. The upper bound is always feasible for valid inputs: one student can take every book when k = 1, and for larger k the total sum is still an upper bound that never underestimates the answer. Use the lower midpoint mid = low + floor((high − low) / 2). If mid is feasible, keep it and search smaller limits by setting high = mid. If mid is infeasible, search larger limits by setting low = mid + 1. The invariant is that every remaining feasible answer stays inside [low, high]. When the loop ends, low equals high and that value is the minimum maximum workload. For the lesson example the answer is 113.',
    },
    {
      title: 'Interactive Visualization',
      description:
        'Use the playground to edit the page array and student count, then play the search. Each frame comes from actual algorithm execution. Book Array shows each book, its pages, original order, and the book currently being allocated. Student Allocation shows each student’s books, running total, maximum allowed workload, and remaining capacity, including why a book fits or must start the next student. Binary Search shows low, high, the midpoint, feasibility, the updated interval, and the current best answer. Play, Pause, Previous, Next, Reset, and speed controls replay the run. The feasibility explorer tests one candidate independently and lists false/true results across a range of limits.',
    },
    {
      title: 'Complexity Analysis',
      description:
        'Finding the lower bound scans the books once: O(n). Finding the upper bound also scans once: O(n). Each feasibility check scans the books once: O(n). Binary search halves the answer range, so it needs O(log S) checks, where S is the sum of pages. Total time is O(n log S). Auxiliary space is O(1), excluding the input and visualization data. These bounds assume non-negative pages and safe integer arithmetic.',
    },
    {
      title: 'Related Problems',
      description:
        'Book Allocation minimizes the maximum contiguous group sum. Split Array Largest Sum has the same partitioning structure: split an array into k contiguous parts and minimize the largest part sum. Shipping Capacity uses ordered workload grouping, but the limit is days rather than students. Aggressive Cows reverses the objective: it maximizes a minimum distance instead of minimizing a maximum workload. Minimum Eating Speed is another minimum-feasible search, with speed as the candidate rather than a group sum.',
    },
    {
      title: 'Common Mistakes',
      description:
        'Typical bugs: reordering books, allowing non-contiguous assignments, using the sum as the lower bound, using the maximum book as the upper bound, searching for the maximum feasible answer, requiring exactly k groups in the greedy check, forgetting that every student needs at least one book, accepting k > n, mutating the original input, ignoring integer overflow, and confusing Book Allocation with Aggressive Cows.',
    },
    {
      title: 'Practice Challenges',
      description:
        'Work the nine challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
    {
      title: 'Related Lessons',
      description:
        'Binary Search on Answer supplies the minimum-feasible template. Split Array Largest Sum is the same contiguous-partition search. Shipping Capacity groups an ordered workload. Aggressive Cows searches in the opposite direction. Binary Search supplies the shrinking interval. Coordinate Compression preserves order, but this problem still needs actual page counts.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) when the first midpoint is already the boundary answer, plus input validation',
      average: 'O(n log S), where S is the sum of pages',
      worst: 'O(n log S)',
    },
    space: 'O(1) auxiliary space, excluding the input and visualization data',
    notes: {
      time: [
        'Finding the lower bound scans the books once: O(n).',
        'Finding the upper bound scans the books once: O(n).',
        'One feasibility check scans the books once: O(n).',
        'Binary search halves the answer range, so it needs O(log S) iterations.',
        'Total time: O(n log S).',
        'These bounds assume non-negative pages and safe integer arithmetic.',
      ],
      space: [
        'The search stores low, high, mid, and a few running totals: O(1).',
        'The public solver does not mutate the input array.',
        'Visualization history stores copies of allocations and is not part of the algorithm’s auxiliary space.',
      ],
    },
  },

  pseudocode: `function maxPages(pages):
  best ← pages[0]
  for each later page count:
    if that value > best: best ← that value
  return best                              // no spread, so large arrays stay safe

function sumPages(pages):
  total ← 0
  for each page count:
    total ← total + page count             // reject overflow
  return total

function canAllocateBooks(pages, students, maxPages):
  used ← 1
  current ← 0
  for each book in original order:
    if book > maxPages: return false       // a single book cannot fit
    if current + book ≤ maxPages:
      current ← current + book
    else:
      used ← used + 1                      // start the next student
      current ← book
  return used ≤ students                   // at most k groups is enough

function allocateBooks(pages, students):
  if pages is empty or students < 1 or students > length(pages):
    report that the input is invalid
  low ← maxPages(pages)
  high ← sumPages(pages)
  while low < high:
    mid ← low + floor((high − low) / 2)     // overflow-safe lower midpoint
    if canAllocateBooks(pages, students, mid):
      high ← mid                           // mid may be the first true value
    else:
      low ← mid + 1                        // mid and everything smaller fail
  return low`,

  code: {
    python: `def can_allocate_books(pages, students, max_pages):
    used = 1
    current = 0
    for pages_in_book in pages:
        if pages_in_book > max_pages:
            return False
        if current + pages_in_book <= max_pages:
            current += pages_in_book
        else:
            used += 1
            current = pages_in_book
    return used <= students

def allocate_books(pages, students):
    if not pages or students < 1 or students > len(pages):
        raise ValueError("Invalid book allocation")
    low = max(pages)
    high = sum(pages)
    while low < high:
        mid = low + (high - low) // 2
        if can_allocate_books(pages, students, mid):
            high = mid
        else:
            low = mid + 1
    return low`,
    javascript: `function canAllocateBooks(pages, students, maxPages) {
  let used = 1;
  let current = 0;
  for (const pagesInBook of pages) {
    if (pagesInBook > maxPages) return false;
    if (current + pagesInBook <= maxPages) {
      current += pagesInBook;
    } else {
      used += 1;
      current = pagesInBook;
    }
  }
  return used <= students;
}

function allocateBooks(pages, students) {
  if (pages.length === 0 || students < 1 || students > pages.length) {
    throw new Error('Invalid book allocation');
  }
  let low = pages[0];
  let high = 0;
  for (const pagesInBook of pages) {
    if (pagesInBook > low) low = pagesInBook;
    high += pagesInBook;
  }
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canAllocateBooks(pages, students, mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}`,
    typescript: `function canAllocateBooks(
  pages: readonly number[],
  students: number,
  maxPages: number,
): boolean {
  let used = 1
  let current = 0
  for (const pagesInBook of pages) {
    if (pagesInBook > maxPages) return false
    if (current + pagesInBook <= maxPages) {
      current += pagesInBook
    } else {
      used += 1
      current = pagesInBook
    }
  }
  return used <= students
}

function allocateBooks(
  pages: readonly number[],
  students: number,
): number {
  if (pages.length === 0 || students < 1 || students > pages.length) {
    throw new Error('Invalid book allocation')
  }
  let low = pages[0]!
  let high = 0
  for (const pagesInBook of pages) {
    if (pagesInBook > low) low = pagesInBook
    high += pagesInBook
  }
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (canAllocateBooks(pages, students, mid)) high = mid
    else low = mid + 1
  }
  return low
}`,
  },

  whenToUse: [
    'The problem asks for the smallest maximum contiguous workload of k groups.',
    'A candidate limit can be tested with a linear greedy scan that keeps original order.',
    'Feasibility is monotonic: false…false then true…true as the page limit grows.',
    'The sum of pages is large enough that scanning every candidate is expensive, while log S is cheap.',
  ],

  whenNotToUse: [
    'Books may be reordered, or a student may receive non-contiguous books.',
    'The objective is to maximize a minimum gap rather than minimize a maximum workload.',
    'k is larger than the number of books, the array is empty, or a page count is negative.',
    'The sum of pages cannot be represented as a safe integer, so the search bounds overflow.',
  ],

  keyTakeaways: [
    'Book Allocation minimizes the maximum contiguous workload of exactly k students.',
    'Books stay in original order; each student receives a non-empty contiguous sequence.',
    'Search from max(pages) to sum(pages).',
    'Greedy feasibility succeeds when at most k groups are needed.',
    'Binary-search the first feasible page limit with a lower midpoint.',
    'Time is O(n log S); auxiliary space is O(1).',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Solve [12, 34, 67, 90] with 2 students. Expected: 113. One optimal allocation is [12, 34, 67] and [90]. Limit 112 needs three students.',
      '2. Solve [10, 20, 30, 40] with 2 students. Expected: 60. Allocation [10, 20, 30] and [40] has maximum 60. Splitting earlier leaves 70 or 90.',
      '3. Solve an array with one student: [12, 34, 67, 90] and k = 1. Expected: 203. One student receives every book, so the maximum workload is the total sum.',
      '4. Solve an array where each student receives one book: [12, 34, 67, 90] and k = 4. Expected: 90. Each student gets one book, so the answer is the largest book.',
      '5. Trace greedy allocation for candidate limit 113 on [12, 34, 67, 90] with 2 students. Student 1 takes 12, then 34, then 67, reaching 113. Book 90 would overflow, so it starts student 2. Two students are enough, so 113 is feasible.',
      '6. Determine the lower and upper bounds for [12, 34, 67, 90]. Expected: lower 90, upper 203. The answer cannot be smaller than the thickest book, and 203 is always feasible as a workload limit.',
      '7. Explain why at most k groups is sufficient. Greedy packing returns the fewest contiguous groups that keep every workload within the limit. If that number is less than k, and k ≤ n, split a longer group into extra non-empty groups. Splitting never increases the maximum sum.',
      '8. Identify the first infeasible candidate for [12, 34, 67, 90] with 2 students, scanning downward from 113. Expected: 112. With limit 112, 12+34=46, then 67 starts a new student, then 90 starts a third student.',
      '9. Compare Book Allocation with Split Array Largest Sum. Both minimize the largest contiguous group sum after splitting a non-negative array into k parts. Book Allocation tells that story with students and pages; Split Array Largest Sum uses the same search bounds and greedy count.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first combine greedy packing with binary search on a page limit.',
    mistakes: [
      {
        title: 'Forgetting that books must remain in original order',
        explanation:
          'The allocation is a sequence of cuts, not a free assignment. Sorting or rearranging the books solves a different problem.',
      },
      {
        title: 'Allowing a student to receive non-contiguous books',
        explanation:
          'Each student receives one contiguous segment. Giving student 1 the first and last books while student 2 takes the middle books violates the problem.',
      },
      {
        title: 'Using the sum as the lower bound',
        explanation:
          'The sum is the largest workload one student could have. The answer can be much smaller when several students share the books. The lower bound is the thickest book.',
      },
      {
        title: 'Using the maximum single book as the upper bound',
        explanation:
          'The thickest book is a lower bound, not an upper bound. A limit equal to that book is infeasible whenever a student must receive more than one book.',
      },
      {
        title: 'Searching for the maximum feasible answer instead of the minimum',
        explanation:
          'The total sum is almost always feasible. The problem asks for the smallest feasible limit, so a feasible midpoint must keep the search moving left.',
      },
      {
        title: 'Requiring exactly k groups in the greedy feasibility check',
        explanation:
          'The scan returns the minimum number of students needed. If that number is at most k, extra students can be created by splitting a longer group. Requiring exactly k would reject a valid candidate.',
      },
      {
        title: 'Forgetting that every student must receive at least one book',
        explanation:
          'Empty groups are not allowed. That is why k cannot exceed the number of books: there would be no book left for the extra students.',
      },
      {
        title: 'Incorrectly handling k > n',
        explanation:
          'If there are more students than books, some student would receive no book. Detect that case before searching and report that the input is invalid.',
      },
      {
        title: 'Mutating the original input',
        explanation:
          'Callers may still need the original page array. Read a copy or only inspect values; do not sort or overwrite the input.',
      },
      {
        title: 'Ignoring integer overflow',
        explanation:
          'The upper bound is the sum of pages, and a running student total also adds page counts. Add values carefully and reject sums that leave the safe integer range.',
      },
      {
        title: 'Confusing Book Allocation with Aggressive Cows',
        explanation:
          'Aggressive Cows maximizes a minimum distance and searches for the last feasible value. Book Allocation minimizes a maximum workload and searches for the first feasible value.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How contiguous book allocation connects to answer-range search, partition problems, and opposite-direction searches.',
    items: [
      {
        title: 'Binary Search on Answer (/learn/binary-search-on-answer)',
        description:
          'Book Allocation is a minimum-feasible application of that lesson: guess a page limit, test it, and keep the first true candidate. The lower midpoint and high = mid update come from the same template.',
      },
      {
        title: 'Split Array Largest Sum (/learn/binary-search-on-answer)',
        description:
          'Split Array Largest Sum has the same contiguous-partition structure. Both search from the maximum element to the total sum and accept a greedy packing that uses at most k groups. This lesson keeps a dedicated Book Allocation implementation rather than reusing that demo.',
      },
      {
        title: 'Shipping Capacity (/learn/binary-search-on-answer)',
        description:
          'Shipping Capacity also groups an ordered workload with a greedy scan. The candidate is a ship capacity, and the constraint is a day limit rather than a student count.',
      },
      {
        title: 'Aggressive Cows (/learn/aggressive-cows)',
        description:
          'Aggressive Cows maximizes a minimum distance. Book Allocation minimizes a maximum workload. The greedy checks and loop directions are opposite, which is why the two problems are easy to mix up.',
      },
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Ordinary Binary Search discards half of a sorted collection after comparing array[mid] with a target. This lesson reuses that shrinking interval, but the comparison is a greedy feasibility check on a candidate page limit.',
      },
      {
        title: 'Coordinate Compression (/learn/coordinate-compression)',
        description:
          'Coordinate compression replaces large values with ranks while preserving order and ties. Book Allocation still needs actual page counts, because a workload is a sum of pages, not a rank.',
      },
      {
        title: "Painter's Partition (/learn/painters-partition)",
        description:
          "Painter's Partition is the same minimize-the-maximum contiguous partition. Painters and board lengths replace students and pages. The feasibility condition is still a greedy count of groups needed for a candidate limit.",
      },
    ],
  },

  previousLesson: {
    title: 'Aggressive Cows: Maximum Minimum Distance',
    href: '/learn/aggressive-cows',
  },

  nextLesson: {
    title: "Painter's Partition: Minimize the Maximum Workload",
    href: '/learn/painters-partition',
  },

  categoryHref: '/algorithms/searching',
}
