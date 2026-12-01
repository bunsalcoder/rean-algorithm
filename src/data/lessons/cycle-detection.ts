import type { Lesson } from './types'

export const cycleDetection: Lesson = {
  slug: 'cycle-detection',
  title: 'Cycle Detection in Graphs',
  description:
    'Detect cycles in directed and undirected graphs with DFS, BFS, and Union-Find. Compare recursion-stack coloring, parent tracking, and disjoint-set merges.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '50 min',
  tags: [
    'Graph Algorithms',
    'Cycle Detection',
    'DFS',
    'BFS',
    'Union-Find',
    'DSU',
    'Intermediate',
  ],

  objectives: [
    'Define a cycle, a simple cycle, and a self-loop on directed and undirected graphs.',
    'Explain why directed and undirected cycle detection use different rules.',
    'Run three-state DFS on a directed graph and name a back edge into the recursion stack.',
    'Run undirected DFS and BFS with parent tracking so the walk-back is not counted as a cycle.',
    'Use Union-Find (Disjoint Set Union) with path compression and union by rank to detect undirected cycles.',
    'Reconstruct a cycle path, not only a boolean answer.',
    'Handle empty graphs, isolated vertices, disconnected components, and self-loops.',
    'State the complexity of each approach, including α(V) for Union-Find.',
    'Connect cycle detection to topological sorting: a directed graph has a topological order iff it is acyclic.',
  ],

  overview: [
    'A cycle is a walk that returns to a vertex it already used. On a directed graph the walk must follow arrows. On an undirected graph each edge can be traveled either way, so the single edge back to your parent is not a cycle — you need another route home.',
    'This lesson covers four practical detectors. Directed DFS colors vertices unvisited, visiting, and visited; an edge into a visiting vertex is a directed cycle. Undirected DFS and BFS remember the parent of each vertex and treat a visited non-parent neighbor as a cycle. Union-Find starts every vertex alone, unites the ends of each undirected edge, and reports a cycle when both ends already share a set.',
    'The playground reuses the Graph lesson’s adjacency lists (/learn/graph) and the same sorted neighbor order as Graph Traversal (/learn/graph-traversal). Step through the recursion stack, the BFS queue, parent maps, and DSU parent/rank arrays. Algorithm modules do not import React and do not edit the graph.',
    'A directed acyclic graph is exactly the graph that Topological Sorting (/learn/topological-sort) can order. Union-Find returns in Minimum Spanning Tree (/learn/minimum-spanning-tree), where the same “same set means a cycle” test keeps Kruskal’s forest acyclic. For a dedicated deep dive on parents, path compression, and union by rank or size, continue to Disjoint Set Union (/learn/union-find).',
  ],

  whyItMatters: [
    'Dependency graphs, course plans, and build systems fail when a directed cycle appears. Detecting the cycle is how you refuse a schedule instead of inventing a partial one.',
    'Network loops, circular references, and redundant undirected links are the undirected story: two paths between the same pair mean a cycle.',
    'Deadlock sketches, package installs, and spreadsheet formulas all reduce to “can I return to where I started under these edges?”.',
  ],

  visualization: {
    title: 'Watch the stack, the queue, or the disjoint sets close a cycle',
    description:
      'Load a directed cycle, a DAG, a tree, a triangle, a self-loop, or a disconnected graph. Switch directed and undirected modes. Step through Directed DFS, Undirected DFS, Undirected BFS, or Union-Find.',
    type: 'cycle-detection',
  },

  steps: [
    {
      title: 'What is a Cycle?',
      description:
        'A cycle is a non-empty walk that starts and ends at the same vertex. In pictures that usually means a closed chain of edges. Length can be one (a self-loop) or many. Algorithms in this lesson return one concrete cycle path when they find one, not only true/false.',
    },
    {
      title: 'Directed vs. Undirected Cycles',
      description:
        'Directed cycles follow arrows only. A → B → C → A is a directed cycle; A → B ← C is not, because you cannot leave B toward C along that middle edge. Undirected cycles ignore direction: A — B — C — A is a cycle because each undirected edge may be walked either way. The same drawing therefore needs different detectors. Directed DFS asks “am I pointing at someone still on my recursion stack?” Undirected detectors ask “did I reach a visited vertex by an edge that is not the one I arrived on?”',
    },
    {
      title: 'Self-Loops',
      description:
        'A self-loop is an edge from a vertex to itself. It is a cycle of length 1. Directed DFS finds it because the vertex is visiting while its own outgoing edge is explored. Undirected DFS/BFS and Union-Find treat v — v as a cycle immediately. The playground samples “Directed self-loop” and “Undirected self-loop” show both.',
    },
    {
      title: 'Simple Cycles',
      description:
        'A simple cycle repeats no vertex except the start/end. Educational reconstructions aim for a simple closed walk: the directed sample returns A, B, C, A; the undirected triangle returns a closed walk through A, B, and C. Algorithms may stop at the first cycle they see; graphs can contain many.',
    },
    {
      title: 'Why Cycle Detection Matters',
      description:
        'Schedules, installs, and builds need an acyclic dependency graph. Networks that accidentally form a loop can circulate traffic. Object graphs with circular references complicate teardown. Course prerequisite checks are directed cycle checks. Redundant undirected cables are undirected cycles. In each case the honest result is “cycle” or “acyclic”, not a quiet half-answer.',
    },
    {
      title: 'DFS-Based Cycle Detection',
      description:
        'Directed DFS uses three states: unvisited, visiting (on the recursion stack), and visited (finished). Entering a vertex marks it visiting. Leaving it marks it visited. An edge into a visiting vertex is a back edge and a directed cycle. An edge into a visited vertex is a forward or cross edge and is safe. Undirected DFS instead stores the parent of each vertex. The edge back to the parent is ignored. Any other visited neighbor closes an undirected cycle. Both versions resume at the next unvisited vertex so disconnected graphs are covered. Neighbors are always taken in sorted id order.',
    },
    {
      title: 'BFS-Based Cycle Detection',
      description:
        'Undirected BFS keeps a FIFO queue and a parent map. Dequeue a vertex, then look at each neighbor in sorted order. Skip the parent. Enqueue unvisited neighbors and record the current vertex as their parent. If a neighbor is already visited and is not the parent, that edge closes a cycle. BFS does not replace Directed DFS for directed graphs: the queue alone does not encode a directed recursion stack.',
    },
    {
      title: 'Union-Find (Disjoint Set Union)',
      description:
        'Union-Find maintains a forest of rooted trees. find(v) returns the root of v’s set, compressing the path so later finds are shorter. union(a, b) attaches the smaller-rank root under the larger (or bumps rank on a tie). For undirected cycle detection, process each undirected edge once. If find(u) already equals find(v), the edge is redundant and the graph has a cycle. Otherwise unite the sets. A self-loop is a cycle without a find. Standard Union-Find cycle detection is not a general directed-cycle test — directed cycles need the three-state DFS.',
    },
    {
      title: 'Parent Tracking',
      description:
        'In an undirected walk, every step except the first arrives on an edge. That arrival edge points back at the parent. Without remembering the parent, DFS or BFS would treat that single undirected edge as an instant cycle. Parent maps in the playground show parent(v) for every discovered vertex. Directed DFS does not need the same rule: direction already forbids “walking back” unless a real back edge exists.',
    },
    {
      title: 'Recursion Stack',
      description:
        'The recursion stack (active path) is the list of visiting vertices in directed DFS. Gray vertices are exactly that stack. A back edge into the stack closes a directed cycle whose path is the stack segment from the target to the current vertex, then back to the target. The playground chip strip labeled “Recursion stack” is that path.',
    },
    {
      title: 'Visited and Processing States',
      description:
        'Unvisited means not entered. Visiting / processing means entered but not finished — still on the stack or still expanding neighbors. Visited / finished means every outgoing or undirected neighbor consideration is done. Directed cycle detection needs all three colors. Undirected DFS/BFS mainly need visited plus parent; visiting is still useful for visualization.',
    },
    {
      title: 'Time and Space Complexity',
      description:
        'Directed DFS, undirected DFS, and undirected BFS each take O(V + E) time and O(V) auxiliary space on an adjacency list: every vertex and edge is handled a constant number of times, and colors, parents, stacks, and queues are linear in V. Union-Find cycle detection processes each undirected edge with find/union operations that are O(α(V)) amortized with path compression and union by rank. α(V) is the inverse Ackermann function — it grows so slowly that it is effectively constant for any graph you will draw. Space for parents and ranks is O(V).',
    },
    {
      title: 'Real-world Applications',
      description:
        'Dependency cycle detection refuses a build or package install when A needs B and B needs A. Deadlock sketches look for circular wait. Network loop detection finds undirected cycles in a topology. Circular references appear in object graphs and document links. Course prerequisite validation is a directed cycle check on the same arrows Topological Sorting orders. Detecting redundant connections is the undirected Union-Find / Kruskal idea: an edge whose ends are already connected does not grow a forest. Minimum Spanning Tree (/learn/minimum-spanning-tree) reuses that test in Kruskal’s Algorithm.',
    },
  ],

  thinkingGuide: {
    title: 'How to decide whether a graph has a cycle',
    description:
      'Pick the detector that matches the graph mode, then walk one component at a time.',
    steps: [
      'Decide directed vs undirected. Do not run undirected parent rules on arrows, and do not expect Union-Find to catch a directed cycle.',
      'For directed graphs: DFS with unvisited / visiting / visited. A neighbor that is visiting is a cycle.',
      'For undirected graphs: DFS or BFS with a parent, or Union-Find over the undirected edge list.',
      'Cover every component. Isolated vertices are acyclic by themselves.',
      'Treat self-loops as cycles immediately.',
      'When a cycle exists, write the closed path. When none exists, say acyclic — especially before trusting a topological order.',
    ],
  },

  complexity: {
    time: {
      best: 'O(V + E) / O(E × α(V))',
      average: 'O(V + E) / O(E × α(V))',
      worst: 'O(V + E) / O(E × α(V))',
    },
    space: 'O(V) auxiliary',
    notes: {
      time: [
        'Directed DFS, undirected DFS, and undirected BFS are O(V + E) on an adjacency list.',
        'Union-Find cycle detection is O(E × α(V)) with path compression and union by rank. α(V) is the inverse Ackermann function and is effectively constant in practice.',
        'Matrix representations change the scan cost of “every edge” to O(V²) style bounds.',
      ],
      space: [
        'Colors, parents, recursion stacks, BFS queues, and DSU parent/rank arrays are O(V).',
        'Playback stores immutable copies of those tables per frame. A production run keeps only the live tables. The input graph is never mutated.',
      ],
    },
  },

  pseudocode: `hasDirectedCycle(graph):
    color every vertex unvisited
    for each vertex u in insertion order:
        if u is unvisited and dfs(u): return true
    return false

    dfs(u):
        color[u] = visiting
        for each neighbor v in sorted id order:
            if color[v] == visiting: return true   // back edge
            if color[v] == unvisited and dfs(v): return true
        color[u] = visited
        return false

hasUndirectedCycleDfs(graph):
    for each unvisited vertex u:
        if dfs(u, parent = null): return true
    return false

    dfs(u, parent):
        mark u visited
        for each neighbor v in sorted id order:
            if v == parent: continue
            if v is visited: return true
            if dfs(v, u): return true
        return false

hasUndirectedCycleBfs(graph):
    for each unvisited root r:
        queue = [r]; parent[r] = null; mark r visited
        while queue not empty:
            u = dequeue
            for each neighbor v in sorted id order:
                if v == parent[u]: continue
                if v is visited: return true
                mark v visited; parent[v] = u; enqueue v
    return false

hasUndirectedCycleUnionFind(graph):
    make-set(v) for every vertex
    for each undirected edge u — v:
        if u == v: return true                 // self-loop
        if find(u) == find(v): return true     // same set
        union(u, v)
    return false`,

  code: {
    python: `def has_directed_cycle(vertices, edges):
    adj = {v: [] for v in vertices}
    for u, v in edges:
        adj[u].append(v)
    for u in adj:
        adj[u].sort()
    color = {v: "unvisited" for v in vertices}

    def dfs(u):
        color[u] = "visiting"
        for v in adj[u]:
            if color[v] == "visiting":
                return True
            if color[v] == "unvisited" and dfs(v):
                return True
        color[u] = "visited"
        return False

    return any(color[u] == "unvisited" and dfs(u) for u in vertices)


def has_undirected_cycle_dfs(vertices, edges):
    adj = {v: [] for v in vertices}
    for u, v in edges:
        adj[u].append(v)
        if u != v:
            adj[v].append(u)
    for u in adj:
        adj[u].sort()
    visited = set()

    def dfs(u, parent):
        visited.add(u)
        for v in adj[u]:
            if v == parent:
                continue
            if v in visited or dfs(v, u):
                return True
        return False

    return any(u not in visited and dfs(u, None) for u in vertices)


class UnionFind:
    def __init__(self, vertices):
        self.parent = {v: v for v in vertices}
        self.rank = {v: 0 for v in vertices}

    def find(self, v):
        if self.parent[v] != v:
            self.parent[v] = self.find(self.parent[v])
        return self.parent[v]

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


def has_undirected_cycle_uf(vertices, edges):
    dsu = UnionFind(vertices)
    seen = set()
    for u, v in edges:
        a, b = (u, v) if u <= v else (v, u)
        if (a, b) in seen:
            continue
        seen.add((a, b))
        if u == v or dsu.find(u) == dsu.find(v):
            return True
        dsu.union(u, v)
    return False
`,
    javascript: `function hasDirectedCycle(vertices, edges) {
  const adj = new Map(vertices.map((v) => [v, []]))
  for (const [u, v] of edges) adj.get(u).push(v)
  for (const list of adj.values()) list.sort()
  const color = new Map(vertices.map((v) => [v, "unvisited"]))

  function dfs(u) {
    color.set(u, "visiting")
    for (const v of adj.get(u)) {
      if (color.get(v) === "visiting") return true
      if (color.get(v) === "unvisited" && dfs(v)) return true
    }
    color.set(u, "visited")
    return false
  }

  return vertices.some((u) => color.get(u) === "unvisited" && dfs(u))
}

function hasUndirectedCycleDfs(vertices, edges) {
  const adj = new Map(vertices.map((v) => [v, []]))
  for (const [u, v] of edges) {
    adj.get(u).push(v)
    if (u !== v) adj.get(v).push(u)
  }
  for (const list of adj.values()) list.sort()
  const visited = new Set()

  function dfs(u, parent) {
    visited.add(u)
    for (const v of adj.get(u)) {
      if (v === parent) continue
      if (visited.has(v) || dfs(v, u)) return true
    }
    return false
  }

  return vertices.some((u) => !visited.has(u) && dfs(u, null))
}

class UnionFind {
  constructor(vertices) {
    this.parent = new Map(vertices.map((v) => [v, v]))
    this.rank = new Map(vertices.map((v) => [v, 0]))
  }
  find(v) {
    const p = this.parent.get(v)
    if (p !== v) this.parent.set(v, this.find(p))
    return this.parent.get(v)
  }
  union(a, b) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra === rb) return false
    const rankA = this.rank.get(ra)
    const rankB = this.rank.get(rb)
    if (rankA < rankB) this.parent.set(ra, rb)
    else if (rankA > rankB) this.parent.set(rb, ra)
    else {
      this.parent.set(rb, ra)
      this.rank.set(ra, rankA + 1)
    }
    return true
  }
}

function hasUndirectedCycleUF(vertices, edges) {
  const dsu = new UnionFind(vertices)
  const seen = new Set()
  for (const [u, v] of edges) {
    const key = u <= v ? u + "|" + v : v + "|" + u
    if (seen.has(key)) continue
    seen.add(key)
    if (u === v || dsu.find(u) === dsu.find(v)) return true
    dsu.union(u, v)
  }
  return false
}
`,
    typescript: `type Edge = readonly [string, string]

export function hasDirectedCycle(
  vertices: readonly string[],
  edges: readonly Edge[],
): boolean {
  const adj = new Map(vertices.map((v) => [v, [] as string[]]))
  for (const [u, v] of edges) adj.get(u)?.push(v)
  for (const list of adj.values()) list.sort()
  const color = new Map(
    vertices.map((v) => [v, "unvisited" as "unvisited" | "visiting" | "visited"]),
  )

  const dfs = (u: string): boolean => {
    color.set(u, "visiting")
    for (const v of adj.get(u) ?? []) {
      const state = color.get(v)
      if (state === "visiting") return true
      if (state === "unvisited" && dfs(v)) return true
    }
    color.set(u, "visited")
    return false
  }

  return vertices.some((u) => color.get(u) === "unvisited" && dfs(u))
}

export function hasUndirectedCycleDfs(
  vertices: readonly string[],
  edges: readonly Edge[],
): boolean {
  const adj = new Map(vertices.map((v) => [v, [] as string[]]))
  for (const [u, v] of edges) {
    adj.get(u)?.push(v)
    if (u !== v) adj.get(v)?.push(u)
  }
  for (const list of adj.values()) list.sort()
  const visited = new Set<string>()

  const dfs = (u: string, parent: string | null): boolean => {
    visited.add(u)
    for (const v of adj.get(u) ?? []) {
      if (v === parent) continue
      if (visited.has(v) || dfs(v, u)) return true
    }
    return false
  }

  return vertices.some((u) => !visited.has(u) && dfs(u, null))
}

export class UnionFind {
  private readonly parent = new Map<string, string>()
  private readonly rank = new Map<string, number>()

  constructor(vertices: readonly string[]) {
    for (const v of vertices) {
      this.parent.set(v, v)
      this.rank.set(v, 0)
    }
  }

  find(v: string): string {
    const p = this.parent.get(v)!
    if (p !== v) this.parent.set(v, this.find(p))
    return this.parent.get(v)!
  }

  union(a: string, b: string): boolean {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra === rb) return false
    const rankA = this.rank.get(ra) ?? 0
    const rankB = this.rank.get(rb) ?? 0
    if (rankA < rankB) this.parent.set(ra, rb)
    else if (rankA > rankB) this.parent.set(rb, ra)
    else {
      this.parent.set(rb, ra)
      this.rank.set(ra, rankA + 1)
    }
    return true
  }
}

export function hasUndirectedCycleUF(
  vertices: readonly string[],
  edges: readonly Edge[],
): boolean {
  const dsu = new UnionFind(vertices)
  const seen = new Set<string>()
  for (const [u, v] of edges) {
    const key = u <= v ? \`\${u}|\${v}\` : \`\${v}|\${u}\`
    if (seen.has(key)) continue
    seen.add(key)
    if (u === v || dsu.find(u) === dsu.find(v)) return true
    dsu.union(u, v)
  }
  return false
}
`,
  },

  algorithmConnection: {
    title: 'Directed cycles and topological order',
    eyebrow: 'Same DAG question, two lessons',
    description:
      'A directed graph has a valid topological ordering if and only if it is acyclic. Cycle detection answers the boolean; topological sorting builds the order when the answer is no cycle.',
    items: [
      {
        title: 'Directed DFS colors',
        description:
          'The visiting state here is the gray state in DFS topological sort. A back edge means both “cycle” and “no topological order”.',
      },
      {
        title: 'Undirected detectors',
        description:
          'Parent-tracking DFS/BFS and Union-Find answer undirected redundancy. They do not replace directed cycle detection for dependency arrows.',
      },
      {
        title: 'Union-Find and MSTs',
        description:
          'Kruskal’s MST algorithm rejects an undirected edge when both ends are already connected — the same same-set test taught here. Continue in Minimum Spanning Tree (/learn/minimum-spanning-tree).',
      },
      {
        title: 'Union-Find deep dive',
        description:
          'Path compression, union by rank or size, α(n) complexity, and an interactive forest playground live in Disjoint Set Union (/learn/union-find).',
      },
    ],
  },

  commonMistakes: {
    description:
      'These mistakes flip “cycle” and “acyclic” or mix directed rules with undirected ones.',
    mistakes: [
      {
        title: 'Treating the undirected parent edge as a cycle',
        explanation:
          'After walking A — B, B’s adjacency still lists A. Without parent tracking that looks like an instant cycle. Skip the parent.',
      },
      {
        title: 'Using Union-Find for general directed cycles',
        explanation:
          'Union-Find merges undirected connectivity. A directed cycle can exist without both endpoints of every edge sharing the same undirected component story. Use three-state DFS for directed graphs.',
      },
      {
        title: 'Stopping after one component',
        explanation:
          'A triangle in a far-away component is still a cycle. Resume at the next unvisited vertex.',
      },
      {
        title: 'Ignoring self-loops',
        explanation:
          'v → v or v — v is a cycle of length 1. Detectors must catch it even when the rest of the graph is a tree.',
      },
      {
        title: 'Returning only a boolean when a path is needed',
        explanation:
          'Debugging dependencies needs the closed walk. Reconstruct from the recursion stack or parent map when practical.',
      },
    ],
  },

  whenToUse: [
    'You must know whether a directed dependency graph can be scheduled (pair with /learn/topological-sort).',
    'You need to find redundant undirected links, network loops, or circular undirected walks.',
    'You want an O(V + E) scan (DFS/BFS) or a nearly-constant-per-edge DSU check on undirected edges.',
    'You are preparing for Kruskal-style MST reasoning that rejects cycle-forming edges.',
  ],

  whenNotToUse: [
    'You need shortest paths. Use BFS (/learn/graph-traversal), Dijkstra (/learn/dijkstra), Bellman-Ford (/learn/bellman-ford), or Floyd-Warshall (/learn/floyd-warshall).',
    'You only need a topological order and already run Kahn or DFS topo — their cycle statuses already answer the directed case.',
    'You try to detect directed cycles with plain Union-Find. That tool is for undirected redundancy.',
  ],

  keyTakeaways: [
    'Directed and undirected cycles are different problems and need different rules.',
    'Directed DFS: unvisited / visiting / visited. An edge into visiting is a cycle.',
    'Undirected DFS/BFS: remember the parent; a visited non-parent neighbor is a cycle.',
    'Union-Find: same root before union means an undirected cycle. Path compression + union by rank → O(E × α(V)).',
    'Self-loops, empty graphs, isolated vertices, and disconnected components are all first-class cases.',
    'A directed graph has a topological order iff it has no directed cycle.',
    'Return a cycle path when you can. Never mutate the input graph.',
  ],

  previousLesson: {
    title: 'Topological Sorting',
    href: '/learn/topological-sort',
  },

  nextLesson: {
    title: 'Minimum Spanning Tree: Kruskal & Prim',
    href: '/learn/minimum-spanning-tree',
  },

  categoryHref: '/data-structures',
}
