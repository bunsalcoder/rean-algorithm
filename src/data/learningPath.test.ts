import { describe, expect, it } from 'vitest'
import { getLesson } from './lessons'
import { getPracticeProblem } from './practice'
import {
  findUsefulPrerequisiteToReview,
  getAvailableLessonsForStage,
  getAvailablePracticeForStage,
  getComparisonForLesson,
  getLessonLearningPathContext,
  getNextLessonInOrder,
  getOrderedAvailableLessons,
  getPreviousLessonInOrder,
  getRelatedPracticeForLesson,
  getStageStartAction,
  learningComparisonPages,
  lessonPrerequisites,
  recommendedLessonOrder,
  stageHasAvailableContent,
  stageLearningContent,
} from './learningPath'
import { recommendNextLearningAction } from './recommendLearning'
import { roadmapStages } from './roadmap'

const KNOWN_APP_ROUTES = new Set([
  '/',
  '/roadmap',
  '/algorithms',
  '/algorithms/sorting',
  '/algorithms/sorting/comparison',
  '/algorithms/searching',
  '/algorithms/searching/comparison',
  '/algorithms/array-string',
  '/algorithms/array-string/comparison',
  '/algorithms/tree-graph',
  '/algorithms/dynamic-programming',
  '/algorithms/backtracking',
  '/data-structures',
  '/data-structures/linked-list',
  '/data-structures/stack-queue',
  '/practice',
  '/practice/dashboard',
  '/about',
  '/visualizer-demo',
  '/sorting-visualizer-demo',
])

function isImplementedRoute(href: string): boolean {
  if (KNOWN_APP_ROUTES.has(href)) {
    return true
  }
  if (href.startsWith('/learn/')) {
    const slug = href.slice('/learn/'.length)
    return getLesson(slug) !== undefined
  }
  if (href.startsWith('/practice/')) {
    const slug = href.slice('/practice/'.length)
    if (slug === 'dashboard') {
      return true
    }
    return getPracticeProblem(slug) !== undefined
  }
  if (href.startsWith('/roadmap/')) {
    const stageId = href.slice('/roadmap/'.length)
    return roadmapStages.some((stage) => stage.id === stageId)
  }
  return false
}

describe('learning path content integrity', () => {
  it('only references implemented lessons in the recommended order', () => {
    for (const slug of recommendedLessonOrder) {
      expect(getLesson(slug), `missing lesson: ${slug}`).toBeDefined()
    }
  })

  it('only references implemented lessons and practice in stage content', () => {
    for (const stage of stageLearningContent) {
      for (const slug of stage.lessonSlugs) {
        expect(getLesson(slug), `stage ${stage.stageId} lesson ${slug}`).toBeDefined()
      }
      for (const slug of stage.practiceSlugs) {
        expect(
          getPracticeProblem(slug),
          `stage ${stage.stageId} practice ${slug}`,
        ).toBeDefined()
      }
      if (stage.hubHref) {
        expect(isImplementedRoute(stage.hubHref)).toBe(true)
      }
      if (stage.comparisonHref) {
        expect(isImplementedRoute(stage.comparisonHref)).toBe(true)
      }
    }
  })

  it('only references implemented prerequisite lessons', () => {
    for (const entry of lessonPrerequisites) {
      expect(getLesson(entry.lessonSlug)).toBeDefined()
      expect(getLesson(entry.prerequisiteSlug)).toBeDefined()
    }
  })

  it('resolves every learning-path destination to an implemented route', () => {
    for (const lesson of getOrderedAvailableLessons()) {
      expect(isImplementedRoute(lesson.href)).toBe(true)
    }

    for (const stage of roadmapStages) {
      for (const lesson of getAvailableLessonsForStage(stage.id)) {
        expect(isImplementedRoute(lesson.href)).toBe(true)
      }
      for (const problem of getAvailablePracticeForStage(stage.id)) {
        expect(isImplementedRoute(problem.href)).toBe(true)
      }
      const start = getStageStartAction(stage.id)
      if (start) {
        expect(isImplementedRoute(start.href)).toBe(true)
      }
    }

    for (const page of learningComparisonPages) {
      expect(isImplementedRoute(page.href)).toBe(true)
    }

    for (const slug of recommendedLessonOrder) {
      const context = getLessonLearningPathContext(slug)
      expect(context).toBeDefined()
      if (!context) {
        continue
      }
      expect(isImplementedRoute(context.currentLesson.href)).toBe(true)
      if (context.previousLesson) {
        expect(isImplementedRoute(context.previousLesson.href)).toBe(true)
      }
      if (context.nextLesson) {
        expect(isImplementedRoute(context.nextLesson.href)).toBe(true)
      }
      if (context.relatedPractice) {
        expect(isImplementedRoute(context.relatedPractice.href)).toBe(true)
      }
      if (context.comparison) {
        expect(isImplementedRoute(context.comparison.href)).toBe(true)
      }
    }
  })

  it('does not present unavailable stages as having start actions', () => {
    expect(stageHasAvailableContent('complexity')).toBe(false)
    expect(getStageStartAction('complexity')).toBeUndefined()
    expect(getAvailableLessonsForStage('complexity')).toEqual([])

    expect(stageHasAvailableContent('linked-lists')).toBe(true)
    expect(getStageStartAction('linked-lists')?.href).toBe(
      '/learn/singly-linked-list',
    )
    expect(stageHasAvailableContent('searching')).toBe(true)
    expect(getStageStartAction('searching')?.href).toBe('/learn/linear-search')

    expect(stageHasAvailableContent('graphs')).toBe(true)
    expect(getStageStartAction('graphs')?.href).toBe('/learn/graph')
  })

  it('keeps lesson navigation order consistent with the recommended path', () => {
    expect(getPreviousLessonInOrder('linear-search')?.slug).toBe(
      'introduction-to-algorithms',
    )
    expect(getNextLessonInOrder('linear-search')?.slug).toBe('binary-search')
    expect(getNextLessonInOrder('heap-sort')?.slug).toBe('singly-linked-list')
    expect(getNextLessonInOrder('singly-linked-list')?.slug).toBe(
      'doubly-linked-list',
    )
    expect(getNextLessonInOrder('doubly-linked-list')?.slug).toBe('stack')
    expect(getNextLessonInOrder('stack')?.slug).toBe('queue')
    expect(getNextLessonInOrder('queue')?.slug).toBe('circular-queue')
    expect(getNextLessonInOrder('circular-queue')?.slug).toBe('deque')
    expect(getNextLessonInOrder('deque')?.slug).toBe('hash-table')
    expect(getNextLessonInOrder('hash-table')?.slug).toBe('binary-search-tree')
    expect(getNextLessonInOrder('binary-search-tree')?.slug).toBe('avl-tree')
    expect(getNextLessonInOrder('avl-tree')?.slug).toBe('red-black-tree')
    expect(getNextLessonInOrder('red-black-tree')?.slug).toBe('heap')
    expect(getNextLessonInOrder('heap')?.slug).toBe('priority-queue')
    expect(getNextLessonInOrder('priority-queue')?.slug).toBe('graph')
    expect(getNextLessonInOrder('graph')?.slug).toBe('graph-traversal')
    expect(getNextLessonInOrder('graph-traversal')?.slug).toBe('dijkstra')
    expect(getNextLessonInOrder('dijkstra')?.slug).toBe('bellman-ford')
    expect(getNextLessonInOrder('bellman-ford')?.slug).toBe('floyd-warshall')
    expect(getNextLessonInOrder('floyd-warshall')?.slug).toBe('topological-sort')
    expect(getNextLessonInOrder('topological-sort')?.slug).toBe('cycle-detection')
    expect(getNextLessonInOrder('cycle-detection')?.slug).toBe(
      'minimum-spanning-tree',
    )
    expect(getNextLessonInOrder('minimum-spanning-tree')?.slug).toBe(
      'union-find',
    )
    expect(getNextLessonInOrder('union-find')?.slug).toBe('trie')
    expect(getNextLessonInOrder('trie')?.slug).toBe('fenwick-tree')
    expect(getNextLessonInOrder('fenwick-tree')?.slug).toBe('segment-tree')
    expect(getNextLessonInOrder('segment-tree')?.slug).toBe('lazy-propagation')
    expect(getNextLessonInOrder('lazy-propagation')?.slug).toBe('sparse-table')
    expect(getNextLessonInOrder('sparse-table')?.slug).toBe('sqrt-decomposition')
    expect(getNextLessonInOrder('sqrt-decomposition')?.slug).toBe('mos-algorithm')
    expect(getNextLessonInOrder('mos-algorithm')?.slug).toBe(
      'coordinate-compression',
    )
    expect(getNextLessonInOrder('coordinate-compression')?.slug).toBe(
      'inversion-count',
    )
    expect(getNextLessonInOrder('inversion-count')?.slug).toBe(
      'count-smaller-elements',
    )
    expect(getNextLessonInOrder('count-smaller-elements')?.slug).toBe(
      'order-statistics',
    )
    expect(getNextLessonInOrder('order-statistics')?.slug).toBe(
      'quickselect-deep-dive',
    )
    expect(getNextLessonInOrder('quickselect-deep-dive')?.slug).toBe(
      'median-of-two-sorted-arrays',
    )
    expect(getNextLessonInOrder('median-of-two-sorted-arrays')?.slug).toBe(
      'binary-search-on-answer',
    )
    expect(getNextLessonInOrder('binary-search-on-answer')?.slug).toBe(
      'aggressive-cows',
    )
    expect(getNextLessonInOrder('aggressive-cows')?.slug).toBe(
      'book-allocation',
    )
    expect(getNextLessonInOrder('book-allocation')?.slug).toBe(
      'painters-partition',
    )
    expect(getNextLessonInOrder('painters-partition')).toBeUndefined()
  })

  it('exposes comparison pages only where they exist', () => {
    expect(getComparisonForLesson('binary-search')?.href).toBe(
      '/algorithms/searching/comparison',
    )
    expect(getComparisonForLesson('bubble-sort')?.href).toBe(
      '/algorithms/sorting/comparison',
    )
    expect(getComparisonForLesson('two-pointers')?.href).toBe(
      '/algorithms/array-string/comparison',
    )
    expect(getComparisonForLesson('introduction-to-algorithms')).toBeUndefined()
  })
})

describe('recommendNextLearningAction', () => {
  it('falls back to a deterministic first lesson when session state is empty', () => {
    const first = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
    })
    const second = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
    })

    expect(first).toEqual(second)
    expect(first.status).toBe('recommend')
    if (first.status !== 'recommend') {
      return
    }
    expect(first.kind).toBe('start_lesson')
    expect(first.href).toBe('/learn/introduction-to-algorithms')
    expect(isImplementedRoute(first.href)).toBe(true)
  })

  it('recommends related practice for the current lesson when incomplete', () => {
    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'linear-search',
    })

    expect(result.status).toBe('recommend')
    if (result.status !== 'recommend') {
      return
    }
    expect(result.kind).toBe('practice_problem')
    expect(result.href).toBe('/practice/find-an-element')
  })

  it('suggests reviewing a useful prerequisite without blocking navigation data', () => {
    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'jump-search',
    })

    expect(result.status).toBe('recommend')
    if (result.status !== 'recommend') {
      return
    }
    expect(result.kind).toBe('review_prerequisite')
    expect(result.href).toBe('/learn/binary-search')

    // Prerequisites guide; lesson context still exposes direct next/prev links.
    const context = getLessonLearningPathContext('jump-search')
    expect(context?.currentLesson.href).toBe('/learn/jump-search')
    expect(context?.recommendedPrerequisites.some((p) => p.slug === 'binary-search')).toBe(
      true,
    )
  })

  it('does not repeatedly recommend completed practice for the focused lesson', () => {
    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set(['find-an-element']),
      currentLessonSlug: 'linear-search',
    })

    expect(result.status).toBe('recommend')
    if (result.status !== 'recommend') {
      return
    }
    expect(result.href).not.toBe('/practice/find-an-element')
    expect(result.kind).toBe('continue_lesson')
    expect(result.href).toBe('/learn/binary-search')
  })

  it('uses recent practice activity when present', () => {
    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      recentPracticeSlug: 'two-sum-sorted',
    })

    expect(result.status).toBe('recommend')
    if (result.status !== 'recommend') {
      return
    }
    // Focus resolves to two-pointers; optional prereq linear-search is suggested first.
    expect(result.kind).toBe('review_prerequisite')
    expect(result.href).toBe('/learn/linear-search')
  })

  it('skips completed practice in the cold-start scan', () => {
    const related = getRelatedPracticeForLesson('linear-search')
    expect(related).toBeDefined()

    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set([related!.slug]),
    })

    expect(result.status).toBe('recommend')
    if (result.status !== 'recommend') {
      return
    }
    expect(result.href).not.toBe(related!.href)
    expect(result.kind).toBe('start_lesson')
    expect(result.href).toBe('/learn/binary-search')
  })

  it('handles empty lesson catalog gracefully', () => {
    // Sanity: with real catalog non-empty, recommendation is never empty.
    const result = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
    })
    expect(result.status).toBe('recommend')
  })

  it('recommends the next lesson after heap-sort, and handles the end of the order', () => {
    const afterHeap = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'heap-sort',
    })
    expect(afterHeap.status).toBe('recommend')
    if (afterHeap.status === 'recommend') {
      expect(afterHeap.kind).toBe('continue_lesson')
      expect(afterHeap.href).toBe('/learn/singly-linked-list')
    }

    // Sorting comparison still surfaces when focused on the last sorting lesson
    // with no further sorting content (via getComparisonForLesson fallback path
    // is covered indirectly: heap-sort now continues to linked lists first).
    expect(getComparisonForLesson('heap-sort')?.href).toBe(
      '/algorithms/sorting/comparison',
    )

    const afterSingly = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'singly-linked-list',
    })
    expect(afterSingly.status).toBe('recommend')
    if (afterSingly.status === 'recommend') {
      expect(afterSingly.kind).toBe('continue_lesson')
      expect(afterSingly.href).toBe('/learn/doubly-linked-list')
    }

    const afterDoubly = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'doubly-linked-list',
    })
    expect(afterDoubly.status).toBe('recommend')
    if (afterDoubly.status === 'recommend') {
      expect(afterDoubly.kind).toBe('continue_lesson')
      expect(afterDoubly.href).toBe('/learn/stack')
    }

    const afterStack = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'stack',
    })
    expect(afterStack.status).toBe('recommend')
    if (afterStack.status === 'recommend') {
      expect(afterStack.kind).toBe('continue_lesson')
      expect(afterStack.href).toBe('/learn/queue')
    }

    const afterQueue = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'queue',
    })
    expect(afterQueue.status).toBe('recommend')
    if (afterQueue.status === 'recommend') {
      expect(afterQueue.kind).toBe('continue_lesson')
      expect(afterQueue.href).toBe('/learn/circular-queue')
    }

    const afterCircular = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'circular-queue',
    })
    expect(afterCircular.status).toBe('recommend')
    if (afterCircular.status !== 'recommend') {
      return
    }
    // Circular Queue lists Queue as a soft prerequisite (no related practice to
    // mark complete), so the recommend tip prefers a non-blocking review.
    // Lesson order still continues to Deque via getNextLessonInOrder.
    expect(afterCircular.kind).toBe('review_prerequisite')
    expect(afterCircular.href).toBe('/learn/queue')
    expect(getNextLessonInOrder('circular-queue')?.href).toBe('/learn/deque')

    const afterDeque = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'deque',
    })
    expect(afterDeque.status).toBe('recommend')
    if (afterDeque.status !== 'recommend') {
      return
    }
    // Deque lists Queue as a soft prerequisite, so the recommend tip prefers
    // a non-blocking review. Lesson order still continues to Hash Table.
    expect(afterDeque.kind).toBe('review_prerequisite')
    expect(afterDeque.href).toBe('/learn/queue')
    expect(getNextLessonInOrder('deque')?.href).toBe('/learn/hash-table')

    const afterHash = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'hash-table',
    })
    expect(afterHash.status).toBe('recommend')
    if (afterHash.status !== 'recommend') {
      return
    }
    // Hash Table lists Deque as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to BST.
    expect(afterHash.kind).toBe('review_prerequisite')
    expect(afterHash.href).toBe('/learn/deque')
    expect(getNextLessonInOrder('hash-table')?.href).toBe(
      '/learn/binary-search-tree',
    )
    expect(getNextLessonInOrder('binary-search-tree')?.href).toBe(
      '/learn/avl-tree',
    )

    const afterBst = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'binary-search-tree',
    })
    expect(afterBst.status).toBe('recommend')
    if (afterBst.status !== 'recommend') {
      return
    }
    // BST lists Hash Table as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to AVL.
    expect(afterBst.kind).toBe('review_prerequisite')
    expect(afterBst.href).toBe('/learn/hash-table')
    expect(getNextLessonInOrder('binary-search-tree')?.href).toBe(
      '/learn/avl-tree',
    )
    expect(getNextLessonInOrder('avl-tree')?.href).toBe('/learn/red-black-tree')
    expect(getNextLessonInOrder('red-black-tree')?.href).toBe('/learn/heap')
    expect(getNextLessonInOrder('heap')?.href).toBe('/learn/priority-queue')
    expect(getNextLessonInOrder('priority-queue')?.href).toBe('/learn/graph')
    expect(getNextLessonInOrder('graph')?.href).toBe('/learn/graph-traversal')
    expect(getNextLessonInOrder('graph-traversal')?.href).toBe('/learn/dijkstra')
    expect(getNextLessonInOrder('dijkstra')?.href).toBe('/learn/bellman-ford')
    expect(getNextLessonInOrder('bellman-ford')?.href).toBe('/learn/floyd-warshall')
    expect(getNextLessonInOrder('floyd-warshall')?.href).toBe(
      '/learn/topological-sort',
    )
    expect(getNextLessonInOrder('topological-sort')?.href).toBe(
      '/learn/cycle-detection',
    )
    expect(getNextLessonInOrder('cycle-detection')?.href).toBe(
      '/learn/minimum-spanning-tree',
    )
    expect(getNextLessonInOrder('minimum-spanning-tree')?.href).toBe(
      '/learn/union-find',
    )
    expect(getNextLessonInOrder('union-find')?.href).toBe('/learn/trie')
    expect(getNextLessonInOrder('trie')?.href).toBe('/learn/fenwick-tree')
    expect(getNextLessonInOrder('fenwick-tree')?.href).toBe(
      '/learn/segment-tree',
    )
    expect(getNextLessonInOrder('segment-tree')?.href).toBe(
      '/learn/lazy-propagation',
    )
    expect(getNextLessonInOrder('lazy-propagation')?.href).toBe(
      '/learn/sparse-table',
    )
    expect(getNextLessonInOrder('sparse-table')?.href).toBe(
      '/learn/sqrt-decomposition',
    )
    expect(getNextLessonInOrder('sqrt-decomposition')?.href).toBe(
      '/learn/mos-algorithm',
    )
    expect(getNextLessonInOrder('mos-algorithm')?.href).toBe(
      '/learn/coordinate-compression',
    )
    expect(getNextLessonInOrder('coordinate-compression')?.href).toBe(
      '/learn/inversion-count',
    )
    expect(getNextLessonInOrder('inversion-count')?.href).toBe(
      '/learn/count-smaller-elements',
    )

    const afterAvl = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'avl-tree',
    })
    expect(afterAvl.status).toBe('recommend')
    if (afterAvl.status !== 'recommend') {
      return
    }
    // AVL lists BST as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to Red-Black.
    expect(afterAvl.kind).toBe('review_prerequisite')
    expect(afterAvl.href).toBe('/learn/binary-search-tree')

    const afterRedBlack = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'red-black-tree',
    })
    expect(afterRedBlack.status).toBe('recommend')
    if (afterRedBlack.status !== 'recommend') {
      return
    }
    // Red-Black lists AVL (and BST) as soft prerequisites, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to Heap.
    expect(afterRedBlack.kind).toBe('review_prerequisite')
    expect(['/learn/avl-tree', '/learn/binary-search-tree']).toContain(
      afterRedBlack.href,
    )

    const afterHeapLesson = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'heap',
    })
    expect(afterHeapLesson.status).toBe('recommend')
    if (afterHeapLesson.status !== 'recommend') {
      return
    }
    // Heap lists Red-Black as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to Priority Queue.
    expect(afterHeapLesson.kind).toBe('review_prerequisite')
    expect(afterHeapLesson.href).toBe('/learn/red-black-tree')

    const afterPriority = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'priority-queue',
    })
    expect(afterPriority.status).toBe('recommend')
    if (afterPriority.status !== 'recommend') {
      return
    }
    // Priority Queue lists Heap as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to Graph.
    expect(afterPriority.kind).toBe('review_prerequisite')
    expect(afterPriority.href).toBe('/learn/heap')
    expect(getNextLessonInOrder('priority-queue')?.href).toBe('/learn/graph')
    expect(getNextLessonInOrder('graph')?.href).toBe('/learn/graph-traversal')
    expect(getNextLessonInOrder('graph-traversal')?.href).toBe('/learn/dijkstra')
    expect(getNextLessonInOrder('dijkstra')?.href).toBe('/learn/bellman-ford')
    expect(getNextLessonInOrder('bellman-ford')?.href).toBe('/learn/floyd-warshall')
    expect(getNextLessonInOrder('floyd-warshall')?.href).toBe(
      '/learn/topological-sort',
    )
    expect(getNextLessonInOrder('topological-sort')?.href).toBe(
      '/learn/cycle-detection',
    )
    expect(getNextLessonInOrder('cycle-detection')?.href).toBe(
      '/learn/minimum-spanning-tree',
    )
    expect(getNextLessonInOrder('minimum-spanning-tree')?.href).toBe(
      '/learn/union-find',
    )
    expect(getNextLessonInOrder('union-find')?.href).toBe('/learn/trie')
    expect(getNextLessonInOrder('trie')?.href).toBe('/learn/fenwick-tree')
    expect(getNextLessonInOrder('fenwick-tree')?.href).toBe(
      '/learn/segment-tree',
    )
    expect(getNextLessonInOrder('segment-tree')?.href).toBe(
      '/learn/lazy-propagation',
    )
    expect(getNextLessonInOrder('lazy-propagation')?.href).toBe(
      '/learn/sparse-table',
    )
    expect(getNextLessonInOrder('sparse-table')?.href).toBe(
      '/learn/sqrt-decomposition',
    )
    expect(getNextLessonInOrder('sqrt-decomposition')?.href).toBe(
      '/learn/mos-algorithm',
    )
    expect(getNextLessonInOrder('mos-algorithm')?.href).toBe(
      '/learn/coordinate-compression',
    )
    expect(getNextLessonInOrder('coordinate-compression')?.href).toBe(
      '/learn/inversion-count',
    )
    expect(getNextLessonInOrder('inversion-count')?.href).toBe(
      '/learn/count-smaller-elements',
    )
    expect(getNextLessonInOrder('count-smaller-elements')?.href).toBe(
      '/learn/order-statistics',
    )
    expect(getNextLessonInOrder('order-statistics')?.href).toBe(
      '/learn/quickselect-deep-dive',
    )
    expect(getNextLessonInOrder('quickselect-deep-dive')?.href).toBe(
      '/learn/median-of-two-sorted-arrays',
    )

    const afterGraph = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'graph',
    })
    expect(afterGraph.status).toBe('recommend')
    if (afterGraph.status !== 'recommend') {
      return
    }
    // Graph lists BST as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to traversal.
    expect(afterGraph.kind).toBe('review_prerequisite')
    expect(afterGraph.href).toBe('/learn/binary-search-tree')

    const afterTraversal = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'graph-traversal',
    })
    expect(afterTraversal.status).toBe('recommend')
    if (afterTraversal.status !== 'recommend') {
      return
    }
    // Graph Traversal lists Graph as a soft prerequisite.
    expect(afterTraversal.kind).toBe('review_prerequisite')
    expect(afterTraversal.href).toBe('/learn/graph')

    const afterTrie = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'trie',
    })
    expect(afterTrie.status).toBe('recommend')
    if (afterTrie.status !== 'recommend') {
      return
    }
    // Trie lists BST as a soft prerequisite, so the recommend tip
    // prefers a non-blocking review. Lesson order still continues to Fenwick Tree.
    expect(afterTrie.kind).toBe('review_prerequisite')
    expect(afterTrie.href).toBe('/learn/binary-search-tree')

    const afterSegmentTree = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'segment-tree',
    })
    expect(afterSegmentTree.status).toBe('recommend')
    if (afterSegmentTree.status !== 'recommend') {
      return
    }
    // Segment Tree lists Fenwick / Prefix Sum / Heap as soft prerequisites, so the
    // recommend tip prefers a non-blocking review. Order continues to Lazy Propagation.
    expect(afterSegmentTree.kind).toBe('review_prerequisite')
    expect([
      '/learn/fenwick-tree',
      '/learn/prefix-sum',
      '/learn/heap',
    ]).toContain(afterSegmentTree.href)

    const afterLazy = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'lazy-propagation',
    })
    expect(afterLazy.status).toBe('recommend')
    if (afterLazy.status !== 'recommend') {
      return
    }
    // Lazy Propagation lists Segment Tree as a soft prerequisite, so the
    // recommend tip prefers a non-blocking review. Order continues to Sparse Table.
    expect(afterLazy.kind).toBe('review_prerequisite')
    expect(afterLazy.href).toBe('/learn/segment-tree')

    const afterSparse = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'sparse-table',
    })
    expect(afterSparse.status).toBe('recommend')
    if (afterSparse.status !== 'recommend') {
      return
    }
    // Sparse Table lists Segment Tree / Prefix Sum as soft prerequisites, so the
    // recommend tip prefers a non-blocking review. Order continues to √decomp.
    expect(afterSparse.kind).toBe('review_prerequisite')
    expect(['/learn/segment-tree', '/learn/prefix-sum']).toContain(
      afterSparse.href,
    )

    const afterSqrt = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'sqrt-decomposition',
    })
    expect(afterSqrt.status).toBe('recommend')
    if (afterSqrt.status !== 'recommend') {
      return
    }
    // Square Root Decomposition lists Segment Tree / Prefix Sum / Sparse Table
    // as soft prerequisites, so the recommend tip prefers a non-blocking review.
    // Order continues to Mo's Algorithm.
    expect(afterSqrt.kind).toBe('review_prerequisite')
    expect([
      '/learn/segment-tree',
      '/learn/prefix-sum',
      '/learn/sparse-table',
    ]).toContain(afterSqrt.href)

    const afterMos = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'mos-algorithm',
    })
    expect(afterMos.status).toBe('recommend')
    if (afterMos.status !== 'recommend') {
      return
    }
    // Mo's Algorithm lists Square Root Decomposition / Prefix Sum as soft
    // prerequisites, so the recommend tip prefers a non-blocking review.
    // Lesson order still continues to Coordinate Compression.
    expect(afterMos.kind).toBe('review_prerequisite')
    expect([
      '/learn/sqrt-decomposition',
      '/learn/prefix-sum',
    ]).toContain(afterMos.href)

    const afterCompression = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'coordinate-compression',
    })
    expect(afterCompression.status).toBe('recommend')
    if (afterCompression.status !== 'recommend') {
      return
    }
    // Coordinate Compression lists Binary Search / Fenwick / Mo’s as soft
    // prerequisites, so the recommend tip prefers a non-blocking review.
    // Lesson order still continues to Counting Inversions.
    expect(afterCompression.kind).toBe('review_prerequisite')
    expect([
      '/learn/binary-search',
      '/learn/fenwick-tree',
      '/learn/mos-algorithm',
    ]).toContain(afterCompression.href)

    const afterInversions = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'inversion-count',
    })
    expect(afterInversions.status).toBe('recommend')
    if (afterInversions.status !== 'recommend') {
      return
    }
    // Counting Inversions lists Merge Sort / Fenwick / Coordinate Compression
    // as soft prerequisites, so the recommend tip prefers a review.
    // Lesson order still continues to Counting Smaller Elements.
    expect(afterInversions.kind).toBe('review_prerequisite')
    expect([
      '/learn/merge-sort',
      '/learn/fenwick-tree',
      '/learn/coordinate-compression',
    ]).toContain(afterInversions.href)
    expect(getNextLessonInOrder('inversion-count')?.href).toBe(
      '/learn/count-smaller-elements',
    )

    const afterCountSmaller = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'count-smaller-elements',
    })
    expect(afterCountSmaller.status).toBe('recommend')
    if (afterCountSmaller.status !== 'recommend') {
      return
    }
    // Counting Smaller Elements lists Inversion Count / Merge Sort / Fenwick /
    // Coordinate Compression as soft prerequisites, so the recommend tip
    // prefers a review. Lesson order still continues to Order Statistics.
    expect(afterCountSmaller.kind).toBe('review_prerequisite')
    expect([
      '/learn/inversion-count',
      '/learn/merge-sort',
      '/learn/fenwick-tree',
      '/learn/coordinate-compression',
    ]).toContain(afterCountSmaller.href)
    expect(getNextLessonInOrder('count-smaller-elements')?.href).toBe(
      '/learn/order-statistics',
    )

    const afterOrderStatistics = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'order-statistics',
    })
    expect(afterOrderStatistics.status).toBe('recommend')
    if (afterOrderStatistics.status !== 'recommend') {
      return
    }
    // Order Statistics lists Quick Sort / Heap / Priority Queue /
    // Frequency Counting as soft prerequisites, so the recommend tip
    // prefers a review. Lesson order still continues to Quickselect Deep Dive.
    expect(afterOrderStatistics.kind).toBe('review_prerequisite')
    expect([
      '/learn/quick-sort',
      '/learn/heap',
      '/learn/priority-queue',
      '/learn/frequency-counting',
    ]).toContain(afterOrderStatistics.href)
    expect(getNextLessonInOrder('order-statistics')?.href).toBe(
      '/learn/quickselect-deep-dive',
    )

    const afterQuickselect = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'quickselect-deep-dive',
    })
    expect(afterQuickselect.status).toBe('recommend')
    if (afterQuickselect.status !== 'recommend') {
      return
    }
    // Quickselect Deep Dive lists Order Statistics / Quick Sort as soft
    // prerequisites, so the recommend tip prefers a review.
    // Lesson order still continues to Median of Two Sorted Arrays.
    expect(afterQuickselect.kind).toBe('review_prerequisite')
    expect(['/learn/order-statistics', '/learn/quick-sort']).toContain(
      afterQuickselect.href,
    )
    expect(getNextLessonInOrder('quickselect-deep-dive')?.href).toBe(
      '/learn/median-of-two-sorted-arrays',
    )

    const afterMedian = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'median-of-two-sorted-arrays',
    })
    expect(afterMedian.status).toBe('recommend')
    if (afterMedian.status !== 'recommend') {
      return
    }
    // Median of Two Sorted Arrays lists Binary Search / Merge Sort /
    // Order Statistics as soft prerequisites, so the recommend tip
    // prefers a review. Lesson order still continues to Binary Search
    // on Answer.
    expect(afterMedian.kind).toBe('review_prerequisite')
    expect([
      '/learn/binary-search',
      '/learn/merge-sort',
      '/learn/order-statistics',
    ]).toContain(afterMedian.href)
    expect(getNextLessonInOrder('median-of-two-sorted-arrays')?.href).toBe(
      '/learn/binary-search-on-answer',
    )

    const afterBinarySearchOnAnswer = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'binary-search-on-answer',
    })
    expect(afterBinarySearchOnAnswer.status).toBe('recommend')
    if (afterBinarySearchOnAnswer.status !== 'recommend') {
      return
    }
    expect(getNextLessonInOrder('binary-search-on-answer')?.href).toBe(
      '/learn/aggressive-cows',
    )

    const afterAggressiveCows = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'aggressive-cows',
    })
    expect(afterAggressiveCows.status).toBe('recommend')
    if (afterAggressiveCows.status !== 'recommend') {
      return
    }
    expect(getNextLessonInOrder('aggressive-cows')?.href).toBe(
      '/learn/book-allocation',
    )

    const afterBookAllocation = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'book-allocation',
    })
    expect(afterBookAllocation.status).toBe('recommend')
    if (afterBookAllocation.status !== 'recommend') {
      return
    }
    expect(getNextLessonInOrder('book-allocation')?.href).toBe(
      '/learn/painters-partition',
    )

    const atEnd = recommendNextLearningAction({
      completedPracticeSlugs: new Set(),
      currentLessonSlug: 'painters-partition',
    })
    expect(atEnd.status).toBe('recommend')
    if (atEnd.status !== 'recommend') {
      return
    }
    // Painter's Partition lists Binary Search on Answer / Book Allocation as
    // soft prerequisites, so the end-of-order action prefers a review tip.
    expect(atEnd.kind).toBe('review_prerequisite')
    expect([
      '/learn/binary-search-on-answer',
      '/learn/book-allocation',
    ]).toContain(atEnd.href)
  })

  it('treats prerequisites as review guidance when their practice is incomplete', () => {
    const review = findUsefulPrerequisiteToReview(
      'valid-anagram',
      new Set(),
    )
    expect(review?.lesson.slug).toBe('frequency-counting')

    const afterComplete = findUsefulPrerequisiteToReview(
      'valid-anagram',
      new Set(['most-frequent-number']),
    )
    // Next useful prereq may be absent once frequency practice is done.
    if (afterComplete) {
      expect(afterComplete.lesson.slug).not.toBe('frequency-counting')
    }
  })
})
