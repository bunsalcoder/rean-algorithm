import type { Lesson } from './types'

export const inversionCount: Lesson = {
  slug: 'inversion-count',
  title: 'Counting Inversions',
  description:
    'Learn to count inversions with brute force, Merge Sort, and Fenwick Tree + coordinate compression — including interactive visualizations for each approach.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '35–45 min',
  tags: [
    'Inversion Count',
    'Merge Sort',
    'Fenwick Tree',
    'Coordinate Compression',
    'Divide and Conquer',
    'Sorting',
  ],

  objectives: [
    'Define an inversion as a pair (i, j) with i < j and arr[i] > arr[j], and explain why equals are not inversions.',
    'Implement the O(n²) nested-loop brute-force counter.',
    'Count inversions during Merge Sort merges by adding mid − leftPointer + 1 when taking from the right.',
    'Count inversions with Fenwick Tree frequencies after coordinate compression, processing right to left.',
    'Compare time and space trade-offs across the three approaches.',
    'Validate that all three methods return the same count on the same input.',
  ],

  overview: [
    'An inversion measures how far an array is from sorted order. Formally, indices (i, j) form an inversion when i < j and arr[i] > arr[j]. Equal values do not form inversions.',
    'Running example: [2, 4, 1, 3, 5]. The inversions are (2, 1), (4, 1), and (4, 3) — three in total. A reverse-sorted array [5, 4, 3, 2, 1] has 10 inversions (every pair). An already-sorted array [1, 2, 3, 4, 5] has 0.',
    'Three classic solutions appear in this lesson: a clear O(n²) double loop; an O(n log n) Merge Sort that counts while merging; and an O(n log n) Fenwick Tree walk over compressed ranks from right to left.',
    'Both optimized methods preserve the input array and agree with brute force on every valid example in the playground.',
  ],

  whyItMatters: [
    'Inversion count is a standard interview and contest problem that connects sorting with order-statistic data structures.',
    'The Merge Sort technique shows how divide-and-conquer can extract more than a sorted array — cross-half statistics fall out of the merge.',
    'The Fenwick approach is the same pattern used for “count smaller elements to the right” and online frequency queries after ranking.',
    'Comparing O(n²) and O(n log n) on the same problem makes complexity trade-offs concrete.',
  ],

  visualization: {
    title: 'Counting Inversions in action',
    description:
      'Step through brute-force pair checks, Merge Sort merge contributions, and Fenwick Tree right-to-left queries. Edit the array, load presets, and confirm all approaches agree.',
    type: 'inversion-count',
  },

  steps: [
    {
      title: 'What is an inversion?',
      description:
        'A pair of indices (i, j) with i < j and arr[i] > arr[j]. Example [2, 4, 1, 3, 5] → (2,1), (4,1), (4,3). Equals such as (3,3) are never inversions.',
    },
    {
      title: 'Brute force approach',
      description:
        'For every i, scan j = i+1 … n−1 and increment when arr[i] > arr[j]. Easy to understand, O(n²) time, O(1) extra space. Fine for tiny n; too slow for large arrays.',
    },
    {
      title: 'Merge Sort approach',
      description:
        'Sort with Merge Sort while counting. When the next right-half value is smaller than the current left-half value, it forms inversions with all remaining left elements — add mid − leftPointer + 1. Use ≤ so equals stay stable and uncounted.',
    },
    {
      title: 'Fenwick Tree + compression',
      description:
        'Compress values to ranks, then scan right to left. Query how many already-seen ranks are strictly smaller, add that to the answer, then update the current rank. Right-to-left makes “already seen” mean “to the right.”',
    },
    {
      title: 'Interactive visualization',
      description:
        'Use the playground to run each approach, step through comparisons and merges, watch Fenwick queries/updates, and compare final counts.',
    },
    {
      title: 'Complexity comparison',
      description:
        'Brute force: O(n²) time, O(1) extra space. Merge Sort and Fenwick + compression: O(n log n) time, O(n) extra space. Prefer O(n log n) once n grows.',
    },
    {
      title: 'Practical applications',
      description:
        'Measuring disorder, ranking problems, “count smaller to the right,” and as a building block with Fenwick / Segment Trees after compression.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n log n) optimized · O(n²) brute force',
      average: 'O(n log n) optimized · O(n²) brute force',
      worst: 'O(n log n) optimized · O(n²) brute force',
    },
    space: 'O(1) brute force · O(n) Merge Sort / Fenwick',
    notes: {
      time: [
        'Brute force compares every pair — Θ(n²) comparisons.',
        'Merge Sort counts during merges: O(n log n) total.',
        'Fenwick: O(n log n) compression + O(n log n) queries/updates.',
      ],
      space: [
        'Brute force uses O(1) extra memory besides the output count.',
        'Merge Sort needs an O(n) merge buffer.',
        'Fenwick needs O(n) for ranks and the frequency tree.',
      ],
    },
  },

  pseudocode: `function countInversionsBruteForce(arr):
  count ← 0
  for i ← 0 to n - 1:
    for j ← i + 1 to n - 1:
      if arr[i] > arr[j]:
        count ← count + 1
  return count

function mergeAndCount(arr, buffer, lo, mid, hi):
  left ← lo; right ← mid + 1; write ← lo; inv ← 0
  while left ≤ mid and right ≤ hi:
    if arr[left] ≤ arr[right]:          // equals are NOT inversions
      buffer[write] ← arr[left]; left ← left + 1
    else:
      inv ← inv + (mid - left + 1)       // all remaining left values
      buffer[write] ← arr[right]; right ← right + 1
    write ← write + 1
  copy leftovers; write buffer back to arr[lo..hi]
  return inv

function countInversionsMergeSort(arr):
  working ← copy(arr)
  return sortAndCount(working, 0, n - 1)  // returns (sorted, count)

function countInversionsFenwick(arr):
  ranks ← compress(arr)                 // coordinate compression
  bit ← empty Fenwick of size uniqueCount
  count ← 0
  for i ← n - 1 down to 0:
    r ← ranks[i]
    if r > 0:
      count ← count + bit.prefixSum(r - 1)  // strictly smaller
    bit.update(r, +1)
  return count`,

  code: {
    python: `def count_inversions_brute(arr):
    count = 0
    n = len(arr)
    for i in range(n):
        for j in range(i + 1, n):
            if arr[i] > arr[j]:
                count += 1
    return count


def count_inversions_merge_sort(arr):
    def merge_and_count(a, buf, lo, mid, hi):
        left, right, write, inv = lo, mid + 1, lo, 0
        while left <= mid and right <= hi:
            if a[left] <= a[right]:
                buf[write] = a[left]
                left += 1
            else:
                inv += mid - left + 1
                buf[write] = a[right]
                right += 1
            write += 1
        while left <= mid:
            buf[write] = a[left]
            left += 1
            write += 1
        while right <= hi:
            buf[write] = a[right]
            right += 1
            write += 1
        for i in range(lo, hi + 1):
            a[i] = buf[i]
        return inv

    def sort_and_count(a, buf, lo, hi):
        if lo >= hi:
            return 0
        mid = (lo + hi) // 2
        inv = sort_and_count(a, buf, lo, mid)
        inv += sort_and_count(a, buf, mid + 1, hi)
        inv += merge_and_count(a, buf, lo, mid, hi)
        return inv

    working = list(arr)
    buf = [0] * len(arr)
    return sort_and_count(working, buf, 0, len(arr) - 1), working


def count_inversions_fenwick(arr):
    # ranks via sort + unique (coordinate compression)
    sorted_unique = sorted(set(arr))
    rank = {v: i for i, v in enumerate(sorted_unique)}
    n = len(sorted_unique)
    bit = [0] * (n + 1)

    def prefix(i):
        s, i = 0, i + 1
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    def add(i, delta):
        i += 1
        while i <= n:
            bit[i] += delta
            i += i & -i

    count = 0
    for value in reversed(arr):
        r = rank[value]
        if r > 0:
            count += prefix(r - 1)
        add(r, 1)
    return count`,
    javascript: `function countInversionsBruteForce(arr) {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) count++;
    }
  }
  return count;
}

function countInversionsMergeSort(arr) {
  const working = [...arr];
  const buffer = new Array(arr.length);

  function mergeAndCount(lo, mid, hi) {
    let left = lo, right = mid + 1, write = lo, inv = 0;
    while (left <= mid && right <= hi) {
      if (working[left] <= working[right]) {
        buffer[write++] = working[left++];
      } else {
        inv += mid - left + 1;
        buffer[write++] = working[right++];
      }
    }
    while (left <= mid) buffer[write++] = working[left++];
    while (right <= hi) buffer[write++] = working[right++];
    for (let i = lo; i <= hi; i++) working[i] = buffer[i];
    return inv;
  }

  function sortAndCount(lo, hi) {
    if (lo >= hi) return 0;
    const mid = (lo + hi) >> 1;
    return (
      sortAndCount(lo, mid) +
      sortAndCount(mid + 1, hi) +
      mergeAndCount(lo, mid, hi)
    );
  }

  const count = sortAndCount(0, working.length - 1);
  return { sorted: working, count };
}

function countInversionsFenwick(arr) {
  const sortedUnique = [...new Set(arr)].sort((a, b) => a - b);
  const rank = new Map(sortedUnique.map((v, i) => [v, i]));
  const n = sortedUnique.length;
  const bit = new Array(n + 1).fill(0);

  function prefix(i) {
    let s = 0;
    for (let x = i + 1; x > 0; x -= x & -x) s += bit[x];
    return s;
  }
  function add(i, delta) {
    for (let x = i + 1; x <= n; x += x & -x) bit[x] += delta;
  }

  let count = 0;
  for (let i = arr.length - 1; i >= 0; i--) {
    const r = rank.get(arr[i]);
    if (r > 0) count += prefix(r - 1);
    add(r, 1);
  }
  return count;
}`,
    typescript: `function countInversionsBruteForce(arr: readonly number[]): number {
  let count = 0
  for (let i = 0; i < arr.length; i += 1) {
    for (let j = i + 1; j < arr.length; j += 1) {
      if (arr[i]! > arr[j]!) count += 1
    }
  }
  return count
}

function countInversionsMergeSort(
  arr: readonly number[],
): { sorted: number[]; count: number } {
  const working = [...arr]
  const buffer = new Array<number>(arr.length)

  function mergeAndCount(lo: number, mid: number, hi: number): number {
    let left = lo
    let right = mid + 1
    let write = lo
    let inv = 0
    while (left <= mid && right <= hi) {
      if (working[left]! <= working[right]!) {
        buffer[write++] = working[left++]!
      } else {
        inv += mid - left + 1
        buffer[write++] = working[right++]!
      }
    }
    while (left <= mid) buffer[write++] = working[left++]!
    while (right <= hi) buffer[write++] = working[right++]!
    for (let i = lo; i <= hi; i += 1) working[i] = buffer[i]!
    return inv
  }

  function sortAndCount(lo: number, hi: number): number {
    if (lo >= hi) return 0
    const mid = (lo + hi) >> 1
    return (
      sortAndCount(lo, mid) +
      sortAndCount(mid + 1, hi) +
      mergeAndCount(lo, mid, hi)
    )
  }

  const count = sortAndCount(0, working.length - 1)
  return { sorted: working, count }
}

function countInversionsFenwick(arr: readonly number[]): number {
  const sortedUnique = [...new Set(arr)].sort((a, b) => a - b)
  const rank = new Map(sortedUnique.map((v, i) => [v, i]))
  const n = sortedUnique.length
  const bit = new Array<number>(n + 1).fill(0)

  const prefix = (i: number): number => {
    let s = 0
    for (let x = i + 1; x > 0; x -= x & -x) s += bit[x]!
    return s
  }
  const add = (i: number, delta: number): void => {
    for (let x = i + 1; x <= n; x += x & -x) bit[x]! += delta
  }

  let count = 0
  for (let i = arr.length - 1; i >= 0; i -= 1) {
    const r = rank.get(arr[i]!)!
    if (r > 0) count += prefix(r - 1)
    add(r, 1)
  }
  return count
}`,
  },

  whenToUse: [
    'You need the number of out-of-order pairs, or a measure of disorder relative to sorted order.',
    'n is large enough that O(n²) is too slow — use Merge Sort or Fenwick + compression (/learn/fenwick-tree, /learn/coordinate-compression).',
    'You already implement Merge Sort (/learn/merge-sort) and can extend the merge step.',
    'You need related queries like “count smaller to the right” with a frequency tree.',
  ],

  whenNotToUse: [
    'n is tiny and clarity matters more than asymptotics — brute force is fine.',
    'You only need a fully sorted array with no inversion statistic.',
    'Values are not orderable with a total order, or you need floating-point ranks without a clear equality rule.',
  ],

  keyTakeaways: [
    'Inversion: i < j and arr[i] > arr[j]. Equals are not inversions.',
    'Brute force is O(n²) and easiest to verify by hand.',
    'Merge Sort adds mid − leftPointer + 1 when taking from the right.',
    'Fenwick + compression scans right to left and queries strictly smaller ranks.',
    'Both optimized methods are O(n log n) time and O(n) extra space.',
    'Always check that all approaches agree on the same input.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Count inversions in [3, 1, 2]. Expected: 2 — pairs (3,1) and (3,2).',
      '2. Count inversions in [2, 4, 1, 3, 5]. Expected: 3 — (2,1), (4,1), (4,3).',
      '3. Reverse-sorted [5, 4, 3, 2, 1]. Expected: 10 = 5×4/2. Every pair is an inversion.',
      '4. Why don’t duplicates form inversions? Definition requires strictly greater (arr[i] > arr[j]). With ≤ in merge / strictly-smaller Fenwick queries, equals contribute 0.',
      '5. Merge Sort merge: left [2, 4], right [1], mid=1, leftPointer=0. Taking 1 adds mid − leftPointer + 1 = 2. One comparison, two inversions.',
      '6. Fenwick: for rank r, query prefixSum(r − 1) (or skip if r = 0) so only strictly smaller ranks count.',
      '7. Why right-to-left? Elements already in the tree are to the right of the current index, so “smaller already seen” = “smaller with larger index” = inversion.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement inversion counting.',
    mistakes: [
      {
        title: 'Counting equal values as inversions',
        explanation:
          'Use strict > in the definition. In Merge Sort take left on ≤. In Fenwick query ranks strictly below the current rank.',
      },
      {
        title: 'Wrong merge contribution formula',
        explanation:
          'With inclusive indices, adding a right value contributes mid − leftPointer + 1 remaining left elements — not mid − leftPointer or the full left half length.',
      },
      {
        title: 'Mutating the original array',
        explanation:
          'Work on a copy for Merge Sort. Compression and Fenwick updates must not rewrite the caller’s input.',
      },
      {
        title: 'Processing Fenwick left-to-right without adjusting the query',
        explanation:
          'Right-to-left makes “seen” mean “to the right.” Left-to-right needs a different query (count larger on the left) and is easier to get wrong.',
      },
      {
        title: 'Skipping coordinate compression',
        explanation:
          'Large, negative, or sparse values cannot index a frequency Fenwick of size max(value). Rank them first.',
      },
      {
        title: 'Mixing zero-based ranks with one-based BIT indices',
        explanation:
          'Public APIs here use zero-based ranks; the BIT internals are one-based. Use the project’s prefixSum/update helpers so the conversion stays consistent.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How inversion counting ties into sorting, trees, and ranking techniques elsewhere in Rean Algorithm.',
    items: [
      {
        title: 'Merge Sort (/learn/merge-sort)',
        description:
          'The same divide-and-conquer merge powers the O(n log n) counter — cross inversions appear when the right half wins a comparison.',
      },
      {
        title: 'Fenwick Tree (/learn/fenwick-tree)',
        description:
          'A frequency BIT answers “how many smaller ranks are already present?” in O(log n) after each update.',
      },
      {
        title: 'Coordinate Compression (/learn/coordinate-compression)',
        description:
          'Maps large or sparse values to compact ranks so the Fenwick universe fits in O(n) memory.',
      },
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Lower/upper bound on sorted unique coordinates underpin compression lookups and related order statistics.',
      },
      {
        title: 'Sorting Algorithms (/algorithms/sorting)',
        description:
          'Inversion count measures disorder; sorting removes inversions. Merge Sort is the natural counting vehicle among classic sorts.',
      },
      {
        title: "Mo's Algorithm (/learn/mos-algorithm)",
        description:
          'Another offline technique that often pairs with compression for frequency maps — different problem shape, shared ranking ideas.',
      },
    ],
  },

  previousLesson: {
    title: 'Coordinate Compression',
    href: '/learn/coordinate-compression',
  },

  nextLesson: {
    title: 'Counting Smaller Elements to the Right',
    href: '/learn/count-smaller-elements',
  },

  categoryHref: '/data-structures',
}
