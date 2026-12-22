import type { Lesson } from './types'

export const orderStatistics: Lesson = {
  slug: 'order-statistics',
  title: 'Order Statistics: Kth Smallest and Kth Largest',
  description:
    'Find the kth smallest or kth largest value by sorted rank. Learn sorting, Quickselect, heap, and frequency approaches with an interactive selection playground.',
  category: 'Sorting',
  difficulty: 'Intermediate',
  estimatedTime: '40–50 min',
  tags: [
    'Order Statistics',
    'Quickselect',
    'Selection',
    'Heap',
    'Priority Queue',
    'Frequency Counting',
  ],

  objectives: [
    'Define an order statistic as a value identified by its rank in a sorted collection.',
    'Distinguish zero-based indices from one-based ranks, and kth smallest from kth largest.',
    'Select by sorted position, including duplicate values.',
    'Implement sorting, Quickselect, heap, and frequency selection without mutating the input.',
    'Trace a Quickselect partition and stop when the pivot reaches the target index.',
    'Compare average vs worst-case Quickselect complexity and choose a suitable approach.',
  ],

  overview: [
    'An order statistic identifies an element by its rank after the collection is sorted. The 1st smallest value is the minimum; the 1st largest value is the maximum; the median is the middle rank.',
    'Running example: [7, 10, 4, 3, 20, 15] sorts to [3, 4, 7, 10, 15, 20]. Then 1st smallest = 3, 3rd smallest = 7, 4th smallest = 10, 2nd largest = 15, and 1st largest = 20.',
    'Ranks in this lesson are one-based: k = 1 means the first position. Array indices are zero-based, so the kth smallest value sits at sorted index k − 1, and the kth largest sits at sorted index n − k.',
    'Selection by position includes duplicates. For [2, 2, 5, 8], the 2nd smallest is 2 and the 3rd smallest is 5. Finding a value asks “where is 5?”; selecting a rank asks “which value occupies this sorted position?”',
    'Four practical approaches appear here: sort a copy, Quickselect with partitioning, heap / priority-queue selection, and frequency counting when the integer range is manageable.',
  ],

  whyItMatters: [
    'Many problems need a rank, not a fully sorted array: medians, top-k scores, percentile cutoffs, and “k closest” filters.',
    'Quickselect reuses Quick Sort partitioning but recurses into only one side, giving average linear time.',
    'A bounded heap of size k is the streaming form of the same idea: keep only the k most relevant candidates.',
    'Frequency selection connects ranking to counting sort ideas when values are integers in a modest range.',
  ],

  visualization: {
    title: 'Order statistics in action',
    description:
      'Enter an integer array and k, choose kth smallest or kth largest, then step through sorting, Quickselect, heap, or frequency selection. All approaches should agree.',
    type: 'order-statistics',
  },

  steps: [
    {
      title: 'Introduction',
      description:
        'Order statistics answer rank questions: which value is the kth smallest or kth largest? You do not always need to sort the entire collection to answer that.',
    },
    {
      title: 'Understanding order statistics',
      description:
        'Sort [7, 10, 4, 3, 20, 15] to [3, 4, 7, 10, 15, 20]. Rank 1 is index 0. Rank 3 is index 2. Selection uses sorted position, so duplicates occupy consecutive ranks: in [2, 2, 5, 8] the 2nd smallest is still 2.',
    },
    {
      title: 'Kth smallest and kth largest',
      description:
        'kth smallest uses index k − 1. kth largest uses index n − k. For n = 6 and k = 3, the 3rd smallest is index 2 (value 7) and the 3rd largest is index 3 (value 10). Validate 1 ≤ k ≤ n before selecting.',
    },
    {
      title: 'Sorting approach',
      description:
        'Copy the input, sort the copy ascending, then read the target index. Time O(n log n). Extra space depends on the sort: this lesson reuses Merge Sort, which needs O(n) auxiliary memory. The original array stays unchanged.',
    },
    {
      title: 'Quickselect',
      description:
        'Copy the array, choose a pivot, partition so smaller-or-equal values go left, then keep only the side that still contains the target index. Stop when the pivot lands on that index. Average time O(n); worst case O(n²). An iterative implementation on the copy uses O(1) auxiliary space.',
    },
    {
      title: 'Heap-based approach',
      description:
        'A min-heap can extract the minimum k times for the kth smallest; a max-heap can extract the maximum k times for the kth largest. The bounded variant keeps a max-heap of size k for kth smallest, or a min-heap of size k for kth largest.',
    },
    {
      title: 'Frequency-based approach',
      description:
        'Count integer frequencies, scan values in rank order, and return the value whose cumulative count reaches k. Use a frequency array when max − min is modest (negatives work with an offset). Use a Map when the range is large or sparse.',
    },
    {
      title: 'Interactive visualization',
      description:
        'Use the playground to edit the array and k, switch smallest/largest, pick an algorithm, and step through Quickselect pivots, swaps, remaining search regions, heap extracts, or frequency accumulation.',
    },
    {
      title: 'Complexity comparison',
      description:
        'Sorting is O(n log n). Quickselect is O(n) average and O(n²) worst. Full heap extraction is O(n + k log n) with O(n) space. A bounded heap is O(n log k) with O(k) space. A frequency map is O(n + u log u) with O(u) space.',
    },
    {
      title: 'Practice challenges',
      description:
        'Work the eight challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) Quickselect / frequency · O(n log n) sorting',
      average: 'O(n) Quickselect · O(n log k) bounded heap · O(n log n) sorting',
      worst: 'O(n²) Quickselect · O(n log n) sorting / heaps',
    },
    space:
      'Sorting depends on the sort (Merge Sort O(n)) · Quickselect O(1) auxiliary on a copied array · full heap O(n) · bounded heap O(k) · frequency O(u) or O(R)',
    notes: {
      time: [
        'Sorting: copy + sort + index lookup → O(n log n).',
        'Quickselect: each partition is linear in the current range; a balanced pivot halves the range on average → O(n). A repeatedly unbalanced pivot can degrade to O(n²).',
        'Full heap: O(n) build + k extracts → O(n + k log n).',
        'Bounded heap of size k: each of n values may insert/extract in O(log k) → O(n log k).',
        'Frequency map: O(n) expected counting + O(u log u) to order u distinct keys. A bounded frequency array is O(n + R), where R = max − min + 1.',
        'Comparison table — Sorting O(n log n); Quickselect O(n) average / O(n²) worst; Full Heap O(n + k log n); Bounded Heap O(n log k); Frequency Map O(n + u log u).',
      ],
      space: [
        'Every approach copies or otherwise avoids mutating the original input.',
        'Iterative Quickselect on the copy needs O(1) auxiliary space. A recursive version also uses O(log n) average stack space, or O(n) in the worst case.',
        'A frequency array of size R is wasteful when R is huge and values are sparse; a Map stores only the u observed keys.',
      ],
    },
  },

  pseudocode: `function targetIndex(n, k, kind):
  if k < 1 or k > n: error
  if kind is smallest: return k - 1
  return n - k                         // kth largest

function kthBySorting(arr, k, kind):
  copy ← clone(arr)                    // never mutate the input
  sort copy ascending
  return copy[targetIndex(n, k, kind)]

function lomutoPartition(a, low, high):
  pivot ← a[high]
  i ← low - 1
  for j ← low to high - 1:
    if a[j] ≤ pivot:
      i ← i + 1
      swap a[i], a[j]
  swap a[i + 1], a[high]
  return i + 1

function kthByQuickselect(arr, k, kind):
  a ← clone(arr)
  target ← targetIndex(n, k, kind)
  low ← 0; high ← n - 1
  while low < high:
    choose a pivot in [low, high] and swap it to high
    p ← lomutoPartition(a, low, high)
    if p = target: return a[p]
    if p < target: low ← p + 1         // search right
    else: high ← p - 1                 // search left
  return a[low]

function kthByHeapExtract(arr, k, kind):
  heap ← buildMinHeap(arr) if kind is smallest else buildMaxHeap(arr)
  repeat k times: value ← extract(heap)
  return value

function kthByBoundedHeap(arr, k, kind):
  if kind is smallest: heap ← empty max-heap of capacity k
  else: heap ← empty min-heap of capacity k
  for value in arr:
    if size(heap) < k: insert value
    else if value should replace the current kth candidate:
      extract root; insert value
  return peek(heap)

function kthByFrequency(arr, k, kind):
  count each integer value
  scan distinct values in ascending order (smallest)
    or descending order (largest)
  accumulate counts until the total reaches k
  return that value`,

  code: {
    python: `def kth_by_sorting(arr, k, kind="smallest"):
    if k < 1 or k > len(arr):
        raise ValueError("k out of range")
    copy = sorted(arr)
    index = k - 1 if kind == "smallest" else len(arr) - k
    return copy[index]


def kth_by_quickselect(arr, k, kind="smallest"):
    a = list(arr)
    target = k - 1 if kind == "smallest" else len(a) - k
    low, high = 0, len(a) - 1

    def partition(lo, hi):
        pivot = a[hi]
        i = lo - 1
        for j in range(lo, hi):
            if a[j] <= pivot:
                i += 1
                a[i], a[j] = a[j], a[i]
        a[i + 1], a[hi] = a[hi], a[i + 1]
        return i + 1

    while low < high:
        p = partition(low, high)
        if p == target:
            return a[p]
        if p < target:
            low = p + 1
        else:
            high = p - 1
    return a[low]


def kth_by_bounded_heap(arr, k, kind="smallest"):
    import heapq
    heap = []
    for value in arr:
        if kind == "smallest":
            heapq.heappush(heap, -value)  # max-heap via negation
            if len(heap) > k:
                heapq.heappop(heap)
        else:
            heapq.heappush(heap, value)   # min-heap of size k
            if len(heap) > k:
                heapq.heappop(heap)
    return -heap[0] if kind == "smallest" else heap[0]


def kth_by_frequency(arr, k, kind="smallest"):
    from collections import Counter
    counts = Counter(arr)
    keys = sorted(counts) if kind == "smallest" else sorted(counts, reverse=True)
    seen = 0
    for value in keys:
        seen += counts[value]
        if seen >= k:
            return value
    raise ValueError("k out of range")`,
    javascript: `function kthBySorting(arr, k, kind = 'smallest') {
  if (k < 1 || k > arr.length) throw new Error('k out of range');
  const copy = [...arr].sort((a, b) => a - b);
  const index = kind === 'smallest' ? k - 1 : arr.length - k;
  return copy[index];
}

function kthByQuickselect(arr, k, kind = 'smallest') {
  const a = [...arr];
  const target = kind === 'smallest' ? k - 1 : a.length - k;
  let low = 0, high = a.length - 1;

  function partition(lo, hi) {
    const pivot = a[hi];
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      if (a[j] <= pivot) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
    return i + 1;
  }

  while (low < high) {
    const p = partition(low, high);
    if (p === target) return a[p];
    if (p < target) low = p + 1;
    else high = p - 1;
  }
  return a[low];
}

function kthByFrequency(arr, k, kind = 'smallest') {
  const counts = new Map();
  for (const value of arr) counts.set(value, (counts.get(value) ?? 0) + 1);
  const keys = [...counts.keys()].sort((a, b) =>
    kind === 'smallest' ? a - b : b - a,
  );
  let seen = 0;
  for (const value of keys) {
    seen += counts.get(value);
    if (seen >= k) return value;
  }
  throw new Error('k out of range');
}`,
    typescript: `function kthBySorting(
  arr: readonly number[],
  k: number,
  kind: 'smallest' | 'largest' = 'smallest',
): number {
  if (k < 1 || k > arr.length) throw new Error('k out of range')
  const copy = [...arr].sort((a, b) => a - b)
  const index = kind === 'smallest' ? k - 1 : arr.length - k
  return copy[index]!
}

function kthByQuickselect(
  arr: readonly number[],
  k: number,
  kind: 'smallest' | 'largest' = 'smallest',
): number {
  const a = [...arr]
  const target = kind === 'smallest' ? k - 1 : a.length - k
  let low = 0
  let high = a.length - 1

  function partition(lo: number, hi: number): number {
    const pivot = a[hi]!
    let i = lo - 1
    for (let j = lo; j < hi; j += 1) {
      if (a[j]! <= pivot) {
        i += 1
        ;[a[i], a[j]] = [a[j]!, a[i]!]
      }
    }
    ;[a[i + 1], a[hi]] = [a[hi]!, a[i + 1]!]
    return i + 1
  }

  while (low < high) {
    const p = partition(low, high)
    if (p === target) return a[p]!
    if (p < target) low = p + 1
    else high = p - 1
  }
  return a[low]!
}

function kthByFrequency(
  arr: readonly number[],
  k: number,
  kind: 'smallest' | 'largest' = 'smallest',
): number {
  const counts = new Map<number, number>()
  for (const value of arr) counts.set(value, (counts.get(value) ?? 0) + 1)
  const keys = [...counts.keys()].sort((a, b) =>
    kind === 'smallest' ? a - b : b - a,
  )
  let seen = 0
  for (const value of keys) {
    seen += counts.get(value)!
    if (seen >= k) return value
  }
  throw new Error('k out of range')
}`,
  },

  whenToUse: [
    'You need one rank — a median, a kth score, or a cutoff — and a full sort is unnecessary.',
    'Average linear time matters and you can tolerate Quickselect’s quadratic worst case, or you randomize the pivot.',
    'You are scanning a stream or a large array and only the k best candidates must be kept: use a bounded heap (/learn/heap, /learn/priority-queue).',
    'Values are integers in a modest range, so frequency counting can select in linear time.',
  ],

  whenNotToUse: [
    'You need the entire sorted order; then sort once with Merge Sort, Quick Sort, or Heap Sort.',
    'You need a guaranteed O(n) worst-case selection; that requires a more advanced median-of-medians pivot, which this lesson does not implement.',
    'Values are not integers, or the integer range is huge and sparse — skip frequency arrays.',
    'k is invalid (k < 1 or k > n) or the array is empty; validate first.',
  ],

  keyTakeaways: [
    'An order statistic is a value identified by sorted rank, not by original position.',
    'k is one-based; the kth smallest index is k − 1 and the kth largest index is n − k.',
    'Duplicates occupy consecutive ranks. [2, 2, 5, 8] has 2nd smallest 2 and 3rd smallest 5.',
    'Sorting is simple and O(n log n). Quickselect is average O(n) and does not fully sort.',
    'A bounded heap of size k uses O(n log k) time and O(k) extra space.',
    'Frequency selection needs integer values and a practical range or a Map of distinct keys.',
    'Never mutate the original input, and always validate k.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Find the 3rd smallest element of [7, 10, 4, 3, 20, 15]. Sorted: [3, 4, 7, 10, 15, 20]. Expected: 7.',
      '2. Find the 2nd largest element of the same array. Expected: 15. The 1st largest is 20; the next rank down is 15.',
      '3. Find the kth smallest with duplicates: [2, 2, 5, 8], k = 2 and k = 3. Expected: 2, then 5. Duplicates occupy consecutive ranks.',
      '4. Trace a Quickselect partition of [7, 10, 4, 3, 20, 15] with last-element pivot 15. After Lomuto partition the array is [7, 10, 4, 3, 15, 20] and the pivot index is 4. For the 3rd smallest, target index 2 is left of 4, so continue in [0..3].',
      '5. Identify the correct target index for n = 6, k = 3. Kth smallest → 2. Kth largest → 3. Using k itself would be off by one.',
      '6. Choose between Quickselect and a bounded heap. Prefer Quickselect for a one-shot in-memory selection with average O(n) time. Prefer a bounded heap of size k when values arrive as a stream or when extra memory must stay O(k).',
      '7. Explain average versus worst-case Quickselect complexity. A reasonably balanced pivot shrinks the search region quickly, so the work is n + n/2 + n/4 + … = O(n) on average. If every pivot is the current min or max, each partition discards only one element and the work is n + (n−1) + … = O(n²).',
      '8. Solve a frequency-based selection problem: [4, 1, 4, 2, 1, 4], k = 4, kth smallest. Frequencies: 1→2, 2→1, 4→3. Cumulative counts: 2, then 3, then 6. Rank 4 lands on value 4.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement kth-smallest and kth-largest selection.',
    mistakes: [
      {
        title: 'Confusing zero-based index with one-based rank',
        explanation:
          'k = 1 is the first rank, which is sorted index 0. Rank and index are different numbering systems.',
      },
      {
        title: 'Using k instead of k − 1',
        explanation:
          'After sorting, the kth smallest value is at index k − 1. Reading index k skips one rank.',
      },
      {
        title: 'Incorrect kth-largest index',
        explanation:
          'The kth largest value is at index n − k, not n − k − 1 and not k − 1. For n = 6, the 1st largest is index 5.',
      },
      {
        title: 'Mutating the original input',
        explanation:
          'Sorting and Quickselect rearrange values. Copy the array first so the caller’s data stays intact.',
      },
      {
        title: 'Mishandling duplicate values',
        explanation:
          'This lesson selects by sorted position, so equals count as separate ranks. Do not unique the array unless the problem asks for distinct ranks.',
      },
      {
        title: 'Incorrect partition boundaries',
        explanation:
          'After the pivot lands at p, search [low..p−1] or [p+1..high]. Including p again can loop forever or skip the target.',
      },
      {
        title: 'Assuming Quickselect always runs in O(n)',
        explanation:
          'O(n) is the average with a reasonable pivot. A consistently poor pivot makes Quickselect O(n²).',
      },
      {
        title: 'Using frequency arrays for huge sparse ranges',
        explanation:
          'A frequency array of size max − min + 1 is impractical for values like −10^9 and 10^9. Use a Map, or switch to Quickselect / a heap.',
      },
      {
        title: 'Not validating invalid k values',
        explanation:
          'Reject empty arrays, k = 0, and k > n before indexing. Otherwise the algorithm reads off the end of the array.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How order statistics connect to partitioning, heaps, ranking, and search.',
    items: [
      {
        title: 'Quick Sort (/learn/quick-sort)',
        description:
          'Quickselect reuses the same pivot-and-partition step. Quick Sort recurses into both sides; Quickselect keeps only the side that still contains the target rank.',
      },
      {
        title: 'Heap (/learn/heap)',
        description:
          'Min-heaps and max-heaps expose the current extreme in O(1) and restore order in O(log n), which is exactly what repeated extraction and bounded candidate sets need.',
      },
      {
        title: 'Priority Queue (/learn/priority-queue)',
        description:
          'A bounded heap is a priority queue of size k: insert candidates, discard the current worst of the k, and keep the kth value at the root.',
      },
      {
        title: 'Sorting Comparison (/algorithms/sorting/comparison)',
        description:
          'The sorting approach is only as fast and as memory-heavy as the sort you choose. The comparison page shows those trade-offs.',
      },
      {
        title: 'Counting Smaller Elements to the Right (/learn/count-smaller-elements)',
        description:
          'That lesson ranks each index by how many later values are smaller. Order statistics ask a related rank question for the whole array: which value occupies sorted position k.',
      },
      {
        title: 'Fenwick Tree (/learn/fenwick-tree)',
        description:
          'A Fenwick frequency tree can answer “how many values are ≤ x?” and, with search on prefix sums, can locate a rank after updates.',
      },
      {
        title: 'Binary Search (/learn/binary-search)',
        description:
          'Once values are sorted, selecting the kth rank is a direct index lookup. Binary search on the value domain is another way to find a rank when you can count how many items are ≤ mid.',
      },
    ],
  },

  previousLesson: {
    title: 'Counting Smaller Elements to the Right',
    href: '/learn/count-smaller-elements',
  },

  nextLesson: {
    title: 'Quickselect Deep Dive: Partition Strategies and Randomized Selection',
    href: '/learn/quickselect-deep-dive',
  },

  categoryHref: '/algorithms/sorting',
}
