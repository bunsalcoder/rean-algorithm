import { binarySearch } from './binary-search'
import { bubbleSort } from './bubble-sort'
import { exponentialSearch } from './exponential-search'
import { heapSort } from './heap-sort'
import { insertionSort } from './insertion-sort'
import { interpolationSearch } from './interpolation-search'
import { introductionToAlgorithms } from './introduction-to-algorithms'
import { jumpSearch } from './jump-search'
import { linearSearch } from './linear-search'
import { mergeSort } from './merge-sort'
import { quickSort } from './quick-sort'
import { selectionSort } from './selection-sort'
import { frequencyCounting } from './frequency-counting'
import { kadanesAlgorithm } from './kadanes-algorithm'
import { longestSubstringWithoutRepeating } from './longest-substring-without-repeating'
import { prefixSum } from './prefix-sum'
import { slidingWindow } from './sliding-window'
import { twoPointers } from './two-pointers'
import { groupAnagrams } from './group-anagrams'
import { stringCompression } from './string-compression'
import { rotateArray } from './rotate-array'
import { doublyLinkedList } from './doubly-linked-list'
import { singlyLinkedList } from './singly-linked-list'
import { circularQueue } from './circular-queue'
import { deque } from './deque'
import { avlTree } from './avl-tree'
import { binarySearchTree } from './binary-search-tree'
import { redBlackTree } from './red-black-tree'
import { hashTable } from './hash-table'
import { heap } from './heap'
import { priorityQueue } from './priority-queue'
import { queue } from './queue'
import { stack } from './stack'
import { graph } from './graph'
import { graphTraversal } from './graph-traversal'
import { dijkstra } from './dijkstra'
import { bellmanFord } from './bellman-ford'
import { floydWarshall } from './floyd-warshall'
import { topologicalSort } from './topological-sort'
import { cycleDetection } from './cycle-detection'
import { minimumSpanningTree } from './minimum-spanning-tree'
import { unionFind } from './union-find'
import { trie } from './trie'
import { fenwickTree } from './fenwick-tree'
import { segmentTree } from './segment-tree'
import { lazyPropagation } from './lazy-propagation'
import { sparseTable } from './sparse-table'
import { sqrtDecomposition } from './sqrt-decomposition'
import { mosAlgorithm } from './mos-algorithm'
import { coordinateCompression } from './coordinate-compression'
import { inversionCount } from './inversion-count'
import { countSmallerElements } from './count-smaller-elements'
import { orderStatistics } from './order-statistics'
import { quickselectDeepDive } from './quickselect-deep-dive'
import { medianOfTwoSortedArrays } from './median-of-two-sorted-arrays'
import { binarySearchOnAnswer } from './binary-search-on-answer'
import { aggressiveCows } from './aggressive-cows'
import { bookAllocation } from './book-allocation'
import { paintersPartition } from './painters-partition'
import { validAnagram } from './valid-anagram'
import type { Lesson, LessonTocItem } from './types'

export type {
  Lesson,
  LessonDifficulty,
  LessonTocItem,
  LessonSortedRequirement,
  LessonThinkingGuide,
  LessonBubbleConcept,
  LessonSelectionConcept,
  LessonInsertionConcept,
  LessonMergeConcept,
  LessonHeapConcept,
  LessonInsertionMechanics,
  LessonNestedLoops,
  LessonMinIndexNote,
  LessonCommonMistake,
  LessonCommonMistakesList,
  LessonSortProperties,
  LessonOptimizationNote,
  LessonAlgorithmConnection,
  LessonTreeShapeExplorer,
} from './types'

export const lessons: Lesson[] = [
  introductionToAlgorithms,
  linearSearch,
  binarySearch,
  jumpSearch,
  interpolationSearch,
  exponentialSearch,
  twoPointers,
  slidingWindow,
  prefixSum,
  frequencyCounting,
  kadanesAlgorithm,
  longestSubstringWithoutRepeating,
  validAnagram,
  groupAnagrams,
  stringCompression,
  rotateArray,
  bubbleSort,
  selectionSort,
  insertionSort,
  mergeSort,
  quickSort,
  heapSort,
  singlyLinkedList,
  doublyLinkedList,
  stack,
  queue,
  circularQueue,
  deque,
  hashTable,
  binarySearchTree,
  avlTree,
  redBlackTree,
  heap,
  priorityQueue,
  graph,
  graphTraversal,
  dijkstra,
  bellmanFord,
  floydWarshall,
  topologicalSort,
  cycleDetection,
  minimumSpanningTree,
  unionFind,
  trie,
  fenwickTree,
  segmentTree,
  lazyPropagation,
  sparseTable,
  sqrtDecomposition,
  mosAlgorithm,
  coordinateCompression,
  inversionCount,
  countSmallerElements,
  orderStatistics,
  quickselectDeepDive,
  medianOfTwoSortedArrays,
  binarySearchOnAnswer,
  aggressiveCows,
  bookAllocation,
  paintersPartition,
]

const lessonsBySlug = new Map(lessons.map((lesson) => [lesson.slug, lesson]))

export function getLesson(slug: string): Lesson | undefined {
  return lessonsBySlug.get(slug)
}

/** Table of contents entries derived from a lesson's available sections. */
export function getLessonToc(lesson: Lesson): LessonTocItem[] {
  const items: LessonTocItem[] = [
    { id: 'objectives', label: 'Objectives' },
    { id: 'overview', label: 'Overview' },
    { id: 'why-it-matters', label: 'Why It Matters' },
  ]

  if (lesson.visualization) {
    items.push({ id: 'visualization', label: 'Visual Explanation' })
  }

  items.push({ id: 'steps', label: 'Step by Step' })

  if (lesson.bubbleConcept) {
    items.push({ id: 'bubble-concept', label: 'Core Idea' })
  }

  if (lesson.selectionConcept) {
    items.push({ id: 'selection-concept', label: 'Core Idea' })
  }

  if (lesson.insertionConcept) {
    items.push({ id: 'insertion-concept', label: 'Core Idea' })
  }

  if (lesson.mergeConcept) {
    items.push({ id: 'merge-concept', label: 'Core Idea' })
  }

  if (lesson.heapConcept) {
    items.push({ id: 'heap-concept', label: 'Core Idea' })
  }

  if (lesson.nestedLoops) {
    items.push({ id: 'nested-loops', label: 'The Two Loops' })
  }

  if (lesson.insertionMechanics) {
    items.push({ id: 'insertion-mechanics', label: 'Mechanics' })
  }

  if (lesson.minIndexNote) {
    items.push({ id: 'min-index', label: 'minIndex' })
  }

  if (lesson.sortedRequirement) {
    items.push({ id: 'sorted-requirement', label: 'Sorted Array' })
  }

  if (lesson.thinkingGuide) {
    items.push({ id: 'thinking-guide', label: 'How to Think' })
  }

  items.push({ id: 'complexity', label: 'Complexity' })

  if (lesson.treeShapeExplorer) {
    items.push({ id: 'tree-shape-explorer', label: 'Tree Shape Explorer' })
  }

  if (lesson.sortProperties) {
    items.push({ id: 'sort-properties', label: 'Properties' })
  }

  if (lesson.optimizationNote) {
    items.push({ id: 'optimization', label: 'Optimization' })
  }

  if (lesson.commonMistake) {
    items.push({ id: 'common-mistake', label: 'Common Mistake' })
  }

  if (lesson.commonMistakes) {
    items.push({ id: 'common-mistakes', label: 'Common Mistakes' })
  }

  items.push(
    { id: 'pseudocode', label: 'Pseudocode' },
    { id: 'code', label: 'Code Examples' },
  )

  if (lesson.algorithmConnection) {
    items.push({
      id: 'algorithm-connection',
      label: lesson.algorithmConnection.title ?? 'Search vs Sort',
    })
  }

  items.push(
    { id: 'when-to-use', label: 'When to Use' },
    { id: 'when-not-to-use', label: 'When Not to Use' },
    { id: 'key-takeaways', label: 'Key Takeaways' },
    { id: 'related-practice', label: 'Practice' },
    { id: 'learning-path', label: 'Learning Path' },
  )

  return items
}
