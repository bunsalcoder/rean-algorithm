import type { LessonVisualization } from '../../data/lessons/types'
import { cn } from '../../lib/cn'
import { BinarySearchVisualization } from '../visualizations/BinarySearchVisualization'
import { BubbleSortVisualization } from '../visualizations/BubbleSortVisualization'
import { ExponentialSearchVisualization } from '../visualizations/ExponentialSearchVisualization'
import { HeapSortVisualization } from '../visualizations/HeapSortVisualization'
import { HeapVisualization } from '../visualizations/HeapVisualization'
import { PriorityQueueVisualization } from '../visualizations/PriorityQueueVisualization'
import { GraphVisualization } from '../visualizations/GraphVisualization'
import { GraphTraversalVisualization } from '../visualizations/GraphTraversalVisualization'
import { DijkstraVisualization } from '../visualizations/DijkstraVisualization'
import { BellmanFordVisualization } from '../visualizations/BellmanFordVisualization'
import { FloydWarshallVisualization } from '../visualizations/FloydWarshallVisualization'
import { TopologicalSortVisualization } from '../visualizations/TopologicalSortVisualization'
import { CycleDetectionVisualization } from '../visualizations/CycleDetectionVisualization'
import { MinimumSpanningTreeVisualization } from '../visualizations/MinimumSpanningTreeVisualization'
import { UnionFindVisualization } from '../visualizations/UnionFindVisualization'
import { TrieVisualization } from '../visualizations/TrieVisualization'
import { FenwickTreeVisualization } from '../visualizations/FenwickTreeVisualization'
import { SegmentTreeVisualization } from '../visualizations/SegmentTreeVisualization'
import { LazyPropagationVisualization } from '../visualizations/LazyPropagationVisualization'
import { SparseTableVisualization } from '../visualizations/SparseTableVisualization'
import { SqrtDecompositionVisualization } from '../visualizations/SqrtDecompositionVisualization'
import { MosAlgorithmVisualization } from '../visualizations/MosAlgorithmVisualization'
import { CoordinateCompressionVisualization } from '../visualizations/CoordinateCompressionVisualization'
import { InversionCountVisualization } from '../visualizations/InversionCountVisualization'
import { CountSmallerElementsVisualization } from '../visualizations/CountSmallerElementsVisualization'
import { OrderStatisticsVisualization } from '../visualizations/OrderStatisticsVisualization'
import { QuickselectDeepDiveVisualization } from '../visualizations/QuickselectDeepDiveVisualization'
import { MedianOfTwoSortedArraysVisualization } from '../visualizations/MedianOfTwoSortedArraysVisualization'
import { BinarySearchOnAnswerVisualization } from '../visualizations/BinarySearchOnAnswerVisualization'
import { AggressiveCowsVisualization } from '../visualizations/AggressiveCowsVisualization'
import { BookAllocationVisualization } from '../visualizations/BookAllocationVisualization'
import { PaintersPartitionVisualization } from '../visualizations/PaintersPartitionVisualization'
import { InsertionSortVisualization } from '../visualizations/InsertionSortVisualization'
import { InterpolationSearchVisualization } from '../visualizations/InterpolationSearchVisualization'
import { JumpSearchVisualization } from '../visualizations/JumpSearchVisualization'
import { LinearSearchVisualization } from '../visualizations/LinearSearchVisualization'
import { MergeSortVisualization } from '../visualizations/MergeSortVisualization'
import { QuickSortVisualization } from '../visualizations/QuickSortVisualization'
import { SelectionSortVisualization } from '../visualizations/SelectionSortVisualization'
import { FrequencyCountingVisualization } from '../visualizations/FrequencyCountingVisualization'
import { KadanesAlgorithmVisualization } from '../visualizations/KadanesAlgorithmVisualization'
import { LongestSubstringVisualization } from '../visualizations/LongestSubstringVisualization'
import { PrefixSumVisualization } from '../visualizations/PrefixSumVisualization'
import { GroupAnagramsVisualization } from '../visualizations/GroupAnagramsVisualization'
import { StringCompressionVisualization } from '../visualizations/StringCompressionVisualization'
import { RotateArrayVisualization } from '../visualizations/RotateArrayVisualization'
import { ValidAnagramVisualization } from '../visualizations/ValidAnagramVisualization'
import { SlidingWindowVisualization } from '../visualizations/SlidingWindowVisualization'
import { TwoPointersVisualization } from '../visualizations/TwoPointersVisualization'
import { DoublyLinkedListVisualization } from '../visualizations/DoublyLinkedListVisualization'
import { SinglyLinkedListVisualization } from '../visualizations/SinglyLinkedListVisualization'
import { CircularQueueVisualization } from '../visualizations/CircularQueueVisualization'
import { DequeVisualization } from '../visualizations/DequeVisualization'
import { AVLTreeVisualization } from '../visualizations/AVLTreeVisualization'
import { BinarySearchTreeVisualization } from '../visualizations/BinarySearchTreeVisualization'
import { RedBlackTreeVisualization } from '../visualizations/RedBlackTreeVisualization'
import { HashTableVisualization } from '../visualizations/HashTableVisualization'
import { QueueVisualization } from '../visualizations/QueueVisualization'
import { StackVisualization } from '../visualizations/StackVisualization'
import { LessonSection, LessonSectionHeading } from './LessonSection'

type LessonVisualizationProps = {
  visualization: LessonVisualization
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M8 5.14v13.72a1 1 0 0 0 1.55.83l10.12-6.86a1 1 0 0 0 0-1.66L9.55 4.31A1 1 0 0 0 8 5.14Z" />
    </svg>
  )
}

function PlaceholderVisualization({
  visualization,
}: LessonVisualizationProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-border bg-surface shadow-sm',
        'transition-theme',
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-40"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--primary) 22%, transparent) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary-muted/40 via-transparent to-surface" />
      </div>

      <div className="relative flex min-h-[220px] flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:min-h-[280px]">
        <div
          className={cn(
            'flex size-14 items-center justify-center rounded-full',
            'border border-primary/25 bg-primary-muted text-primary',
            'shadow-sm transition-theme',
          )}
        >
          <PlayIcon className="ml-0.5 size-5" />
        </div>

        <div className="max-w-md">
          <p className="text-base font-medium text-foreground sm:text-lg">
            {visualization.title}
          </p>
          <p className="mt-2 text-body-sm text-muted-foreground">
            Interactive visualization coming soon. This container is ready for
            step-by-step algorithm animations.
          </p>
        </div>

        <div className="mt-2 flex items-end gap-1.5" aria-hidden="true">
          {[40, 72, 56, 88, 48, 64].map((height, index) => (
            <span
              key={index}
              className="w-6 rounded-t-md bg-primary/25 dark:bg-primary/35 sm:w-7"
              style={{ height }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function VisualizationBody({ visualization }: LessonVisualizationProps) {
  if (visualization.type === 'linear-search') {
    return <LinearSearchVisualization />
  }

  if (visualization.type === 'binary-search') {
    return <BinarySearchVisualization />
  }

  if (visualization.type === 'jump-search') {
    return <JumpSearchVisualization />
  }

  if (visualization.type === 'interpolation-search') {
    return <InterpolationSearchVisualization />
  }

  if (visualization.type === 'exponential-search') {
    return <ExponentialSearchVisualization />
  }

  if (visualization.type === 'two-pointers') {
    return <TwoPointersVisualization />
  }

  if (visualization.type === 'sliding-window') {
    return <SlidingWindowVisualization />
  }

  if (visualization.type === 'prefix-sum') {
    return <PrefixSumVisualization />
  }

  if (visualization.type === 'frequency-counting') {
    return <FrequencyCountingVisualization />
  }

  if (visualization.type === 'kadanes-algorithm') {
    return <KadanesAlgorithmVisualization />
  }

  if (visualization.type === 'longest-substring-without-repeating') {
    return <LongestSubstringVisualization />
  }

  if (visualization.type === 'valid-anagram') {
    return <ValidAnagramVisualization />
  }

  if (visualization.type === 'group-anagrams') {
    return <GroupAnagramsVisualization />
  }

  if (visualization.type === 'string-compression') {
    return <StringCompressionVisualization />
  }

  if (visualization.type === 'rotate-array') {
    return <RotateArrayVisualization />
  }

  if (visualization.type === 'bubble-sort') {
    return <BubbleSortVisualization />
  }

  if (visualization.type === 'selection-sort') {
    return <SelectionSortVisualization />
  }

  if (visualization.type === 'insertion-sort') {
    return <InsertionSortVisualization />
  }

  if (visualization.type === 'merge-sort') {
    return <MergeSortVisualization />
  }

  if (visualization.type === 'quick-sort') {
    return <QuickSortVisualization />
  }

  if (visualization.type === 'heap-sort') {
    return <HeapSortVisualization />
  }

  if (visualization.type === 'singly-linked-list') {
    return <SinglyLinkedListVisualization />
  }

  if (visualization.type === 'doubly-linked-list') {
    return <DoublyLinkedListVisualization />
  }

  if (visualization.type === 'stack') {
    return <StackVisualization />
  }

  if (visualization.type === 'queue') {
    return <QueueVisualization />
  }

  if (visualization.type === 'circular-queue') {
    return <CircularQueueVisualization />
  }

  if (visualization.type === 'deque') {
    return <DequeVisualization />
  }

  if (visualization.type === 'hash-table') {
    return <HashTableVisualization />
  }

  if (visualization.type === 'binary-search-tree') {
    return <BinarySearchTreeVisualization />
  }

  if (visualization.type === 'avl-tree') {
    return <AVLTreeVisualization />
  }

  if (visualization.type === 'red-black-tree') {
    return <RedBlackTreeVisualization />
  }

  if (visualization.type === 'heap') {
    return <HeapVisualization />
  }

  if (visualization.type === 'priority-queue') {
    return <PriorityQueueVisualization />
  }

  if (visualization.type === 'graph') {
    return <GraphVisualization />
  }

  if (visualization.type === 'graph-traversal') {
    return <GraphTraversalVisualization />
  }

  if (visualization.type === 'dijkstra') {
    return <DijkstraVisualization />
  }

  if (visualization.type === 'bellman-ford') {
    return <BellmanFordVisualization />
  }

  if (visualization.type === 'floyd-warshall') {
    return <FloydWarshallVisualization />
  }

  if (visualization.type === 'topological-sort') {
    return <TopologicalSortVisualization />
  }

  if (visualization.type === 'cycle-detection') {
    return <CycleDetectionVisualization />
  }

  if (visualization.type === 'minimum-spanning-tree') {
    return <MinimumSpanningTreeVisualization />
  }

  if (visualization.type === 'union-find') {
    return <UnionFindVisualization />
  }

  if (visualization.type === 'trie') {
    return <TrieVisualization />
  }

  if (visualization.type === 'fenwick-tree') {
    return <FenwickTreeVisualization />
  }

  if (visualization.type === 'segment-tree') {
    return <SegmentTreeVisualization />
  }

  if (visualization.type === 'lazy-propagation') {
    return <LazyPropagationVisualization />
  }

  if (visualization.type === 'sparse-table') {
    return <SparseTableVisualization />
  }

  if (visualization.type === 'sqrt-decomposition') {
    return <SqrtDecompositionVisualization />
  }

  if (visualization.type === 'mos-algorithm') {
    return <MosAlgorithmVisualization />
  }

  if (visualization.type === 'coordinate-compression') {
    return <CoordinateCompressionVisualization />
  }

  if (visualization.type === 'inversion-count') {
    return <InversionCountVisualization />
  }

  if (visualization.type === 'count-smaller-elements') {
    return <CountSmallerElementsVisualization />
  }

  if (visualization.type === 'order-statistics') {
    return <OrderStatisticsVisualization />
  }

  if (visualization.type === 'quickselect-deep-dive') {
    return <QuickselectDeepDiveVisualization />
  }

  if (visualization.type === 'median-of-two-sorted-arrays') {
    return <MedianOfTwoSortedArraysVisualization />
  }

  if (visualization.type === 'binary-search-on-answer') {
    return <BinarySearchOnAnswerVisualization />
  }

  if (visualization.type === 'aggressive-cows') {
    return <AggressiveCowsVisualization />
  }

  if (visualization.type === 'book-allocation') {
    return <BookAllocationVisualization />
  }

  if (visualization.type === 'painters-partition') {
    return <PaintersPartitionVisualization />
  }

  return <PlaceholderVisualization visualization={visualization} />
}

export function LessonVisualizationPanel({
  visualization,
}: LessonVisualizationProps) {
  const isInteractive =
    visualization.type === 'linear-search' ||
    visualization.type === 'binary-search' ||
    visualization.type === 'jump-search' ||
    visualization.type === 'interpolation-search' ||
    visualization.type === 'exponential-search' ||
    visualization.type === 'two-pointers' ||
    visualization.type === 'sliding-window' ||
    visualization.type === 'prefix-sum' ||
    visualization.type === 'frequency-counting' ||
    visualization.type === 'kadanes-algorithm' ||
    visualization.type === 'longest-substring-without-repeating' ||
    visualization.type === 'valid-anagram' ||
    visualization.type === 'group-anagrams' ||
    visualization.type === 'string-compression' ||
    visualization.type === 'rotate-array' ||
    visualization.type === 'bubble-sort' ||
    visualization.type === 'selection-sort' ||
    visualization.type === 'insertion-sort' ||
    visualization.type === 'merge-sort' ||
    visualization.type === 'quick-sort' ||
    visualization.type === 'heap-sort' ||
    visualization.type === 'singly-linked-list' ||
    visualization.type === 'doubly-linked-list' ||
    visualization.type === 'stack' ||
    visualization.type === 'queue' ||
    visualization.type === 'circular-queue' ||
    visualization.type === 'deque' ||
    visualization.type === 'hash-table' ||
    visualization.type === 'binary-search-tree' ||
    visualization.type === 'avl-tree' ||
    visualization.type === 'red-black-tree' ||
    visualization.type === 'heap' ||
    visualization.type === 'priority-queue' ||
    visualization.type === 'graph' ||
    visualization.type === 'graph-traversal' ||
    visualization.type === 'dijkstra' ||
    visualization.type === 'bellman-ford' ||
    visualization.type === 'floyd-warshall' ||
    visualization.type === 'topological-sort' ||
    visualization.type === 'cycle-detection' ||
    visualization.type === 'minimum-spanning-tree' ||
    visualization.type === 'union-find' ||
    visualization.type === 'trie' ||
    visualization.type === 'fenwick-tree' ||
    visualization.type === 'segment-tree' ||
    visualization.type === 'lazy-propagation' ||
    visualization.type === 'sparse-table' ||
    visualization.type === 'sqrt-decomposition' ||
    visualization.type === 'mos-algorithm' ||
    visualization.type === 'coordinate-compression' ||
    visualization.type === 'inversion-count' ||
    visualization.type === 'count-smaller-elements' ||
    visualization.type === 'order-statistics' ||
    visualization.type === 'quickselect-deep-dive' ||
    visualization.type === 'median-of-two-sorted-arrays' ||
    visualization.type === 'binary-search-on-answer' ||
    visualization.type === 'aggressive-cows' ||
    visualization.type === 'book-allocation' ||
    visualization.type === 'painters-partition'

  return (
    <LessonSection id="visualization">
      <LessonSectionHeading
        id="visualization"
        eyebrow="VISUAL"
        title="Visual Explanation"
        description={visualization.description}
      />

      {isInteractive ? (
        <div
          className={cn(
            'rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5',
            'transition-theme',
          )}
        >
          <VisualizationBody visualization={visualization} />
        </div>
      ) : (
        <PlaceholderVisualization visualization={visualization} />
      )}
    </LessonSection>
  )
}
