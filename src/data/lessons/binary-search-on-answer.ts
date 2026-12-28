import type { Lesson } from './types'

export const binarySearchOnAnswer: Lesson = {
  slug: 'binary-search-on-answer',
  title: 'Binary Search on Answer',
  description:
    'Search a range of possible answers with a monotonic feasibility check. Learn minimum-feasible and maximum-feasible patterns, then solve eating speed, shipping capacity, and split-array problems.',
  category: 'Searching',
  difficulty: 'Intermediate',
  estimatedTime: '45–55 min',
  tags: [
    'Binary Search',
    'Search Space',
    'Feasibility',
    'Monotonic',
    'Optimization',
  ],

  objectives: [
    'Distinguish ordinary binary search from binary search on a range of answers.',
    'Explain why a feasibility function must be monotonic before half the range can be discarded.',
    'Construct search bounds from the problem instead of guessing an arbitrary limit.',
    'Implement the first-feasible and last-feasible binary-search patterns.',
    'Solve Minimum Eating Speed, Shipping Capacity, and Split Array Largest Sum.',
    'Trace visualization steps and recognize common bound, midpoint, and feasibility mistakes.',
  ],

  overview: [
    'Ordinary binary search looks for a value or position inside an already ordered collection. If the middle value is too small, the left half is discarded; if it is too large, the right half is discarded.',
    'Binary search on answer does not search an input array for a stored value. It searches a range of candidate answers. For each midpoint, a feasibility function can(mid) asks whether that candidate satisfies the problem constraints.',
    'The method works only when feasibility is monotonic: once a candidate succeeds, every easier candidate on one side also succeeds, or the reverse. That single switch lets the search eliminate half of the remaining answers.',
    'Classic examples ask for the smallest speed that finishes on time, the smallest ship capacity that meets a day limit, or the smallest largest-sum when an array is split into k contiguous parts.',
  ],

  whyItMatters: [
    'Many optimization problems ask for the smallest or largest acceptable number. Scanning every candidate is simple and often too slow.',
    'If you can check a candidate in linear time and the yes/no answers form a monotonic pattern, binary search reduces the number of checks from the size of the answer range to its logarithm.',
    'The same idea appears in scheduling, resource allocation, and partition problems: guess a limit, simulate the constraint, then move the guess.',
    'Learning to prove monotonicity and to derive tight bounds is what makes the technique reliable, not just a memorized template.',
  ],

  visualization: {
    title: 'Binary search on answer in action',
    description:
      'Choose Minimum Eating Speed, Shipping Capacity, Split Array Largest Sum, or a generic monotonic function. Step through low, high, midpoint, feasibility, and the remaining answer range. A separate explorer shows why non-monotonic checks make binary search unsafe.',
    type: 'binary-search-on-answer',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'The goal is to find a minimum or maximum acceptable answer. You usually cannot look the answer up in the input. You can often test a candidate quickly, then use that yes/no result to shrink a numeric range.',
    },
    {
      title: 'Binary Search on Answer Explained',
      description:
        'Ordinary binary search: the collection is ordered, and you compare array[mid] with a target. Binary search on answer: the search space is the set of possible answers, and you evaluate can(mid). For a minimum-answer problem, can(mid) true means the answer may be mid or smaller, so high = mid. can(mid) false means every smaller value also fails, so low = mid + 1. For a maximum-answer problem the directions reverse: a feasible mid lets you try larger values, and an infeasible mid forces smaller values.',
    },
    {
      title: 'Monotonic Feasibility',
      description:
        'Suppose a machine can finish a task within a given number of days. If 10 days is enough, then 11, 12, and every larger allowance is also enough. The labels become false false false true true true. The first true value is the answer. A maximum-answer problem produces the opposite pattern: true true true false false false. The last true value is the answer. If feasibility flickers, such as true false true, ordinary binary search cannot safely discard a half-range.',
    },
    {
      title: 'Finding the Search Space',
      description:
        'The lower bound is the smallest answer that could possibly work. The upper bound is a value that is guaranteed to work, or the largest answer the problem allows. Tight bounds come from the input: eating speed from 1 to max(pile), shipping capacity from max(weight) to sum(weights), split-array largest sum from max(value) to sum(values). Loose bounds such as 1 and 10^18 can still be correct if they contain the answer, but they add iterations and can hide bugs. Wrong bounds can exclude the true answer or admit impossible candidates. Integer problems search integers. Continuous answers need a different stopping rule, usually a precision epsilon, and are outside this lesson’s integer templates.',
    },
    {
      title: 'First Feasible Answer',
      description:
        'Use the minimum-feasible loop: while low < high, take mid = low + floor((high − low) / 2). If can(mid) is true, keep mid by setting high = mid. If can(mid) is false, discard mid by setting low = mid + 1. The invariant is that every remaining feasible answer, if any, stays inside [low, high]. When the loop ends, low equals high. If that candidate is feasible, it is the smallest feasible answer. If it is not feasible, no candidate in the original range works. The overflow-safe midpoint matters when low and high are large.',
    },
    {
      title: 'Last Feasible Answer',
      description:
        'Use the maximum-feasible loop with the upper midpoint mid = low + ceil((high − low) / 2). If can(mid) is true, set low = mid. If it is false, set high = mid − 1. The upper midpoint is required: with only two remaining values, a lower midpoint equals low, and low = mid would never move. If no candidate is feasible, the final value fails can and the search reports that the range has no answer.',
    },
    {
      title: 'Classic Problems',
      description:
        'Minimum Eating Speed: piles [3, 6, 7, 11] and 8 hours. Search speeds 1 through 11. For speed k, hours = sum(ceil(pile / k)) using integer ceiling division. Feasibility is monotonic because a faster speed never needs more hours. The minimum feasible speed is 4. Shipping Capacity: weights [1..10] in 5 days. Capacity must be at least 10 and at most 55. Simulate shipping in the given order; capacity 15 is the smallest that finishes in 5 days. Split Array Largest Sum: split [7, 2, 5, 10, 8] into 2 contiguous parts while minimizing the largest part sum. Bounds are 10 and 32. Greedily count parts needed for a candidate sum. Because values are non-negative, needing at most k parts is enough: extra unused parts can be created by splitting a longer part when n ≥ k. k = 1 returns the total sum; k = n returns the maximum element. The lesson answer is 18.',
    },
    {
      title: 'Interactive Visualization',
      description:
        'Use the playground to switch demonstrations, edit custom inputs, and play the search. Each frame shows the current low, high, midpoint, eliminated range, remaining candidates, feasibility calculation, current best candidate, and the final result when the search converges. Play, Pause, Previous, Next, Reset, and speed controls replay steps generated by the actual algorithm. The monotonicity explorer lets you inspect false-to-true, true-to-false, and a non-monotonic pattern.',
    },
    {
      title: 'Complexity Analysis',
      description:
        'Each classic check is O(n). Binary search performs O(log R) checks, where R is the size of the answer range. Minimum Eating Speed uses R = max(pile), so the total time is O(n log M). Shipping Capacity and Split Array Largest Sum use R = sum of the array, so the total time is O(n log S). Extra space is O(1) besides the input. Total cost is the number of binary-search iterations times the cost of one feasibility check.',
    },
    {
      title: 'Common Mistakes',
      description:
        'Typical bugs: applying binary search without proving monotonicity, choosing bounds that miss the answer, mixing minimum-feasible and maximum-feasible updates, using a lower midpoint in a maximum search, creating an infinite loop, computing feasibility incorrectly, using floating-point ceiling, ignoring impossible inputs, confusing at most k with exactly k partitions, and overflowing a sum of large values.',
    },
    {
      title: 'Practice Challenges',
      description:
        'Work the ten challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
    {
      title: 'Related Lessons',
      description:
        'Binary Search supplies the shrinking interval. Median of Two Sorted Arrays searches a partition. Quickselect and Order Statistics search ranks. Searching Comparison shows how ordinary search methods discard candidates.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) when the first midpoint is already the boundary answer',
      average: 'O(n log R), where R is the answer-range size',
      worst:
        'O(n log M) for eating speed · O(n log S) for shipping and split-array',
    },
    space: 'O(1) extra space besides the input',
    notes: {
      time: [
        'A feasibility check for the three classic problems scans the array once: O(n).',
        'Binary search halves the answer range each time, so it needs O(log R) checks.',
        'Minimum Eating Speed: R = M = max(pile), total O(n log M).',
        'Shipping Capacity: R = S = sum(weights), total O(n log S).',
        'Split Array Largest Sum: R = S = sum(array), total O(n log S).',
        'Comparison table — Minimum Eating Speed: check O(n), total O(n log M). Shipping Capacity: check O(n), total O(n log S). Split Array Largest Sum: check O(n), total O(n log S).',
        'If a check were slower, for example O(n log n), the total would become O(n log n · log R).',
      ],
      space: [
        'The search stores low, high, mid, and a few running totals: O(1).',
        'The lesson implementations do not mutate the input arrays.',
      ],
    },
  },

  pseudocode: `function lowerMid(low, high):
  return low + floor((high − low) / 2)     // overflow-safe

function upperMid(low, high):
  return low + ceil((high − low) / 2)

function findMinimumFeasible(low, high, can):
  while low < high:
    mid ← lowerMid(low, high)
    if can(mid):
      high ← mid            // mid may be the first true value
    else:
      low ← mid + 1         // mid and everything smaller fail
  if can(low) is false:
    report that no feasible candidate exists
  return low

function findMaximumFeasible(low, high, can):
  while low < high:
    mid ← upperMid(low, high)   // avoids stalling when high = low + 1
    if can(mid):
      low ← mid             // mid may be the last true value
    else:
      high ← mid − 1
  if can(low) is false:
    report that no feasible candidate exists
  return low

function hoursNeeded(piles, speed):
  hours ← 0
  for pile in piles:
    hours ← hours + ceil(pile / speed)    // integer ceiling
  return hours

function minEatingSpeed(piles, hours):
  low ← 1
  high ← max(piles)
  return findMinimumFeasible(low, high, speed → hoursNeeded(piles, speed) ≤ hours)

function daysNeeded(weights, capacity):
  days ← 1; load ← 0
  for weight in weights:                  // original order
    if load + weight > capacity:
      days ← days + 1
      load ← weight
    else:
      load ← load + weight
  return days

function minShippingCapacity(weights, days):
  return findMinimumFeasible(max(weights), sum(weights),
    capacity → daysNeeded(weights, capacity) ≤ days)

function partsNeeded(values, maxSum):
  parts ← 1; current ← 0
  for value in values:
    if current + value > maxSum:
      parts ← parts + 1
      current ← value
    else:
      current ← current + value
  return parts

function splitArrayLargestSum(values, k):
  if k = 1: return sum(values)
  if k = length(values): return max(values)
  return findMinimumFeasible(max(values), sum(values),
    maxSum → partsNeeded(values, maxSum) ≤ k)`,

  code: {
    python: `def find_minimum_feasible(low, high, can):
    while low < high:
        mid = low + (high - low) // 2
        if can(mid):
            high = mid
        else:
            low = mid + 1
    if not can(low):
        raise ValueError("No feasible candidate")
    return low

def find_maximum_feasible(low, high, can):
    while low < high:
        mid = low + (high - low + 1) // 2
        if can(mid):
            low = mid
        else:
            high = mid - 1
    if not can(low):
        raise ValueError("No feasible candidate")
    return low

def min_eating_speed(piles, hours):
    if hours < len(piles):
        raise ValueError("Need at least one hour per pile")

    def can(speed):
        return sum((pile + speed - 1) // speed for pile in piles) <= hours

    return find_minimum_feasible(1, max(piles), can)

def min_shipping_capacity(weights, days):
    def days_needed(capacity):
        used, load = 1, 0
        for weight in weights:
            if load + weight > capacity:
                used += 1
                load = weight
            else:
                load += weight
        return used

    return find_minimum_feasible(max(weights), sum(weights),
                                 lambda capacity: days_needed(capacity) <= days)

def split_array_largest_sum(nums, k):
    if k < 1 or k > len(nums) or any(value < 0 for value in nums):
        raise ValueError("Invalid split-array input")
    if k == 1:
        return sum(nums)
    if k == len(nums):
        return max(nums)

    def parts_needed(max_sum):
        parts, current = 1, 0
        for value in nums:
            if current + value > max_sum:
                parts += 1
                current = value
            else:
                current += value
        return parts

    return find_minimum_feasible(max(nums), sum(nums),
                                 lambda max_sum: parts_needed(max_sum) <= k)`,
    javascript: `function findMinimumFeasible(low, high, can) {
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (can(mid)) high = mid;
    else low = mid + 1;
  }
  if (!can(low)) throw new Error('No feasible candidate');
  return low;
}

function findMaximumFeasible(low, high, can) {
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2);
    if (can(mid)) low = mid;
    else high = mid - 1;
  }
  if (!can(low)) throw new Error('No feasible candidate');
  return low;
}

function minEatingSpeed(piles, hours) {
  if (hours < piles.length) throw new Error('Need at least one hour per pile');
  const can = (speed) =>
    piles.reduce((sum, pile) => sum + Math.floor((pile + speed - 1) / speed), 0) <= hours;
  return findMinimumFeasible(1, Math.max(...piles), can);
}

function minShippingCapacity(weights, days) {
  const daysNeeded = (capacity) => {
    let used = 1, load = 0;
    for (const weight of weights) {
      if (load + weight > capacity) {
        used += 1;
        load = weight;
      } else {
        load += weight;
      }
    }
    return used;
  };
  return findMinimumFeasible(
    Math.max(...weights),
    weights.reduce((sum, weight) => sum + weight, 0),
    (capacity) => daysNeeded(capacity) <= days,
  );
}

function splitArrayLargestSum(nums, k) {
  if (k < 1 || k > nums.length || nums.some((value) => value < 0)) {
    throw new Error('Invalid split-array input');
  }
  if (k === 1) return nums.reduce((sum, value) => sum + value, 0);
  if (k === nums.length) return Math.max(...nums);
  const partsNeeded = (maxSum) => {
    let parts = 1, current = 0;
    for (const value of nums) {
      if (current + value > maxSum) {
        parts += 1;
        current = value;
      } else {
        current += value;
      }
    }
    return parts;
  };
  return findMinimumFeasible(
    Math.max(...nums),
    nums.reduce((sum, value) => sum + value, 0),
    (maxSum) => partsNeeded(maxSum) <= k,
  );
}`,
    typescript: `function findMinimumFeasible(
  low: number,
  high: number,
  can: (candidate: number) => boolean,
): number {
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (can(mid)) high = mid
    else low = mid + 1
  }
  if (!can(low)) throw new Error('No feasible candidate')
  return low
}

function findMaximumFeasible(
  low: number,
  high: number,
  can: (candidate: number) => boolean,
): number {
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2)
    if (can(mid)) low = mid
    else high = mid - 1
  }
  if (!can(low)) throw new Error('No feasible candidate')
  return low
}

function minEatingSpeed(piles: readonly number[], hours: number): number {
  if (hours < piles.length) throw new Error('Need at least one hour per pile')
  const can = (speed: number) =>
    piles.reduce(
      (sum, pile) => sum + Math.floor((pile + speed - 1) / speed),
      0,
    ) <= hours
  return findMinimumFeasible(1, Math.max(...piles), can)
}

function minShippingCapacity(
  weights: readonly number[],
  days: number,
): number {
  const daysNeeded = (capacity: number) => {
    let used = 1
    let load = 0
    for (const weight of weights) {
      if (load + weight > capacity) {
        used += 1
        load = weight
      } else {
        load += weight
      }
    }
    return used
  }
  return findMinimumFeasible(
    Math.max(...weights),
    weights.reduce((sum, weight) => sum + weight, 0),
    (capacity) => daysNeeded(capacity) <= days,
  )
}

function splitArrayLargestSum(nums: readonly number[], k: number): number {
  if (k < 1 || k > nums.length || nums.some((value) => value < 0)) {
    throw new Error('Invalid split-array input')
  }
  if (k === 1) return nums.reduce((sum, value) => sum + value, 0)
  if (k === nums.length) return Math.max(...nums)
  const partsNeeded = (maxSum: number) => {
    let parts = 1
    let current = 0
    for (const value of nums) {
      if (current + value > maxSum) {
        parts += 1
        current = value
      } else {
        current += value
      }
    }
    return parts
  }
  return findMinimumFeasible(
    Math.max(...nums),
    nums.reduce((sum, value) => sum + value, 0),
    (maxSum) => partsNeeded(maxSum) <= k,
  )
}`,
  },

  whenToUse: [
    'The problem asks for the smallest or largest acceptable numeric answer.',
    'You can test a candidate with a clear feasibility check.',
    'Feasibility is monotonic: false then true, or true then false.',
    'The answer range is large enough that scanning every candidate is expensive.',
  ],

  whenNotToUse: [
    'Feasibility is not monotonic; a discarded half may still contain the answer.',
    'You need a stored value or index in a sorted array; use ordinary Binary Search.',
    'The answer space is tiny and a linear scan is simpler and fast enough.',
    'The input violates the problem contract, such as negative split-array values or too few eating hours.',
  ],

  keyTakeaways: [
    'Binary search on answer searches candidate answers, not array indices.',
    'A monotonic can(mid) is required before half the range can be discarded.',
    'Minimum feasible uses high = mid; maximum feasible uses low = mid and an upper midpoint.',
    'Derive low and high from the problem: smallest possible answer and a safe maximum.',
    'Classic checks are linear, so total time is O(n log R).',
    'After the loop, confirm that the remaining candidate is actually feasible.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Find the minimum eating speed for piles [3, 6, 7, 11] and 8 hours. Expected: 4. At speed 4, hours = ceil(3/4)+ceil(6/4)+ceil(7/4)+ceil(11/4) = 1+2+2+3 = 8. Speed 3 needs 10 hours.',
      '2. Find the minimum shipping capacity for weights [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] and 5 days. Expected: 15. Capacity 15 ships [1,2,3,4,5], [6,7], [8], [9], [10]. Capacity 14 needs 6 days.',
      '3. Split [7, 2, 5, 10, 8] into 2 contiguous subarrays while minimizing the largest sum. Expected: 18. One optimal split is [7, 2, 5] and [10, 8]. A largest-sum limit of 17 needs 3 parts.',
      '4. Identify the monotonic feasibility pattern for Minimum Eating Speed. Expected: false false … true true. Speeds that are too slow fail; once a speed works, every faster speed also works. The first true value is the answer.',
      '5. Determine correct lower and upper bounds. Eating speed: low = 1, high = max(pile). Shipping: low = max(weight), high = sum(weights). Split array: low = max(value), high = sum(values). These bounds come from the input, not from an arbitrary constant.',
      '6. Trace a minimum-feasible search for eating speed on [3, 6, 7, 11] with 8 hours. Range [1, 11], mid 6 is feasible, high becomes 6. Mid 3 is infeasible, low becomes 4. Mid 4 is feasible, high becomes 4. Mid 4 with range [4, 4] stops. Answer 4.',
      '7. Trace a maximum-feasible search on [1, 8] with can(x) = x ≤ 5. Upper mid of [1, 8] is 5, feasible, low = 5. Upper mid of [5, 8] is 7, infeasible, high = 6. Upper mid of [5, 6] is 6, infeasible, high = 5. Answer 5.',
      '8. Explain why the upper midpoint is needed. With low = 4 and high = 5, a lower midpoint is 4. If 4 is feasible and the code sets low = mid, the range never changes. The upper midpoint is 5, so the search can advance.',
      '9. Identify an invalid non-monotonic feasibility function. Example: can(x) is true only at x = 3 and again for x ≥ 11. The labels are not a single false-to-true switch, so binary search may discard the true first feasible value.',
      '10. Design a feasibility check for a new problem: “smallest daily production rate that finishes n jobs in d days,” where job i needs work[i] units. can(rate) = sum(ceil(work[i] / rate)) ≤ d. Bounds: low = 1, high = max(work). The pattern is minimum feasible because a higher rate never needs more days.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first search an answer range instead of a sorted array.',
    mistakes: [
      {
        title: 'Applying binary search without proving monotonicity',
        explanation:
          'If can(mid) can switch more than once, discarding a half-range can throw away the true answer. Prove that feasibility changes at most once.',
      },
      {
        title: 'Incorrect search-space bounds',
        explanation:
          'A lower bound above the true answer, or an upper bound below it, makes the search miss. Derive bounds from the input: minimum possible answer and a safe maximum.',
      },
      {
        title: 'Confusing minimum and maximum feasible patterns',
        explanation:
          'A minimum search keeps a feasible mid by moving high. A maximum search keeps a feasible mid by moving low. Swapping those updates walks away from the boundary.',
      },
      {
        title: 'Using the lower midpoint in a maximum-feasible search',
        explanation:
          'When two candidates remain, the lower midpoint equals low. Setting low = mid then loops forever. Use the upper midpoint for the last-feasible pattern.',
      },
      {
        title: 'Infinite loops',
        explanation:
          'Loops appear when a feasible update does not shrink the range, or when mid is computed in a way that never advances. Check the two-element case by hand.',
      },
      {
        title: 'Incorrect feasibility calculations',
        explanation:
          'Eating speed must use ceiling hours per pile. Shipping must keep packages in order. Split array must use contiguous parts. A wrong simulation makes every later decision wrong.',
      },
      {
        title: 'Floating-point errors in integer problems',
        explanation:
          'Math.ceil(pile / speed) can mis-round large values. Prefer integer ceiling: floor((pile + speed − 1) / speed) or a remainder test.',
      },
      {
        title: 'Ignoring impossible input cases',
        explanation:
          'Eating needs at least one hour per pile. Shipping needs at least one day. Split array needs 1 ≤ k ≤ n and non-negative values. Detect these before searching.',
      },
      {
        title: 'Incorrect handling of exactly k versus at most k partitions',
        explanation:
          'The greedy split count returns the minimum number of parts for a candidate sum. With non-negative values and n ≥ k, needing at most k parts is enough to realize exactly k non-empty parts.',
      },
      {
        title: 'Integer overflow when summing large values',
        explanation:
          'Upper bounds and running totals can exceed a safe integer range. Add values carefully and reject inputs whose sums are not safe integers.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How search-space optimization connects to ordinary binary search, ranking, and comparison of search methods.',
    items: [
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Ordinary Binary Search discards half of a sorted collection after comparing array[mid] with a target. Binary search on answer reuses that shrinking interval, but the comparison is a feasibility check on a candidate answer.',
      },
      {
        title: 'Binary Search Advanced (/algorithms/searching)',
        description:
          'The Searching hub collects advanced binary-search applications. This lesson is the answer-range pattern: guess a limit, test it, and keep the feasible side.',
      },
      {
        title: 'Median of Two Sorted Arrays (/learn/median-of-two-sorted-arrays)',
        description:
          'The median lesson binary-searches a partition cut. That is another search-space optimization: the candidates are cuts, and a validity test decides which half to keep.',
      },
      {
        title: 'Quickselect (/learn/quickselect-deep-dive)',
        description:
          'Quickselect discards one side of a pivot to find a rank. Binary search on answer discards one side of a numeric guess after a feasibility check. Both avoid scanning every candidate.',
      },
      {
        title: 'Order Statistics (/learn/order-statistics)',
        description:
          'Order statistics asks for a ranked value. Some ranking problems instead binary-search a value domain and count how many items are at most mid, which is another monotonic check.',
      },
      {
        title: 'Search Algorithms Comparison (/algorithms/searching/comparison)',
        description:
          'The comparison page shows how Linear, Binary, Jump, Interpolation, and Exponential search discard candidates. Binary search on answer is the same elimination idea applied to answers rather than stored keys.',
      },
      {
        title: "Painter's Partition (/learn/painters-partition)",
        description:
          "Painter's Partition minimizes the maximum contiguous board workload of k painters. It is the same minimum-feasible search as Split Array Largest Sum, told with boards and painters.",
      },
    ],
  },

  previousLesson: {
    title: 'Median of Two Sorted Arrays',
    href: '/learn/median-of-two-sorted-arrays',
  },

  nextLesson: {
    title: 'Aggressive Cows: Maximum Minimum Distance',
    href: '/learn/aggressive-cows',
  },

  categoryHref: '/algorithms/searching',
}
