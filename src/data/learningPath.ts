import { getLesson } from './lessons'
import { getPracticeProblem, getPracticeProblemByLessonSlug } from './practice'
import { roadmapStages } from './roadmap'

/**
 * Typed learning-path data that connects roadmap stages, lessons, practice,
 * and comparison pages. Only references content that exists in the codebase.
 */

export type LearningPathLink = {
  title: string
  href: string
}

export type LearningPathLessonRef = LearningPathLink & {
  slug: string
}

export type LearningPathPracticeRef = LearningPathLink & {
  slug: string
}

export type LearningPathStageContent = {
  stageId: string
  /** Lesson slugs that belong to this stage (must exist in lessons). */
  lessonSlugs: readonly string[]
  /** Practice problem slugs related to this stage (must exist in practice). */
  practiceSlugs: readonly string[]
  /** Implemented hub route, when one exists. */
  hubHref?: string
  /** Implemented comparison route, when one exists. */
  comparisonHref?: string
  comparisonTitle?: string
}

export type LessonPrerequisite = {
  lessonSlug: string
  prerequisiteSlug: string
  reason: string
}

/**
 * Recommended lesson order across Rean Algorithm.
 * Only include slugs that have an implemented lesson.
 */
export const recommendedLessonOrder: readonly string[] = [
  'introduction-to-algorithms',
  'linear-search',
  'binary-search',
  'jump-search',
  'interpolation-search',
  'exponential-search',
  'two-pointers',
  'sliding-window',
  'prefix-sum',
  'frequency-counting',
  'kadanes-algorithm',
  'longest-substring-without-repeating-characters',
  'valid-anagram',
  'group-anagrams',
  'string-compression',
  'rotate-array',
  'bubble-sort',
  'selection-sort',
  'insertion-sort',
  'merge-sort',
  'quick-sort',
  'heap-sort',
  'singly-linked-list',
  'doubly-linked-list',
  'stack',
  'queue',
  'circular-queue',
  'deque',
  'hash-table',
  'binary-search-tree',
  'avl-tree',
  'red-black-tree',
  'heap',
  'priority-queue',
  'graph',
  'graph-traversal',
  'dijkstra',
  'bellman-ford',
  'floyd-warshall',
  'topological-sort',
  'cycle-detection',
  'minimum-spanning-tree',
  'union-find',
  'trie',
  'fenwick-tree',
  'segment-tree',
  'lazy-propagation',
  'sparse-table',
  'sqrt-decomposition',
  'mos-algorithm',
  'coordinate-compression',
  'inversion-count',
  'count-smaller-elements',
  'order-statistics',
  'quickselect-deep-dive',
  'median-of-two-sorted-arrays',
  'binary-search-on-answer',
  'aggressive-cows',
  'book-allocation',
  'painters-partition',
] as const

/**
 * Recommended prerequisites (guidance only — never blocks navigation).
 */
export const lessonPrerequisites: readonly LessonPrerequisite[] = [
  {
    lessonSlug: 'two-pointers',
    prerequisiteSlug: 'linear-search',
    reason:
      'Basic array traversal from Linear Search helps before common array patterns like Two Pointers.',
  },
  {
    lessonSlug: 'sliding-window',
    prerequisiteSlug: 'two-pointers',
    reason:
      'Two Pointers builds the index-moving intuition used in Sliding Window.',
  },
  {
    lessonSlug: 'jump-search',
    prerequisiteSlug: 'binary-search',
    reason: 'Jump Search builds on the sorted-array ideas from Binary Search.',
  },
  {
    lessonSlug: 'interpolation-search',
    prerequisiteSlug: 'binary-search',
    reason:
      'Interpolation Search is easier after you understand Binary Search on sorted data.',
  },
  {
    lessonSlug: 'exponential-search',
    prerequisiteSlug: 'binary-search',
    reason:
      'Exponential Search finishes with a Binary Search once a range is found.',
  },
  {
    lessonSlug: 'longest-substring-without-repeating-characters',
    prerequisiteSlug: 'sliding-window',
    reason:
      'Sliding Window fundamentals come before Longest Substring Without Repeating Characters.',
  },
  {
    lessonSlug: 'valid-anagram',
    prerequisiteSlug: 'frequency-counting',
    reason:
      'Frequency counting is the core technique behind Valid Anagram.',
  },
  {
    lessonSlug: 'group-anagrams',
    prerequisiteSlug: 'frequency-counting',
    reason:
      'Group Anagrams extends frequency / signature thinking from Frequency Counting.',
  },
  {
    lessonSlug: 'group-anagrams',
    prerequisiteSlug: 'valid-anagram',
    reason:
      'Valid Anagram is a useful warm-up before grouping many anagrams.',
  },
  {
    lessonSlug: 'circular-queue',
    prerequisiteSlug: 'queue',
    reason:
      'Circular Queue builds on FIFO queue basics with fixed capacity and wraparound.',
  },
  {
    lessonSlug: 'deque',
    prerequisiteSlug: 'queue',
    reason:
      'Deque builds on queue end concepts and extends them to inserts and removes at both ends.',
  },
  {
    lessonSlug: 'hash-table',
    prerequisiteSlug: 'deque',
    reason:
      'Hash Table continues the data-structures path after end-restricted sequences into associative key–value storage.',
  },
  {
    lessonSlug: 'binary-search-tree',
    prerequisiteSlug: 'hash-table',
    reason:
      'Binary Search Tree continues the data-structures path from associative maps into hierarchical ordered trees.',
  },
  {
    lessonSlug: 'binary-search-tree',
    prerequisiteSlug: 'binary-search',
    reason:
      'Binary Search on sorted arrays shares the compare-and-discard-half idea used when walking a BST.',
  },
  {
    lessonSlug: 'avl-tree',
    prerequisiteSlug: 'binary-search-tree',
    reason:
      'AVL trees extend ordinary BSTs with heights, balance factors, and rotations to keep the tree balanced.',
  },
  {
    lessonSlug: 'red-black-tree',
    prerequisiteSlug: 'avl-tree',
    reason:
      'Red-Black trees continue self-balancing BSTs with color invariants, recoloring, and deletion fix-up after AVL rotations.',
  },
  {
    lessonSlug: 'red-black-tree',
    prerequisiteSlug: 'binary-search-tree',
    reason:
      'Red-Black insert and delete start from ordinary BST placement and ordering.',
  },
  {
    lessonSlug: 'heap',
    prerequisiteSlug: 'red-black-tree',
    reason:
      'Heaps continue the trees path with a complete binary tree used for priorities rather than ordered search.',
  },
  {
    lessonSlug: 'priority-queue',
    prerequisiteSlug: 'heap',
    reason:
      'Priority Queue builds on Heap insert/extract mechanics to teach the priority ADT with FIFO ties.',
  },
  {
    lessonSlug: 'graph',
    prerequisiteSlug: 'binary-search-tree',
    reason:
      'Trees introduce hierarchical nodes and edges; graphs generalize relationships beyond a single parent.',
  },
  {
    lessonSlug: 'graph',
    prerequisiteSlug: 'priority-queue',
    reason:
      'Priority queues appear later in weighted graph algorithms; finishing the heap/PQ path first keeps the structures track ordered.',
  },
  {
    lessonSlug: 'graph-traversal',
    prerequisiteSlug: 'graph',
    reason:
      'BFS and DFS walk the same vertex/edge model introduced in the Graph Data Structure lesson.',
  },
  {
    lessonSlug: 'graph-traversal',
    prerequisiteSlug: 'queue',
    reason:
      'BFS explores level by level with a FIFO queue of discovered vertices.',
  },
  {
    lessonSlug: 'graph-traversal',
    prerequisiteSlug: 'stack',
    reason:
      'DFS explores deeply with an explicit stack or the call stack, then backtracks.',
  },
  {
    lessonSlug: 'dijkstra',
    prerequisiteSlug: 'graph-traversal',
    reason:
      'BFS finds fewest-edge paths when every weight is equal. Dijkstra generalizes that idea to non-negative edge weights.',
  },
  {
    lessonSlug: 'dijkstra',
    prerequisiteSlug: 'priority-queue',
    reason:
      'Dijkstra repeatedly selects the smallest known distance with a min priority queue.',
  },
  {
    lessonSlug: 'dijkstra',
    prerequisiteSlug: 'graph',
    reason:
      'Weighted edges and adjacency lists from the Graph lesson are the input Dijkstra reads.',
  },
  {
    lessonSlug: 'bellman-ford',
    prerequisiteSlug: 'dijkstra',
    reason:
      'Dijkstra settles non-negative shortest paths by selecting the smallest distance. Bellman-Ford relaxes every edge repeatedly so negative weights are allowed, and it detects reachable negative cycles.',
  },
  {
    lessonSlug: 'bellman-ford',
    prerequisiteSlug: 'graph',
    reason:
      'Bellman-Ford reads the same weighted adjacency lists introduced in the Graph lesson.',
  },
  {
    lessonSlug: 'floyd-warshall',
    prerequisiteSlug: 'bellman-ford',
    reason:
      'Bellman-Ford finds one-source distances when weights may be negative. Floyd-Warshall fills every pair with the same negative-cycle caution.',
  },
  {
    lessonSlug: 'floyd-warshall',
    prerequisiteSlug: 'dijkstra',
    reason:
      'Dijkstra is the non-negative single-source case. Floyd-Warshall answers every pair and allows a negative edge.',
  },
  {
    lessonSlug: 'floyd-warshall',
    prerequisiteSlug: 'graph',
    reason:
      'The distance matrix is built from the weighted edges introduced in the Graph lesson.',
  },
  {
    lessonSlug: 'topological-sort',
    prerequisiteSlug: 'graph',
    reason:
      'Topological sorting reads a directed graph. An edge A → B means A must come before B.',
  },
  {
    lessonSlug: 'topological-sort',
    prerequisiteSlug: 'graph-traversal',
    reason:
      'Kahn’s algorithm uses a FIFO queue of ready vertices. DFS-based sorting records a vertex when the recursive search finishes and backtracks.',
  },
  {
    lessonSlug: 'topological-sort',
    prerequisiteSlug: 'queue',
    reason:
      'Kahn’s algorithm keeps zero-indegree vertices in a FIFO queue.',
  },
  {
    lessonSlug: 'cycle-detection',
    prerequisiteSlug: 'graph',
    reason:
      'Cycle detection reads the same directed and undirected adjacency lists from the Graph lesson.',
  },
  {
    lessonSlug: 'cycle-detection',
    prerequisiteSlug: 'graph-traversal',
    reason:
      'Directed DFS reuses recursion-stack coloring. Undirected DFS and BFS reuse traversal order with parent tracking.',
  },
  {
    lessonSlug: 'cycle-detection',
    prerequisiteSlug: 'topological-sort',
    reason:
      'A directed graph has a topological order if and only if it is acyclic. Cycle detection is the boolean side of that fact.',
  },
  {
    lessonSlug: 'minimum-spanning-tree',
    prerequisiteSlug: 'graph',
    reason:
      'MST algorithms read undirected weighted adjacency lists from the Graph lesson.',
  },
  {
    lessonSlug: 'minimum-spanning-tree',
    prerequisiteSlug: 'cycle-detection',
    reason:
      'Kruskal reuses the Union-Find same-set test taught in Cycle Detection to reject cycle-forming edges.',
  },
  {
    lessonSlug: 'minimum-spanning-tree',
    prerequisiteSlug: 'priority-queue',
    reason:
      'Prim repeatedly selects the lightest frontier edge with a min priority queue.',
  },
  {
    lessonSlug: 'union-find',
    prerequisiteSlug: 'cycle-detection',
    reason:
      'Cycle Detection introduces Union-Find for undirected redundancy; this lesson is the deep dive on the same structure.',
  },
  {
    lessonSlug: 'union-find',
    prerequisiteSlug: 'minimum-spanning-tree',
    reason:
      'Kruskal’s MST shows DSU under edge selection; the Union-Find lesson then unpacks optimizations in isolation.',
  },
  {
    lessonSlug: 'trie',
    prerequisiteSlug: 'binary-search-tree',
    reason:
      'Tries are another tree shape; BST parent/child vocabulary helps before character-labeled prefix paths.',
  },
  {
    lessonSlug: 'trie',
    prerequisiteSlug: 'hash-table',
    reason:
      'Hash tables cover exact key lookup; Tries add efficient prefix search for string dictionaries.',
  },
  {
    lessonSlug: 'fenwick-tree',
    prerequisiteSlug: 'prefix-sum',
    reason:
      'Prefix Sum covers static range sums; Fenwick Trees keep prefix and range sums fast after point updates.',
  },
  {
    lessonSlug: 'segment-tree',
    prerequisiteSlug: 'fenwick-tree',
    reason:
      'Fenwick Trees introduce dynamic range sums; Segment Trees generalize to min/max and richer interval merges.',
  },
  {
    lessonSlug: 'segment-tree',
    prerequisiteSlug: 'prefix-sum',
    reason:
      'Prefix Sum covers static range sums; Segment Trees add O(log n) point updates alongside range queries.',
  },
  {
    lessonSlug: 'segment-tree',
    prerequisiteSlug: 'heap',
    reason:
      'Heaps introduce array-backed binary trees; Segment Trees use a similar layout over intervals instead of priorities.',
  },
  {
    lessonSlug: 'lazy-propagation',
    prerequisiteSlug: 'segment-tree',
    reason:
      'Lazy Propagation extends Segment Trees with deferred range updates — learn point-update trees first.',
  },
  {
    lessonSlug: 'sparse-table',
    prerequisiteSlug: 'segment-tree',
    reason:
      'Segment Trees introduce interval aggregates; Sparse Tables specialize in static idempotent queries with O(1) overlapping intervals.',
  },
  {
    lessonSlug: 'sparse-table',
    prerequisiteSlug: 'prefix-sum',
    reason:
      'Prefix Sum covers static range sums; Sparse Tables cover static min / max / GCD with power-of-two preprocessing.',
  },
  {
    lessonSlug: 'sqrt-decomposition',
    prerequisiteSlug: 'segment-tree',
    reason:
      'Segment Trees show logarithmic range trees; Square Root Decomposition is the simpler O(√n) block alternative for sums and minima.',
  },
  {
    lessonSlug: 'sqrt-decomposition',
    prerequisiteSlug: 'prefix-sum',
    reason:
      'Prefix Sum introduces static range sums; Square Root Decomposition adds blocks and point updates at O(√n).',
  },
  {
    lessonSlug: 'sqrt-decomposition',
    prerequisiteSlug: 'sparse-table',
    reason:
      'Sparse Tables cover static O(1) RMQ; Square Root Decomposition handles updates with block aggregates at O(√n).',
  },
  {
    lessonSlug: 'mos-algorithm',
    prerequisiteSlug: 'sqrt-decomposition',
    reason:
      "Mo's Algorithm is an offline application of √n block ordering — learn Square Root Decomposition blocks first.",
  },
  {
    lessonSlug: 'mos-algorithm',
    prerequisiteSlug: 'prefix-sum',
    reason:
      "Mo's incremental add/remove pattern mirrors prefix-sum and sliding-interval thinking on static arrays.",
  },
  {
    lessonSlug: 'coordinate-compression',
    prerequisiteSlug: 'binary-search',
    reason:
      'Lower/upper bound on sorted unique coordinates reuse Binary Search ideas.',
  },
  {
    lessonSlug: 'coordinate-compression',
    prerequisiteSlug: 'fenwick-tree',
    reason:
      'Fenwick Trees show why large value universes need compact ranks before indexing a BIT.',
  },
  {
    lessonSlug: 'coordinate-compression',
    prerequisiteSlug: 'mos-algorithm',
    reason:
      'Mo’s frequency maps often assume a manageable universe — compression is the usual preprocessing step.',
  },
  {
    lessonSlug: 'inversion-count',
    prerequisiteSlug: 'merge-sort',
    reason:
      'Merge Sort’s merge step is the classic place to count cross-half inversions in O(n log n).',
  },
  {
    lessonSlug: 'inversion-count',
    prerequisiteSlug: 'fenwick-tree',
    reason:
      'Fenwick frequency trees answer “how many smaller ranks are already present?” while scanning.',
  },
  {
    lessonSlug: 'inversion-count',
    prerequisiteSlug: 'coordinate-compression',
    reason:
      'Large or sparse values must be ranked before they can index a Fenwick frequency tree.',
  },
  {
    lessonSlug: 'count-smaller-elements',
    prerequisiteSlug: 'inversion-count',
    reason:
      'Counting smaller elements to the right is the per-index form of inversion counting — the same pairs, reported as an array.',
  },
  {
    lessonSlug: 'count-smaller-elements',
    prerequisiteSlug: 'merge-sort',
    reason:
      'Indexed Merge Sort counts already-moved right-half values while merging, using the same divide-and-conquer split.',
  },
  {
    lessonSlug: 'count-smaller-elements',
    prerequisiteSlug: 'fenwick-tree',
    reason:
      'Fenwick frequency trees answer “how many smaller ranks are already present?” while scanning right to left.',
  },
  {
    lessonSlug: 'count-smaller-elements',
    prerequisiteSlug: 'coordinate-compression',
    reason:
      'Large, negative, or sparse values must be ranked before they can index a Fenwick frequency tree.',
  },
  {
    lessonSlug: 'order-statistics',
    prerequisiteSlug: 'quick-sort',
    reason:
      'Quickselect reuses Quick Sort partitioning, then keeps only the side that still contains the target rank.',
  },
  {
    lessonSlug: 'order-statistics',
    prerequisiteSlug: 'heap',
    reason:
      'Heap extraction and bounded heaps of size k are standard ways to select the kth smallest or kth largest value.',
  },
  {
    lessonSlug: 'order-statistics',
    prerequisiteSlug: 'priority-queue',
    reason:
      'A bounded heap is a priority queue that retains only the k most relevant candidates.',
  },
  {
    lessonSlug: 'order-statistics',
    prerequisiteSlug: 'frequency-counting',
    reason:
      'Frequency maps and arrays select a rank by accumulating counts across distinct integer values.',
  },
  {
    lessonSlug: 'quickselect-deep-dive',
    prerequisiteSlug: 'order-statistics',
    reason:
      'Order Statistics introduces kth-rank selection; this lesson then inspects the partition contracts Quickselect depends on.',
  },
  {
    lessonSlug: 'quickselect-deep-dive',
    prerequisiteSlug: 'quick-sort',
    reason:
      'Lomuto partitioning and pivot selection are the same building blocks used by Quick Sort.',
  },
  {
    lessonSlug: 'median-of-two-sorted-arrays',
    prerequisiteSlug: 'binary-search',
    reason:
      'The optimal median algorithm binary-searches a partition cut, using the same shrinking-interval idea as Binary Search.',
  },
  {
    lessonSlug: 'median-of-two-sorted-arrays',
    prerequisiteSlug: 'merge-sort',
    reason:
      'The merge-based median walk reuses the two-pointer merge of two already-sorted runs.',
  },
  {
    lessonSlug: 'median-of-two-sorted-arrays',
    prerequisiteSlug: 'order-statistics',
    reason:
      'A median is the middle order statistic of the combined sorted values.',
  },
  {
    lessonSlug: 'binary-search-on-answer',
    prerequisiteSlug: 'binary-search',
    reason:
      'Binary Search on Answer reuses the shrinking-interval idea from Binary Search, applied to candidate answers instead of array indices.',
  },
  {
    lessonSlug: 'binary-search-on-answer',
    prerequisiteSlug: 'median-of-two-sorted-arrays',
    reason:
      'Median of Two Sorted Arrays already searches a derived space rather than a stored target value.',
  },
  {
    lessonSlug: 'aggressive-cows',
    prerequisiteSlug: 'binary-search-on-answer',
    reason:
      'Aggressive Cows uses the maximum-feasible binary-search pattern from Binary Search on Answer.',
  },
  {
    lessonSlug: 'aggressive-cows',
    prerequisiteSlug: 'binary-search',
    reason:
      'The distance search reuses the shrinking-interval idea from Binary Search.',
  },
  {
    lessonSlug: 'book-allocation',
    prerequisiteSlug: 'binary-search-on-answer',
    reason:
      'Book Allocation uses the minimum-feasible binary-search pattern from Binary Search on Answer.',
  },
  {
    lessonSlug: 'book-allocation',
    prerequisiteSlug: 'aggressive-cows',
    reason:
      'Aggressive Cows already combines a greedy check with binary search on a candidate answer, in the opposite direction.',
  },
  {
    lessonSlug: 'painters-partition',
    prerequisiteSlug: 'binary-search-on-answer',
    reason:
      "Painter's Partition uses the minimum-feasible binary-search pattern from Binary Search on Answer.",
  },
  {
    lessonSlug: 'painters-partition',
    prerequisiteSlug: 'book-allocation',
    reason:
      'Book Allocation already minimizes a maximum contiguous workload with greedy packing and binary search on a candidate limit.',
  },
] as const

/**
 * Roadmap stage → real content. Stages with empty lessonSlugs are coming soon.
 */
export const stageLearningContent: readonly LearningPathStageContent[] = [
  {
    stageId: 'foundations',
    lessonSlugs: ['introduction-to-algorithms'],
    practiceSlugs: [],
  },
  {
    stageId: 'complexity',
    lessonSlugs: [],
    practiceSlugs: [],
  },
  {
    stageId: 'arrays-strings',
    lessonSlugs: [
      'two-pointers',
      'sliding-window',
      'prefix-sum',
      'frequency-counting',
      'kadanes-algorithm',
      'longest-substring-without-repeating-characters',
      'valid-anagram',
      'group-anagrams',
      'string-compression',
      'rotate-array',
    ],
    practiceSlugs: [
      'two-sum-sorted',
      'max-sum-fixed-window',
      'range-sum-queries',
      'most-frequent-number',
      'maximum-subarray-sum',
      'longest-substring-no-repeat',
      'valid-anagram',
      'group-anagrams',
    ],
    hubHref: '/algorithms/array-string',
    comparisonHref: '/algorithms/array-string/comparison',
    comparisonTitle: 'Array & String Comparison',
  },
  {
    stageId: 'searching',
    lessonSlugs: [
      'linear-search',
      'binary-search',
      'jump-search',
      'interpolation-search',
      'exponential-search',
      'median-of-two-sorted-arrays',
      'binary-search-on-answer',
      'aggressive-cows',
      'book-allocation',
      'painters-partition',
    ],
    practiceSlugs: [
      'find-an-element',
      'find-target-sorted-array',
      'median-of-two-sorted-arrays',
      'minimum-eating-speed',
      'aggressive-cows',
      'book-allocation',
    ],
    hubHref: '/algorithms/searching',
    comparisonHref: '/algorithms/searching/comparison',
    comparisonTitle: 'Searching Comparison',
  },
  {
    stageId: 'sorting',
    lessonSlugs: [
      'bubble-sort',
      'selection-sort',
      'insertion-sort',
      'merge-sort',
      'quick-sort',
      'heap-sort',
      'order-statistics',
      'quickselect-deep-dive',
    ],
    practiceSlugs: ['kth-smallest-element', 'quickselect-partition-strategies'],
    hubHref: '/algorithms/sorting',
    comparisonHref: '/algorithms/sorting/comparison',
    comparisonTitle: 'Sorting Comparison',
  },
  {
    stageId: 'linked-lists',
    lessonSlugs: ['singly-linked-list', 'doubly-linked-list'],
    practiceSlugs: [],
    hubHref: '/data-structures',
  },
  {
    stageId: 'stack-queue',
    lessonSlugs: ['stack', 'queue', 'circular-queue', 'deque'],
    practiceSlugs: [],
    hubHref: '/data-structures',
  },
  {
    stageId: 'hashing',
    lessonSlugs: [
      'hash-table',
      'frequency-counting',
      'valid-anagram',
      'group-anagrams',
    ],
    practiceSlugs: [
      'most-frequent-number',
      'valid-anagram',
      'group-anagrams',
    ],
    hubHref: '/data-structures',
  },
  {
    stageId: 'trees',
    lessonSlugs: [
      'binary-search-tree',
      'avl-tree',
      'red-black-tree',
      'heap',
      'priority-queue',
      'trie',
      'fenwick-tree',
      'segment-tree',
      'lazy-propagation',
      'sparse-table',
      'sqrt-decomposition',
      'mos-algorithm',
      'coordinate-compression',
      'inversion-count',
      'count-smaller-elements',
    ],
    practiceSlugs: [
      'compress-coordinates',
      'count-inversions',
      'count-smaller-elements',
    ],
    hubHref: '/data-structures',
  },
  {
    stageId: 'graphs',
    lessonSlugs: [
      'graph',
      'graph-traversal',
      'dijkstra',
      'bellman-ford',
      'floyd-warshall',
      'topological-sort',
      'cycle-detection',
      'minimum-spanning-tree',
      'union-find',
    ],
    practiceSlugs: [],
    hubHref: '/data-structures',
  },
  {
    stageId: 'algorithmic-techniques',
    lessonSlugs: [],
    practiceSlugs: [],
  },
  {
    stageId: 'dynamic-programming',
    lessonSlugs: [],
    practiceSlugs: [],
  },
  {
    stageId: 'advanced-algorithms',
    lessonSlugs: [],
    practiceSlugs: [],
  },
] as const

const stageContentById = new Map(
  stageLearningContent.map((entry) => [entry.stageId, entry]),
)

const comparisonByLessonSlug = new Map<string, LearningPathLink>()
for (const stage of stageLearningContent) {
  if (!stage.comparisonHref || !stage.comparisonTitle) {
    continue
  }
  for (const slug of stage.lessonSlugs) {
    if (!comparisonByLessonSlug.has(slug)) {
      comparisonByLessonSlug.set(slug, {
        title: stage.comparisonTitle,
        href: stage.comparisonHref,
      })
    }
  }
}

export function getStageLearningContent(
  stageId: string,
): LearningPathStageContent | undefined {
  return stageContentById.get(stageId)
}

export function isLessonImplemented(slug: string): boolean {
  return getLesson(slug) !== undefined
}

export function isPracticeImplemented(slug: string): boolean {
  return getPracticeProblem(slug) !== undefined
}

export function resolveLessonRef(
  slug: string,
): LearningPathLessonRef | undefined {
  const lesson = getLesson(slug)
  if (!lesson) {
    return undefined
  }
  return {
    slug: lesson.slug,
    title: lesson.title,
    href: `/learn/${lesson.slug}`,
  }
}

export function resolvePracticeRef(
  slug: string,
): LearningPathPracticeRef | undefined {
  const problem = getPracticeProblem(slug)
  if (!problem) {
    return undefined
  }
  return {
    slug: problem.slug,
    title: problem.title,
    href: `/practice/${problem.slug}`,
  }
}

export function getAvailableLessonsForStage(
  stageId: string,
): LearningPathLessonRef[] {
  const content = getStageLearningContent(stageId)
  if (!content) {
    return []
  }
  return content.lessonSlugs
    .map((slug) => resolveLessonRef(slug))
    .filter((ref): ref is LearningPathLessonRef => ref !== undefined)
}

export function getAvailablePracticeForStage(
  stageId: string,
): LearningPathPracticeRef[] {
  const content = getStageLearningContent(stageId)
  if (!content) {
    return []
  }
  return content.practiceSlugs
    .map((slug) => resolvePracticeRef(slug))
    .filter((ref): ref is LearningPathPracticeRef => ref !== undefined)
}

export function stageHasAvailableContent(stageId: string): boolean {
  return (
    getAvailableLessonsForStage(stageId).length > 0 ||
    getAvailablePracticeForStage(stageId).length > 0
  )
}

export function getStageStartAction(
  stageId: string,
): LearningPathLink | undefined {
  const content = getStageLearningContent(stageId)
  const lessons = getAvailableLessonsForStage(stageId)

  if (lessons[0]) {
    return { title: lessons[0].title, href: lessons[0].href }
  }

  if (content?.hubHref) {
    const stage = roadmapStages.find((entry) => entry.id === stageId)
    return {
      title: stage ? `Open ${stage.title} hub` : 'Open hub',
      href: content.hubHref,
    }
  }

  const practice = getAvailablePracticeForStage(stageId)
  if (practice[0]) {
    return { title: practice[0].title, href: practice[0].href }
  }

  return undefined
}

export function getOrderedAvailableLessons(): LearningPathLessonRef[] {
  return recommendedLessonOrder
    .map((slug) => resolveLessonRef(slug))
    .filter((ref): ref is LearningPathLessonRef => ref !== undefined)
}

export function getLessonIndexInOrder(slug: string): number {
  return recommendedLessonOrder.indexOf(slug)
}

export function getPreviousLessonInOrder(
  slug: string,
): LearningPathLessonRef | undefined {
  const index = getLessonIndexInOrder(slug)
  if (index <= 0) {
    return undefined
  }

  for (let i = index - 1; i >= 0; i -= 1) {
    const ref = resolveLessonRef(recommendedLessonOrder[i]!)
    if (ref) {
      return ref
    }
  }
  return undefined
}

export function getNextLessonInOrder(
  slug: string,
): LearningPathLessonRef | undefined {
  const index = getLessonIndexInOrder(slug)
  if (index === -1) {
    return undefined
  }

  for (let i = index + 1; i < recommendedLessonOrder.length; i += 1) {
    const ref = resolveLessonRef(recommendedLessonOrder[i]!)
    if (ref) {
      return ref
    }
  }
  return undefined
}

export function getPrerequisitesForLesson(
  lessonSlug: string,
): LearningPathLessonRef[] {
  return lessonPrerequisites
    .filter((entry) => entry.lessonSlug === lessonSlug)
    .map((entry) => resolveLessonRef(entry.prerequisiteSlug))
    .filter((ref): ref is LearningPathLessonRef => ref !== undefined)
}

export function getPrerequisiteReason(
  lessonSlug: string,
  prerequisiteSlug: string,
): string | undefined {
  return lessonPrerequisites.find(
    (entry) =>
      entry.lessonSlug === lessonSlug &&
      entry.prerequisiteSlug === prerequisiteSlug,
  )?.reason
}

/**
 * First recommended prerequisite that still has incomplete related practice,
 * or any implemented prerequisite when the prerequisite has no practice yet.
 */
export function findUsefulPrerequisiteToReview(
  lessonSlug: string,
  completedPracticeSlugs: ReadonlySet<string>,
): { lesson: LearningPathLessonRef; reason: string } | undefined {
  for (const entry of lessonPrerequisites) {
    if (entry.lessonSlug !== lessonSlug) {
      continue
    }

    const prereq = resolveLessonRef(entry.prerequisiteSlug)
    if (!prereq) {
      continue
    }

    const relatedPractice = getPracticeProblemByLessonSlug(prereq.slug)
    if (relatedPractice && completedPracticeSlugs.has(relatedPractice.slug)) {
      continue
    }

    return { lesson: prereq, reason: entry.reason }
  }

  return undefined
}

export function getComparisonForLesson(
  lessonSlug: string,
): LearningPathLink | undefined {
  return comparisonByLessonSlug.get(lessonSlug)
}

export function getRelatedPracticeForLesson(
  lessonSlug: string,
): LearningPathPracticeRef | undefined {
  const problem = getPracticeProblemByLessonSlug(lessonSlug)
  if (!problem) {
    return undefined
  }
  return {
    slug: problem.slug,
    title: problem.title,
    href: `/practice/${problem.slug}`,
  }
}

export function getLessonSlugFromPracticeSlug(
  practiceSlug: string,
): string | undefined {
  return getPracticeProblem(practiceSlug)?.relatedLessonSlug
}

export type LessonLearningPathContext = {
  previousLesson?: LearningPathLessonRef
  currentLesson: LearningPathLessonRef
  nextLesson?: LearningPathLessonRef
  relatedPractice?: LearningPathPracticeRef
  comparison?: LearningPathLink
  recommendedPrerequisites: LearningPathLessonRef[]
}

export function getLessonLearningPathContext(
  lessonSlug: string,
): LessonLearningPathContext | undefined {
  const current = resolveLessonRef(lessonSlug)
  if (!current) {
    return undefined
  }

  return {
    previousLesson: getPreviousLessonInOrder(lessonSlug),
    currentLesson: current,
    nextLesson: getNextLessonInOrder(lessonSlug),
    relatedPractice: getRelatedPracticeForLesson(lessonSlug),
    comparison: getComparisonForLesson(lessonSlug),
    recommendedPrerequisites: getPrerequisitesForLesson(lessonSlug),
  }
}

/** Implemented comparison destinations used across the learning journey. */
export const learningComparisonPages: readonly LearningPathLink[] = [
  {
    title: 'Searching Comparison',
    href: '/algorithms/searching/comparison',
  },
  {
    title: 'Sorting Comparison',
    href: '/algorithms/sorting/comparison',
  },
  {
    title: 'Array & String Comparison',
    href: '/algorithms/array-string/comparison',
  },
] as const
