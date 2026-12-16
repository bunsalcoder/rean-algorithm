import type { Lesson } from './types'

export const coordinateCompression: Lesson = {
  slug: 'coordinate-compression',
  title: 'Coordinate Compression',
  description:
    'Learn coordinate compression: map large or sparse values to compact integer ranks while preserving order and duplicates — essential for Fenwick Trees, Segment Trees, and offline range problems.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '30–40 min',
  tags: [
    'Data Structures',
    'Coordinate Compression',
    'Ranking',
    'Binary Search',
    'Fenwick Tree',
    'Segment Tree',
    'Offline Queries',
  ],

  objectives: [
    'Explain why large or sparse coordinates break array-backed trees and frequency tables.',
    'Compress values by sorting, deduplicating, and assigning compact zero-based ranks.',
    'Map original values to ranks and restore original values from ranks.',
    'Distinguish exact Map lookup from lowerBound and upperBound binary search.',
    'Apply compression with Fenwick Trees and Segment Trees on ranked indices.',
    'Avoid common mistakes: distance preservation, unseen values, and indexing bases.',
  ],

  overview: [
    'Coordinate compression transforms a collection of large or sparse numerical values into compact integer indices while preserving relative ordering and equality between duplicates.',
    'Running example: original [1000000000, −50, 500, 1000000000, 7]. Sorted unique values: [−50, 7, 500, 1000000000]. Zero-based compressed result: [3, 0, 2, 3, 1].',
    'Both occurrences of 1000000000 receive the same compressed index 3 because compression keys on value equality, not on position. Distances are not preserved: 1000000000 and −50 are adjacent ranks in the unique list, not a billion apart.',
    'After compression, structures that need an array of size “max value” only need an array of size “number of unique values,” which is at most n.',
  ],

  whyItMatters: [
    'Fenwick Trees and Segment Trees often need an index range proportional to the value universe. Compression shrinks that universe to the distinct coordinates you actually see.',
    'Inversion counting, “count smaller to the right,” and offline frequency queries become practical once ranks fit in O(n) memory.',
    'The same ranking idea appears in Mo’s Algorithm frequency maps and many competitive-programming offline problems.',
    'Understanding what compression does not preserve (distance) prevents incorrect range logic on compressed indices.',
  ],

  visualization: {
    title: 'Coordinate Compression in action',
    description:
      'Watch original values, sorted unique coordinates, compressed ranks, and forward/reverse mapping update step by step. Try custom arrays, lower/upper bound, and restore.',
    type: 'coordinate-compression',
  },

  steps: [
    {
      title: 'What is coordinate compression?',
      description:
        'Rewrite each value as a compact rank so the smallest unique value becomes 0 (or 1), the next distinct value becomes 1 (or 2), and so on — keeping order and duplicate equality.',
    },
    {
      title: 'Why it is needed',
      description:
        'Values like 10^9 cannot index a Fenwick or Segment Tree of size 10^9. If you only have n ≤ 10^5 distinct coordinates, ranks in [0, n) fit comfortably.',
    },
    {
      title: 'Collect, sort, dedupe',
      description:
        'Gather all coordinates (offline), sort ascending, and remove consecutive duplicates. Example unique list: [−50, 7, 500, 1000000000].',
    },
    {
      title: 'Assign compact indices',
      description:
        'Give each unique value a zero-based index: −50→0, 7→1, 500→2, 1000000000→3. Store the map in a hash Map for O(1) average exact lookup.',
    },
    {
      title: 'Transform the original array',
      description:
        'Replace every original value with its rank: [1000000000, −50, 500, 1000000000, 7] → [3, 0, 2, 3, 1]. Duplicates share a rank.',
    },
    {
      title: 'Reverse mapping',
      description:
        'Keep sortedUnique (or an inverse array) so rank i restores the original coordinate. restoreValue(3) → 1000000000.',
    },
    {
      title: 'Exact vs lower/upper bound',
      description:
        'Exact Map lookup answers “what rank is this value?” Lower bound: first position ≥ target. Upper bound: first position > target. Do not mix them up.',
    },
    {
      title: 'Use with trees',
      description:
        'Build a Fenwick or Segment Tree of size = unique count. Public ranks may be zero-based while Fenwick internals use one-based indices — convert carefully.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n log n) total compression',
      average: 'O(n log n) total compression',
      worst: 'O(n log n) total compression',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Sorting unique candidates costs O(n log n) and dominates.',
        'Removing duplicates after sorting is O(n).',
        'Building a Map from unique values is O(n) expected.',
        'Compressing n values with Map lookups is O(n) expected.',
        'Exact Map lookup is O(1) average; binary search lookup is O(log n).',
        'Total compression time is O(n log n), dominated by sorting.',
      ],
      space: [
        'Store sorted unique values O(n), the Map O(n), and the compressed array O(n).',
        'Reverse mapping reuses sortedUnique — no extra asymptotic space required.',
      ],
    },
  },

  pseudocode: `Compress(values):
    sorted = copy(values)
    sort(sorted) ascending
    unique = remove consecutive duplicates from sorted

    rank = empty Map
    for i in 0 .. unique.length - 1:
        rank[unique[i]] = i          # zero-based

    compressed = empty array
    for v in values:
        compressed.append(rank[v])

    return compressed, unique, rank

LowerBound(unique, target):   # first i with unique[i] >= target
UpperBound(unique, target):   # first i with unique[i] > target
Restore(unique, i):          # unique[i]
GetIndex(rank, v):           # rank[v] or missing`,

  code: {
    python: `def compress(values):
    """Return (compressed, sorted_unique, value_to_index). Zero-based ranks."""
    sorted_unique = sorted(set(values))
    value_to_index = {value: i for i, value in enumerate(sorted_unique)}
    compressed = [value_to_index[v] for v in values]
    return compressed, sorted_unique, value_to_index

def lower_bound(sorted_values, target):
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = (lo + hi) // 2
        if sorted_values[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo

def upper_bound(sorted_values, target):
    lo, hi = 0, len(sorted_values)
    while lo < hi:
        mid = (lo + hi) // 2
        if sorted_values[mid] <= target:
            lo = mid + 1
        else:
            hi = mid
    return lo

values = [1000000000, -50, 500, 1000000000, 7]
compressed, unique, rank = compress(values)
print(compressed)          # [3, 0, 2, 3, 1]
print(unique)              # [-50, 7, 500, 1000000000]
print(rank[1000000000])    # 3
print(unique[3])           # 1000000000
print(lower_bound(unique, 8), upper_bound(unique, 7))  # 2 2`,
    javascript: `function compress(values) {
  const sortedUnique = [...new Set(values)].sort((a, b) => a - b);
  const valueToIndex = new Map(sortedUnique.map((v, i) => [v, i]));
  const compressed = values.map((v) => valueToIndex.get(v));
  return { compressed, sortedUnique, valueToIndex };
}

function lowerBound(sortedValues, target) {
  let lo = 0;
  let hi = sortedValues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedValues[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBound(sortedValues, target) {
  let lo = 0;
  let hi = sortedValues.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedValues[mid] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const values = [1000000000, -50, 500, 1000000000, 7];
const { compressed, sortedUnique, valueToIndex } = compress(values);
console.log(compressed); // [3, 0, 2, 3, 1]
console.log(sortedUnique); // [-50, 7, 500, 1000000000]
console.log(valueToIndex.get(1000000000)); // 3
console.log(sortedUnique[3]); // 1000000000
console.log(lowerBound(sortedUnique, 8), upperBound(sortedUnique, 7)); // 2 2`,
    typescript: `type CompressionMapping = {
  compressed: number[]
  sortedUnique: number[]
  valueToIndex: Map<number, number>
}

function compress(values: readonly number[]): CompressionMapping {
  const sortedUnique = [...new Set(values)].sort((a, b) => a - b)
  const valueToIndex = new Map(sortedUnique.map((v, i) => [v, i]))
  const compressed = values.map((v) => valueToIndex.get(v)!)
  return { compressed, sortedUnique, valueToIndex }
}

function lowerBound(sortedValues: readonly number[], target: number): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

function upperBound(sortedValues: readonly number[], target: number): number {
  let lo = 0
  let hi = sortedValues.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (sortedValues[mid]! <= target) lo = mid + 1
    else hi = mid
  }
  return lo
}

const values = [1000000000, -50, 500, 1000000000, 7] as const
const { compressed, sortedUnique, valueToIndex } = compress(values)
console.log(compressed) // [3, 0, 2, 3, 1]
console.log(sortedUnique) // [-50, 7, 500, 1000000000]
console.log(valueToIndex.get(1000000000)) // 3
console.log(sortedUnique[3]) // 1000000000
console.log(lowerBound(sortedUnique, 8), upperBound(sortedUnique, 7)) // 2 2`,
  },

  whenToUse: [
    'Values are large or sparse but the number of distinct coordinates is small (≤ n).',
    'You need Fenwick Tree (/learn/fenwick-tree) or Segment Tree (/learn/segment-tree) indices, frequency tables, or rank-space queries.',
    'Offline problems where all coordinates are known before building the structure — including Mo’s Algorithm (/learn/mos-algorithm) frequency maps.',
    'Counting inversions or “smaller elements to the right” after ranking (often with a Fenwick frequency tree).',
    'You already know Binary Search (/learn/binary-search) and need lowerBound / upperBound on sorted unique coordinates.',
  ],

  whenNotToUse: [
    'You need to preserve numerical distances (compression destroys gaps).',
    'New unseen values arrive online and you cannot rebuild — ordinary offline compression assumes a fixed coordinate set.',
    'The value universe is already tiny (e.g. digits 0–9) — ranking adds little.',
    'You only need sorting or binary search on the original values without an indexable tree.',
  ],

  keyTakeaways: [
    'Compression = sort + unique + assign ranks + rewrite the array.',
    'Duplicates share one rank; order of distinct values is preserved; distances are not.',
    'Keep sortedUnique (or an inverse) for reverse mapping.',
    'Map lookup is exact; lowerBound is ≥; upperBound is >.',
    'Total time O(n log n) from sorting; space O(n).',
    'Fenwick Trees often need +1 when public ranks are zero-based.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then check against the playground and the related practice problem.',
    steps: [
      '1. Duplicates: compress [5, 1, 5, 3, 1]. Expected compressed [2, 0, 2, 1, 0]. Both 5s share rank 2; both 1s share rank 0.',
      '2. Negatives: compress [−100, 0, 50, −100, 7]. Expected [0, 1, 3, 0, 2]. Negatives are fine — sort still works.',
      '3. Restore: for the lesson array, restoreValue(3) → 1000000000 and restoreValue(0) → −50.',
      '4. Bounds: on sorted unique [−50, 7, 500, 1000000000], lowerBound(8) = 2 and upperBound(7) = 2.',
      '5. Shared index: 1000000000 and 1000000000 share index 3; 1000000000 and 500 do not.',
      '6. Distances: ranks of −50 and 1000000000 differ by 3, not by ~10^9 — compression cannot preserve numerical distance.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first wire compression into Fenwick or Segment Trees.',
    mistakes: [
      {
        title: 'Assuming distances survive',
        explanation:
          'Compressed indices preserve order, not gaps. A range query on ranks is not the same as a numeric range on original values unless you convert carefully with bounds.',
      },
      {
        title: 'Giving duplicates different ranks',
        explanation:
          'Equal values must share one index. Sorting then skipping consecutive equals (or using a Set) is the usual fix.',
      },
      {
        title: 'Throwing away original values',
        explanation:
          'If you need to print or restore coordinates, keep sortedUnique or an inverse array.',
      },
      {
        title: 'Compressing online without a rebuild',
        explanation:
          'Ordinary offline compression needs the full coordinate set up front. An unseen value cannot reuse an arbitrary existing rank; adding values may require rebuilding.',
      },
      {
        title: 'Mixing zero-based and one-based indices',
        explanation:
          'Public compressed ranks are often 0…k−1. Fenwick Trees internally use 1…k — add one when updating/querying the BIT.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Where compression helps',
    eyebrow: 'APPLICATIONS',
    description:
      'Small examples of why ranking makes tree-backed and offline problems easier.',
    items: [
      {
        title: 'Fenwick Tree / BIT',
        description:
          'Frequency BIT of size 4 for ranks of [1000000000, −50, 500, 7] instead of size 10^9. Walk right-to-left for inversions using ranks.',
      },
      {
        title: 'Segment Tree',
        description:
          'Build a tree over k unique ranks for range sums/min on compressed indices after point updates at ranks.',
      },
      {
        title: 'Counting inversions / smaller to the right',
        description:
          'Replace values with ranks, then query how many smaller ranks are already present while scanning.',
      },
      {
        title: 'Frequency queries over large ranges',
        description:
          'Map values into 0…k−1 so a frequency array or tree fits in memory.',
      },
      {
        title: 'Offline range problems',
        description:
          'Collect all query endpoints and array values, compress once, then process offline.',
      },
      {
        title: '2D compression (conceptual)',
        description:
          'Compress x-coordinates and y-coordinates independently when both axes are sparse — same idea, two rank maps.',
      },
    ],
  },

  previousLesson: {
    title: "Mo's Algorithm",
    href: '/learn/mos-algorithm',
  },

  nextLesson: {
    title: 'Counting Inversions',
    href: '/learn/inversion-count',
  },

  categoryHref: '/data-structures',
}
