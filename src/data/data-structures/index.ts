/**
 * Typed catalog for the Data Structures Learning Hub.
 * Presentation components should read from this module instead of hardcoding metadata.
 */

export type DataStructureAvailability = 'available' | 'coming-soon'

export type DataStructureId =
  | 'arrays'
  | 'linked-lists'
  | 'stacks'
  | 'queues'
  | 'circular-queues'
  | 'deques'
  | 'hash-tables'
  | 'trees'
  | 'avl-trees'
  | 'red-black-trees'
  | 'heaps'
  | 'priority-queues'
  | 'graphs'
  | 'union-find'
  | 'tries'
  | 'fenwick-trees'
  | 'segment-trees'
  | 'lazy-propagation'
  | 'sparse-tables'
  | 'sqrt-decomposition'
  | 'mos-algorithm'
  | 'coordinate-compression'
  | 'inversion-count'
  | 'count-smaller-elements'

export type DataStructureOperation = {
  name: string
  complexity: string
  note?: string
}

export type DataStructure = {
  id: DataStructureId
  name: string
  description: string
  /** How the structure organizes data in memory / logically. */
  organization: string
  /** Primary practical use case shown on cards. */
  useCase: string
  useCases: string[]
  operations: DataStructureOperation[]
  advantages: string[]
  limitations: string[]
  /** Typical complexities; actual cost depends on implementation. */
  complexityNote: string
  availability: DataStructureAvailability
  /** Present only when a real route with learning content exists. */
  href?: string
  /** Short label for the link (lesson vs related hub). */
  hrefLabel?: string
  accent: 'purple' | 'blue' | 'green' | 'orange' | 'pink' | 'teal' | 'violet' | 'red'
}

export type StructureScenario = {
  id: string
  need: string
  structureId: DataStructureId
  structureName: string
  rationale: string
}

export type DataStructureLearningStep = {
  id: string
  title: string
  description: string
  availability: DataStructureAvailability
  href?: string
}

export const dataStructures: DataStructure[] = [
  {
    id: 'arrays',
    name: 'Arrays',
    description:
      'A contiguous sequence of elements accessed by numeric index. The foundation for many algorithms and higher-level structures.',
    organization:
      'Elements sit in consecutive memory slots (or a contiguous logical block), so the index maps directly to a location.',
    useCase: 'Fast indexed access and sequential scans',
    useCases: [
      'Storing ordered collections with frequent index lookups',
      'Implementing buffers, matrices, and dynamic lists',
      'Serving as the backing store for stacks, queues, and heaps',
    ],
    operations: [
      { name: 'Access by index', complexity: 'O(1)' },
      {
        name: 'Search (unsorted)',
        complexity: 'O(n)',
        note: 'Must scan elements until the target is found',
      },
      {
        name: 'Insert / delete at end (amortized, dynamic array)',
        complexity: 'O(1)',
      },
      {
        name: 'Insert / delete in the middle',
        complexity: 'O(n)',
        note: 'Other elements must shift to keep contiguity',
      },
    ],
    advantages: [
      'Constant-time random access by index',
      'Excellent cache locality for sequential work',
      'Simple mental model and wide language support',
    ],
    limitations: [
      'Middle inserts and deletes are costly',
      'Fixed or resizing capacity requires planning',
      'Not ideal when you mostly splice linked nodes',
    ],
    complexityNote:
      'Indexed access is typically O(1). Searching an unsorted array is O(n). Costs assume a contiguous layout; language-level dynamic arrays may resize.',
    availability: 'available',
    href: '/algorithms/array-string',
    hrefLabel: 'Explore Array & String patterns',
    accent: 'green',
  },
  {
    id: 'linked-lists',
    name: 'Linked Lists',
    description:
      'A chain of nodes where each node holds a value and a reference to the next (and sometimes previous) node.',
    organization:
      'Nodes are connected by pointers/references rather than living in one contiguous block, so order is logical, not positional in memory.',
    useCase: 'Frequent insert or delete around known nodes',
    useCases: [
      'Implementing stacks, queues, and adjacency lists',
      'Splicing elements when you already hold a node reference',
      'Building undo histories and streaming buffers',
    ],
    operations: [
      {
        name: 'Insert / delete at known node',
        complexity: 'O(1)',
        note: 'Given a reference to the neighboring node(s)',
      },
      { name: 'Access by index', complexity: 'O(n)' },
      { name: 'Search', complexity: 'O(n)' },
      { name: 'Traverse', complexity: 'O(n)' },
    ],
    advantages: [
      'Cheap local inserts and deletes once you have a node',
      'Grows without relocating an entire contiguous block',
      'Natural fit for some recursive and streaming designs',
    ],
    limitations: [
      'No O(1) random access by index',
      'Extra memory for pointers and poorer cache locality',
      'Bugs around pointer updates are easy to introduce',
    ],
    complexityNote:
      'Traversal and search are O(n). Random access by position is O(n) because you walk links. Local splice operations can be O(1) with a node reference.',
    availability: 'available',
    href: '/learn/singly-linked-list',
    hrefLabel: 'Learn linked lists',
    accent: 'orange',
  },
  {
    id: 'stacks',
    name: 'Stacks',
    description:
      'A last-in, first-out (LIFO) collection: you only add and remove from the top.',
    organization:
      'Elements form a single end-restricted sequence. Internally this is often an array or linked list exposing only push and pop at one end.',
    useCase: 'Undo, recursion simulation, and nested parsing',
    useCases: [
      'Function-call and expression evaluation',
      'Undo/redo and browser back-stack behavior',
      'Depth-first search and balanced-bracket checks',
    ],
    operations: [
      {
        name: 'Push',
        complexity: 'O(1) amortized',
        note: 'Dynamic array append; a single resize can be O(n)',
      },
      { name: 'Pop', complexity: 'O(1)' },
      { name: 'Peek / top', complexity: 'O(1)' },
      { name: 'isEmpty / size', complexity: 'O(1)' },
      {
        name: 'Search',
        complexity: 'O(n)',
        note: 'Not the primary interface; usually discouraged',
      },
    ],
    advantages: [
      'Simple LIFO contract that matches many algorithms',
      'Constant-time push and pop at the top',
      'Easy to implement with an array or linked list',
    ],
    limitations: [
      'No random access to middle elements',
      'Wrong structure when order must be first-in, first-out',
      'Can hide deep recursion costs if misused as a call stack stand-in',
    ],
    complexityNote:
      'Push is amortized O(1) on a dynamic array (an individual resize can take O(n)). Pop, peek, isEmpty, and size are O(1). Searching or indexing into the middle is O(n) and outside the usual stack API.',
    availability: 'available',
    href: '/learn/stack',
    hrefLabel: 'Learn stacks',
    accent: 'pink',
  },
  {
    id: 'queues',
    name: 'Queues',
    description:
      'A first-in, first-out (FIFO) collection: items enter at the back and leave from the front.',
    organization:
      'Elements wait in arrival order. Implementations use circular arrays, linked lists, or deques with front and back ends.',
    useCase: 'Scheduling, buffering, and breadth-first search',
    useCases: [
      'Task and print job scheduling',
      'Breadth-first search (BFS) traversal',
      'Producer–consumer buffers and rate limiting',
    ],
    operations: [
      { name: 'Enqueue', complexity: 'O(1)' },
      { name: 'Dequeue', complexity: 'O(1)' },
      { name: 'Peek / front', complexity: 'O(1)' },
      { name: 'Search', complexity: 'O(n)' },
    ],
    advantages: [
      'Natural FIFO ordering for fair processing',
      'Constant-time enqueue and dequeue with a good implementation',
      'Core building block for BFS and many pipelines',
    ],
    limitations: [
      'No efficient random access',
      'Naive array shifts can degrade dequeue to O(n)',
      'Not suited when newest items must leave first',
    ],
    complexityNote:
      'With a circular buffer or linked list, enqueue and dequeue are typically O(1). Shifting a plain array from the front is O(n)—implementation matters.',
    availability: 'available',
    href: '/learn/queue',
    hrefLabel: 'Learn queues',
    accent: 'pink',
  },
  {
    id: 'circular-queues',
    name: 'Circular Queues',
    description:
      'A fixed-capacity FIFO ring buffer: indices wrap with modulo arithmetic so freed slots are reused without shifting.',
    organization:
      'Elements live in a fixed array. Front and rear advance with (index + 1) % capacity; an explicit size tracks how many slots are live.',
    useCase: 'Bounded buffering with O(1) enqueue and dequeue',
    useCases: [
      'Streaming and I/O ring buffers',
      'Producer–consumer slots with a fixed memory budget',
      'Replacing naive array queues that waste prefix space after dequeue',
    ],
    operations: [
      { name: 'Enqueue', complexity: 'O(1)' },
      { name: 'Dequeue', complexity: 'O(1)' },
      { name: 'Front / rear', complexity: 'O(1)' },
      { name: 'isEmpty / isFull', complexity: 'O(1)' },
    ],
    advantages: [
      'Reuses slots via wraparound instead of shifting the array',
      'Predictable fixed memory footprint',
      'Constant-time enqueue and dequeue with direct indexing',
    ],
    limitations: [
      'Capacity is fixed — enqueue fails when full unless you grow elsewhere',
      'Full/empty logic needs a size counter (or a reserved empty slot)',
      'Not suited when you need unbounded growth or priority order',
    ],
    complexityNote:
      'Enqueue, dequeue, front, rear, isEmpty, and isFull are O(1) on a fixed-capacity circular buffer with direct array indexing.',
    availability: 'available',
    href: '/learn/circular-queue',
    hrefLabel: 'Learn circular queues',
    accent: 'teal',
  },
  {
    id: 'deques',
    name: 'Deques',
    description:
      'A double-ended queue: insert and remove at both the front and the rear in amortized constant time.',
    organization:
      'Elements form a sequence open at both ends. Common implementations use a circular buffer (front + size with modular wrap) or a doubly linked list.',
    useCase: 'Flexible end access for windows, buffers, and dual-ended workflows',
    useCases: [
      'Sliding window and monotonic deque algorithms',
      'Undo/redo and work queues with urgent front inserts',
      'Modeling stacks or queues by restricting which ends you use',
    ],
    operations: [
      {
        name: 'pushFront / pushBack',
        complexity: 'O(1) amortized',
        note: 'A single resize can be O(n); growth stays amortized O(1)',
      },
      { name: 'popFront / popBack', complexity: 'O(1)' },
      { name: 'front / back', complexity: 'O(1)' },
      { name: 'isEmpty / size', complexity: 'O(1)' },
    ],
    advantages: [
      'Both ends support efficient insert and remove',
      'Can simulate stack (one end) or queue (opposite ends)',
      'Circular-buffer layouts keep good locality without Array.shift()',
    ],
    limitations: [
      'Richer API than needed when only LIFO or FIFO is required',
      'Not a substitute for priority queues or middle-index access',
      'Naive shifting arrays make end ops O(n) despite the abstract API',
    ],
    complexityNote:
      'With a circular buffer or doubly linked list, push/pop at either end are O(1) (amortized for dynamic growth). An individual resize can take O(n). Shifting a plain array is O(n).',
    availability: 'available',
    href: '/learn/deque',
    hrefLabel: 'Learn deques',
    accent: 'pink',
  },
  {
    id: 'hash-tables',
    name: 'Hash Tables',
    description:
      'A key–value store that hashes keys into buckets so average lookup, insert, and delete are fast.',
    organization:
      'A hash function maps each key to a bucket index. Collisions are handled with chaining or open addressing.',
    useCase: 'Fast average key-based lookup',
    useCases: [
      'Frequency maps and counting problems',
      'Caches, sets, and dictionaries',
      'Indexing records by ID or string key',
    ],
    operations: [
      {
        name: 'Insert / lookup / delete (average)',
        complexity: 'O(1)',
        note: 'Expected under a good hash and load factor',
      },
      {
        name: 'Insert / lookup / delete (worst)',
        complexity: 'O(n)',
        note: 'Many keys can collide into one bucket',
      },
    ],
    advantages: [
      'Excellent average-case key-based performance',
      'Flexible keys beyond integer indices',
      'Powers sets, maps, and many interview patterns',
    ],
    limitations: [
      'Worst-case can degrade to O(n) with collisions',
      'No inherent ordering of keys',
      'Uses extra memory and depends on a solid hash function',
    ],
    complexityNote:
      'Average operations are typically O(1), but can degrade to O(n) under heavy collisions or a poor hash. Actual performance depends on load factor and collision strategy.',
    availability: 'available',
    href: '/learn/hash-table',
    hrefLabel: 'Learn hash tables',
    accent: 'violet',
  },
  {
    id: 'trees',
    name: 'Trees',
    description:
      'A hierarchical structure of nodes with parent–child links, commonly rooted with no cycles.',
    organization:
      'One root branches into child nodes. Binary trees, BSTs, and tries are specialized shapes of this idea.',
    useCase: 'Hierarchical relationships and ordered search trees',
    useCases: [
      'File systems and UI component trees',
      'Binary search trees for ordered data',
      'Expression trees and hierarchical configs',
    ],
    operations: [
      {
        name: 'Search / insert / delete (balanced BST)',
        complexity: 'O(log n)',
      },
      {
        name: 'Search / insert / delete (skewed tree)',
        complexity: 'O(n)',
      },
      { name: 'Traverse all nodes', complexity: 'O(n)' },
    ],
    advantages: [
      'Models hierarchy naturally',
      'Balanced search trees give logarithmic operations',
      'Supports ordered traversal and range queries',
    ],
    limitations: [
      'Unbalanced trees lose logarithmic guarantees',
      'More complex than arrays for flat data',
      'Pointer-heavy layouts can hurt cache performance',
    ],
    complexityNote:
      'Balanced binary search trees typically offer O(log n) search and update. A skewed tree behaves like a linked list at O(n). Always state balance assumptions. An ordinary BST does not guarantee balance — see AVL trees for self-balancing.',
    availability: 'available',
    href: '/learn/binary-search-tree',
    hrefLabel: 'Learn binary search trees',
    accent: 'teal',
  },
  {
    id: 'avl-trees',
    name: 'AVL Trees',
    description:
      'A self-balancing binary search tree that keeps |balance factor| ≤ 1 at every node using rotations after updates.',
    organization:
      'Same left < node < right ordering as a BST, plus a height on each node. LL/RR/LR/RL rotations restore balance after insert and delete.',
    useCase: 'Ordered maps with guaranteed logarithmic height',
    useCases: [
      'Dictionaries that need sorted iteration and reliable O(log n) updates',
      'Teaching rotations, heights, and balance factors',
      'Workloads where sorted inserts would skew an ordinary BST',
    ],
    operations: [
      { name: 'Search', complexity: 'O(log n)' },
      { name: 'Insert (with rebalancing)', complexity: 'O(log n)' },
      { name: 'Delete (with rebalancing)', complexity: 'O(log n)' },
      { name: 'Find min / max', complexity: 'O(log n)' },
      { name: 'Traverse all nodes', complexity: 'O(n)' },
    ],
    advantages: [
      'Height stays O(log n), so search and update worst cases stay logarithmic',
      'Preserves BST ordering and inorder sorted traversal',
      'Clear rotation cases (LL, RR, LR, RL) for learning and debugging',
    ],
    limitations: [
      'Updates do extra height maintenance and possible rotations',
      'Each node stores height (or equivalent) metadata',
      'More complex than an ordinary BST or a hash table for unordered keys',
    ],
    complexityNote:
      'Search, insert, and delete are O(log n) because AVL height is O(log n). Traversals are O(n). Compared with an ordinary BST, AVL pays rotation work to keep the height guarantee.',
    availability: 'available',
    href: '/learn/avl-tree',
    hrefLabel: 'Learn AVL trees',
    accent: 'teal',
  },
  {
    id: 'red-black-trees',
    name: 'Red-Black Trees',
    description:
      'A self-balancing binary search tree that keeps height O(log n) using red/black node colors, recoloring, and rotations after updates.',
    organization:
      'Same left < node < right ordering as a BST, plus a color on each node. NIL leaves are conceptual black sentinels. Insert and delete fix-up restore the five Red-Black properties.',
    useCase: 'Ordered maps and sets with reliable logarithmic updates',
    useCases: [
      'Language runtime ordered maps/sets (TreeMap-style structures)',
      'Teaching color invariants, black-height, and deletion fix-up',
      'Update-friendly ordered dictionaries when AVL-style strict balance is not required',
    ],
    operations: [
      { name: 'Search', complexity: 'O(log n)' },
      { name: 'Insert (with fix-up)', complexity: 'O(log n)' },
      { name: 'Delete (with fix-up)', complexity: 'O(log n)' },
      { name: 'Find min / max', complexity: 'O(log n)' },
      { name: 'Traverse all nodes', complexity: 'O(n)' },
    ],
    advantages: [
      'Height stays O(log n), so search and update worst cases stay logarithmic',
      'Preserves BST ordering and inorder sorted traversal',
      'Insert uses a bounded number of rotations; common choice for library ordered maps',
    ],
    limitations: [
      'Color fix-up and parent-pointer maintenance are more intricate than an ordinary BST',
      'Usually less strictly balanced than AVL (slightly taller trees possible)',
      'More complex than a hash table for unordered keys',
    ],
    complexityNote:
      'Search, insert, and delete are O(log n) because Red-Black height is O(log n). Traversals are O(n). Compared with AVL, Red-Black often rotates less on updates but may be slightly taller.',
    availability: 'available',
    href: '/learn/red-black-tree',
    hrefLabel: 'Learn Red-Black trees',
    accent: 'red',
  },
  {
    id: 'heaps',
    name: 'Heaps',
    description:
      'A complete binary tree (usually array-backed) that keeps the highest- or lowest-priority element at the root.',
    organization:
      'Parent–child priority invariants (min-heap or max-heap) with a compact array layout using index arithmetic.',
    useCase: 'Priority-based retrieval',
    useCases: [
      'Backing store for priority queues and scheduling',
      'Heap Sort and selection of top-k items',
      'Dijkstra-style shortest-path frontiers',
    ],
    operations: [
      { name: 'Find min / max (root)', complexity: 'O(1)' },
      { name: 'Insert', complexity: 'O(log n)' },
      { name: 'Extract min / max', complexity: 'O(log n)' },
      {
        name: 'Search arbitrary value',
        complexity: 'O(n)',
        note: 'Heaps are not optimized for arbitrary lookup',
      },
    ],
    advantages: [
      'Fast access to the current extreme priority',
      'Efficient insert and extract-priority',
      'Compact array representation is common',
    ],
    limitations: [
      'Not designed for searching arbitrary keys quickly',
      'Does not keep a full sorted order for free',
      'Only the root priority is O(1) to read',
    ],
    complexityNote:
      'Peeking at the root is O(1). Insert and extract-priority are typically O(log n) for a binary heap. Arbitrary search is O(n). Build-heap is O(n).',
    availability: 'available',
    href: '/learn/heap',
    hrefLabel: 'Learn heaps',
    accent: 'purple',
  },
  {
    id: 'priority-queues',
    name: 'Priority Queues',
    description:
      'An abstract collection that always exposes the next item by priority — not by insertion order — commonly implemented with a binary heap.',
    organization:
      'Logical ADT over a min or max heap of {item, priority} entries. Equal priorities can use FIFO via insertion sequence.',
    useCase: 'Urgency-based scheduling and event ordering',
    useCases: [
      'Operating-system and job schedulers',
      'Emergency triage and network packet prioritization',
      'Event-driven simulation and Dijkstra-style graph frontiers',
    ],
    operations: [
      { name: 'Peek next', complexity: 'O(1)' },
      { name: 'Enqueue (insert)', complexity: 'O(log n)' },
      { name: 'Dequeue (extract)', complexity: 'O(log n)' },
      { name: 'Size / isEmpty', complexity: 'O(1)' },
    ],
    advantages: [
      'Removes the current highest- or lowest-priority item efficiently',
      'Clear ADT separate from the heap implementation details',
      'Supports deterministic FIFO ties for equal priorities',
    ],
    limitations: [
      'Not a substitute for strict FIFO queues when arrival order must win',
      'Arbitrary search by item is still typically O(n) on a plain heap',
      'Specialized heaps may be needed for advanced decrease-key workloads',
    ],
    complexityNote:
      'With a binary heap, peek is O(1) and enqueue/dequeue are O(log n). Space is O(n). Complexity assumes a binary-heap backing store as in the Priority Queue lesson.',
    availability: 'available',
    href: '/learn/priority-queue',
    hrefLabel: 'Learn priority queues',
    accent: 'violet',
  },
  {
    id: 'graphs',
    name: 'Graphs',
    description:
      'A set of vertices connected by edges—directed or undirected, weighted or unweighted—to model relationships.',
    organization:
      'Usually stored as adjacency lists or adjacency matrices. Edges capture “connected to” relationships between entities.',
    useCase: 'Relationships between entities',
    useCases: [
      'Social networks and recommendation graphs',
      'Maps, routing, and dependency graphs',
      'Shortest paths, connectivity, and traversal',
    ],
    operations: [
      {
        name: 'Check edge (adjacency list)',
        complexity: 'O(degree)',
        note: 'Or O(1) average with a hash set of neighbors',
      },
      {
        name: 'Check edge (adjacency matrix)',
        complexity: 'O(1)',
        note: 'Uses O(V²) space',
      },
      { name: 'Traverse (BFS / DFS)', complexity: 'O(V + E)' },
      {
        name: 'Dijkstra (adjacency list, binary heap)',
        complexity: 'O((V + E) log V)',
        note: 'Non-negative weights only. Space O(V + E) including the graph.',
      },
      {
        name: 'Bellman-Ford',
        complexity: 'O(V × E)',
        note: 'Negative weights allowed. Detects a reachable negative cycle. Auxiliary space O(V).',
      },
      {
        name: 'Floyd-Warshall',
        complexity: 'O(V³)',
        note: 'All-pairs shortest paths. Space O(V²). Practical for a small or dense graph. A negative diagonal marks a cycle; only pairs that can pass through it lose a finite distance.',
      },
      {
        name: 'Topological sort (Kahn or DFS)',
        complexity: 'O(V + E)',
        note: 'Directed acyclic graphs only. An edge A → B means A comes before B. Auxiliary space O(V). A directed cycle has no order.',
      },
    ],
    advantages: [
      'Expresses arbitrary relationships cleanly',
      'Supports powerful algorithms (paths, cycles, flows)',
      'Flexible density via list vs matrix storage',
    ],
    limitations: [
      'Can be memory-heavy depending on representation',
      'Many problems are computationally hard on general graphs',
      'Harder to reason about than linear structures',
    ],
    complexityNote:
      'Traversal is typically O(V + E) with adjacency lists. Edge queries and space trade off between lists and matrices. State your representation.',
    availability: 'available',
    href: '/learn/graph',
    hrefLabel: 'Learn graphs',
    accent: 'teal',
  },
  {
    id: 'union-find',
    name: 'Disjoint Set Union (Union-Find)',
    description:
      'A partition of elements into non-overlapping sets with near-constant find, union, and connected queries after path compression and union by rank or size.',
    organization:
      'A forest of trees: each element stores a parent pointer; roots represent components. Optional rank or size metadata guides merges.',
    useCase: 'Online connectivity and set merges',
    useCases: [
      'Network and social connectivity under streaming merges',
      'Undirected cycle checks and Kruskal’s MST',
      'Equivalence classes and dynamic grouping',
    ],
    operations: [
      {
        name: 'Find (with path compression)',
        complexity: 'O(α(n)) amortized',
        note: 'α is the inverse Ackermann function — practically constant',
      },
      {
        name: 'Union (by rank or size)',
        complexity: 'O(α(n)) amortized',
        note: 'Merges two components when roots differ',
      },
      {
        name: 'Connected',
        complexity: 'O(α(n)) amortized',
        note: 'Compares find(a) and find(b)',
      },
    ],
    advantages: [
      'Extremely fast merge and same-set queries after optimizations',
      'Simple parent-array mental model for forests of components',
      'Powers Kruskal and undirected cycle detection in this platform',
    ],
    limitations: [
      'Classic DSU is merge-only — splitting sets is not supported',
      'Not a substitute for directed cycle detection',
      'Naive implementations without compression/balancing can degrade to O(n)',
    ],
    complexityNote:
      'With path compression and union by rank or size, a sequence of operations is O(m · α(n)). Without optimizations, trees can become chains and finds cost O(n). Space is O(n).',
    availability: 'available',
    href: '/learn/union-find',
    hrefLabel: 'Learn Union-Find',
    accent: 'teal',
  },
  {
    id: 'tries',
    name: 'Tries',
    description:
      'A tree of characters (or path segments) where shared prefixes share a path from the root—ideal for string dictionaries.',
    organization:
      'Each edge represents a character (or chunk). A node marks whether a complete word (or key) ends there.',
    useCase: 'Efficient prefix-based string lookup',
    useCases: [
      'Autocomplete and spell-check dictionaries',
      'IP routing tables and prefix matching',
      'Word games and lexicon search',
    ],
    operations: [
      {
        name: 'Insert / search word',
        complexity: 'O(L)',
        note: 'L is the key length, not the dictionary size',
      },
      {
        name: 'Prefix search',
        complexity: 'O(L)',
        note: 'Then enumerate matches from that node',
      },
    ],
    advantages: [
      'Prefix queries are natural and fast in key length',
      'Shared prefixes save work versus naive string scans',
      'Great foundation for autocomplete UX',
    ],
    limitations: [
      'Can use significant memory for sparse alphabets',
      'Overkill when you only need exact key lookup',
      'Less common as a first teaching structure',
    ],
    complexityNote:
      'Insert and search are typically O(L) in the length of the string, independent of how many other keys exist—assuming Map or fixed-alphabet child lookup. Listing all words costs work proportional to nodes traversed. Child representation and alphabet size affect constants.',
    availability: 'available',
    href: '/learn/trie',
    hrefLabel: 'Learn tries',
    accent: 'blue',
  },
  {
    id: 'fenwick-trees',
    name: 'Fenwick Trees',
    description:
      'A Binary Indexed Tree that stores partial sums for fast prefix queries and point updates using lowbit navigation.',
    organization:
      'One-based BIT array where position i stores the sum of [i − lowbit(i) + 1, i]. Public APIs stay zero-based.',
    useCase: 'Dynamic prefix and range sums',
    useCases: [
      'Prefix sums and cumulative frequency tables with updates',
      'Inclusive range sums via two prefixes',
      'Inversion counting after coordinate compression',
      'Teaching binary index manipulation with lowbit',
    ],
    operations: [
      {
        name: 'Build',
        complexity: 'O(n)',
        note: 'Linear seed + parent propagation with lowbit',
      },
      {
        name: 'Prefix / range sum',
        complexity: 'O(log n)',
        note: 'Walk i −= lowbit(i); range = two prefixes',
      },
      {
        name: 'Point update / set',
        complexity: 'O(log n)',
        note: 'Walk i += lowbit(i) adding a delta',
      },
    ],
    advantages: [
      'Simpler than a Segment Tree for sum-only workloads',
      'O(n) space with a compact BIT array',
      'Natural fit for frequencies and inversion counting',
    ],
    limitations: [
      'Classic form does not support range min/max cleanly',
      'Lazy range updates are not standard — use Segment Trees',
      'Overkill when the array is static (plain Prefix Sum is enough)',
    ],
    complexityNote:
      'Build is O(n) with linear construction. Prefix sums, range sums, and point updates are O(log n). Space is O(n). Prefer Segment Trees for general aggregates and Lazy Propagation for range updates.',
    availability: 'available',
    href: '/learn/fenwick-tree',
    hrefLabel: 'Learn Fenwick Trees',
    accent: 'teal',
  },
  {
    id: 'segment-trees',
    name: 'Segment Trees',
    description:
      'A binary tree over array intervals that stores aggregates for fast range queries and point updates.',
    organization:
      'Each node covers an inclusive segment [L, R]. Leaves hold single elements; parents merge children (sum, min, or max).',
    useCase: 'Range queries with point updates',
    useCases: [
      'Repeated range sum / min / max queries on a changing array',
      'Competitive programming interval problems',
      'Teaching canonical segment covers for ranges',
    ],
    operations: [
      {
        name: 'Build',
        complexity: 'O(n)',
        note: 'Recursively split intervals and merge children',
      },
      {
        name: 'Range query',
        complexity: 'O(log n)',
        note: 'Complete / no / partial overlap cases',
      },
      {
        name: 'Point update',
        complexity: 'O(log n)',
        note: 'Recompute one leaf and its ancestors',
      },
    ],
    advantages: [
      'Balances range queries and updates at O(log n)',
      'Same shape supports sum, min, and max via merge choice',
      'Clear interval semantics for teaching and debugging',
    ],
    limitations: [
      'More complex than Prefix Sum for static range sums',
      'Uses O(n) extra memory (often ~4n array slots)',
      'Overkill when you only need a single scan or static RMQ',
      'Plain point-update trees make range updates O(n) without Lazy Propagation',
    ],
    complexityNote:
      'Build is O(n). Inclusive range queries and point updates are O(log n). Space is O(n). Naive arrays assign in O(1) but scan ranges in O(n). Continue to Lazy Propagation for O(log n) range updates.',
    availability: 'available',
    href: '/learn/segment-tree',
    hrefLabel: 'Learn Segment Trees',
    accent: 'teal',
  },
  {
    id: 'lazy-propagation',
    name: 'Lazy Propagation',
    description:
      'An advanced Segment Tree technique that stores pending range updates on internal nodes so range addition and assignment stay O(log n).',
    organization:
      'Same interval tree as a Segment Tree, plus a typed lazy tag (none / add / assign) on each node. Fully covered nodes apply immediately and defer children until push.',
    useCase: 'Range updates with range queries',
    useCases: [
      'Range addition mixed with range sum queries',
      'Range assignment (set all values in an interval)',
      'Overlapping updates that must compose in order',
      'Teaching apply / push / pull deferred-update patterns',
    ],
    operations: [
      {
        name: 'Build',
        complexity: 'O(n)',
        note: 'Same construction as a Segment Tree; lazy tags start as none',
      },
      {
        name: 'Range addition',
        complexity: 'O(log n)',
        note: 'Fully covered nodes: sum += delta × length + pending add tag',
      },
      {
        name: 'Range assignment',
        complexity: 'O(log n)',
        note: 'Replace aggregate and store assign tag (clears prior adds)',
      },
      {
        name: 'Range query',
        complexity: 'O(log n)',
        note: 'Push pending tags before partial child descent',
      },
    ],
    advantages: [
      'Keeps range updates at O(log n) instead of touching every leaf',
      'Typed lazy tags compose add and assign safely without sentinels',
      'Same tree shape supports sum, min, and max aggregates',
    ],
    limitations: [
      'Requires understanding Segment Trees first',
      'More moving parts than point-update trees (apply / push / pull)',
      'Overkill when you only need point updates or static ranges',
    ],
    complexityNote:
      'Build O(n). Range add, range assign, and range sum/min/max are O(log n) because fully covered intervals stop recursion. Space remains O(n).',
    availability: 'available',
    href: '/learn/lazy-propagation',
    hrefLabel: 'Learn Lazy Propagation',
    accent: 'teal',
  },
  {
    id: 'sparse-tables',
    name: 'Sparse Tables',
    description:
      'A static range-query table that precomputes power-of-two intervals for O(1) idempotent aggregates such as min, max, and GCD.',
    organization:
      'Levels st[k][i] store the aggregate of [i, i + 2^k − 1]. Queries merge two overlapping intervals of length 2^k after a log2 lookup.',
    useCase: 'Static range minimum / maximum / GCD',
    useCases: [
      'Repeated RMQ on a fixed array',
      'Static range maximum and range GCD',
      'Teaching idempotent merges and overlapping covers',
      'Contrasting static O(1) queries with updatable Segment / Fenwick Trees',
    ],
    operations: [
      {
        name: 'Build',
        complexity: 'O(n log n)',
        note: 'Fill each power-of-two level from the previous level',
      },
      {
        name: 'Min / max / GCD query',
        complexity: 'O(1)',
        note: 'Two overlapping intervals of length 2^k',
      },
      {
        name: 'Point / range update',
        complexity: 'Rebuild',
        note: 'Structure is static — changing values requires a full rebuild',
      },
    ],
    advantages: [
      'True O(1) queries for supported idempotent merges',
      'Simple recurrence and clear power-of-two visualization',
      'Same shape supports min, max, and GCD',
    ],
    limitations: [
      'No efficient updates — rebuild after any change',
      'Standard overlapping query does not support range sum',
      'Uses O(n log n) memory versus O(n) for Segment / Fenwick Trees',
    ],
    complexityNote:
      'Build is O(n log n). Inclusive min / max / GCD queries are O(1) via overlapping intervals. Space is O(n log n). Prefer Segment Trees or Fenwick Trees when updates matter; prefer Prefix Sum for static range sums.',
    availability: 'available',
    href: '/learn/sparse-table',
    hrefLabel: 'Learn Sparse Tables',
    accent: 'teal',
  },
  {
    id: 'sqrt-decomposition',
    name: 'Square Root Decomposition',
    description:
      'A block-based range-query technique that divides an array into segments of size ≈ √n and stores per-block aggregates for efficient sums and minima.',
    organization:
      'Contiguous blocks of length B store sum and minimum. Inclusive queries scan leftover elements and combine fully covered block aggregates in O(1) each.',
    useCase: 'Range sum / min with point updates at O(√n)',
    useCases: [
      'Range sum and range minimum with occasional updates',
      'Teaching the B vs n/B block-size tradeoff',
      'Problems where O(√n) is acceptable and code should stay simple',
      'Foundation for Mo’s algorithm and other √n techniques',
    ],
    operations: [
      {
        name: 'Build',
        complexity: 'O(n)',
        note: 'Scan each block once to store sum and minimum',
      },
      {
        name: 'Range sum / min query',
        complexity: 'O(√n)',
        note: 'With B ≈ √n: leftover scans plus full-block lookups',
      },
      {
        name: 'Point update',
        complexity: 'O(√n)',
        note: 'Sum via delta in O(1); minimum rescans the affected block',
      },
    ],
    advantages: [
      'Relatively simple arrays — no tree navigation required',
      'Supports both sum and minimum with the same block layout',
      'Custom block sizes make the √n tradeoff interactive',
    ],
    limitations: [
      'Asymptotically slower than Fenwick / Segment Trees (O(√n) vs O(log n))',
      'Minimum updates require a block rescan',
      'Not ideal when static O(1) RMQ is available via Sparse Table',
    ],
    complexityNote:
      'Build is O(n). With B ≈ √n, inclusive range queries are O(√n). Point updates are O(1) for sum with a delta and O(B) when refreshing a block minimum. Space is O(n). Prefer Fenwick or Segment Trees for tighter bounds; prefer Sparse Tables for static O(1) idempotent RMQ.',
    availability: 'available',
    href: '/learn/sqrt-decomposition',
    hrefLabel: 'Learn Square Root Decomposition',
    accent: 'teal',
  },
  {
    id: 'mos-algorithm',
    name: "Mo's Algorithm",
    description:
      'An offline range-query technique that sorts queries by √n blocks and answers them by sliding left/right pointers with incremental add/remove state.',
    organization:
      'Queries are reordered by left-block (ordinary or snake). A single active interval [currentL, currentR] expands and shrinks while a frequency map (or sum) is maintained.',
    useCase: 'Many static offline range queries in O((n+q)√n)',
    useCases: [
      'Counting distinct values in many ranges',
      'Frequency queries and “exactly k occurrences” counts',
      'Offline query processing when add/remove is efficient',
      'Teaching block ordering after Square Root Decomposition',
    ],
    operations: [
      {
        name: 'Sort queries',
        complexity: 'O(q log q)',
        note: 'By left-block, then right (ordinary or snake)',
      },
      {
        name: 'Process all queries',
        complexity: 'O((n + q)√n)',
        note: 'Typical bound with B ≈ √n — driven by pointer movement',
      },
    ],
    advantages: [
      'Handles statistics that are awkward for simple tree aggregates when add/remove is easy',
      'Builds directly on √n block intuition from Square Root Decomposition',
      'Returns answers in original order after offline reordering',
    ],
    limitations: [
      'Requires offline queries — cannot answer before seeing the full query list',
      'Basic version does not support point updates between queries',
      'Only fits problems with efficient one-element add/remove — not arbitrary range functions',
    ],
    complexityNote:
      'Sorting is O(q log q). With block size B ≈ √n, total pointer movement is commonly bounded by O((n + q)√n). Space is O(n + q). Prefer Segment Trees or √decomp for online queries or updates; prefer Mo’s when many static offline queries share an incremental state.',
    availability: 'available',
    href: '/learn/mos-algorithm',
    hrefLabel: "Learn Mo's Algorithm",
    accent: 'teal',
  },
  {
    id: 'coordinate-compression',
    name: 'Coordinate Compression',
    description:
      'A ranking technique that maps large or sparse values to compact integer indices while preserving order and duplicate equality.',
    organization:
      'Collect coordinates offline, sort ascending, drop duplicates, assign zero-based ranks, and rewrite the original array via a Map (with sortedUnique for reverse mapping).',
    useCase: 'Shrink value universes for trees and frequency tables',
    useCases: [
      'Indexing Fenwick / Segment Trees when values are up to 10^9',
      'Inversion counting and “count smaller to the right” after ranking',
      'Offline frequency and range problems on sparse coordinates',
      'Teaching lowerBound / upperBound versus exact Map lookup',
    ],
    operations: [
      {
        name: 'Compress',
        complexity: 'O(n log n)',
        note: 'Sort + unique + Map rewrite; dominated by sorting',
      },
      {
        name: 'Exact lookup',
        complexity: 'O(1) avg',
        note: 'Map from value to rank; binary search alternative O(log n)',
      },
      {
        name: 'Lower / upper bound',
        complexity: 'O(log n)',
        note: 'First ≥ target / first > target on sorted unique values',
      },
    ],
    advantages: [
      'Turns size-max-value structures into size-distinct-count structures',
      'Preserves order and duplicate equality for ranking-based algorithms',
      'Pairs naturally with Fenwick Trees, Segment Trees, and offline queries',
    ],
    limitations: [
      'Does not preserve numerical distances between values',
      'Ordinary offline compression needs the full coordinate set in advance',
      'Unseen values may require rebuilding the ranking',
    ],
    complexityNote:
      'Total compression is O(n log n) from sorting. Deduping and Map construction are O(n) after sorting. Exact Map lookup is O(1) average; binary search is O(log n). Space is O(n). Prefer this when the distinct count is far smaller than the value universe.',
    availability: 'available',
    href: '/learn/coordinate-compression',
    hrefLabel: 'Learn Coordinate Compression',
    accent: 'violet',
  },
  {
    id: 'inversion-count',
    name: 'Counting Inversions',
    description:
      'Count pairs (i, j) with i < j and arr[i] > arr[j] using brute force, Merge Sort, or a Fenwick frequency tree over compressed ranks.',
    organization:
      'Brute force scans every pair. Merge Sort counts cross inversions while merging. Fenwick + compression processes right to left with strictly-smaller prefix queries.',
    useCase: 'Measure disorder and count out-of-order pairs in O(n log n)',
    useCases: [
      'Interview and contest inversion-count problems',
      '“Count smaller elements to the right” with a frequency BIT',
      'Teaching Merge Sort merge statistics and Fenwick ranking',
      'Comparing O(n²) vs O(n log n) on the same task',
    ],
    operations: [
      {
        name: 'Brute force count',
        complexity: 'O(n²)',
        note: 'Nested loops; O(1) extra space',
      },
      {
        name: 'Merge Sort count',
        complexity: 'O(n log n)',
        note: 'Add mid − leftPointer + 1 when taking from the right',
      },
      {
        name: 'Fenwick + compression',
        complexity: 'O(n log n)',
        note: 'Right-to-left strictly-smaller queries on ranks',
      },
    ],
    advantages: [
      'Two independent O(n log n) methods that cross-check each other',
      'Connects sorting (Merge Sort) with order-statistic trees (Fenwick)',
      'Handles negatives, duplicates, and large values via compression',
    ],
    limitations: [
      'Brute force is too slow for large n',
      'Optimized methods need O(n) auxiliary memory',
      'Fenwick ranking assumes a total order and safe integer coordinates in JS',
    ],
    complexityNote:
      'Brute force is Θ(n²). Merge Sort and Fenwick + compression are O(n log n) time and O(n) extra space. Equal values are never inversions.',
    availability: 'available',
    href: '/learn/inversion-count',
    hrefLabel: 'Learn Counting Inversions',
    accent: 'purple',
  },
  {
    id: 'count-smaller-elements',
    name: 'Counting Smaller Elements to the Right',
    description:
      'For each index, count strictly smaller values appearing later, using brute force, indexed Merge Sort, or a Fenwick frequency tree over compressed ranks.',
    organization:
      'Brute force scans every later index. Merge Sort keeps original indices and adds already-moved right-half counts. Fenwick + compression processes right to left with strictly-smaller prefix queries.',
    useCase: 'Report per-index smaller-to-the-right counts in O(n log n)',
    useCases: [
      'Interview and contest “count of smaller numbers after self” problems',
      'Per-index form of inversion counting',
      'Relative ranking by how many later values sit below each element',
      'Teaching indexed Merge Sort and Fenwick ranking',
    ],
    operations: [
      {
        name: 'Brute force counts',
        complexity: 'O(n²)',
        note: 'Nested loops; O(n) extra space for the result',
      },
      {
        name: 'Merge Sort counts',
        complexity: 'O(n log n)',
        note: 'Add already-moved strictly smaller right-half values',
      },
      {
        name: 'Fenwick + compression',
        complexity: 'O(n log n)',
        note: 'Right-to-left strictly-smaller queries on ranks',
      },
    ],
    advantages: [
      'Two independent O(n log n) methods that cross-check each other',
      'Connects sorting (Merge Sort) with order-statistic trees (Fenwick)',
      'Handles negatives, duplicates, and large values via compression',
    ],
    limitations: [
      'Brute force is too slow for large n',
      'Optimized methods need O(n) auxiliary memory',
      'Fenwick ranking assumes a total order and safe integer coordinates in JS',
    ],
    complexityNote:
      'Brute force is Θ(n²). Merge Sort and Fenwick + compression are O(n log n) time and O(n) extra space. Equal values never count. Summing the result equals the inversion count.',
    availability: 'available',
    href: '/learn/count-smaller-elements',
    hrefLabel: 'Learn Counting Smaller Elements',
    accent: 'violet',
  },
]

export const structureScenarios: StructureScenario[] = [
  {
    id: 'indexed-access',
    need: 'Need fast indexed access',
    structureId: 'arrays',
    structureName: 'Array',
    rationale:
      'An index maps directly to a slot, so random access is typically constant time.',
  },
  {
    id: 'local-splice',
    need: 'Need frequent insertion or deletion around known linked nodes',
    structureId: 'linked-lists',
    structureName: 'Linked List',
    rationale:
      'With a node reference, local pointer updates avoid shifting a whole contiguous block.',
  },
  {
    id: 'lifo',
    need: 'Need last-in, first-out behavior',
    structureId: 'stacks',
    structureName: 'Stack',
    rationale:
      'Push and pop at one end match undo stacks, nesting, and depth-first patterns.',
  },
  {
    id: 'fifo',
    need: 'Need first-in, first-out behavior',
    structureId: 'queues',
    structureName: 'Queue',
    rationale:
      'Enqueue at the back and dequeue from the front preserve arrival order for scheduling and BFS.',
  },
  {
    id: 'bounded-fifo',
    need: 'Need FIFO with a fixed memory budget and slot reuse',
    structureId: 'circular-queues',
    structureName: 'Circular Queue',
    rationale:
      'A ring buffer wraps indices with modulo arithmetic so dequeued slots can be reused without shifting.',
  },
  {
    id: 'both-ends',
    need: 'Need to insert or remove efficiently at both ends',
    structureId: 'deques',
    structureName: 'Deque',
    rationale:
      'A double-ended queue supports push/pop at front and rear — useful for sliding windows and flexible buffers.',
  },
  {
    id: 'key-lookup',
    need: 'Need fast average key-based lookup',
    structureId: 'hash-tables',
    structureName: 'Hash Table',
    rationale:
      'Hashing maps keys to buckets so average insert and lookup stay near constant time.',
  },
  {
    id: 'hierarchy',
    need: 'Need hierarchical relationships',
    structureId: 'trees',
    structureName: 'Tree',
    rationale:
      'Parent–child links model nested data such as file systems and org charts.',
  },
  {
    id: 'balanced-ordered',
    need: 'Need ordered data with guaranteed logarithmic height',
    structureId: 'avl-trees',
    structureName: 'AVL Tree',
    rationale:
      'AVL rotations keep |balance factor| ≤ 1 so search and updates stay O(log n) even for adversarial insert orders.',
  },
  {
    id: 'ordered-map-library',
    need: 'Need an ordered map/set like many language libraries',
    structureId: 'red-black-trees',
    structureName: 'Red-Black Tree',
    rationale:
      'Red-Black color invariants keep height O(log n) with a bounded number of rotations — a common backbone for ordered maps and sets.',
  },
  {
    id: 'priority',
    need: 'Need priority-based retrieval',
    structureId: 'priority-queues',
    structureName: 'Priority Queue',
    rationale:
      'A priority queue removes the next item by urgency; a heap is the usual O(log n) implementation.',
  },
  {
    id: 'relationships',
    need: 'Need to represent relationships between entities',
    structureId: 'graphs',
    structureName: 'Graph',
    rationale:
      'Vertices and edges capture arbitrary connections beyond a single hierarchy.',
  },
  {
    id: 'prefix',
    need: 'Need efficient prefix-based string lookup',
    structureId: 'tries',
    structureName: 'Trie',
    rationale:
      'Shared prefix paths make autocomplete-style queries proportional to key length.',
  },
  {
    id: 'online-connectivity',
    need: 'Need online “same group?” queries after merges',
    structureId: 'union-find',
    structureName: 'Union-Find',
    rationale:
      'Disjoint sets answer connectivity after a stream of unions in nearly constant amortized time.',
  },
  {
    id: 'dynamic-prefix-sums',
    need: 'Need prefix / range sums with point updates',
    structureId: 'fenwick-trees',
    structureName: 'Fenwick Trees',
    rationale:
      'Binary Indexed Trees answer prefix and range sums in O(log n) after point updates using lowbit walks — ideal for frequency tables.',
  },
  {
    id: 'range-updates',
    need: 'Need range queries with point updates',
    structureId: 'segment-trees',
    structureName: 'Segment Trees',
    rationale:
      'Interval nodes answer sum/min/max over ranges in O(log n) while point updates refresh only one root-to-leaf path.',
  },
  {
    id: 'range-range-updates',
    need: 'Need range updates (add/assign) with range queries',
    structureId: 'lazy-propagation',
    structureName: 'Lazy Propagation',
    rationale:
      'Pending tags on fully covered nodes keep range addition and assignment at O(log n) without visiting every leaf.',
  },
  {
    id: 'static-rmq',
    need: 'Need static range minimum / maximum / GCD in O(1)',
    structureId: 'sparse-tables',
    structureName: 'Sparse Tables',
    rationale:
      'Power-of-two preprocessing answers idempotent range queries with two overlapping intervals after O(n log n) build — ideal when the array never changes.',
  },
  {
    id: 'sqrt-range-queries',
    need: 'Need simple O(√n) range sums / minima with point updates',
    structureId: 'sqrt-decomposition',
    structureName: 'Square Root Decomposition',
    rationale:
      'Block aggregates answer inclusive range queries in about O(√n) and keep point updates local — a practical middle ground when Segment Trees feel heavy.',
  },
  {
    id: 'offline-range-queries',
    need: 'Need to answer many offline range queries efficiently',
    structureId: 'mos-algorithm',
    structureName: "Mo's Algorithm",
    rationale:
      'Sorting queries by block order and moving pointers incrementally answers q static queries in about O((n+q)√n) when add/remove is cheap.',
  },
  {
    id: 'sparse-value-ranks',
    need: 'Need compact ranks for large or sparse coordinates',
    structureId: 'coordinate-compression',
    structureName: 'Coordinate Compression',
    rationale:
      'Sorting unique values and assigning dense indices shrinks Fenwick / Segment Tree universes from max-value size down to distinct-count size.',
  },
  {
    id: 'count-inversions',
    need: 'Need to count out-of-order pairs efficiently',
    structureId: 'inversion-count',
    structureName: 'Counting Inversions',
    rationale:
      'Merge Sort counts cross inversions during merges, or a Fenwick frequency tree over compressed ranks answers strictly-smaller queries right-to-left in O(n log n).',
  },
  {
    id: 'count-smaller-to-the-right',
    need: 'Need per-index counts of strictly smaller values to the right',
    structureId: 'count-smaller-elements',
    structureName: 'Counting Smaller Elements to the Right',
    rationale:
      'Indexed Merge Sort adds already-moved right-half counts, or a Fenwick frequency tree over compressed ranks answers strictly-smaller queries right-to-left. The result is the per-index form of inversion counting.',
  },
]

export const dataStructureLearningPath: DataStructureLearningStep[] = [
  {
    id: 'fundamentals',
    title: 'Data Structure Fundamentals',
    description:
      'Learn what data structures are, how they differ from algorithms, and how organization affects efficiency.',
    availability: 'available',
    href: '/data-structures#what-is',
  },
  {
    id: 'arrays-memory',
    title: 'Arrays and Memory Concepts',
    description:
      'Understand contiguous storage, indexing, and the array/string patterns used in real problems.',
    availability: 'available',
    href: '/algorithms/array-string',
  },
  {
    id: 'linked-lists',
    title: 'Linked Lists',
    description:
      'Walk node-based linking, traversal, and when pointer updates beat array shifts.',
    availability: 'available',
    href: '/learn/singly-linked-list',
  },
  {
    id: 'stacks-queues',
    title: 'Stacks and Queues',
    description:
      'Practice LIFO stacks, FIFO queues, circular ring buffers, and double-ended deques for undo, scheduling, and flexible end access.',
    availability: 'available',
    href: '/learn/stack',
  },
  {
    id: 'hash-tables',
    title: 'Hash Tables',
    description:
      'Learn key–value hashing, collisions, separate chaining, and load factor—then apply maps in frequency and anagram lessons.',
    availability: 'available',
    href: '/learn/hash-table',
  },
  {
    id: 'trees-heaps',
    title: 'Trees, Heaps, and Priority Queues',
    description:
      'Start with Binary Search Tree, continue to AVL and Red-Black, then Heap mechanics, Priority Queue, Trie, Fenwick Tree for dynamic prefix sums, Segment Tree for range queries with point updates, Lazy Propagation for range updates, Sparse Table for static O(1) idempotent queries, Square Root Decomposition for simple O(√n) block-based range work, Mo’s Algorithm for offline queries, Coordinate Compression for ranking sparse values, Counting Inversions with Merge Sort or Fenwick + compression, and Counting Smaller Elements to the Right as the per-index form of that count.',
    availability: 'available',
    href: '/learn/binary-search-tree',
  },
  {
    id: 'graphs',
    title: 'Graphs',
    description:
      'Model relationships with vertices and edges, then continue to BFS, DFS, Dijkstra, Bellman-Ford, Floyd-Warshall, topological sorting, cycle detection, MST, and Union-Find.',
    availability: 'available',
    href: '/learn/graph',
  },
  {
    id: 'specialized',
    title: 'Specialized Structures such as Tries',
    description:
      'Explore prefix trees for autocomplete-style string dictionaries once the core structures click. Union-Find lives on the graphs path after MST. Fenwick Trees cover dynamic prefix sums; Segment Trees add general range aggregates; Lazy Propagation extends them to range updates; Sparse Tables answer static min / max / GCD in O(1); Square Root Decomposition offers simple O(√n) block queries with updates; Mo’s Algorithm reorders offline queries with the same √n block idea; Coordinate Compression ranks sparse values; Counting Inversions applies Merge Sort and Fenwick ranking to out-of-order pairs; Counting Smaller Elements to the Right reports those pairs per index.',
    availability: 'available',
    href: '/learn/trie',
  },
]

/** Routes that are placeholders without real learning content—never treat as available. */
export const PLACEHOLDER_DATA_STRUCTURE_ROUTES = [
  '/data-structures/linked-list',
] as const

export function getDataStructureById(
  id: DataStructureId,
): DataStructure | undefined {
  return dataStructures.find((structure) => structure.id === id)
}

export function getAvailableDataStructures(): DataStructure[] {
  return dataStructures.filter(
    (structure) => structure.availability === 'available',
  )
}

export function getComingSoonDataStructures(): DataStructure[] {
  return dataStructures.filter(
    (structure) => structure.availability === 'coming-soon',
  )
}

export function getAvailableLearningSteps(): DataStructureLearningStep[] {
  return dataStructureLearningPath.filter(
    (step) => step.availability === 'available' && Boolean(step.href),
  )
}

/** First concrete learning destination for the hub primary CTA. */
export function getDataStructuresStartHref(): string {
  const arraysStep = dataStructureLearningPath.find(
    (step) => step.id === 'arrays-memory' && step.href,
  )
  return arraysStep?.href ?? '/algorithms/array-string'
}
