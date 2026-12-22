import type { Lesson } from './types'

export const countSmallerElements: Lesson = {
  slug: 'count-smaller-elements',
  title: 'Counting Smaller Elements to the Right',
  description:
    'For each array index, count strictly smaller values to its right. Learn brute force, indexed Merge Sort, and Fenwick Tree + coordinate compression with interactive visualizations.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '35–45 min',
  tags: [
    'Count Smaller',
    'Merge Sort',
    'Fenwick Tree',
    'Coordinate Compression',
    'Divide and Conquer',
    'Inversion Count',
  ],

  objectives: [
    'State the problem: result[i] is the number of strictly smaller values to the right of arr[i].',
    'Implement the O(n²) nested-loop brute-force scan.',
    'Count smaller right-side values during Merge Sort by attaching original indices and adding already-moved right-half counts.',
    'Count with Fenwick Tree frequencies after coordinate compression, processing right to left with strictly-smaller prefix queries.',
    'Compare time and space trade-offs across the three approaches.',
    'Validate that all three methods return the same result array on the same input.',
  ],

  overview: [
    'Given an integer array, return a new array where each position stores how many strictly smaller elements appear to the right of the corresponding original element. Equal values never count.',
    'Running example: [5, 2, 6, 1] → [2, 1, 1, 0]. For 5, the smaller right-side values are 2 and 1. For 2, only 1 is smaller. For 6, only 1 is smaller. For 1, nothing remains to the right.',
    'More examples: [1, 2, 3] → [0, 0, 0]; [3, 2, 1] → [2, 1, 0]; [2, 2, 2] → [0, 0, 0]; [-1, -2, 0] → [1, 0, 0].',
    'Three classic solutions appear in this lesson: a clear O(n²) double loop; an O(n log n) Merge Sort that counts while merging indexed values; and an O(n log n) Fenwick Tree walk over compressed ranks from right to left.',
  ],

  whyItMatters: [
    'The sum of the result array equals the inversion count of the same array, so this problem is the per-index form of inversion counting.',
    'Each result value is a relative ranking: how many later elements sit below the current value. For [5, 2, 6, 1], the result [2, 1, 1, 0] says 5 is larger than two later values, 2 and 6 each beat one later value, and 1 beats none.',
    'The Fenwick approach is the same frequency-tree pattern used for offline ranking and order-statistic queries after compression.',
    'Comparing O(n²) and O(n log n) on one output array makes complexity trade-offs concrete.',
  ],

  visualization: {
    title: 'Counting Smaller Elements in action',
    description:
      'Step through brute-force right-side comparisons, indexed Merge Sort merges, and Fenwick Tree right-to-left queries. Edit the array, load presets, and confirm all approaches agree.',
    type: 'count-smaller-elements',
  },

  steps: [
    {
      title: 'Understanding the problem',
      description:
        'result[i] counts indices j > i with arr[j] < arr[i]. Strictly smaller is required: [2, 2, 2] produces [0, 0, 0]. The output stays aligned with original indices, and the input array is not mutated.',
    },
    {
      title: 'Brute force approach',
      description:
        'For every i, set count = 0, scan j = i+1 … n−1, increment when arr[j] < arr[i], then store the count at index i. Time O(n²). Extra space O(n) for the result.',
    },
    {
      title: 'Merge Sort approach',
      description:
        'Attach each value to its original index. Divide by index ranges, sort halves, then merge. Take from the right only when it is strictly smaller. When taking a left element, add the number of right-half values already moved — those values originally sat to the right of that left index. Equals take the left value first, so they are not counted.',
    },
    {
      title: 'Fenwick Tree + compression',
      description:
        'Compress values to ranks, then scan right to left. Query prefixSum(rank − 1) for strictly smaller ranks already seen, store that count at the original index, then update the current rank. Right-to-left makes “already seen” mean “to the right.”',
    },
    {
      title: 'Interactive visualization',
      description:
        'Use the playground to run each approach, inspect the original array, right-side values, and result array, and compare final outputs.',
    },
    {
      title: 'Algorithm comparison',
      description:
        'Brute force: O(n²) time, O(n) extra space. Merge Sort: O(n log n) time, O(n) extra space. Fenwick + compression: O(n log n) time, O(n) extra space. Prefer an optimized method once n grows.',
    },
    {
      title: 'Practical applications',
      description:
        'Inversion counting is the sum of this result. The counts also rank elements by how many later values they beat, and they reuse Fenwick frequency queries after offline ranking.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n log n) optimized · O(n²) brute force',
      average: 'O(n log n) optimized · O(n²) brute force',
      worst: 'O(n log n) optimized · O(n²) brute force',
    },
    space: 'O(n) for the result on every approach · O(n) auxiliary for Merge Sort / Fenwick',
    notes: {
      time: [
        'Brute force compares each element with every later element — Θ(n²) comparisons.',
        'Merge Sort counts during merges: O(n log n) total.',
        'Fenwick: O(n log n) compression + O(n log n) queries/updates.',
        'Comparison table — Brute Force O(n²) / O(n); Merge Sort O(n log n) / O(n); Fenwick Tree + Compression O(n log n) / O(n).',
      ],
      space: [
        'Every approach stores an O(n) result array.',
        'Merge Sort also needs an O(n) buffer of indexed values.',
        'Fenwick needs O(n) for ranks and the frequency tree.',
      ],
    },
  },

  pseudocode: `function countSmallerBruteForce(arr):
  result ← array of n zeros
  for i ← 0 to n - 1:
    count ← 0
    for j ← i + 1 to n - 1:
      if arr[j] < arr[i]:          // strictly smaller only
        count ← count + 1
    result[i] ← count
  return result

function mergeIndexed(items, buffer, result, lo, mid, hi):
  left ← lo; right ← mid + 1; write ← lo; rightMoved ← 0
  while left ≤ mid and right ≤ hi:
    if items[right].value < items[left].value:   // strict <
      buffer[write] ← items[right]
      right ← right + 1
      rightMoved ← rightMoved + 1
    else:                                       // equals take left
      result[items[left].index] ← result[items[left].index] + rightMoved
      buffer[write] ← items[left]
      left ← left + 1
    write ← write + 1
  while left ≤ mid:
    result[items[left].index] ← result[items[left].index] + rightMoved
    buffer[write] ← items[left]; left ← left + 1; write ← write + 1
  copy remaining right values; write buffer back to items[lo..hi]

function countSmallerMergeSort(arr):
  items ← [(arr[i], i) for i in 0..n-1]   // keep original indices
  result ← array of n zeros
  sortAndCount(items, 0, n - 1)
  return result

function countSmallerFenwick(arr):
  ranks ← compress(arr)                   // coordinate compression
  bit ← empty Fenwick of size uniqueCount
  result ← array of n zeros
  for i ← n - 1 down to 0:
    r ← ranks[i]
    if r > 0:
      result[i] ← bit.prefixSum(r - 1)    // strictly smaller
    bit.update(r, +1)
  return result`,

  code: {
    python: `def count_smaller_brute(arr):
    n = len(arr)
    result = [0] * n
    for i in range(n):
        count = 0
        for j in range(i + 1, n):
            if arr[j] < arr[i]:
                count += 1
        result[i] = count
    return result


def count_smaller_merge_sort(arr):
    n = len(arr)
    items = [(arr[i], i) for i in range(n)]
    result = [0] * n

    def merge(lo, mid, hi):
        left, right, write, moved = lo, mid + 1, lo, 0
        buf = [None] * (hi - lo + 1)
        k = 0
        while left <= mid and right <= hi:
            if items[right][0] < items[left][0]:
                buf[k] = items[right]
                right += 1
                moved += 1
            else:
                result[items[left][1]] += moved
                buf[k] = items[left]
                left += 1
            k += 1
        while left <= mid:
            result[items[left][1]] += moved
            buf[k] = items[left]
            left += 1
            k += 1
        while right <= hi:
            buf[k] = items[right]
            right += 1
            k += 1
        items[lo:hi + 1] = buf

    def sort_and_count(lo, hi):
        if lo >= hi:
            return
        mid = (lo + hi) // 2
        sort_and_count(lo, mid)
        sort_and_count(mid + 1, hi)
        merge(lo, mid, hi)

    sort_and_count(0, n - 1)
    return result


def count_smaller_fenwick(arr):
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

    result = [0] * len(arr)
    for i in range(len(arr) - 1, -1, -1):
        r = rank[arr[i]]
        if r > 0:
            result[i] = prefix(r - 1)
        add(r, 1)
    return result`,
    javascript: `function countSmallerBruteForce(arr) {
  const result = new Array(arr.length).fill(0);
  for (let i = 0; i < arr.length; i++) {
    let count = 0;
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[j] < arr[i]) count++;
    }
    result[i] = count;
  }
  return result;
}

function countSmallerMergeSort(arr) {
  const items = arr.map((value, index) => ({ value, index }));
  const result = new Array(arr.length).fill(0);

  function merge(lo, mid, hi) {
    const buf = [];
    let left = lo, right = mid + 1, moved = 0;
    while (left <= mid && right <= hi) {
      if (items[right].value < items[left].value) {
        buf.push(items[right++]);
        moved++;
      } else {
        result[items[left].index] += moved;
        buf.push(items[left++]);
      }
    }
    while (left <= mid) {
      result[items[left].index] += moved;
      buf.push(items[left++]);
    }
    while (right <= hi) buf.push(items[right++]);
    for (let i = 0; i < buf.length; i++) items[lo + i] = buf[i];
  }

  function sortAndCount(lo, hi) {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1;
    sortAndCount(lo, mid);
    sortAndCount(mid + 1, hi);
    merge(lo, mid, hi);
  }

  sortAndCount(0, arr.length - 1);
  return result;
}

function countSmallerFenwick(arr) {
  const sortedUnique = [...new Set(arr)].sort((a, b) => a - b);
  const rank = new Map(sortedUnique.map((v, i) => [v, i]));
  const n = sortedUnique.length;
  const bit = new Array(n + 1).fill(0);

  const prefix = (i) => {
    let s = 0;
    for (let x = i + 1; x > 0; x -= x & -x) s += bit[x];
    return s;
  };
  const add = (i, delta) => {
    for (let x = i + 1; x <= n; x += x & -x) bit[x] += delta;
  };

  const result = new Array(arr.length).fill(0);
  for (let i = arr.length - 1; i >= 0; i--) {
    const r = rank.get(arr[i]);
    if (r > 0) result[i] = prefix(r - 1);
    add(r, 1);
  }
  return result;
}`,
    typescript: `function countSmallerBruteForce(arr: readonly number[]): number[] {
  const result = new Array<number>(arr.length).fill(0)
  for (let i = 0; i < arr.length; i += 1) {
    let count = 0
    for (let j = i + 1; j < arr.length; j += 1) {
      if (arr[j]! < arr[i]!) count += 1
    }
    result[i] = count
  }
  return result
}

type Indexed = { value: number; index: number }

function countSmallerMergeSort(arr: readonly number[]): number[] {
  const items: Indexed[] = arr.map((value, index) => ({ value, index }))
  const result = new Array<number>(arr.length).fill(0)

  function merge(lo: number, mid: number, hi: number): void {
    const buf: Indexed[] = []
    let left = lo
    let right = mid + 1
    let moved = 0
    while (left <= mid && right <= hi) {
      if (items[right]!.value < items[left]!.value) {
        buf.push(items[right]!)
        right += 1
        moved += 1
      } else {
        result[items[left]!.index] += moved
        buf.push(items[left]!)
        left += 1
      }
    }
    while (left <= mid) {
      result[items[left]!.index] += moved
      buf.push(items[left]!)
      left += 1
    }
    while (right <= hi) {
      buf.push(items[right]!)
      right += 1
    }
    for (let i = 0; i < buf.length; i += 1) items[lo + i] = buf[i]!
  }

  function sortAndCount(lo: number, hi: number): void {
    if (lo >= hi) return
    const mid = (lo + hi) >> 1
    sortAndCount(lo, mid)
    sortAndCount(mid + 1, hi)
    merge(lo, mid, hi)
  }

  sortAndCount(0, arr.length - 1)
  return result
}

function countSmallerFenwick(arr: readonly number[]): number[] {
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

  const result = new Array<number>(arr.length).fill(0)
  for (let i = arr.length - 1; i >= 0; i -= 1) {
    const r = rank.get(arr[i]!)!
    if (r > 0) result[i] = prefix(r - 1)
    add(r, 1)
  }
  return result
}`,
  },

  whenToUse: [
    'You need a per-index count of strictly smaller values to the right, not only a total inversion count.',
    'n is large enough that O(n²) is too slow — use Merge Sort or Fenwick + compression (/learn/fenwick-tree, /learn/coordinate-compression).',
    'You already implement Merge Sort (/learn/merge-sort) and can keep original indices during the merge.',
    'You need related ranking or frequency queries after compressing values.',
  ],

  whenNotToUse: [
    'n is tiny and clarity matters more than asymptotics — brute force is fine.',
    'You only need the total number of inversions; Counting Inversions already returns that sum.',
    'Values are not orderable with a total order, or you need floating-point ranks without a clear equality rule.',
  ],

  keyTakeaways: [
    'result[i] counts strictly smaller values to the right of arr[i]. Equals do not count.',
    'Brute force is O(n²) time and O(n) extra space for the result.',
    'Merge Sort keeps original indices and adds already-moved right-half counts when taking a left value.',
    'Fenwick + compression scans right to left and queries prefixSum(rank − 1).',
    'Both optimized methods are O(n log n) time and O(n) extra space.',
    'The sum of the result equals the inversion count of the same array.',
    'Always check that all approaches agree on the same input.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Solve [5, 2, 6, 1]. Expected: [2, 1, 1, 0]. 5 sees 2 and 1; 2 sees 1; 6 sees 1; 1 sees nothing.',
      '2. Solve [3, 2, 1]. Expected: [2, 1, 0]. Reverse order makes every later value smaller.',
      '3. Solve [2, 2, 2]. Expected: [0, 0, 0]. Equal values are not strictly smaller.',
      '4. Solve an array with negatives, such as [-1, -2, 0]. Expected: [1, 0, 0]. Only -2 is smaller than -1; 0 is larger.',
      '5. Why don’t equal elements count? The problem asks for strictly smaller values. Merge Sort takes the left value when values are equal; Fenwick queries ranks strictly below the current rank.',
      '6. Fenwick prefix query: for rank r > 0, query prefixSum(r − 1). Rank 0 has no strictly smaller rank, so the count is 0.',
      '7. How does Merge Sort keep original indices? Each value travels as (value, originalIndex). After a left value is taken, the moved-right count is added to result[originalIndex], not to the current working position.',
      '8. Compare approaches: brute force is simplest and O(n²); Merge Sort and Fenwick + compression are both O(n log n) with O(n) extra space. Use brute force to verify tiny arrays; use an optimized method as n grows.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first count smaller elements to the right.',
    mistakes: [
      {
        title: 'Counting equal values as smaller',
        explanation:
          'Use strict < in the definition. In Merge Sort take the right value only when it is strictly smaller. In Fenwick query ranks strictly below the current rank.',
      },
      {
        title: 'Storing Merge Sort counts at the working index',
        explanation:
          'After halves are sorted, working positions no longer match original indices. Always add the moved-right count to result[originalIndex].',
      },
      {
        title: 'Mutating the original array',
        explanation:
          'Work on indexed copies for Merge Sort. Compression and Fenwick updates must not rewrite the caller’s input.',
      },
      {
        title: 'Processing Fenwick left-to-right without adjusting the query',
        explanation:
          'Right-to-left makes “seen” mean “to the right.” Left-to-right needs a different query and is easier to get wrong.',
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
      'How counting smaller elements to the right ties into inversion counting, sorting, trees, and ranking techniques.',
    items: [
      {
        title: 'Counting Inversions (/learn/inversion-count)',
        description:
          'An inversion is a pair i < j with arr[i] > arr[j]. That is exactly a smaller element to the right of index i. Summing this lesson’s result array yields the inversion count.',
      },
      {
        title: 'Merge Sort (/learn/merge-sort)',
        description:
          'The same divide-and-conquer merge powers the O(n log n) counter. Indexed values let each left element collect how many right-half values moved before it.',
      },
      {
        title: 'Fenwick Tree (/learn/fenwick-tree)',
        description:
          'A frequency BIT answers “how many smaller ranks are already present?” in O(log n) after each update.',
      },
      {
        title: 'Coordinate Compression (/learn/coordinate-compression)',
        description:
          'Maps large, negative, or sparse values to compact ranks so the Fenwick universe fits in O(n) memory.',
      },
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Lower/upper bound on sorted unique coordinates underpin compression lookups and related order statistics.',
      },
      {
        title: "Mo's Algorithm (/learn/mos-algorithm)",
        description:
          'Another offline technique that often pairs with compression for frequency maps — different problem shape, shared ranking ideas.',
      },
    ],
  },

  previousLesson: {
    title: 'Counting Inversions',
    href: '/learn/inversion-count',
  },

  nextLesson: {
    title: 'Order Statistics: Kth Smallest and Kth Largest',
    href: '/learn/order-statistics',
  },

  categoryHref: '/data-structures',
}
