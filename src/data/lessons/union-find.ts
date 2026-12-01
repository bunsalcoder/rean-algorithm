import type { Lesson } from './types'

export const unionFind: Lesson = {
  slug: 'union-find',
  title: 'Disjoint Set Union (Union-Find)',
  description:
    'Master Disjoint Set Union: parents, roots, find, union, connected, path compression, union by rank and size, α(n) complexity, and how DSU powers cycle detection and Kruskal’s MST.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '45 min',
  tags: [
    'Data Structures',
    'Union-Find',
    'Disjoint Set Union',
    'DSU',
    'Path Compression',
    'Union by Rank',
    'Graph Algorithms',
    'Intermediate',
  ],

  objectives: [
    'Explain what a disjoint set is and why Union-Find maintains groups.',
    'Describe parent pointers, roots, and representatives in the forest model.',
    'Implement and visualize find, union, and connected.',
    'Compare naive Union-Find with path compression and union by rank or size.',
    'State complexities from O(n) worst case down to nearly O(α(n)) amortized.',
    'Connect DSU to undirected cycle detection and Kruskal’s Minimum Spanning Tree.',
    'Recognize practical uses: connectivity, friend groups, equivalence, and dynamic grouping.',
  ],

  overview: [
    'Disjoint Set Union (DSU), also called Union-Find, tracks a partition of elements into non-overlapping groups. Two elements are in the same set exactly when they share the same representative (root).',
    'The structure is a forest of trees. Every node stores a parent pointer. A root points to itself and represents its whole component. find(x) climbs to that root; union(a, b) merges two trees when their roots differ; connected(a, b) compares roots.',
    'Without care, trees can become tall and finds get slow. Path compression flattens paths during find. Union by rank or size keeps trees shallow when merging. Together they make a long sequence of operations practically constant time — O(α(n)) amortized, where α grows slower than any iterated logarithm for realistic n.',
    'You already met this structure in Cycle Detection (/learn/cycle-detection) and Kruskal’s MST (/learn/minimum-spanning-tree). This lesson is the deep dive: interactive forest views, optimization modes, and the same TypeScript UnionFind module those lessons reuse.',
  ],

  whyItMatters: [
    'Many problems ask “are these two things in the same group?” after a stream of merges — networks, friend circles, clustering, and equivalence classes.',
    'Kruskal’s algorithm needs a fast “would this edge close a cycle?” test; DSU answers in nearly constant time per edge.',
    'Understanding path compression and union by rank/size turns a fragile O(n) structure into one of the most efficient tools in competitive programming and graph algorithms.',
  ],

  visualization: {
    title: 'Watch the forest merge, compress, and stay shallow',
    description:
      'Initialize elements, run find / union / connected, switch optimization modes, and step through immutable snapshots. Presets cover isolated nodes, two groups, tall naive trees, path compression, and union by rank or size.',
    type: 'union-find',
  },

  steps: [
    {
      title: 'What is Disjoint Set Union?',
      description:
        'A disjoint-set structure maintains a collection of non-empty sets that never share an element. Every element belongs to exactly one set. Union-Find is the classic API for that structure: find which set an element is in, and union two sets into one.',
    },
    {
      title: 'What does Union-Find mean?',
      description:
        '“Find” returns the representative (root) of an element’s set. “Union” merges the sets of two elements. “Connected” is the boolean shortcut find(a) === find(b). The name highlights the two mutating / querying operations learners implement first.',
    },
    {
      title: 'Elements, sets, and representatives',
      description:
        'Start with elements 0…n−1. Initially each element is alone: parent[i] = i, so every node is its own root. After unions, a set is the collection of nodes that climb to the same root. That root is the set’s representative.',
    },
    {
      title: 'Parent pointers and the forest',
      description:
        'Store one parent per element. Edges in the visualization point from a node to its parent (toward the root). The whole structure is a forest — many trees, one per component. Two elements are connected iff they share a root.',
    },
    {
      title: 'The find() operation',
      description:
        'find(x) follows parent[x], parent[parent[x]], … until it reaches a node whose parent is itself. That node is the root. With path compression enabled, every visited node is then pointed directly at the root so later finds are shorter.',
    },
    {
      title: 'The union() operation',
      description:
        'union(a, b) finds both roots. If they match, the sets are already one — return false. Otherwise attach one root under the other. Naive attach always links the same way; union by rank or size chooses which root survives to keep trees shallow.',
    },
    {
      title: 'The connected() operation',
      description:
        'connected(a, b) is find(a) === find(b). It answers “same component?” without exposing the representative. Kruskal and undirected cycle detection use this test on edge endpoints.',
    },
    {
      title: 'Naive Union-Find',
      description:
        'Without balancing, repeated unions can form a long chain. Each find then walks O(n) parents. The “Tall naive tree” preset builds a spine so you can see how costly climbs become.',
    },
    {
      title: 'Path compression',
      description:
        'During find, after the root is known, set parent[u] = root for every u on the climb. The tree flattens. Future queries on those nodes jump straight to the representative. Try the path-compression preset: find(0) on a tall chain and watch parents rewrite.',
    },
    {
      title: 'Union by rank',
      description:
        'Rank is an approximate tree height. Always attach the lower-rank root under the higher-rank root. When ranks are equal, attach one under the other and increment the survivor’s rank. This keeps height O(log n) even without compression.',
    },
    {
      title: 'Union by size',
      description:
        'Track each root’s component size. Attach the smaller tree under the larger and add the sizes. Like rank, this prevents a tiny tree from becoming the parent of a huge one. Compare the “Union by size” and “Union by rank” presets.',
    },
    {
      title: 'Complexity and α(n)',
      description:
        'Naive find/union can be Θ(n). Rank or size alone gives O(log n). Path compression plus rank or size yields amortized nearly O(α(n)) per operation — α, the inverse Ackermann function, is ≤ 4 for any practical n, so treat it as constant.',
    },
    {
      title: 'Applications',
      description:
        'Network connectivity, friend groups, connected components under online merges, undirected cycle detection, Kruskal’s MST, dynamic clustering, and equivalence relations all reduce to “same set?” after unions.',
    },
  ],

  thinkingGuide: {
    title: 'Think in “climb to root → merge roots → keep trees flat”',
    description:
      'Before coding, rehearse the forest story on a tiny parent array.',
    steps: [
      'Initialize parent[i] = i (and rank 0 or size 1).',
      'find: climb until parent[x] === x; optionally compress the path.',
      'union: find both roots; if equal, stop; else attach by your strategy.',
      'connected: compare the two finds.',
      'Ask which optimizations you need — demos may turn them off; production usually wants compression + rank or size.',
    ],
  },

  complexity: {
    time: {
      best: 'O(α(n)) amortized',
      average: 'O(α(n)) amortized',
      worst: 'O(n) naive / O(log n) rank|size',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Naive Union-Find (no compression, no balancing): find and union are O(n) in the worst case when trees become chains.',
        'Union by rank or size alone: tree height is O(log n), so operations are O(log n).',
        'Path compression + union by rank or size: a sequence of m operations on n elements is O(m · α(n)).',
        'α(n) grows so slowly that for all realistic n it is effectively constant.',
      ],
      space: [
        'Parent array (or map) of size n.',
        'Optional rank or size array of size n — this lesson’s production default stores both for educational snapshots, but only one guides the merge policy.',
      ],
    },
  },

  commonMistakes: {
    description:
      'These mistakes break connectivity answers or quietly ruin performance.',
    mistakes: [
      {
        title: 'Forgetting to find roots before comparing or linking',
        explanation:
          'Always merge roots, not arbitrary nodes. Linking a mid-tree node can corrupt the forest and make connected lie.',
      },
      {
        title: 'Using Union-Find for general directed cycles',
        explanation:
          'DSU tracks undirected connectivity. Directed cycles need DFS with a recursion stack — see Cycle Detection.',
      },
      {
        title: 'Skipping path compression and then blaming the API',
        explanation:
          'A correct but naive find is still slow on tall trees. Enable compression (and rank/size) for production graphs.',
      },
      {
        title: 'Updating rank on every node',
        explanation:
          'Only the surviving root’s rank may increase, and only when two equal-rank roots merge.',
      },
      {
        title: 'Mutating historical visualization states',
        explanation:
          'Educational snapshots must be immutable copies. Playback scrubbing must not rewrite earlier parent arrays.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Where this module is reused',
    eyebrow: 'INTEGRATION',
    description:
      'Rean Algorithm keeps one UnionFind implementation for lessons that need disjoint sets.',
    items: [
      {
        title: 'Cycle Detection',
        description:
          'Undirected Union-Find walks edges once. If both endpoints already share a root, that edge closes a cycle; otherwise the sets are united. Deep dive: /learn/cycle-detection.',
      },
      {
        title: 'Kruskal’s MST',
        description:
          'After sorting edges by weight, Kruskal accepts an edge only when connected(u, v) is false, then unions the endpoints. Same DSU, same same-set test: /learn/minimum-spanning-tree.',
      },
      {
        title: 'Connected components',
        description:
          'After processing all relationship edges, getComponentsCount() (or counting distinct roots) is the number of components.',
      },
    ],
  },

  pseudocode: `function makeSet(n):
  parent = [0, 1, ..., n-1]
  rank   = [0, 0, ..., 0]      // or size = [1, 1, ..., 1]
  return parent, rank

function find(x):                 // with path compression
  if parent[x] != x:
    parent[x] = find(parent[x])
  return parent[x]

function union(a, b):             // by rank
  ra = find(a)
  rb = find(b)
  if ra == rb: return false
  if rank[ra] < rank[rb]:
    parent[ra] = rb
  else if rank[ra] > rank[rb]:
    parent[rb] = ra
  else:
    parent[rb] = ra
    rank[ra] = rank[ra] + 1
  return true

function connected(a, b):
  return find(a) == find(b)`,

  code: {
    python: `class UnionFind:
    def __init__(self, n: int):
        self.parent = list(range(n))
        self.rank = [0] * n
        self.components = n

    def find(self, x: int) -> int:
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            self.parent[ra] = rb
        elif self.rank[ra] > self.rank[rb]:
            self.parent[rb] = ra
        else:
            self.parent[rb] = ra
            self.rank[ra] += 1
        self.components -= 1
        return True

    def connected(self, a: int, b: int) -> bool:
        return self.find(a) == self.find(b)


dsu = UnionFind(6)
dsu.union(0, 1)
dsu.union(2, 3)
dsu.union(1, 2)
print(dsu.connected(0, 3))  # True
print(dsu.components)       # 3
`,
    javascript: `class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.rank = Array(n).fill(0)
    this.components = n
  }

  find(x) {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x])
    }
    return this.parent[x]
  }

  union(a, b) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra === rb) return false
    if (this.rank[ra] < this.rank[rb]) this.parent[ra] = rb
    else if (this.rank[ra] > this.rank[rb]) this.parent[rb] = ra
    else {
      this.parent[rb] = ra
      this.rank[ra] += 1
    }
    this.components -= 1
    return true
  }

  connected(a, b) {
    return this.find(a) === this.find(b)
  }
}

const dsu = new UnionFind(6)
dsu.union(0, 1)
dsu.union(2, 3)
dsu.union(1, 2)
console.log(dsu.connected(0, 3)) // true
console.log(dsu.components) // 3
`,
    typescript: `class UnionFind {
  private readonly parent: number[]
  private readonly rank: number[]
  private components: number

  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.rank = Array(n).fill(0)
    this.components = n
  }

  find(x: number): number {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x])
    }
    return this.parent[x]
  }

  union(a: number, b: number): boolean {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra === rb) return false
    if (this.rank[ra] < this.rank[rb]) this.parent[ra] = rb
    else if (this.rank[ra] > this.rank[rb]) this.parent[rb] = ra
    else {
      this.parent[rb] = ra
      this.rank[ra] += 1
    }
    this.components -= 1
    return true
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b)
  }

  getComponentsCount(): number {
    return this.components
  }
}

const dsu = new UnionFind(6)
dsu.union(0, 1)
dsu.union(2, 3)
dsu.union(1, 2)
console.log(dsu.connected(0, 3)) // true
console.log(dsu.getComponentsCount()) // 3
`,
  },

  whenToUse: [
    'You need online merges and “same group?” queries (connectivity, clustering, friend groups).',
    'You are implementing Kruskal’s MST or undirected cycle checks on a stream of edges.',
    'You model equivalence relations that grow by uniting classes.',
    'You want nearly constant-time set operations after enabling compression + rank/size.',
  ],

  whenNotToUse: [
    'You need directed cycle detection — use DFS coloring (/learn/cycle-detection).',
    'You need shortest paths — use BFS, Dijkstra, Bellman-Ford, or Floyd-Warshall.',
    'You only need a one-shot connected-components scan of a static graph — DFS/BFS may be simpler.',
    'You need to split sets again (DSU is merge-only in the classic form).',
  ],

  keyTakeaways: [
    'DSU partitions elements into disjoint sets represented by tree roots.',
    'find climbs to the root; union merges roots; connected compares roots.',
    'Path compression flattens finds; union by rank or size keeps merges balanced.',
    'With both optimizations, cost is amortized O(α(n)) — practically constant.',
    'The same UnionFind module drives Cycle Detection and Kruskal in this platform.',
    'Never mutate historical visualization snapshots when animating steps.',
  ],

  previousLesson: {
    title: 'Minimum Spanning Tree: Kruskal & Prim',
    href: '/learn/minimum-spanning-tree',
  },

  nextLesson: {
    title: 'Trie (Prefix Tree)',
    href: '/learn/trie',
  },

  categoryHref: '/data-structures',
}
