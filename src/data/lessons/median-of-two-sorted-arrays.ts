import type { Lesson } from './types'

export const medianOfTwoSortedArrays: Lesson = {
  slug: 'median-of-two-sorted-arrays',
  title: 'Median of Two Sorted Arrays',
  description:
    'Find the median of two already-sorted arrays. Compare brute force, merge, and the optimal binary-search partition that runs in O(log(min(m, n))) time.',
  category: 'Searching',
  difficulty: 'Advanced',
  estimatedTime: '45–55 min',
  tags: [
    'Binary Search',
    'Median',
    'Sorted Arrays',
    'Partition',
    'Merge',
    'Order Statistics',
  ],

  objectives: [
    'Explain odd-length and even-length medians for a combined sorted collection.',
    'Solve the problem by concatenating and sorting, then explain the extra work.',
    'Merge two sorted arrays with two pointers and stop at the middle ranks.',
    'Trace the binary-search partition: half, i, j, and the four boundary values.',
    'Move the search left or right from the partition validity test.',
    'Compare time and extra space for brute force, full merge, partial merge, and binary search.',
  ],

  overview: [
    'Given two individually sorted arrays, find the median of their combined sorted elements. You do not receive one merged array; you receive A and B already in order.',
    'Example: A = [1, 3], B = [2]. The combined sorted array is [1, 2, 3], so the median is 2.',
    'Another example: A = [1, 2], B = [3, 4]. The combined sorted array is [1, 2, 3, 4], so the median is (2 + 3) / 2 = 2.5.',
    'If the total length is odd, the median is the middle element. If the total length is even, the median is the average of the two middle elements.',
    'Both input arrays must already be sorted. Either array may be empty. Both arrays cannot be empty at the same time.',
  ],

  whyItMatters: [
    'A median is an order statistic: the middle rank of a sorted collection. Two sorted sources appear when you merge logs, scores, or streamed windows.',
    'Concatenating and sorting is easy, but it throws away the fact that A and B are already sorted.',
    'A two-pointer merge uses that order, and a partial merge stops once the middle ranks are known.',
    'Binary search on a partition finds the same median in O(log(min(m, n))) time and O(1) extra space.',
  ],

  visualization: {
    title: 'Median of two sorted arrays in action',
    description:
      'Enter two sorted integer arrays, compare brute force, merge, and binary-search partition, then step through cuts, boundary values, and the final median. Operation counts come from the current run.',
    type: 'median-of-two-sorted-arrays',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'The task is to find the median of two sorted arrays without requiring you to fully rebuild their merged order unless a simple approach chooses to do so.',
    },
    {
      title: 'Understanding the median',
      description:
        'Combine A = [1, 3] and B = [2] into [1, 2, 3]. Length 3 is odd, so the median is the middle value 2. Combine [1, 2] and [3, 4] into [1, 2, 3, 4]. Length 4 is even, so the median is the average of 2 and 3, which is 2.5. Validate that each array is sorted. Allow one empty array. Reject two empty arrays.',
    },
    {
      title: 'Brute force approach',
      description:
        'Concatenate A and B, sort the combined copy, then read the median. Time O((m+n) log(m+n)). Extra space O(m+n). This is easy to write, but the sort reorders values that were already ordered inside A and inside B.',
    },
    {
      title: 'Merge-based approach',
      description:
        'Use two pointers to merge in ascending order without mutating A or B. A full merge costs O(m+n) time and O(m+n) extra space. A partial merge walks only through the middle rank or ranks, which is still O(m+n) in the worst case but about half as many picks, and can use O(1) extra space if you remember only the needed middle values. Duplicates are handled by taking the smaller current head, using ≤ so equals keep a stable order.',
    },
    {
      title: 'Binary search partition approach',
      description:
        'Always binary-search the smaller array. Let half = floor((m+n+1)/2). Choose a cut i in the smaller array and set j = half − i in the other array. Read leftA, rightA, leftB, and rightB, using −∞ or +∞ at empty sides. The cut is valid when leftA ≤ rightB and leftB ≤ rightA. If valid, an odd total uses max(leftA, leftB); an even total averages that value with min(rightA, rightB). If leftA > rightB, move the search left; otherwise move right.',
    },
    {
      title: 'Interactive visualization',
      description:
        'Use the playground to edit A and B, switch approaches, and step through partitions. Play, Pause, Previous, Next, Reset, and speed controls replay the same steps. A valid partition is highlighted when it is found.',
    },
    {
      title: 'Complexity comparison',
      description:
        'Brute force is O((m+n) log(m+n)) time and O(m+n) extra space. Full merge is O(m+n) time and O(m+n) space. Partial merge is O(m+n) time and O(1) space. Binary search partition is O(log(min(m, n))) time and O(1) space. Searching the smaller array keeps j inside the larger array.',
    },
    {
      title: 'Common mistakes',
      description:
        'Typical bugs: searching the larger array, using the wrong half size, computing j incorrectly, forgetting empty-array sentinels, reversing the validity test, moving lo/hi the wrong way, using integer division on an even median, skipping the sorted-input contract, and mutating the original arrays.',
    },
    {
      title: 'Practice challenges',
      description:
        'Work the nine challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
    {
      title: 'Related lessons',
      description:
        'Binary Search supplies the shrinking interval. Merge Sort supplies the two-pointer merge. Order Statistics and Quickselect explain medians as ranks. Sorting Comparison places the sort-based brute force beside other sorts.',
    },
  ],

  complexity: {
    time: {
      best: 'O(1) when a valid partition is found immediately · O(log(min(m, n))) binary search',
      average: 'O(log(min(m, n))) binary-search partition',
      worst: 'O(log(min(m, n))) binary search · O(m+n) merge · O((m+n) log(m+n)) brute force',
    },
    space: 'Binary search O(1) · partial merge O(1) · full merge and brute force O(m+n)',
    notes: {
      time: [
        'Brute force concatenates and sorts: O((m+n) log(m+n)).',
        'Full merge and partial merge both scan linearly through the combined order, so both are O(m+n). Partial merge stops earlier, about (m+n)/2 picks, but the bound remains linear.',
        'Binary search halves the cut range in the smaller array each time → O(log(min(m, n))).',
        'Comparison table — Brute Force O((m+n) log(m+n)); Full Merge O(m+n); Partial Merge O(m+n); Binary Search Partition O(log(min(m,n))).',
        'Always search the smaller array. If you searched the larger array, j = half − i could fall outside the smaller array.',
      ],
      space: [
        'Brute force stores the combined copy: O(m+n).',
        'Full merge stores the merged array: O(m+n).',
        'Partial merge can keep only the last two taken values: O(1).',
        'Binary search partition stores a few indices and boundary values: O(1).',
        'None of the lesson implementations mutate the original arrays.',
      ],
    },
  },

  pseudocode: `function medianOfSorted(values):
  n ← length(values)
  if n is odd: return values[floor(n / 2)]
  return (values[n/2 − 1] + values[n/2]) / 2

function bruteForce(A, B):
  combined ← A followed by B          // do not mutate A or B
  sort combined
  return medianOfSorted(combined)

function partialMerge(A, B):
  i ← 0; j ← 0
  total ← length(A) + length(B)
  need ← floor(total / 2) + 1
  prev ← 0; curr ← 0
  repeat need times:
    prev ← curr
    take the smaller current head of A or B
    curr ← that value
  if total is odd: return curr
  return (prev + curr) / 2

function binarySearchPartition(A, B):
  if length(A) > length(B): swap A and B so A is smaller
  m ← length(A); n ← length(B)
  if m + n = 0: error
  half ← floor((m + n + 1) / 2)
  lo ← 0; hi ← m
  while lo ≤ hi:
    i ← lo + floor((hi − lo) / 2)
    j ← half − i
    leftA  ← −∞ if i = 0 else A[i − 1]
    rightA ← +∞ if i = m else A[i]
    leftB  ← −∞ if j = 0 else B[j − 1]
    rightB ← +∞ if j = n else B[j]
    if leftA ≤ rightB and leftB ≤ rightA:
      if m + n is odd: return max(leftA, leftB)
      return (max(leftA, leftB) + min(rightA, rightB)) / 2
    if leftA > rightB: hi ← i − 1     // cut in A is too far right
    else: lo ← i + 1                  // cut in A is too far left
  error                                 // inputs were not sorted`,

  code: {
    python: `def find_median_sorted_arrays(a, b):
    if not a and not b:
        raise ValueError("Both arrays are empty")
    if list(a) != sorted(a) or list(b) != sorted(b):
        raise ValueError("Both arrays must already be sorted")

    if len(a) > len(b):
        a, b = b, a
    m, n = len(a), len(b)
    half = (m + n + 1) // 2
    lo, hi = 0, m

    while lo <= hi:
        i = lo + (hi - lo) // 2
        j = half - i
        left_a = float("-inf") if i == 0 else a[i - 1]
        right_a = float("inf") if i == m else a[i]
        left_b = float("-inf") if j == 0 else b[j - 1]
        right_b = float("inf") if j == n else b[j]

        if left_a <= right_b and left_b <= right_a:
            if (m + n) % 2 == 1:
                return max(left_a, left_b)
            return (max(left_a, left_b) + min(right_a, right_b)) / 2
        if left_a > right_b:
            hi = i - 1
        else:
            lo = i + 1

    raise ValueError("No valid partition")`,
    javascript: `function findMedianSortedArrays(a, b) {
  if (a.length === 0 && b.length === 0) {
    throw new Error('Both arrays are empty');
  }
  const isSorted = (arr) => arr.every((value, i) => i === 0 || arr[i - 1] <= value);
  if (!isSorted(a) || !isSorted(b)) {
    throw new Error('Both arrays must already be sorted');
  }

  if (a.length > b.length) return findMedianSortedArrays(b, a);
  const m = a.length, n = b.length;
  const half = Math.floor((m + n + 1) / 2);
  let lo = 0, hi = m;

  while (lo <= hi) {
    const i = lo + Math.floor((hi - lo) / 2);
    const j = half - i;
    const leftA = i === 0 ? -Infinity : a[i - 1];
    const rightA = i === m ? Infinity : a[i];
    const leftB = j === 0 ? -Infinity : b[j - 1];
    const rightB = j === n ? Infinity : b[j];

    if (leftA <= rightB && leftB <= rightA) {
      if ((m + n) % 2 === 1) return Math.max(leftA, leftB);
      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2;
    }
    if (leftA > rightB) hi = i - 1;
    else lo = i + 1;
  }

  throw new Error('No valid partition');
}`,
    typescript: `function findMedianSortedArrays(
  a: readonly number[],
  b: readonly number[],
): number {
  if (a.length === 0 && b.length === 0) {
    throw new Error('Both arrays are empty')
  }
  const isSorted = (arr: readonly number[]) =>
    arr.every((value, i) => i === 0 || arr[i - 1]! <= value)
  if (!isSorted(a) || !isSorted(b)) {
    throw new Error('Both arrays must already be sorted')
  }

  if (a.length > b.length) return findMedianSortedArrays(b, a)
  const m = a.length
  const n = b.length
  const half = Math.floor((m + n + 1) / 2)
  let lo = 0
  let hi = m

  while (lo <= hi) {
    const i = lo + Math.floor((hi - lo) / 2)
    const j = half - i
    const leftA = i === 0 ? Number.NEGATIVE_INFINITY : a[i - 1]!
    const rightA = i === m ? Number.POSITIVE_INFINITY : a[i]!
    const leftB = j === 0 ? Number.NEGATIVE_INFINITY : b[j - 1]!
    const rightB = j === n ? Number.POSITIVE_INFINITY : b[j]!

    if (leftA <= rightB && leftB <= rightA) {
      if ((m + n) % 2 === 1) return Math.max(leftA, leftB)
      return (Math.max(leftA, leftB) + Math.min(rightA, rightB)) / 2
    }
    if (leftA > rightB) hi = i - 1
    else lo = i + 1
  }

  throw new Error('No valid partition')
}`,
  },

  whenToUse: [
    'Both arrays are already sorted and you need the median of the combined order.',
    'You want O(log(min(m, n))) time and constant extra space.',
    'One array may be empty, and you still need a well-defined median of the remaining values.',
    'You are teaching partition search as an advanced form of Binary Search.',
  ],

  whenNotToUse: [
    'The arrays are not sorted; sort them first or use a different selection method.',
    'You need the fully merged array, not only the median; then merge or concatenate and sort.',
    'Both arrays are empty; there is no median to return.',
    'You only have one unsorted array; use Order Statistics or Quickselect instead.',
  ],

  keyTakeaways: [
    'Odd total length: median is the middle element. Even total length: average of the two middle elements.',
    'Both arrays must already be sorted. Either may be empty; both may not.',
    'Brute force is simple and wastes the given order. Merge uses two pointers. Binary search partition is optimal.',
    'half = floor((m+n+1)/2) puts one extra value on the left when the total length is odd.',
    'A valid cut satisfies leftA ≤ rightB and leftB ≤ rightA.',
    'Search the smaller array so j stays inside the larger array.',
    'Never mutate the original arrays, and reject two empty inputs.',
  ],

  sortedRequirement: {
    title: 'Both arrays must already be sorted',
    description:
      'The partition test and the merge walk both assume non-decreasing order inside A and inside B.',
    paragraphs: [
      'If A or B is unsorted, a cut can look locally plausible and still place a larger value on the left of a smaller value from the other array.',
      'This lesson validates the sorted precondition and rejects unsorted input with a clear error. Duplicates are allowed: sorted means non-decreasing, not strictly increasing.',
    ],
    sorted: [1, 2, 3, 4],
    unsorted: [1, 3, 2, 4],
    explanation:
      'The lesson examples A = [1, 3] and B = [2] are each sorted. The combined median is defined from their merged order, not from either array alone.',
  },

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Find the median of [1, 3] and [2]. Combined sorted array: [1, 2, 3]. Expected: 2.',
      '2. Find the median of [1, 2] and [3, 4]. Combined sorted array: [1, 2, 3, 4]. Expected: 2.5.',
      '3. Handle one empty array: A = [], B = [1, 2, 3]. Expected: 2. The median is the median of the non-empty array.',
      '4. Find the median when both arrays contain duplicates: A = [1, 2, 2], B = [2, 3]. Combined: [1, 2, 2, 2, 3]. Expected: 2.',
      '5. Trace one binary-search partition of A = [1, 3], B = [2]. Search the smaller array B (length 1). half = floor((2+1+1)/2) = 2. The first cut on B can be 0, which places 2 values from A on the left: i = 2, j = 0. Then leftA = 3, rightA = +∞, leftB = −∞, rightB = 2. Because leftA = 3 > rightB = 2, the cut is invalid and the search on B moves right. The next cut is j = 1, i = 1: leftA = 1, rightA = 3, leftB = 2, rightB = +∞. That cut is valid, and the odd median is max(1, 2) = 2.',
      '6. Identify an invalid partition and the correct search direction. If the cut in the searched array is too far right, move hi to cut − 1. If it is too far left, move lo to cut + 1. When searching A, leftA > rightB means too far right.',
      '7. Explain why the smaller array must be searched. half is about half of m+n. If i ranges over the larger array, j = half − i can become negative or larger than the smaller length. Searching the smaller array keeps j inside [0..n].',
      '8. Calculate the four partition boundary values for A = [1, 3], B = [2] with i = 1 and j = 1. half = 2. leftA = 1, rightA = 3, leftB = 2, rightB = +∞. Check: 1 ≤ +∞ and 2 ≤ 3, so the partition is valid. The total length is odd, so the median is max(1, 2) = 2.',
      '9. Explain why the left partition uses Math.floor((m+n+1)/2). Adding 1 before dividing puts the extra middle value on the left when m+n is odd. Then the odd median is simply the maximum value on the left side, with no separate odd/even index arithmetic.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement the binary-search partition.',
    mistakes: [
      {
        title: 'Binary-searching the larger array',
        explanation:
          'If i ranges over the larger length, j = half − i may be negative or past the smaller array. Always search min(m, n).',
      },
      {
        title: 'Incorrect partition size for odd totals',
        explanation:
          'Use half = floor((m+n+1)/2), not floor((m+n)/2). The +1 keeps the extra middle value on the left when the total is odd.',
      },
      {
        title: 'Incorrect calculation of j',
        explanation:
          'j must be half − i so the two left parts together hold exactly half the combined values.',
      },
      {
        title: 'Forgetting empty-array boundary cases',
        explanation:
          'If i = 0 or j = 0, that left side is empty. If i = m or j = n, that right side is empty. Use sentinels instead of reading off the array.',
      },
      {
        title: 'Incorrect infinity sentinels',
        explanation:
          'An empty left side uses −∞ so it never beats a real right value. An empty right side uses +∞ so it never loses to a real left value.',
      },
      {
        title: 'Using the wrong partition validity condition',
        explanation:
          'The cut is valid only when leftA ≤ rightB and leftB ≤ rightA. Checking only one inequality can accept a crossed partition.',
      },
      {
        title: 'Moving binary-search boundaries in the wrong direction',
        explanation:
          'If leftA > rightB, the cut in A is too far right: hi = i − 1. If leftB > rightA, the cut is too far left: lo = i + 1. Reversing those updates searches away from the valid cut.',
      },
      {
        title: 'Integer division errors for even-length medians',
        explanation:
          'When the total length is even, average the two middle values with real division. Integer division would turn 2.5 into 2.',
      },
      {
        title: 'Assuming the input arrays are sorted without validation or documented preconditions',
        explanation:
          'The algorithm is correct only for non-decreasing A and B. Validate the contract or document it; unsorted input can produce a wrong median.',
      },
      {
        title: 'Mutating original arrays',
        explanation:
          'Concatenating with in-place sort, or merging into A, changes the caller’s data. Copy or use indices only.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How median search connects to binary search, merging, ranking, and sorting trade-offs.',
    items: [
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'The optimal solution is Binary Search on a cut, not on a target value. Each failed partition discards half of the remaining cuts in the smaller array.',
      },
      {
        title: 'Binary Search Advanced (/algorithms/searching)',
        description:
          'This lesson is the advanced binary-search application: search a partition. Other advanced variations, such as rotated sorted arrays, are listed on the Searching hub.',
      },
      {
        title: 'Quickselect (/learn/quickselect-deep-dive)',
        description:
          'Quickselect finds a rank in one unsorted array. This problem already has two sorted arrays, so a partition search can find the median rank without pivoting.',
      },
      {
        title: 'Order Statistics (/learn/order-statistics)',
        description:
          'A median is the middle order statistic. For odd total length n it is rank floor(n/2)+1; for even length it averages the two central ranks.',
      },
      {
        title: 'Merge Sort (/learn/merge-sort)',
        description:
          'The merge-based approach reuses the same two-pointer merge of two sorted runs. Partial merge stops once the middle ranks are known.',
      },
      {
        title: 'Sorting Comparison (/algorithms/sorting/comparison)',
        description:
          'Brute force concatenates and sorts. The comparison page shows why that extra sort costs O((m+n) log(m+n)) even though A and B were already ordered.',
      },
    ],
  },

  previousLesson: {
    title: 'Quickselect Deep Dive: Partition Strategies and Randomized Selection',
    href: '/learn/quickselect-deep-dive',
  },

  nextLesson: {
    title: 'Binary Search on Answer',
    href: '/learn/binary-search-on-answer',
  },

  categoryHref: '/algorithms/searching',
}
