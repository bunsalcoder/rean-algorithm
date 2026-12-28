import type { Lesson } from './types'

export const aggressiveCows: Lesson = {
  slug: 'aggressive-cows',
  title: 'Aggressive Cows: Maximum Minimum Distance',
  description:
    'Place k objects in distinct stalls so the smallest gap is as large as possible. Sort the positions, test a candidate distance with greedy placement, then binary-search the last feasible distance.',
  category: 'Searching',
  difficulty: 'Intermediate',
  estimatedTime: '40–50 min',
  tags: [
    'Binary Search',
    'Binary Search on Answer',
    'Greedy',
    'Maximum Feasible',
    'Aggressive Cows',
  ],

  objectives: [
    'State the Aggressive Cows objective: maximize the smallest pairwise distance, not the total distance.',
    'Sort a copy of the stall positions and explain why two objects cannot share a stall.',
    'Implement canPlaceWithDistance with earliest-valid greedy placement.',
    'Binary-search the last feasible minimum distance with an upper midpoint.',
    'Trace visualization steps for sorting, greedy placement, and the shrinking answer range.',
    'Recognize common mistakes with bounds, midpoints, duplicates, and the at-least-k check.',
  ],

  overview: [
    'You are given stall positions and a number k. Place exactly k objects in distinct stalls. Among all valid placements, choose one whose smallest pairwise distance is as large as possible, then return that smallest distance.',
    'The lesson example uses stalls [1, 2, 4, 8, 9] and k = 3. One optimal placement is [1, 4, 8]. The pairwise distances are 3, 4, and 7, so the minimum distance is 3. No placement of three objects makes that minimum larger.',
    'Trying every combination of k stalls is correct and quickly becomes expensive. The efficient method sorts the positions, guesses a candidate distance, and asks a greedy check whether k objects can stay at least that far apart.',
    'Feasibility is monotonic: if distance d works, every smaller distance also works. Binary search can therefore keep the last feasible distance instead of enumerating placements.',
  ],

  whyItMatters: [
    'Maximum-minimum placement appears when spacing matters more than crowding: cows in stalls, routers on a line, or tasks that must stay apart.',
    'The same pattern solves other “largest acceptable limit” problems: guess a value, simulate the constraint, then search the side that can still improve.',
    'The greedy check is easy to get slightly wrong. Measuring from the previous placed object, using ≥ rather than >, and accepting at least k placements are the details that make the search reliable.',
    'Learning this problem after Binary Search on Answer shows the maximum-feasible template on a concrete geometric constraint.',
  ],

  visualization: {
    title: 'Aggressive cows placement in action',
    description:
      'Sort the stalls, watch greedy placement for each candidate distance, and follow low, high, the upper midpoint, and the current best answer. A separate explorer tests one candidate distance and shows why feasibility stays true until it switches to false.',
    type: 'aggressive-cows',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'The answer is a distance, not a stall index. You cannot look that distance up in the input. You can test a guessed distance, then use the yes/no result to search a numeric range of possible answers.',
    },
    {
      title: 'Understanding the Problem',
      description:
        'Given stall positions and k, place exactly k objects in distinct stalls. Maximize the minimum distance between any two placed objects. In [1, 2, 4, 8, 9] with k = 3, placement [1, 4, 8] has gaps 3, 4, and 7, so the minimum is 3. Placement [1, 2, 9] has minimum 1, which is worse even though the total span is the same. The objective is the smallest gap, not the sum of gaps. With k = 1 there is no pair, so this lesson defines the answer as 0.',
    },
    {
      title: 'Why Greedy Works',
      description:
        'To test a candidate distance d, place the first object at the leftmost stall, then place each next object at the earliest later stall that is at least d away from the previous placement. Taking the earliest valid stall never hurts: it leaves as much room as possible for the remaining objects. If this scan places at least k objects, some placement with minimum distance d exists. If it places fewer than k, no placement can succeed, because any other choice would only move objects farther right and leave even less room.',
    },
    {
      title: 'Sorting the Positions',
      description:
        'Greedy placement walks from left to right, so the coordinates must be ordered. Create a sorted copy and never mutate the original array. Negative coordinates sort normally: [-10, -5, 0, 6] is already a valid number line. Duplicate coordinates stay in the copy. Each input entry is a distinct stall, but two objects cannot occupy the same stall. Two stalls at the same coordinate have distance 0, so a positive candidate distance cannot use both.',
    },
    {
      title: 'Feasibility Function',
      description:
        'canPlaceWithDistance(positions, k, distance) sorts a copy, places the first object at the first stall, then scans left to right. Place the next object whenever the distance from the previously placed object is at least the candidate. Stop once k objects have been placed. The check is feasible when at least k objects fit. Extra placements may be ignored; any k of them still satisfy the distance. Use integer-safe comparisons so large coordinates cannot overflow a subtraction. If k is greater than the number of stalls, placement is impossible.',
    },
    {
      title: 'Binary Search on Answer',
      description:
        'Search distances from low = 0 to high = maxPosition − minPosition. Use the upper midpoint mid = low + ceil((high − low) / 2). If mid is feasible, save it and search larger distances by setting low = mid. If mid is infeasible, search smaller distances by setting high = mid − 1. Feasibility is monotonic: a workable d remains workable for every smaller distance, and a failing d still fails for every larger distance. The last true value is the maximum minimum distance. After the loop, confirm that the remaining candidate is feasible. For the lesson example the answer is 3.',
    },
    {
      title: 'Interactive Visualization',
      description:
        'Use the playground to edit stall positions and k, then play the search. Each frame comes from actual algorithm execution. Stall Positions shows original and sorted coordinates on a number line, selected stalls, and placement order. Greedy Placement shows the candidate distance, previous placed stall, current stall, measured gap, and whether the stall is accepted. Binary Search shows low, high, the upper midpoint, feasibility, the updated interval, and the current best answer. Play, Pause, Previous, Next, Reset, and speed controls replay the run. The feasibility explorer tests one candidate independently and lists true/false results across a range of distances.',
    },
    {
      title: 'Complexity Analysis',
      description:
        'Brute force enumerates combinations of k stalls: C(n, k) placements, which is exponential in the worst case. The optimized method sorts once in O(n log n). Each feasibility check scans the stalls once: O(n). Binary search needs O(log D) checks, where D is the coordinate range max − min. Total time is O(n log n + n log D). Auxiliary space is O(n) for the sorted copy.',
    },
    {
      title: 'Common Mistakes',
      description:
        'Typical bugs: forgetting to sort, sorting the original input in place, measuring distance from the first stall instead of the previous placement, using > instead of ≥, searching for the minimum feasible distance, using a lower midpoint in a maximum-feasible search, treating duplicate coordinates as independently usable for a positive distance, requiring exactly k placements instead of at least k, ignoring impossible k, and overflowing a distance subtraction.',
    },
    {
      title: 'Practice Challenges',
      description:
        'Work the nine challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
    {
      title: 'Related Lessons',
      description:
        'Binary Search on Answer supplies the maximum-feasible template. Binary Search supplies the shrinking interval. Split Array Largest Sum, Shipping Capacity, and Minimum Eating Speed are minimum-feasible cousins. Sorting Algorithms produce the ordered stalls. Coordinate Compression preserves order, but this problem still needs actual distances.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) when k = 1, plus the cost of validating the input',
      average: 'O(n log n + n log D), where D is the coordinate range',
      worst: 'O(n log n + n log D)',
    },
    space: 'O(n) for the sorted copy of the stall positions',
    notes: {
      time: [
        'Sorting the copied positions costs O(n log n).',
        'Each greedy feasibility check scans the stalls once: O(n).',
        'Binary search halves the distance range, so it needs O(log D) checks.',
        'Total: O(n log n + n log D).',
        'Comparison — Brute Force Placement: Exponential / combinatorial; enumerates possible placements.',
        'Comparison — Binary Search + Greedy: O(n log n + n log D); sort once, then repeatedly check feasibility.',
        'Binary search avoids enumerating combinations because a single monotonic yes/no check discards half of the remaining distances.',
      ],
      space: [
        'The sorted copy uses O(n) extra space.',
        'The search itself stores low, high, mid, and the current placements.',
        'The public solver does not mutate the input array.',
      ],
    },
  },

  pseudocode: `function sortedCopy(positions):
  copy ← positions[0 .. n)
  sort copy in nondecreasing order
  return copy

function distanceAtLeast(earlier, later, distance):
  return later − earlier ≥ distance          // integer-safe comparison

function canPlaceWithDistance(positions, k, distance):
  if k > length(positions): return false
  stalls ← sortedCopy(positions)
  placed ← 1
  last ← stalls[0]                          // earliest first stall
  for i ← 1 to length(stalls) − 1:
    if placed = k: break
    if distanceAtLeast(last, stalls[i], distance):
      placed ← placed + 1
      last ← stalls[i]                      // earliest valid next stall
  return placed ≥ k                         // at least k is enough

function aggressiveCows(positions, k):
  if positions is empty or k < 1 or k > length(positions):
    report that the input is impossible
  if k = 1: return 0
  stalls ← sortedCopy(positions)
  low ← 0
  high ← max(stalls) − min(stalls)
  while low < high:
    mid ← low + ceil((high − low) / 2)       // upper midpoint
    if canPlaceWithDistance(stalls, k, mid):
      low ← mid                             // try a larger distance
    else:
      high ← mid − 1                        // this distance is too large
  return low`,

  code: {
    python: `def can_place_with_distance(positions, k, distance):
    if k > len(positions):
        return False
    stalls = sorted(positions)
    placed = 1
    last = stalls[0]
    for position in stalls[1:]:
        if placed == k:
            break
        if position - last >= distance:
            placed += 1
            last = position
    return placed >= k

def aggressive_cows(positions, k):
    if k < 1 or k > len(positions) or len(positions) == 0:
        raise ValueError("Invalid stall placement")
    if k == 1:
        return 0
    stalls = sorted(positions)
    low, high = 0, stalls[-1] - stalls[0]
    while low < high:
        mid = low + (high - low + 1) // 2
        if can_place_with_distance(stalls, k, mid):
            low = mid
        else:
            high = mid - 1
    return low`,
    javascript: `function canPlaceWithDistance(positions, k, distance) {
  if (k > positions.length) return false;
  const stalls = [...positions].sort((a, b) => a - b);
  let placed = 1;
  let last = stalls[0];
  for (let i = 1; i < stalls.length; i += 1) {
    if (placed === k) break;
    if (stalls[i] - last >= distance) {
      placed += 1;
      last = stalls[i];
    }
  }
  return placed >= k;
}

function aggressiveCows(positions, k) {
  if (k < 1 || k > positions.length || positions.length === 0) {
    throw new Error('Invalid stall placement');
  }
  if (k === 1) return 0;
  const stalls = [...positions].sort((a, b) => a - b);
  let low = 0;
  let high = stalls[stalls.length - 1] - stalls[0];
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2);
    if (canPlaceWithDistance(stalls, k, mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}`,
    typescript: `function canPlaceWithDistance(
  positions: readonly number[],
  k: number,
  distance: number,
): boolean {
  if (k > positions.length) return false
  const stalls = [...positions].sort((left, right) => left - right)
  let placed = 1
  let last = stalls[0]!
  for (let i = 1; i < stalls.length; i += 1) {
    if (placed === k) break
    if (stalls[i]! - last >= distance) {
      placed += 1
      last = stalls[i]!
    }
  }
  return placed >= k
}

function aggressiveCows(positions: readonly number[], k: number): number {
  if (k < 1 || k > positions.length || positions.length === 0) {
    throw new Error('Invalid stall placement')
  }
  if (k === 1) return 0
  const stalls = [...positions].sort((left, right) => left - right)
  let low = 0
  let high = stalls[stalls.length - 1]! - stalls[0]!
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2)
    if (canPlaceWithDistance(stalls, k, mid)) low = mid
    else high = mid - 1
  }
  return low
}`,
  },

  whenToUse: [
    'The problem asks for the largest minimum spacing of k chosen positions.',
    'A candidate distance can be tested with a linear greedy scan after sorting.',
    'Feasibility is monotonic: true…true then false…false as the distance grows.',
    'The coordinate range is large enough that scanning every distance is expensive, while log D is cheap.',
  ],

  whenNotToUse: [
    'You need the placement with the largest total distance rather than the largest minimum gap.',
    'Stalls are not points on a line, or the distance rule is not a simple coordinate difference.',
    'k is larger than the number of stalls, or the input is empty.',
    'The coordinate span cannot be represented as a safe integer, so the search bounds overflow.',
  ],

  keyTakeaways: [
    'Aggressive Cows maximizes the smallest pairwise distance, not the total distance.',
    'Sort a copy of the positions; two objects cannot share a stall.',
    'Greedy placement takes the earliest valid stall and succeeds when at least k objects fit.',
    'Binary-search the last feasible distance with an upper midpoint.',
    'Time is O(n log n + n log D); extra space is O(n) for the sorted copy.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Solve [1, 2, 4, 8, 9] with k = 3. Expected: 3. One optimal placement is [1, 4, 8]. Distances 3, 4, and 7 give minimum 3. Distance 4 cannot place three objects.',
      '2. Solve [1, 2, 8, 12, 17] with k = 3. Expected: 7. Placement [1, 8, 17] has gaps 7 and 9. Distance 8 fails because after placing 1 and 12, stall 17 is only 5 away.',
      '3. Solve a duplicate-position array such as [1, 1, 4, 8] with k = 3. Expected: 3. Placement [1, 4, 8] works. The second stall at 1 cannot be used for a positive distance because the gap from the first 1 is 0.',
      '4. Solve a negative-coordinate array such as [-10, -5, 0, 6] with k = 3. Expected: 6. After sorting, placement [-10, -5, 6] has minimum 5, while [-10, 0, 6] has minimum 6. Distance 7 cannot place three objects.',
      '5. Trace greedy placement on [1, 2, 4, 8, 9] for candidate distance 3. Place 1. Skip 2 because 2 − 1 = 1 < 3. Accept 4 because 4 − 1 = 3. Accept 8 because 8 − 4 = 4 ≥ 3. Three objects fit, so 3 is feasible.',
      '6. Determine whether candidate distance 4 is feasible for [1, 2, 4, 8, 9] with k = 3. Expected: no. Place 1. Skip 2 and 4. Accept 8. Stall 9 is only 1 away from 8. Only two objects fit.',
      '7. Explain why earliest-valid placement works. The first object belongs at the leftmost stall. Each later object should take the leftmost remaining stall that meets the distance, because any later stall would leave a shorter suffix for the objects still to place.',
      '8. Identify the correct binary-search direction. This is a maximum-feasible search. If mid is feasible, set low = mid and try larger distances. If mid is infeasible, set high = mid − 1. Use the upper midpoint so two remaining values cannot loop.',
      '9. Explain why “at least k” is the feasibility condition. The greedy scan returns the maximum number of objects that fit at distance d. If that number is greater than k, discard the extras and keep any k of the placed stalls. Requiring exactly k would reject a valid candidate.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first combine greedy placement with binary search on a distance.',
    mistakes: [
      {
        title: 'Forgetting to sort positions',
        explanation:
          'The greedy scan assumes the next stall is to the right of the previous placement. Unsorted coordinates make “earliest valid stall” meaningless.',
      },
      {
        title: 'Sorting the original input in place',
        explanation:
          'Callers may still need the original order. Sort a copy so the input array stays unchanged.',
      },
      {
        title: 'Checking distance from the first position instead of the previous placed position',
        explanation:
          'Each new object must stay far from the last object already placed, not from the leftmost stall. Using the first stall as the reference underestimates later gaps.',
      },
      {
        title: 'Using > instead of >=',
        explanation:
          'A gap equal to the candidate distance is allowed. Rejecting equality makes feasible answers look impossible.',
      },
      {
        title: 'Searching for the minimum feasible answer instead of the maximum',
        explanation:
          'Distance 0 is almost always feasible when k ≤ n. The problem asks for the largest feasible distance, so a feasible midpoint must keep the search moving right.',
      },
      {
        title: 'Using a lower midpoint in a maximum-feasible search',
        explanation:
          'When two candidates remain, the lower midpoint equals low. Setting low = mid then loops forever. Use mid = low + ceil((high − low) / 2).',
      },
      {
        title: 'Counting duplicate positions as separate physical stalls for a positive distance',
        explanation:
          'Two stalls at the same coordinate have distance 0. They can both be used only when the candidate distance is 0. A positive minimum gap cannot occupy both.',
      },
      {
        title: 'Rejecting a candidate only when exactly k cannot be placed',
        explanation:
          'The scan may place more than k objects. Feasibility is “at least k.” Extra objects can be removed.',
      },
      {
        title: 'Incorrectly handling impossible k values',
        explanation:
          'k must satisfy 1 ≤ k ≤ n. Empty positions, k < 1, and k > n cannot produce a placement of exactly k distinct stalls.',
      },
      {
        title: 'Integer overflow with large coordinates',
        explanation:
          'A subtraction such as max − min can leave the safe integer range when coordinates have opposite signs and large magnitude. Compare distances with an integer-safe method and reject spans that cannot be represented exactly.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How maximum-minimum placement connects to answer-range search, sorting, and coordinate order.',
    items: [
      {
        title: 'Binary Search on Answer (/learn/binary-search-on-answer)',
        description:
          'Aggressive Cows is a maximum-feasible application of that lesson: guess a distance, test it, and keep the last true candidate. The upper midpoint and low = mid update come from the same template.',
      },
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Ordinary Binary Search discards half of a sorted collection after comparing array[mid] with a target. This lesson reuses that shrinking interval, but the comparison is a greedy feasibility check on a candidate distance.',
      },
      {
        title: 'Split Array Largest Sum (/learn/binary-search-on-answer)',
        description:
          'Split Array Largest Sum also combines a greedy scan with binary search, but it searches for the smallest feasible largest-sum. Aggressive Cows reverses the direction: the answer is the largest feasible minimum distance.',
      },
      {
        title: 'Shipping Capacity (/learn/binary-search-on-answer)',
        description:
          'Shipping Capacity tests whether a candidate capacity can finish in the allowed days. The check is linear and monotonic, like canPlaceWithDistance, but the goal is a minimum feasible capacity rather than a maximum feasible gap.',
      },
      {
        title: 'Minimum Eating Speed (/learn/binary-search-on-answer)',
        description:
          'Minimum Eating Speed is the other classic minimum-feasible search. Comparing it with Aggressive Cows makes the two loop directions easier to remember: first true versus last true.',
      },
      {
        title: 'Sorting Algorithms (/algorithms/sorting)',
        description:
          'The greedy placement is valid only after the stalls are ordered. Any correct comparison sort produces that order; the lesson only needs a sorted copy, not a particular sorting algorithm.',
      },
      {
        title: 'Coordinate Compression (/learn/coordinate-compression)',
        description:
          'Coordinate compression replaces large values with ranks while preserving order and ties. That helps index-based structures. Aggressive Cows still needs actual distances, so ranks cannot replace the original coordinates.',
      },
    ],
  },

  previousLesson: {
    title: 'Binary Search on Answer',
    href: '/learn/binary-search-on-answer',
  },

  nextLesson: {
    title: 'Book Allocation: Minimize the Maximum Pages',
    href: '/learn/book-allocation',
  },

  categoryHref: '/algorithms/searching',
}
