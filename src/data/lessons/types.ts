export type LessonDifficulty = 'Beginner' | 'Intermediate' | 'Advanced'

export type LessonStep = {
  title: string
  description: string
}

export type LessonLink = {
  title: string
  href: string
}

export type LessonVisualizationType =
  | 'placeholder'
  | 'linear-search'
  | 'binary-search'
  | 'jump-search'
  | 'interpolation-search'
  | 'exponential-search'
  | 'two-pointers'
  | 'sliding-window'
  | 'prefix-sum'
  | 'frequency-counting'
  | 'kadanes-algorithm'
  | 'longest-substring-without-repeating'
  | 'valid-anagram'
  | 'group-anagrams'
  | 'string-compression'
  | 'rotate-array'
  | 'bubble-sort'
  | 'selection-sort'
  | 'insertion-sort'
  | 'merge-sort'
  | 'quick-sort'
  | 'heap-sort'
  | 'singly-linked-list'
  | 'doubly-linked-list'
  | 'stack'
  | 'queue'
  | 'circular-queue'
  | 'deque'
  | 'hash-table'
  | 'binary-search-tree'
  | 'avl-tree'
  | 'red-black-tree'
  | 'heap'
  | 'priority-queue'
  | 'graph'
  | 'graph-traversal'
  | 'dijkstra'
  | 'bellman-ford'
  | 'floyd-warshall'
  | 'topological-sort'
  | 'cycle-detection'
  | 'minimum-spanning-tree'
  | 'union-find'
  | 'trie'
  | 'fenwick-tree'
  | 'segment-tree'
  | 'lazy-propagation'
  | 'sparse-table'
  | 'sqrt-decomposition'
  | 'mos-algorithm'
  | 'coordinate-compression'
  | 'inversion-count'
  | 'count-smaller-elements'
  | 'order-statistics'
  | 'quickselect-deep-dive'
  | 'median-of-two-sorted-arrays'
  | 'binary-search-on-answer'
  | 'aggressive-cows'
  | 'book-allocation'
  | 'painters-partition'

export type LessonVisualization = {
  title: string
  description: string
  type?: LessonVisualizationType
}

export type LessonComplexity = {
  time: {
    best: string
    average: string
    worst: string
  }
  space: string
  notes?: {
    time?: string[]
    space?: string[]
  }
}

export type LessonCode = {
  python: string
  javascript: string
  typescript: string
}

export type LessonSortedRequirement = {
  /** Optional section title. Defaults to “Must Be Sorted”. */
  title?: string
  /** Optional heading description under the title. */
  description?: string
  paragraphs: string[]
  sorted: number[]
  unsorted: number[]
  explanation: string
}

export type LessonThinkingGuide = {
  title: string
  description?: string
  steps: string[]
}

export type LessonBubbleConcept = {
  paragraphs: string[]
  before: number[]
  after: number[]
  bubbledValue: number
  explanation: string
}

export type LessonNestedLoops = {
  description?: string
  outerLoop: {
    title: string
    description: string
  }
  innerLoop: {
    title: string
    description: string
  }
  passShrink: string[]
  passShrinkTitle?: string
  passShrinkNote?: string
}

export type LessonSelectionConcept = {
  paragraphs: string[]
  before: number[]
  afterFirst: number[]
  afterSecond: number[]
  selectedValue: number
  secondSelectedValue: number
  explanation: string
}

export type LessonMinIndexNote = {
  paragraphs: string[]
  initialExample: string
  updateCondition: string
  keyInsight: string
}

export type LessonCommonMistake = {
  title?: string
  description?: string
  incorrectLabel?: string
  correctLabel?: string
  paragraphs: string[]
  incorrect: string[]
  correct: string[]
  explanation: string
}

export type LessonCommonMistakesList = {
  description?: string
  mistakes: {
    title: string
    explanation: string
  }[]
}

export type LessonInsertionConcept = {
  paragraphs: string[]
  stages: {
    label: string
    values: number[]
    sortedCount: number
    keyIndex?: number
    note?: string
  }[]
  explanation: string
}

export type LessonMergeConcept = {
  paragraphs: string[]
  divideLabel: string
  mergeLabel: string
  divideStages: {
    label: string
    groups: number[][]
    note?: string
  }[]
  mergeStages: {
    label: string
    groups: number[][]
    note?: string
  }[]
  explanation: string
}

export type LessonHeapConcept = {
  paragraphs: string[]
  indexingTitle: string
  formulas: {
    label: string
    formula: string
  }[]
  maxHeapProperty: string
  before: {
    label: string
    array: number[]
    note?: string
  }
  after: {
    label: string
    array: number[]
    note?: string
  }
  explanation: string
}

export type LessonInsertionMechanics = {
  startAtOne: {
    paragraphs: string[]
    sortedPrefix: number[]
    remaining: number[]
    firstKey: number
  }
  moveBackward: {
    paragraphs: string[]
    steps: string[]
  }
  whileCondition: {
    paragraphs: string[]
    conditions: {
      code: string
      explanation: string
    }[]
  }
}

export type LessonSortProperties = {
  description?: string
  items: {
    title: string
    description: string
    steps?: string[]
  }[]
}

export type LessonOptimizationNote = {
  paragraphs: string[]
  exampleArray: number[]
  bestCase: string
  explanation: string
}

export type LessonAlgorithmConnection = {
  title?: string
  eyebrow?: string
  description?: string
  items: {
    title: string
    description: string
  }[]
}

export type LessonTreeShapeExplorer = {
  description?: string
  paragraphs: string[]
  balanced: {
    label: string
    values: number[]
  }
  skewed: {
    label: string
    values: number[]
  }
  /** Value used to illustrate search path length on both shapes. */
  probeValue: number
  explanation: string
}

export type Lesson = {
  slug: string
  title: string
  description: string
  category: string
  difficulty: LessonDifficulty
  estimatedTime: string
  tags: string[]

  objectives: string[]
  overview: string[]
  whyItMatters: string[]

  visualization?: LessonVisualization

  steps: LessonStep[]

  complexity: LessonComplexity

  pseudocode: string
  code: LessonCode

  whenToUse: string[]
  whenNotToUse: string[]

  keyTakeaways: string[]

  sortedRequirement?: LessonSortedRequirement
  thinkingGuide?: LessonThinkingGuide
  bubbleConcept?: LessonBubbleConcept
  selectionConcept?: LessonSelectionConcept
  insertionConcept?: LessonInsertionConcept
  mergeConcept?: LessonMergeConcept
  heapConcept?: LessonHeapConcept
  insertionMechanics?: LessonInsertionMechanics
  nestedLoops?: LessonNestedLoops
  minIndexNote?: LessonMinIndexNote
  commonMistake?: LessonCommonMistake
  commonMistakes?: LessonCommonMistakesList
  sortProperties?: LessonSortProperties
  optimizationNote?: LessonOptimizationNote
  algorithmConnection?: LessonAlgorithmConnection
  treeShapeExplorer?: LessonTreeShapeExplorer

  previousLesson?: LessonLink
  nextLesson?: LessonLink
  categoryHref: string
}

export type LessonTocItem = {
  id: string
  label: string
}
