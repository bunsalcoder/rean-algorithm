import type { Lesson } from './types'

export const minimumSpanningTree: Lesson = {
  slug: 'minimum-spanning-tree',
  title: 'Minimum Spanning Tree: Kruskal & Prim',
  description:
    'Learn Minimum Spanning Trees with Kruskal’s and Prim’s algorithms: edge selection, cycle prevention, Union-Find, priority queues, and an interactive comparison playground.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '55 min',
  tags: [
    'Graph Algorithms',
    'Minimum Spanning Tree',
    'Kruskal',
    'Prim',
    'Union-Find',
    'Priority Queue',
    'Intermediate',
  ],

  objectives: [
    'Define a spanning tree and a minimum spanning tree on a connected undirected weighted graph.',
    'List the key MST properties: V − 1 edges, no cycles, minimum total weight, and possible ties.',
    'Run Kruskal’s Algorithm: sort edges, accept if endpoints are in different Union-Find sets, reject cycle-forming edges.',
    'Run Prim’s Algorithm: grow a tree from a start vertex using a min priority queue of candidate edges.',
    'Explain cycle prevention with Union-Find (Kruskal) and visited-set checks (Prim).',
    'Compare Kruskal vs Prim on the same graph and read total weight, selected edges, and internal structures.',
    'Handle equal weights, negative weights, single vertices, empty graphs, and disconnected forests.',
    'State time and space complexity for both algorithms and name the graph/heap assumptions.',
  ],

  overview: [
    'A spanning tree of a connected undirected graph is a subset of edges that connects every vertex, uses exactly V − 1 edges, and contains no cycles. Among all spanning trees, a minimum spanning tree (MST) has the smallest possible total edge weight. When several edges share a weight, more than one MST can exist; this lesson uses deterministic tie-breaking so visualizations stay consistent.',
    'Kruskal’s Algorithm sorts every edge by increasing weight and adds an edge when its endpoints belong to different Union-Find components — the same “same set means a cycle” test from Cycle Detection (/learn/cycle-detection). Prim’s Algorithm grows one connected tree from a chosen start vertex by always taking the lightest edge that leaves the current tree, using a min priority queue (/learn/priority-queue).',
    'Both algorithms need an undirected weighted graph from the Graph lesson (/learn/graph). Directed graphs are rejected with a clear message. Negative edge weights are allowed for MSTs (unlike Dijkstra). On a disconnected graph there is no single spanning tree; both algorithms report a minimum spanning forest instead.',
    'The playground lets you edit vertices and weights, load samples (connected, several trees, equal weights, disconnected, negative), switch Kruskal/Prim, pick Prim’s start vertex, and scrub immutable steps for sorted edges, Union-Find tables, frontier queues, selected and rejected edges, and total weight.',
  ],

  whyItMatters: [
    'Connecting sites at minimum cable, wire, or road cost is the classic MST story: pay for links that join separate components, skip links that only reinforce an existing connection.',
    'Kruskal teaches global edge ordering plus disjoint-set cycle checks. Prim teaches growing a frontier with a priority queue — the same heap idea Dijkstra uses for distances.',
    'Knowing when the answer is a forest (disconnected input) prevents treating a partial tree as if every vertex were linked.',
  ],

  visualization: {
    title: 'Watch Kruskal and Prim build the same MST',
    description:
      'Load a sample or edit a weighted undirected graph. Switch Kruskal vs Prim, choose Prim’s start vertex, then step through selected edges, rejected edges, Union-Find components, priority-queue candidates, and total MST weight. Previous restores the earlier immutable snapshot.',
    type: 'minimum-spanning-tree',
  },

  steps: [
    {
      title: 'What is a Spanning Tree?',
      description:
        'Take a connected undirected graph. A spanning tree keeps every vertex and enough edges to connect them, but no more: if you add one extra edge you create a cycle, and if you remove one tree edge the graph falls into two pieces. Formally: the subgraph includes all V vertices, exactly V − 1 edges, and is acyclic (hence connected). Isolated vertices with no edges are a trivial forest of single-vertex trees.',
    },
    {
      title: 'What is a Minimum Spanning Tree?',
      description:
        'Among all spanning trees of a weighted undirected graph, an MST is one whose sum of edge weights is smallest. The set of edges may not be unique when ties exist, but the minimum total weight is unique for a given graph. Educational samples in this lesson pick one deterministic MST when several are optimal.',
    },
    {
      title: 'Connected and Weighted Graphs',
      description:
        'MST algorithms assume undirected edges with numeric weights (cost, length, latency). The graph should be connected if you want a single spanning tree. Weights may be zero or negative here — MST correctness does not require non-negative weights the way Dijkstra does. Directed graphs are out of scope for this lesson’s definition; the playground rejects directed mode with an explicit wrong-mode status.',
    },
    {
      title: 'Properties of an MST',
      description:
        'Remember five facts: (1) every vertex appears; (2) there are exactly V − 1 edges on a connected graph; (3) there are no cycles; (4) the total weight is minimum among spanning trees; (5) equal weights can yield multiple valid MSTs. Cut and cycle properties justify greedy edge choices, but you can follow Kruskal and Prim step by step without proving those theorems first.',
    },
    {
      title: 'Why MSTs Matter',
      description:
        'Any time you must link locations and pay per link, an MST is the cheapest way to keep one connected network without redundant paid edges. Classroom examples include laying cable between buildings, sketching a low-cost road backbone, or connecting sensors — small graphs, not claims about real city infrastructure.',
    },
    {
      title: "Kruskal's Algorithm",
      description:
        'Sort all undirected edges by increasing weight (break ties by endpoint ids). Walk that list. For each edge, ask Union-Find whether the endpoints already share a component. If they do, reject the edge (it would cycle). If not, accept it and union the components. Stop when V − 1 edges are accepted or the list ends. On a disconnected graph you finish with fewer than V − 1 edges and a forest.',
    },
    {
      title: "Prim's Algorithm",
      description:
        'Pick a start vertex and place it in the tree. Put every edge from the tree to an outsider into a min priority queue. Repeatedly extract the lightest candidate whose far endpoint is still unvisited, add that edge, mark the endpoint visited, and enqueue its edges to remaining outsiders. Stale queue entries that point into the tree are skipped. If the queue empties while vertices remain, resume at the next unvisited vertex to build a forest.',
    },
    {
      title: 'Edge Selection',
      description:
        'Kruskal selects globally: the next edge is always the lightest remaining edge in the whole graph that does not close a cycle. Prim selects locally to the growing tree: the next edge is the lightest edge with one end inside the tree and one end outside. Both greedily keep the invariant that the selected edges are part of some MST (or MSF).',
    },
    {
      title: 'Cycle Prevention',
      description:
        'A spanning tree cannot contain a cycle. Kruskal prevents cycles with the Union-Find same-set test before accepting an edge. Prim prevents cycles by never adding an edge whose both ends are already visited — the far endpoint must be new. Rejected edges appear in the playground so you can see which links were considered and discarded.',
    },
    {
      title: 'Union-Find Integration',
      description:
        'Kruskal reuses the Union-Find structure from Cycle Detection (/learn/cycle-detection): find with path compression, union by rank, and a components counter. Accepting an edge decreases the component count by one. When one component remains and V − 1 edges are selected, the MST is complete. The parent/rank table in the visualization is the live DSU snapshot for that step. For a full DSU lesson — naive trees, path compression demos, and union by size — see /learn/union-find.',
    },
    {
      title: 'Priority Queue Integration',
      description:
        'Prim uses the min priority queue from /learn/priority-queue. Priority is edge weight; equal weights keep FIFO order from the heap’s sequence numbers, which makes runs deterministic. Like Dijkstra in this project, the heap has no decrease-key: newer better candidates are enqueued and older entries are ignored when dequeued if the destination is already in the tree.',
    },
    {
      title: 'Time and Space Complexity',
      description:
        'Kruskal is dominated by sorting: O(E log E) time (Union-Find operations are nearly O(E α(V))). Space is O(V + E) for the graph, edge list, and DSU. Prim with an adjacency list and a binary heap (lazy duplicates) is O(E log V) time and O(V + E) space. Quote the representation: a matrix or a different heap changes the bound. Sorting E edges is often written O(E log E); since E < V², that is also O(E log V) up to constants.',
    },
    {
      title: 'Real-world Applications',
      description:
        'Educational sketches: connecting houses with the cheapest total cable, linking substations with the least wire length, drafting a road network that reaches every town without redundant paid segments, planning a telecom backbone between sites, or joining distributed offices at minimum leased-line cost. Always treat these as small textbook graphs — the algorithms minimize total edge weight under the spanning-tree constraints, nothing more.',
    },
  ],

  thinkingGuide: {
    title: 'How to compare Kruskal and Prim by hand',
    description:
      'Use the same undirected weighted graph for both algorithms, then compare totals and edge counts.',
    steps: [
      'Confirm the graph is undirected and weighted. If it is directed, stop. If it is disconnected, expect a forest.',
      'Run Kruskal: sort edges by weight (then endpoints), accept or reject with Union-Find until V − 1 edges or the list ends.',
      'Run Prim: start at a vertex, grow with the lightest leaving edge from the priority queue, and resume components if needed.',
      'Check the answers: totals must match on a connected graph; edge sets may differ on ties; a tree has exactly V − 1 edges.',
    ],
  },

  complexity: {
    time: {
      best: 'O(E log E) Kruskal · O(E log V) Prim',
      average: 'O(E log E) Kruskal · O(E log V) Prim',
      worst: 'O(E log E) Kruskal · O(E log V) Prim',
    },
    space: 'O(V + E)',
    notes: {
      time: [
        'Kruskal: sorting edges dominates; Union-Find is nearly O(E α(V)).',
        'Prim (adjacency list + binary heap with lazy duplicates): O(E log V).',
        'Complexity depends on graph representation and priority-queue implementation.',
      ],
      space: [
        'Graph storage, selected/rejected edge lists, DSU arrays (Kruskal), and the frontier heap (Prim).',
      ],
    },
  },

  pseudocode: `Kruskal(graph):
  if graph is directed: reject
  sort edges by (weight, from, to)
  dsu ← UnionFind(all vertices)
  mst ← []
  for edge (u, v, w) in sorted edges:
    if dsu.find(u) ≠ dsu.find(v):
      mst.append(edge)
      dsu.union(u, v)
      if |mst| = |V| - 1: break
  return mst  // forest if components remain

Prim(graph, start):
  if graph is directed: reject
  visited ← {start}
  pq ← min-priority-queue of edges leaving start
  mst ← []
  while unvisited vertices remain:
    while pq not empty:
      (u, v, w) ← pq.extractMin()
      if v visited: reject; continue
      mst.append((u, v, w))
      mark v visited
      enqueue edges from v to unvisited neighbors
    if unvisited remain: seed next unvisited vertex
  return mst
`,

  code: {
    python: `from dataclasses import dataclass


@dataclass(frozen=True)
class Edge:
    u: str
    v: str
    w: float


class UnionFind:
    def __init__(self, vertices):
        self.parent = {v: v for v in vertices}
        self.rank = {v: 0 for v in vertices}

    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, a, b):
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
        return True


def kruskal(vertices, edges):
    ordered = sorted(edges, key=lambda e: (e.w, e.u, e.v))
    dsu = UnionFind(vertices)
    mst = []
    for edge in ordered:
        if dsu.union(edge.u, edge.v):
            mst.append(edge)
            if len(mst) == len(vertices) - 1:
                break
    return mst


def prim(adj, start):
    import heapq
    visited = {start}
    heap = []
    seq = 0
    for nxt, weight in sorted(adj[start], key=lambda item: item[0]):
        heapq.heappush(heap, (weight, seq, start, nxt))
        seq += 1
    mst = []
    while heap or len(visited) < len(adj):
        if not heap:
            nxt = next(v for v in adj if v not in visited)
            visited.add(nxt)
            for to, weight in sorted(adj[nxt], key=lambda item: item[0]):
                if to not in visited:
                    heapq.heappush(heap, (weight, seq, nxt, to))
                    seq += 1
            continue
        weight, _, frm, to = heapq.heappop(heap)
        if to in visited:
            continue
        mst.append(Edge(frm, to, weight))
        visited.add(to)
        for nxt, w in sorted(adj[to], key=lambda item: item[0]):
            if nxt not in visited:
                heapq.heappush(heap, (w, seq, to, nxt))
                seq += 1
    return mst
`,
    javascript: `function kruskal(vertices, edges) {
  const ordered = [...edges].sort((a, b) =>
    a.w !== b.w ? a.w - b.w : a.u !== b.u ? (a.u < b.u ? -1 : 1) : a.v < b.v ? -1 : a.v > b.v ? 1 : 0,
  )
  const parent = Object.fromEntries(vertices.map((v) => [v, v]))
  const rank = Object.fromEntries(vertices.map((v) => [v, 0]))
  const find = (x) => {
    if (parent[x] !== x) parent[x] = find(parent[x])
    return parent[x]
  }
  const union = (a, b) => {
    const ra = find(a)
    const rb = find(b)
    if (ra === rb) return false
    if (rank[ra] < rank[rb]) parent[ra] = rb
    else if (rank[ra] > rank[rb]) parent[rb] = ra
    else {
      parent[rb] = ra
      rank[ra] += 1
    }
    return true
  }
  const mst = []
  for (const edge of ordered) {
    if (union(edge.u, edge.v)) {
      mst.push(edge)
      if (mst.length === vertices.length - 1) break
    }
  }
  return mst
}

function prim(adj, start) {
  const visited = new Set([start])
  const heap = []
  let seq = 0
  const push = (w, from, to) => {
    heap.push({ w, seq: seq++, from, to })
    heap.sort((a, b) => (a.w !== b.w ? a.w - b.w : a.seq - b.seq))
  }
  for (const [to, w] of [...adj[start]].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    push(w, start, to)
  }
  const mst = []
  while (visited.size < Object.keys(adj).length) {
    while (heap.length && visited.has(heap[0].to)) heap.shift()
    if (!heap.length) {
      const next = Object.keys(adj).find((v) => !visited.has(v))
      visited.add(next)
      for (const [to, w] of [...adj[next]].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
        if (!visited.has(to)) push(w, next, to)
      }
      continue
    }
    const { w, from, to } = heap.shift()
    mst.push({ u: from, v: to, w })
    visited.add(to)
    for (const [nxt, weight] of [...adj[to]].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      if (!visited.has(nxt)) push(weight, to, nxt)
    }
  }
  return mst
}
`,
    typescript: `type Edge = { readonly u: string; readonly v: string; readonly w: number }

export function kruskal(
  vertices: readonly string[],
  edges: readonly Edge[],
): Edge[] {
  const ordered = [...edges].sort((a, b) => {
    if (a.w !== b.w) return a.w - b.w
    if (a.u !== b.u) return a.u < b.u ? -1 : 1
    if (a.v !== b.v) return a.v < b.v ? -1 : 1
    return 0
  })
  const parent: Record<string, string> = Object.fromEntries(
    vertices.map((vertex) => [vertex, vertex]),
  )
  const rank: Record<string, number> = Object.fromEntries(
    vertices.map((vertex) => [vertex, 0]),
  )
  const find = (vertex: string): string => {
    if (parent[vertex] !== vertex) parent[vertex] = find(parent[vertex]!)
    return parent[vertex]!
  }
  const union = (a: string, b: string): boolean => {
    const rootA = find(a)
    const rootB = find(b)
    if (rootA === rootB) return false
    if ((rank[rootA] ?? 0) < (rank[rootB] ?? 0)) parent[rootA] = rootB
    else if ((rank[rootA] ?? 0) > (rank[rootB] ?? 0)) parent[rootB] = rootA
    else {
      parent[rootB] = rootA
      rank[rootA] = (rank[rootA] ?? 0) + 1
    }
    return true
  }
  const mst: Edge[] = []
  for (const edge of ordered) {
    if (union(edge.u, edge.v)) {
      mst.push(edge)
      if (mst.length === vertices.length - 1) break
    }
  }
  return mst
}

export function prim(
  adj: Readonly<Record<string, readonly (readonly [string, number])[]>>,
  start: string,
): Edge[] {
  const visited = new Set<string>([start])
  type Item = { w: number; seq: number; from: string; to: string }
  const heap: Item[] = []
  let seq = 0
  const push = (w: number, from: string, to: string) => {
    heap.push({ w, seq: seq++, from, to })
    heap.sort((a, b) => (a.w !== b.w ? a.w - b.w : a.seq - b.seq))
  }
  for (const [to, w] of [...(adj[start] ?? [])].sort((a, b) =>
    a[0] < b[0] ? -1 : 1,
  )) {
    push(w, start, to)
  }
  const mst: Edge[] = []
  const vertices = Object.keys(adj)
  while (visited.size < vertices.length) {
    while (heap.length > 0 && visited.has(heap[0]!.to)) heap.shift()
    if (heap.length === 0) {
      const next = vertices.find((vertex) => !visited.has(vertex))
      if (!next) break
      visited.add(next)
      for (const [to, w] of [...(adj[next] ?? [])].sort((a, b) =>
        a[0] < b[0] ? -1 : 1,
      )) {
        if (!visited.has(to)) push(w, next, to)
      }
      continue
    }
    const { w, from, to } = heap.shift()!
    mst.push({ u: from, v: to, w })
    visited.add(to)
    for (const [nxt, weight] of [...(adj[to] ?? [])].sort((a, b) =>
      a[0] < b[0] ? -1 : 1,
    )) {
      if (!visited.has(nxt)) push(weight, to, nxt)
    }
  }
  return mst
}
`,
  },

  algorithmConnection: {
    title: 'Kruskal vs Prim',
    eyebrow: 'Same MST, different growth',
    description:
      'Both algorithms produce a minimum spanning tree on a connected undirected weighted graph. They differ in how they choose the next edge and which structure prevents cycles.',
    items: [
      {
        title: 'Kruskal — global sort',
        description:
          'Considers edges in increasing weight order across the whole graph. Union-Find rejects an edge when both ends are already connected — the same test as undirected cycle detection.',
      },
      {
        title: 'Prim — local growth',
        description:
          'Grows one tree from a start vertex. A min priority queue offers the lightest edge leaving the tree. Visited vertices stop cycles. Resume seeds build a forest when the graph is disconnected.',
      },
      {
        title: 'Shared guarantees',
        description:
          'Connected graphs: V − 1 edges, acyclic, minimum total weight. Disconnected graphs: minimum spanning forest. Directed input: rejected. Negative weights: allowed.',
      },
    ],
  },

  commonMistakes: {
    description:
      'These mistakes break MST correctness or confuse Kruskal with Prim.',
    mistakes: [
      {
        title: 'Running MST on a directed graph',
        explanation:
          'This lesson’s MST is defined for undirected graphs. Switch to undirected mode.',
      },
      {
        title: 'Expecting a tree on a disconnected graph',
        explanation:
          'No spanning tree exists. Report a minimum spanning forest and the component count.',
      },
      {
        title: 'Forgetting Union-Find in Kruskal',
        explanation:
          'Sorting alone is not enough. Same-set endpoints mean a cycle — reject that edge.',
      },
      {
        title: 'Treating Prim like Dijkstra distances',
        explanation:
          'Prim’s priorities are edge weights into the tree, not path distances from the source.',
      },
      {
        title: 'Rejecting negative weights',
        explanation:
          'MST algorithms may use negative edges. Dijkstra’s non-negative rule does not apply here.',
      },
    ],
  },

  whenToUse: [
    'You need the cheapest set of undirected links that still connects every site.',
    'You want to practice Union-Find cycle checks (Kruskal) or priority-queue frontiers (Prim).',
    'You are comparing global edge selection vs growing a single tree from a start vertex.',
  ],

  whenNotToUse: [
    'You need shortest paths between two vertices — use Dijkstra (/learn/dijkstra) or Bellman-Ford (/learn/bellman-ford).',
    'You only care whether a cycle exists — use Cycle Detection (/learn/cycle-detection).',
    'Your graph is directed and you need an arborescence / branching algorithm (out of scope here).',
  ],

  keyTakeaways: [
    'A spanning tree connects all vertices with V − 1 edges and no cycles; an MST minimizes total weight.',
    'Kruskal: sort edges, accept if Union-Find says different components, reject cycles.',
    'Prim: grow from a start vertex with a min priority queue of leaving edges.',
    'Both yield the same minimum weight on a connected undirected graph; edge sets may differ on ties.',
    'Disconnected input → minimum spanning forest, not one tree.',
    'Directed graphs are rejected; negative weights are allowed; snapshots stay immutable for scrubbing.',
  ],

  previousLesson: {
    title: 'Cycle Detection in Graphs',
    href: '/learn/cycle-detection',
  },

  nextLesson: {
    title: 'Disjoint Set Union (Union-Find)',
    href: '/learn/union-find',
  },

  categoryHref: '/data-structures',
}
