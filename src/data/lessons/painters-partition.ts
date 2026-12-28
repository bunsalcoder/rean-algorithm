import type { Lesson } from './types'

export const paintersPartition: Lesson = {
  slug: 'painters-partition',
  title: "Painter's Partition: Minimize the Maximum Workload",
  description:
    "Assign boards to k painters in original contiguous order so the busiest painter finishes as early as possible. Test a candidate workload with a greedy scan, then binary-search the first feasible limit.",
  category: 'Searching',
  difficulty: 'Intermediate',
  estimatedTime: '40–50 min',
  tags: [
    'Binary Search',
    'Binary Search on Answer',
    'Greedy',
    'Minimum Feasible',
    "Painter's Partition",
  ],

  objectives: [
    "State the Painter's Partition objective: minimize the maximum contiguous workload, not the total board length.",
    'Keep boards in original order and give every painter a non-empty contiguous sequence.',
    'Explain why a board cannot be split and why every painter works at the same constant rate.',
    'Build the search range from max(boards) to sum(boards).',
    'Implement canPaintWithin with greedy packing that succeeds when at most k painters are needed.',
    'Binary-search the first feasible maximum workload with a lower midpoint.',
    'Trace visualization steps and recognize common bound, order, and feasibility mistakes.',
  ],

  overview: [
    "You are given board lengths and a number of painters k. Assign every board to exactly one painter. Each painter must receive at least one board, and that painter’s boards must be a contiguous segment of the original sequence. All painters work at the same constant rate, so a board’s length is its painting time. The job finishes when the busiest painter finishes, so the objective is to minimize the maximum workload assigned to any painter.",
    "Boards must stay in contiguous groups because the standard problem treats the fence as a line: a painter takes a consecutive run of boards and paints them in original order. Each painter paints those boards in that same left-to-right order. Reordering the fence, handing a painter boards from both ends, or splitting one board between painters would change the problem. A board cannot be split in the standard version, so every board is an indivisible unit of work.",
    'The lesson example uses boards [10, 20, 30, 40] and 2 painters. The three contiguous splits are [10] | [20, 30, 40] with maximum 90, [10, 20] | [30, 40] with maximum 70, and [10, 20, 30] | [40] with workloads 60 and 40. The maximum of that last split is 60. No other contiguous split makes the maximum smaller, so the answer is 60. The job still takes 60 time units even though the second painter only needs 40, because both painters work in parallel and the finish time is the slower painter’s workload.',
    'Trying every way to place k − 1 cuts is correct and quickly becomes expensive. The efficient method guesses a candidate maximum workload and asks a greedy check whether the boards can be packed without exceeding that limit.',
    'Feasibility is monotonic: if a workload limit works, every larger limit also works. Binary search can therefore keep the first feasible limit instead of enumerating partitions.',
  ],

  whyItMatters: [
    'Minimum-maximum assignment appears when a shared job must be split fairly without reordering the work: painting a fence, allocating books, packing a conveyor, or cutting an array into contiguous parts.',
    'The same pattern solves other “smallest acceptable limit” problems: guess a value, simulate the constraint, then search the side that can still improve.',
    'The greedy check is easy to get slightly wrong. Keeping original order, opening a new painter only when the next board would overflow, and accepting at most k groups are the details that make the search reliable.',
    "Learning this problem after Binary Search on Answer, Aggressive Cows, and Book Allocation shows the same minimum-feasible contiguous-partition template with a painting story.",
  ],

  visualization: {
    title: "Painter's partition in action",
    description:
      'Watch greedy painting for each candidate workload limit, then follow low, high, the lower midpoint, and the current best answer. A separate explorer tests one candidate limit and shows why feasibility stays false until it switches to true.',
    type: 'painters-partition',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'The answer is a workload limit, not a board index. You cannot look that limit up in the input. You can test a guessed workload, then use the yes/no result to search a numeric range of possible answers.',
    },
    {
      title: 'Understanding the Problem',
      description:
        'Given board lengths and k, assign every board to exactly one of k painters. Every painter receives at least one board. Boards stay in original order, so each painter receives a contiguous sequence and paints those boards in that order. A board cannot be split between painters. Minimize the maximum workload of any painter. In [10, 20, 30, 40] with 2 painters, [10, 20, 30] | [40] has maximum 60. The classic problem requires exactly k painters, so k cannot exceed the number of boards. Painters work in parallel at the same rate, so the finish time is the largest assigned sum.',
    },
    {
      title: 'Assignment Constraints',
      description:
        'Board lengths must be non-negative integers. k must be a positive integer and cannot exceed the number of boards. An empty board list is invalid because there is nothing to paint and every painter must still receive a board. Zero-length boards are allowed. When k equals the number of boards, each painter receives exactly one board, so the answer is the longest board. When k = 1, one painter receives every board, so the answer is the total sum. Lengths and their sum must be safe integers so running totals cannot overflow.',
    },
    {
      title: 'Greedy Feasibility',
      description:
        'For a candidate maximum workload, give boards to the first painter in original order. Keep adding boards while the running total does not exceed the limit. When the next board would overflow, start the next painter. Continue until every board is assigned or more than k painters would be required. The check is feasible when the greedy packing uses at most k non-empty groups. This greedy strategy works for a fixed limit because boards cannot be reordered or split: the only decision is where each contiguous run ends. Giving the current painter as many boards as still fit never needs more painters than a packing that stopped earlier. Requiring exactly k groups is unnecessary: under k ≤ n, a feasible contiguous partition into fewer than k groups can be split into exactly k non-empty groups without increasing the maximum group sum. Splitting an existing group never makes any painter busier.',
    },
    {
      title: 'Binary Search on Answer',
      description:
        'Search workloads from low = max(boards) to high = sum(boards). The lower bound is valid because some painter must receive the longest board. The upper bound is always feasible for valid inputs: one painter can take every board when k = 1, and for larger k the total sum is still an upper bound that never underestimates the answer. Use the lower midpoint mid = low + floor((high − low) / 2). If mid is feasible, keep it and search smaller limits by setting high = mid. If mid is infeasible, search larger limits by setting low = mid + 1. The invariant is that every remaining feasible answer stays inside [low, high]. When the loop ends, low equals high and that value is the minimum maximum workload. For the lesson example the answer is 60.',
    },
    {
      title: 'Interactive Visualization',
      description:
        'Use the playground to edit the board list and painter count, then play the search. Each frame comes from actual algorithm execution. Boards appear as blocks whose height follows length. Available painters, the current painter, current workload, current board, and the current maximum workload limit stay visible. Binary Search shows low, mid, high, feasibility, the updated interval, and the current best answer. Play, Pause, Previous, Next, Reset, and speed controls replay the run. The feasibility explorer tests one candidate independently and lists false/true results across a range of limits.',
    },
    {
      title: 'Complexity Analysis',
      description:
        'Finding the search bounds scans the boards once: O(n). Each feasibility check scans the boards once: O(n). Binary search halves the answer range, so it needs O(log S) checks, where S is the sum of board lengths. Total time is O(n log S). Auxiliary algorithm space is O(1), excluding the input. Visualization state may store allocation snapshots and playback history; that extra memory is not part of the core algorithm’s auxiliary-space complexity. These bounds assume non-negative lengths and safe integer arithmetic.',
    },
    {
      title: 'Related Problems',
      description:
        "Painter's Partition, Book Allocation, and Split Array Largest Sum share a minimize-the-maximum contiguous partition pattern. Book Allocation uses students and pages instead of painters and board lengths. Split Array Largest Sum uses the same search bounds and greedy group count on a numeric array. Shipping Capacity also groups an ordered workload, but the feasibility condition counts days needed for a candidate ship capacity rather than painters needed for a workload limit. Aggressive Cows reverses the objective: it maximizes a minimum distance instead of minimizing a maximum workload.",
    },
    {
      title: 'Common Mistakes',
      description:
        'Typical bugs: reordering boards, allowing non-contiguous assignments, splitting a board, using the sum as the lower bound, using the longest board as the upper bound, searching for the maximum feasible answer, requiring exactly k groups in the greedy check, forgetting that every painter needs at least one board, accepting k > n, mutating the original input, ignoring integer overflow, and confusing Painter’s Partition with Aggressive Cows.',
    },
    {
      title: 'Practice Challenges',
      description:
        'Work the nine challenges below by hand, then confirm answers in the playground.',
    },
    {
      title: 'Related Lessons',
      description:
        'Binary Search on Answer supplies the minimum-feasible template. Book Allocation and Split Array Largest Sum are the same contiguous-partition search. Shipping Capacity groups an ordered workload. Aggressive Cows searches in the opposite direction.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) when the first midpoint is already the boundary answer, plus input validation',
      average: 'O(n log S), where S is the sum of board lengths',
      worst: 'O(n log S)',
    },
    space: 'O(1) auxiliary space, excluding the input and visualization data',
    notes: {
      time: [
        'Calculate search bounds: O(n).',
        'One feasibility check: O(n).',
        'Binary search iterations: O(log S).',
        'Total time: O(n log S).',
        'These bounds assume non-negative board lengths and safe integer arithmetic.',
      ],
      space: [
        'Auxiliary algorithm space: O(1). The search stores low, high, mid, and a few running totals.',
        'The public solver does not mutate the input array.',
        'Visualization history stores copies of assignments and is not part of the algorithm’s auxiliary space.',
      ],
    },
  },

  pseudocode: `function maxBoard(boards):
  best ← boards[0]
  for each later length:
    if that value > best: best ← that value
  return best                              // no spread, so large arrays stay safe

function sumBoards(boards):
  total ← 0
  for each length:
    total ← total + length                 // reject overflow
  return total

function canPaintWithin(boards, painters, maxWorkload):
  used ← 1
  current ← 0
  for each board in original order:
    if board > maxWorkload: return false   // a single board cannot be split
    if current + board ≤ maxWorkload:
      current ← current + board
    else:
      used ← used + 1                      // start the next painter
      current ← board
  return used ≤ painters                   // at most k groups is enough

function paintersPartition(boards, painters):
  if boards is empty or painters < 1 or painters > length(boards):
    report that the input is invalid
  low ← maxBoard(boards)
  high ← sumBoards(boards)
  while low < high:
    mid ← low + floor((high − low) / 2)     // overflow-safe lower midpoint
    if canPaintWithin(boards, painters, mid):
      high ← mid                           // mid may be the first true value
    else:
      low ← mid + 1                        // mid and everything smaller fail
  return low`,

  code: {
    python: `def can_paint_within(boards, painters, max_workload):
    used = 1
    current = 0
    for length in boards:
        if length > max_workload:
            return False
        if current + length <= max_workload:
            current += length
        else:
            used += 1
            current = length
    return used <= painters

def painters_partition(boards, painters):
    if not boards or painters < 1 or painters > len(boards):
        raise ValueError("Invalid painter partition")
    low = max(boards)
    high = sum(boards)
    while low < high:
        mid = low + (high - low) // 2
        if can_paint_within(boards, painters, mid):
            high = mid
        else:
            low = mid + 1
    return low`,
    javascript: `function canPaintWithin(boards, painters, maxWorkload) {
  let used = 1;
  let current = 0;
  for (const length of boards) {
    if (length > maxWorkload) return false;
    if (current + length <= maxWorkload) {
      current += length;
    } else {
      used += 1;
      current = length;
    }
  }
  return used <= painters;
}

function paintersPartition(boards, painters) {
  if (boards.length === 0 || painters < 1 || painters > boards.length) {
    throw new Error('Invalid painter partition');
  }
  let low = boards[0];
  let high = 0;
  for (const length of boards) {
    if (length > low) low = length;
    high += length;
  }
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canPaintWithin(boards, painters, mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}`,
    typescript: `function canPaintWithin(
  boards: readonly number[],
  painters: number,
  maxWorkload: number,
): boolean {
  let used = 1
  let current = 0
  for (const length of boards) {
    if (length > maxWorkload) return false
    if (current + length <= maxWorkload) {
      current += length
    } else {
      used += 1
      current = length
    }
  }
  return used <= painters
}

function paintersPartition(
  boards: readonly number[],
  painters: number,
): number {
  if (boards.length === 0 || painters < 1 || painters > boards.length) {
    throw new Error('Invalid painter partition')
  }
  let low = boards[0]!
  let high = 0
  for (const length of boards) {
    if (length > low) low = length
    high += length
  }
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (canPaintWithin(boards, painters, mid)) high = mid
    else low = mid + 1
  }
  return low
}`,
  },

  whenToUse: [
    'The problem asks for the smallest maximum contiguous workload of k groups.',
    'A candidate limit can be tested with a linear greedy scan that keeps original order.',
    'Feasibility is monotonic: false…false then true…true as the workload limit grows.',
    'The sum of board lengths is large enough that scanning every candidate is expensive, while log S is cheap.',
  ],

  whenNotToUse: [
    'Boards may be reordered, a painter may receive non-contiguous boards, or a board may be split.',
    'The objective is to maximize a minimum gap rather than minimize a maximum workload.',
    'k is larger than the number of boards, the list is empty, or a board length is negative.',
    'The sum of board lengths cannot be represented as a safe integer, so the search bounds overflow.',
  ],

  keyTakeaways: [
    "Painter's Partition minimizes the maximum contiguous workload of exactly k painters.",
    'Boards stay in original order; each painter receives a non-empty contiguous sequence and paints those boards in that order.',
    'A board cannot be split; painters work in parallel, so the finish time is the largest assigned sum.',
    'Search from max(boards) to sum(boards).',
    'Greedy feasibility succeeds when at most k groups are needed.',
    'Binary-search the first feasible workload limit with a lower midpoint.',
    'Time is O(n log S); auxiliary space is O(1).',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground.',
    steps: [
      '1. Solve [10, 20, 30, 40] with 2 painters. Expected: 60. One optimal partition is [10, 20, 30] and [40]. Limit 59 needs three painters.',
      '2. Explain why 60 is optimal. The three contiguous splits have maxima 90, 70, and 60. The last split is smallest, and painters work in parallel, so the finish time is 60 rather than 100.',
      '3. Solve an array with one painter: [10, 20, 30, 40] and k = 1. Expected: 100. One painter receives every board, so the maximum workload is the total sum.',
      '4. Solve an array where each painter receives one board: [10, 20, 30, 40] and k = 4. Expected: 40. Each painter gets one board, so the answer is the longest board.',
      '5. Trace greedy painting for candidate limit 60 on [10, 20, 30, 40] with 2 painters. Painter 1 takes 10, then 20, then 30, reaching 60. Board 40 would overflow, so it starts painter 2. Two painters are enough, so 60 is feasible.',
      '6. Determine the lower and upper bounds for [10, 20, 30, 40]. Expected: lower 40, upper 100. The answer cannot be smaller than the longest board, and 100 is always feasible as a workload limit.',
      '7. Explain why at most k groups is sufficient. Greedy packing returns the fewest contiguous groups that keep every workload within the limit. If that number is less than k, and k ≤ n, split a longer group into extra non-empty groups. Splitting never increases the maximum sum.',
      '8. Identify the first infeasible candidate for [10, 20, 30, 40] with 2 painters, scanning downward from 60. Expected: 59. With limit 59, 10+20=30, then 30 starts a new painter, then 40 starts a third painter.',
      "9. Compare Painter's Partition with Book Allocation and Split Array Largest Sum. All three minimize the largest contiguous group sum after splitting a non-negative sequence into k parts. Shipping Capacity changes the feasibility test to a day count. Aggressive Cows searches for the last feasible distance instead of the first feasible workload.",
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first combine greedy packing with binary search on a workload limit.',
    mistakes: [
      {
        title: 'Forgetting that boards must remain in original order',
        explanation:
          'The assignment is a sequence of cuts, not a free assignment. Sorting or rearranging the boards solves a different problem.',
      },
      {
        title: 'Allowing a painter to receive non-contiguous boards',
        explanation:
          'Each painter receives one contiguous segment and paints those boards in original order. Giving painter 1 the first and last boards while painter 2 takes the middle boards violates the problem.',
      },
      {
        title: 'Splitting a board between painters',
        explanation:
          'In the standard version a board is indivisible. If a board is longer than the candidate limit, the candidate is infeasible; you cannot give half of that board to each painter.',
      },
      {
        title: 'Using the sum as the lower bound',
        explanation:
          'The sum is the largest workload one painter could have. The answer can be much smaller when several painters share the boards. The lower bound is the longest board.',
      },
      {
        title: 'Using the longest board as the upper bound',
        explanation:
          'The longest board is a lower bound, not an upper bound. A limit equal to that board is infeasible whenever a painter must receive more than one board.',
      },
      {
        title: 'Searching for the maximum feasible answer instead of the minimum',
        explanation:
          'The total sum is almost always feasible. The problem asks for the smallest feasible limit, so a feasible midpoint must keep the search moving left.',
      },
      {
        title: 'Requiring exactly k groups in the greedy feasibility check',
        explanation:
          'The scan returns the minimum number of painters needed. If that number is at most k, extra painters can be created by splitting a longer group. Requiring exactly k would reject a valid candidate.',
      },
      {
        title: 'Forgetting that every painter must receive at least one board',
        explanation:
          'Empty groups are not allowed. That is why k cannot exceed the number of boards: there would be no board left for the extra painters.',
      },
      {
        title: 'Incorrectly handling k > n',
        explanation:
          'If there are more painters than boards, some painter would receive no board. Detect that case before searching and report that the input is invalid.',
      },
      {
        title: 'Mutating the original input',
        explanation:
          'Callers may still need the original board list. Read a copy or only inspect values; do not sort or overwrite the input.',
      },
      {
        title: 'Ignoring integer overflow',
        explanation:
          'The upper bound is the sum of board lengths, and a running painter total also adds lengths. Add values carefully and reject sums that leave the safe integer range.',
      },
      {
        title: "Confusing Painter's Partition with Aggressive Cows",
        explanation:
          "Aggressive Cows maximizes a minimum distance and searches for the last feasible value. Painter's Partition minimizes a maximum workload and searches for the first feasible value.",
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How contiguous painter assignment connects to answer-range search, partition problems, and opposite-direction searches.',
    items: [
      {
        title: 'Binary Search on Answer (/learn/binary-search-on-answer)',
        description:
          "Painter's Partition is a minimum-feasible application of that lesson: guess a workload limit, test it, and keep the first true candidate. The lower midpoint and high = mid update come from the same template.",
      },
      {
        title: 'Book Allocation (/learn/book-allocation)',
        description:
          "Book Allocation is the same minimize-the-maximum contiguous partition. Students and pages replace painters and board lengths. The feasibility condition is still 'can this be packed into at most k contiguous groups without exceeding the candidate limit?'",
      },
      {
        title: 'Split Array Largest Sum (/learn/binary-search-on-answer)',
        description:
          'Split Array Largest Sum has the same contiguous-partition structure. Both search from the maximum element to the total sum and accept a greedy packing that uses at most k groups. The feasibility condition counts parts needed for a candidate largest-sum limit.',
      },
      {
        title: 'Shipping Capacity (/learn/binary-search-on-answer)',
        description:
          'Shipping Capacity also groups an ordered workload with a greedy scan. The candidate is a ship capacity, and the constraint is a day limit rather than a painter count. Feasibility asks whether the needed days stay within the allowed days.',
      },
      {
        title: 'Aggressive Cows (/learn/aggressive-cows)',
        description:
          "Aggressive Cows maximizes a minimum distance. Painter's Partition minimizes a maximum workload. The greedy checks and loop directions are opposite, which is why the two problems are easy to mix up.",
      },
    ],
  },

  previousLesson: {
    title: 'Book Allocation: Minimize the Maximum Pages',
    href: '/learn/book-allocation',
  },

  categoryHref: '/algorithms/searching',
}
