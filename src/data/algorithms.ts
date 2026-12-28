import type { CategoryAccent, CategoryIconName } from './categories'

export type AlgorithmDifficulty = 'Beginner' | 'Intermediate' | 'Advanced'
export type AlgorithmStatus = 'available' | 'coming-soon'

export type AlgorithmCategoryId =
  | 'sorting'
  | 'searching'
  | 'array-string'
  | 'linked-list'
  | 'stack-queue'
  | 'tree-graph'
  | 'dynamic-programming'
  | 'backtracking'

export type AlgorithmItem = {
  id: string
  title: string
  description: string
  href: string
  lessonSlug?: string
  categoryId: AlgorithmCategoryId
  difficulty: AlgorithmDifficulty
  status: AlgorithmStatus
}

export type AlgorithmCategoryMeta = {
  id: AlgorithmCategoryId
  title: string
  description: string
  href: string
  icon: CategoryIconName
  accent: CategoryAccent
}

export const algorithmCategoryMeta: AlgorithmCategoryMeta[] = [
  {
    id: 'sorting',
    title: 'Sorting Algorithms',
    description: 'Learn popular sorting algorithms and their variations.',
    href: '/algorithms/sorting',
    icon: 'sorting',
    accent: 'purple',
  },
  {
    id: 'searching',
    title: 'Searching Algorithms',
    description: 'Find elements efficiently in sorted or unsorted data.',
    href: '/algorithms/searching',
    icon: 'searching',
    accent: 'blue',
  },
  {
    id: 'array-string',
    title: 'Array & String',
    description: 'Master common array and string manipulation techniques.',
    href: '/algorithms/array-string',
    icon: 'array-string',
    accent: 'green',
  },
  {
    id: 'linked-list',
    title: 'Linked List',
    description: 'Understand pointer-based list structures and patterns.',
    href: '/learn/singly-linked-list',
    icon: 'linked-list',
    accent: 'orange',
  },
  {
    id: 'stack-queue',
    title: 'Stack & Queue',
    description: 'Explore LIFO and FIFO structures with classic problems.',
    href: '/data-structures/stack-queue',
    icon: 'stack-queue',
    accent: 'pink',
  },
  {
    id: 'tree-graph',
    title: 'Tree & Graph',
    description:
      'Traverse trees and graphs, including shortest paths and topological sorting on directed acyclic graphs.',
    href: '/algorithms/tree-graph',
    icon: 'tree-graph',
    accent: 'teal',
  },
  {
    id: 'dynamic-programming',
    title: 'Dynamic Programming',
    description: 'Break hard problems into overlapping subproblems.',
    href: '/algorithms/dynamic-programming',
    icon: 'dynamic-programming',
    accent: 'violet',
  },
  {
    id: 'backtracking',
    title: 'Backtracking',
    description: 'Explore decision trees and prune invalid paths early.',
    href: '/algorithms/backtracking',
    icon: 'backtracking',
    accent: 'red',
  },
]

export const algorithms: AlgorithmItem[] = [
  {
    id: 'bubble-sort',
    title: 'Bubble Sort',
    description:
      'Compare neighbors and swap them until larger values bubble to the end.',
    href: '/learn/bubble-sort',
    lessonSlug: 'bubble-sort',
    categoryId: 'sorting',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'selection-sort',
    title: 'Selection Sort',
    description:
      'Repeatedly select the next smallest value and place it in order.',
    href: '/learn/selection-sort',
    lessonSlug: 'selection-sort',
    categoryId: 'sorting',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'insertion-sort',
    title: 'Insertion Sort',
    description:
      'Build a sorted prefix by inserting each next value into the right spot.',
    href: '/learn/insertion-sort',
    lessonSlug: 'insertion-sort',
    categoryId: 'sorting',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'merge-sort',
    title: 'Merge Sort',
    description:
      'Divide the array, sort each half, then merge the sorted halves.',
    href: '/learn/merge-sort',
    lessonSlug: 'merge-sort',
    categoryId: 'sorting',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'inversion-count',
    title: 'Counting Inversions',
    description:
      'Count out-of-order pairs with brute force, Merge Sort, or Fenwick Tree + compression.',
    href: '/learn/inversion-count',
    lessonSlug: 'inversion-count',
    categoryId: 'sorting',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'count-smaller-elements',
    title: 'Counting Smaller Elements to the Right',
    description:
      'For each index, count strictly smaller values to the right with brute force, Merge Sort, or Fenwick Tree + compression.',
    href: '/learn/count-smaller-elements',
    lessonSlug: 'count-smaller-elements',
    categoryId: 'sorting',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'order-statistics',
    title: 'Order Statistics',
    description:
      'Find the kth smallest or kth largest value with sorting, Quickselect, heaps, or frequency counting.',
    href: '/learn/order-statistics',
    lessonSlug: 'order-statistics',
    categoryId: 'sorting',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'quickselect-deep-dive',
    title: 'Quickselect Deep Dive',
    description:
      'Compare Lomuto, Hoare, and three-way partitioning, plus randomized pivot selection.',
    href: '/learn/quickselect-deep-dive',
    lessonSlug: 'quickselect-deep-dive',
    categoryId: 'sorting',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'quick-sort',
    title: 'Quick Sort',
    description:
      'Partition around a pivot and recursively sort the left and right sides.',
    href: '/learn/quick-sort',
    lessonSlug: 'quick-sort',
    categoryId: 'sorting',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'heap-sort',
    title: 'Heap Sort',
    description:
      'Build a Max Heap, then repeatedly extract the largest value into place.',
    href: '/learn/heap-sort',
    lessonSlug: 'heap-sort',
    categoryId: 'sorting',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'linear-search',
    title: 'Linear Search',
    description:
      'Check each element in order until you find the target or reach the end.',
    href: '/learn/linear-search',
    lessonSlug: 'linear-search',
    categoryId: 'searching',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    description:
      'Repeatedly divide a sorted array in half to locate a target value.',
    href: '/learn/binary-search',
    lessonSlug: 'binary-search',
    categoryId: 'searching',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'jump-search',
    title: 'Jump Search',
    description:
      'Jump by √n-sized blocks on sorted data, then scan the matching block.',
    href: '/learn/jump-search',
    lessonSlug: 'jump-search',
    categoryId: 'searching',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'interpolation-search',
    title: 'Interpolation Search',
    description:
      'Estimate a likely position from value spacing on sorted numeric data.',
    href: '/learn/interpolation-search',
    lessonSlug: 'interpolation-search',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'exponential-search',
    title: 'Exponential Search',
    description:
      'Grow a search bound by doubling, then Binary Search inside that range.',
    href: '/learn/exponential-search',
    lessonSlug: 'exponential-search',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'median-of-two-sorted-arrays',
    title: 'Median of Two Sorted Arrays',
    description:
      'Find the combined median with brute force, merge, or binary-search partition.',
    href: '/learn/median-of-two-sorted-arrays',
    lessonSlug: 'median-of-two-sorted-arrays',
    categoryId: 'searching',
    difficulty: 'Advanced',
    status: 'available',
  },
  {
    id: 'binary-search-on-answer',
    title: 'Binary Search on Answer',
    description:
      'Search a range of answers with a monotonic feasibility check.',
    href: '/learn/binary-search-on-answer',
    lessonSlug: 'binary-search-on-answer',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'aggressive-cows',
    title: 'Aggressive Cows',
    description:
      'Maximize the minimum stall distance with greedy placement and binary search.',
    href: '/learn/aggressive-cows',
    lessonSlug: 'aggressive-cows',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'book-allocation',
    title: 'Book Allocation',
    description:
      'Minimize the maximum pages assigned to any student with greedy packing and binary search.',
    href: '/learn/book-allocation',
    lessonSlug: 'book-allocation',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'painters-partition',
    title: "Painter's Partition",
    description:
      'Minimize the maximum board workload assigned to any painter with greedy packing and binary search.',
    href: '/learn/painters-partition',
    lessonSlug: 'painters-partition',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'search-variations',
    title: 'Search Variations',
    description:
      'Lower bound, upper bound, and related binary-search patterns.',
    href: '/algorithms/searching',
    categoryId: 'searching',
    difficulty: 'Intermediate',
    status: 'coming-soon',
  },
  {
    id: 'two-pointers',
    title: 'Two Pointers',
    description:
      'Use two indices to examine different parts of a sorted sequence efficiently.',
    href: '/learn/two-pointers',
    lessonSlug: 'two-pointers',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'sliding-window',
    title: 'Sliding Window',
    description:
      'Maintain a moving window over a sequence to analyze contiguous segments.',
    href: '/learn/sliding-window',
    lessonSlug: 'sliding-window',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'prefix-sum',
    title: 'Prefix Sum',
    description:
      'Precompute running totals so range sums can be answered quickly.',
    href: '/learn/prefix-sum',
    lessonSlug: 'prefix-sum',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'frequency-counting',
    title: 'Frequency Counting',
    description:
      'Learn how to count occurrences efficiently using a frequency map.',
    href: '/learn/frequency-counting',
    lessonSlug: 'frequency-counting',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'kadanes-algorithm',
    title: "Kadane's Algorithm",
    description:
      'Find the maximum contiguous subarray sum with a linear scan.',
    href: '/learn/kadanes-algorithm',
    lessonSlug: 'kadanes-algorithm',
    categoryId: 'array-string',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'maximum-subarray',
    title: 'Maximum Subarray',
    description:
      'Locate the contiguous segment with the largest sum.',
    href: '/algorithms/array-string',
    categoryId: 'array-string',
    difficulty: 'Intermediate',
    status: 'coming-soon',
  },
  {
    id: 'longest-substring-without-repeating',
    title: 'Longest Substring Without Repeating Characters',
    description:
      'Find the longest window of unique characters in a string.',
    href: '/learn/longest-substring-without-repeating-characters',
    lessonSlug: 'longest-substring-without-repeating-characters',
    categoryId: 'array-string',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'valid-anagram',
    title: 'Valid Anagram',
    description:
      'Decide whether two strings contain the same characters with the same frequencies.',
    href: '/learn/valid-anagram',
    lessonSlug: 'valid-anagram',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'group-anagrams',
    title: 'Group Anagrams',
    description:
      'Cluster words that are anagrams of each other.',
    href: '/learn/group-anagrams',
    lessonSlug: 'group-anagrams',
    categoryId: 'array-string',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'string-compression',
    title: 'String Compression',
    description:
      'Compress consecutive repeated characters while walking the string once.',
    href: '/learn/string-compression',
    lessonSlug: 'string-compression',
    categoryId: 'array-string',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'rotate-array',
    title: 'Rotate Array',
    description:
      'Shift array elements by k positions using the three-reversal technique.',
    href: '/learn/rotate-array',
    lessonSlug: 'rotate-array',
    categoryId: 'array-string',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'singly-linked-list',
    title: 'Singly Linked List',
    description:
      'Walk nodes and next references through traversal, insertion, and deletion.',
    href: '/learn/singly-linked-list',
    lessonSlug: 'singly-linked-list',
    categoryId: 'linked-list',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'doubly-linked-list',
    title: 'Doubly Linked List',
    description:
      'Use prev and next references for bidirectional traversal, insertion, and deletion.',
    href: '/learn/doubly-linked-list',
    lessonSlug: 'doubly-linked-list',
    categoryId: 'linked-list',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'stack',
    title: 'Stack',
    description:
      'Practice LIFO push, pop, and peek with underflow handling and complexity notes.',
    href: '/learn/stack',
    lessonSlug: 'stack',
    categoryId: 'stack-queue',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'queue',
    title: 'Queue',
    description:
      'Practice FIFO enqueue, dequeue, front, and rear with underflow handling and complexity notes.',
    href: '/learn/queue',
    lessonSlug: 'queue',
    categoryId: 'stack-queue',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'circular-queue',
    title: 'Circular Queue',
    description:
      'Practice fixed-capacity ring buffers with wraparound, size-based full/empty checks, and O(1) enqueue/dequeue.',
    href: '/learn/circular-queue',
    lessonSlug: 'circular-queue',
    categoryId: 'stack-queue',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'deque',
    title: 'Deque',
    description:
      'Practice double-ended insert and remove with a circular-buffer deque, peeks, underflow handling, and complexity notes.',
    href: '/learn/deque',
    lessonSlug: 'deque',
    categoryId: 'stack-queue',
    difficulty: 'Beginner',
    status: 'available',
  },
  {
    id: 'dijkstra',
    title: "Dijkstra's Algorithm",
    description:
      'Find shortest paths on a graph whose edge weights are all non-negative, using a min priority queue.',
    href: '/learn/dijkstra',
    lessonSlug: 'dijkstra',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'bellman-ford',
    title: 'Bellman-Ford Algorithm',
    description:
      'Find shortest paths when edge weights may be negative, and detect a reachable negative cycle.',
    href: '/learn/bellman-ford',
    lessonSlug: 'bellman-ford',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'floyd-warshall',
    title: 'Floyd-Warshall Algorithm',
    description:
      'Compute all-pairs shortest paths with dynamic programming, including negative edges and negative-cycle pairs.',
    href: '/learn/floyd-warshall',
    lessonSlug: 'floyd-warshall',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'topological-sort',
    title: 'Topological Sorting',
    description:
      'Order a directed acyclic graph so every edge points forward, using Kahn’s queue or a reversed DFS finishing list.',
    href: '/learn/topological-sort',
    lessonSlug: 'topological-sort',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'cycle-detection',
    title: 'Cycle Detection',
    description:
      'Detect cycles in directed and undirected graphs with DFS, BFS, and Union-Find, including cycle-path reconstruction.',
    href: '/learn/cycle-detection',
    lessonSlug: 'cycle-detection',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'minimum-spanning-tree',
    title: 'Minimum Spanning Tree',
    description:
      'Build a minimum spanning tree or forest with Kruskal’s and Prim’s algorithms, Union-Find cycle checks, and a priority-queue frontier.',
    href: '/learn/minimum-spanning-tree',
    lessonSlug: 'minimum-spanning-tree',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
  {
    id: 'union-find',
    title: 'Disjoint Set Union (Union-Find)',
    description:
      'Maintain disjoint sets with find, union, and connected. Learn path compression, union by rank/size, and α(n) complexity.',
    href: '/learn/union-find',
    lessonSlug: 'union-find',
    categoryId: 'tree-graph',
    difficulty: 'Intermediate',
    status: 'available',
  },
]

const algorithmsByCategory = new Map<AlgorithmCategoryId, AlgorithmItem[]>()

for (const algorithm of algorithms) {
  const list = algorithmsByCategory.get(algorithm.categoryId) ?? []
  list.push(algorithm)
  algorithmsByCategory.set(algorithm.categoryId, list)
}

const categoryById = new Map(
  algorithmCategoryMeta.map((category) => [category.id, category]),
)

export function getAlgorithmCategory(
  id: string,
): AlgorithmCategoryMeta | undefined {
  return categoryById.get(id as AlgorithmCategoryId)
}

export function getAlgorithmsByCategory(
  categoryId: AlgorithmCategoryId,
): AlgorithmItem[] {
  return algorithmsByCategory.get(categoryId) ?? []
}

export function getAlgorithmByLessonSlug(
  slug: string,
): AlgorithmItem | undefined {
  return algorithms.find((algorithm) => algorithm.lessonSlug === slug)
}
