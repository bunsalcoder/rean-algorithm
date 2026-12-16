import type { Lesson } from './types'

export const segmentTree: Lesson = {
  slug: 'segment-tree',
  title: 'Segment Tree',
  description:
    'Learn Segment Trees for efficient range queries and point updates: construction, range sum / min / max, O(log n) updates, complexity tradeoffs, and an interactive visualization.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '45–50 min',
  tags: [
    'Data Structures',
    'Segment Tree',
    'Range Queries',
    'Point Updates',
    'Range Sum',
    'RMQ',
    'Trees',
    'Intermediate',
  ],

  objectives: [
    'Explain what a Segment Tree is and why range queries need more than a plain array scan.',
    'Describe root, internal, and leaf nodes with inclusive segment boundaries.',
    'Build a Segment Tree over an array by recursively splitting intervals.',
    'Perform range sum, range minimum, and range maximum queries using complete / no / partial overlap.',
    'Apply point updates and recompute only the affected leaf and ancestors in O(log n).',
    'Compare Segment Tree build, query, and update costs with a naive array approach.',
  ],

  overview: [
    'A Segment Tree is a binary tree over array intervals. Each node stores an aggregate (sum, minimum, or maximum) for a contiguous segment [left, right]. Leaves hold individual elements; parents merge their children.',
    'Why do we need it? A plain array answers a range sum by walking every index in the range — O(n) per query. Prefix sums answer static range sums in O(1), but a single point update forces an O(n) rebuild. Segment Trees keep both range queries and point updates at O(log n).',
    'A range query asks for an aggregate over an inclusive index interval, for example sumRange(1, 4) on [2, 4, 5, 7, 8, 9] = 4 + 5 + 7 + 8 = 24. A point update changes one array index and refreshes every ancestor that covers that index.',
    'Dividing the array into halves repeatedly creates overlapping coverage of every possible query range with O(log n) canonical segments. The tree is binary over intervals — when n is not a power of two, leaves need not all sit at the same depth.',
    'This lesson’s playground uses the example array [2, 4, 5, 7, 8, 9], supports sum / min / max aggregates, and steps through build, query, and update with synchronized array and tree views.',
  ],

  whyItMatters: [
    'Competitive programming and interview problems often mix many range queries with occasional updates — Segment Trees are a standard tool for that mix.',
    'The same shape stores different aggregates: swap the merge function to get range sum, RMQ (range minimum), or range maximum without redesigning the tree.',
    'Understanding complete / no / partial overlap transfers to Fenwick trees, sparse tables, and other range-query structures.',
    'Seeing that point updates only touch one root-to-leaf path makes the O(log n) bound intuitive instead of memorized.',
  ],

  visualization: {
    title: 'Segment Tree in action',
    description:
      'Build a tree over an array, run range sum / min / max queries, and apply point updates. Watch visited nodes, contributing segments, and recomputed ancestors step by step.',
    type: 'segment-tree',
  },

  steps: [
    {
      title: 'What is a Segment Tree?',
      description:
        'A binary tree where every node represents a contiguous array segment and stores one aggregate for that segment. The root covers the whole array; leaves cover single indices.',
    },
    {
      title: 'Why not scan the array?',
      description:
        'Naive range sum walks every index in [L, R] — O(n) per query. With q queries that becomes O(n·q). Segment Trees answer each query in O(log n) after an O(n) build.',
    },
    {
      title: 'Tree structure',
      description:
        'Root = full range. Internal nodes = merged children. Leaves = individual elements. Each node stores inclusive boundaries [rangeLeft, rangeRight] and the aggregate value.',
    },
    {
      title: 'Construction',
      description:
        'Recursively split [L, R] at mid = ⌊(L + R) / 2⌋ until L = R (a leaf). Parent value = merge(left, right). For [2, 4, 5, 7, 8, 9] the root sum is 35.',
    },
    {
      title: 'Range Sum Query',
      description:
        'sumRange(1, 4) on [2, 4, 5, 7, 8, 9] = 24. At each node: complete overlap → take value; no overlap → skip; partial overlap → recurse both children.',
    },
    {
      title: 'Range Min / Max',
      description:
        'Same tree shape, different merge: Math.min or Math.max. Identity values are +∞ for min and −∞ for max so skipped segments do not pollute the answer.',
    },
    {
      title: 'Point Update',
      description:
        'update(2, 10) changes the array to [2, 4, 10, 7, 8, 9]. Only the leaf for index 2 and its ancestors are recomputed — height is O(log n).',
    },
    {
      title: 'Complexity',
      description:
        'Build O(n), query O(log n), point update O(log n), space O(n). Naive arrays update in O(1) but query in O(n) — choose based on the operation mix.',
    },
  ],

  complexity: {
    time: {
      best: 'O(log n) per query/update',
      average: 'O(n) build + O(log n) per op',
      worst: 'O(n) build + O(log n) per op',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Build walks each element a constant number of times → O(n).',
        'Query and point update each follow O(log n) nodes along tree height.',
        'Naive array: point assignment O(1), but each range query is O(n).',
        'Prefix Sum: O(1) static range sum, but updates are expensive without rebuilding.',
      ],
      space: [
        'A Segment Tree typically stores about 4n slots in an array layout, which is still O(n).',
        'This lesson’s snapshot stores explicit nodes with interval metadata for visualization — still linear in n.',
      ],
    },
  },

  pseudocode: `Build(values, kind)
    if values is empty
        return empty tree
    return BuildRange(values, kind, 0, values.length - 1)

BuildRange(values, kind, L, R)
    if L == R
        return leaf(L, R, values[L])
    mid = floor((L + R) / 2)
    left = BuildRange(values, kind, L, mid)
    right = BuildRange(values, kind, mid + 1, R)
    return node(L, R, merge(kind, left.value, right.value), left, right)

Query(node, qL, qR, kind)
    if node is null or no overlap with [qL, qR]
        return identity(kind)
    if node segment fully inside [qL, qR]
        return node.value
    return merge(kind,
        Query(node.left, qL, qR, kind),
        Query(node.right, qL, qR, kind))

Update(node, index, value, kind)
    if node is leaf
        node.value = value
        return
    mid = floor((node.L + node.R) / 2)
    if index <= mid
        Update(node.left, index, value, kind)
    else
        Update(node.right, index, value, kind)
    node.value = merge(kind, node.left.value, node.right.value)`,

  code: {
    python: `class SegmentTree:
    def __init__(self, values, kind="sum"):
        self.kind = kind
        self.n = len(values)
        self.values = list(values)
        self.tree = [0] * (4 * max(self.n, 1))
        if self.n:
            self._build(1, 0, self.n - 1)

    def _identity(self):
        if self.kind == "sum":
            return 0
        if self.kind == "min":
            return float("inf")
        return float("-inf")

    def _merge(self, left, right):
        if self.kind == "sum":
            return left + right
        if self.kind == "min":
            return min(left, right)
        return max(left, right)

    def _build(self, idx, left, right):
        if left == right:
            self.tree[idx] = self.values[left]
            return
        mid = (left + right) // 2
        self._build(idx * 2, left, mid)
        self._build(idx * 2 + 1, mid + 1, right)
        self.tree[idx] = self._merge(self.tree[idx * 2], self.tree[idx * 2 + 1])

    def query(self, left, right):
        return self._query(1, 0, self.n - 1, left, right)

    def _query(self, idx, seg_l, seg_r, left, right):
        if seg_r < left or seg_l > right:
            return self._identity()
        if left <= seg_l and seg_r <= right:
            return self.tree[idx]
        mid = (seg_l + seg_r) // 2
        return self._merge(
            self._query(idx * 2, seg_l, mid, left, right),
            self._query(idx * 2 + 1, mid + 1, seg_r, left, right),
        )

    def update(self, index, value):
        self.values[index] = value
        self._update(1, 0, self.n - 1, index, value)

    def _update(self, idx, seg_l, seg_r, index, value):
        if seg_l == seg_r:
            self.tree[idx] = value
            return
        mid = (seg_l + seg_r) // 2
        if index <= mid:
            self._update(idx * 2, seg_l, mid, index, value)
        else:
            self._update(idx * 2 + 1, mid + 1, seg_r, index, value)
        self.tree[idx] = self._merge(self.tree[idx * 2], self.tree[idx * 2 + 1])


arr = [2, 4, 5, 7, 8, 9]
st = SegmentTree(arr, "sum")
print(st.query(1, 4))  # 24
st.update(2, 10)
print(st.values)       # [2, 4, 10, 7, 8, 9]
print(st.query(1, 4))  # 29`,
    javascript: `class SegmentTree {
  constructor(values, kind = "sum") {
    this.kind = kind;
    this.n = values.length;
    this.values = [...values];
    this.tree = new Array(4 * Math.max(this.n, 1)).fill(0);
    if (this.n > 0) this.#build(1, 0, this.n - 1);
  }

  #identity() {
    if (this.kind === "sum") return 0;
    if (this.kind === "min") return Number.POSITIVE_INFINITY;
    return Number.NEGATIVE_INFINITY;
  }

  #merge(left, right) {
    if (this.kind === "sum") return left + right;
    if (this.kind === "min") return Math.min(left, right);
    return Math.max(left, right);
  }

  #build(idx, left, right) {
    if (left === right) {
      this.tree[idx] = this.values[left];
      return;
    }
    const mid = Math.floor((left + right) / 2);
    this.#build(idx * 2, left, mid);
    this.#build(idx * 2 + 1, mid + 1, right);
    this.tree[idx] = this.#merge(this.tree[idx * 2], this.tree[idx * 2 + 1]);
  }

  query(left, right) {
    return this.#query(1, 0, this.n - 1, left, right);
  }

  #query(idx, segL, segR, left, right) {
    if (segR < left || segL > right) return this.#identity();
    if (left <= segL && segR <= right) return this.tree[idx];
    const mid = Math.floor((segL + segR) / 2);
    return this.#merge(
      this.#query(idx * 2, segL, mid, left, right),
      this.#query(idx * 2 + 1, mid + 1, segR, left, right),
    );
  }

  update(index, value) {
    this.values[index] = value;
    this.#update(1, 0, this.n - 1, index, value);
  }

  #update(idx, segL, segR, index, value) {
    if (segL === segR) {
      this.tree[idx] = value;
      return;
    }
    const mid = Math.floor((segL + segR) / 2);
    if (index <= mid) this.#update(idx * 2, segL, mid, index, value);
    else this.#update(idx * 2 + 1, mid + 1, segR, index, value);
    this.tree[idx] = this.#merge(this.tree[idx * 2], this.tree[idx * 2 + 1]);
  }
}

const arr = [2, 4, 5, 7, 8, 9];
const st = new SegmentTree(arr, "sum");
console.log(st.query(1, 4)); // 24
st.update(2, 10);
console.log(st.values); // [2, 4, 10, 7, 8, 9]
console.log(st.query(1, 4)); // 29`,
    typescript: `type SegmentTreeKind = 'sum' | 'min' | 'max'

class SegmentTree {
  private readonly kind: SegmentTreeKind
  private readonly n: number
  private readonly values: number[]
  private readonly tree: number[]

  constructor(values: readonly number[], kind: SegmentTreeKind = 'sum') {
    this.kind = kind
    this.n = values.length
    this.values = [...values]
    this.tree = new Array(4 * Math.max(this.n, 1)).fill(0)
    if (this.n > 0) {
      this.build(1, 0, this.n - 1)
    }
  }

  private identity(): number {
    if (this.kind === 'sum') return 0
    if (this.kind === 'min') return Number.POSITIVE_INFINITY
    return Number.NEGATIVE_INFINITY
  }

  private merge(left: number, right: number): number {
    if (this.kind === 'sum') return left + right
    if (this.kind === 'min') return Math.min(left, right)
    return Math.max(left, right)
  }

  private build(idx: number, left: number, right: number): void {
    if (left === right) {
      this.tree[idx] = this.values[left]!
      return
    }
    const mid = Math.floor((left + right) / 2)
    this.build(idx * 2, left, mid)
    this.build(idx * 2 + 1, mid + 1, right)
    this.tree[idx] = this.merge(this.tree[idx * 2]!, this.tree[idx * 2 + 1]!)
  }

  query(left: number, right: number): number {
    return this.queryRange(1, 0, this.n - 1, left, right)
  }

  private queryRange(
    idx: number,
    segL: number,
    segR: number,
    left: number,
    right: number,
  ): number {
    if (segR < left || segL > right) return this.identity()
    if (left <= segL && segR <= right) return this.tree[idx]!
    const mid = Math.floor((segL + segR) / 2)
    return this.merge(
      this.queryRange(idx * 2, segL, mid, left, right),
      this.queryRange(idx * 2 + 1, mid + 1, segR, left, right),
    )
  }

  update(index: number, value: number): void {
    this.values[index] = value
    this.updateRange(1, 0, this.n - 1, index, value)
  }

  private updateRange(
    idx: number,
    segL: number,
    segR: number,
    index: number,
    value: number,
  ): void {
    if (segL === segR) {
      this.tree[idx] = value
      return
    }
    const mid = Math.floor((segL + segR) / 2)
    if (index <= mid) this.updateRange(idx * 2, segL, mid, index, value)
    else this.updateRange(idx * 2 + 1, mid + 1, segR, index, value)
    this.tree[idx] = this.merge(this.tree[idx * 2]!, this.tree[idx * 2 + 1]!)
  }

  getValues(): readonly number[] {
    return this.values
  }
}

const arr: number[] = [2, 4, 5, 7, 8, 9]
const st = new SegmentTree(arr, 'sum')
console.log(st.query(1, 4)) // 24
st.update(2, 10)
console.log(st.getValues()) // [2, 4, 10, 7, 8, 9]
console.log(st.query(1, 4)) // 29`,
  },

  whenToUse: [
    'Many range aggregate queries (sum, min, or max) on the same array.',
    'The array also receives point updates that must stay consistent with queries.',
    'You need O(log n) per query and update after an O(n) build.',
    'Problems that outgrow Prefix Sum because values keep changing.',
    'Teaching or visualizing how interval trees cover ranges with canonical segments.',
  ],

  whenNotToUse: [
    'Only static range sums are needed — Prefix Sum answers those in O(1) after O(n) prep (see /learn/prefix-sum).',
    'You only ever update and never query ranges — a plain array assignment is O(1).',
    'You need only static RMQ and can afford O(n log n) prep — a Sparse Table may be simpler (/learn/sparse-table).',
    'O(√n) is acceptable and you want a simpler block layout — Square Root Decomposition may be enough (/learn/sqrt-decomposition).',
    'Many static offline queries with efficient add/remove — Mo’s Algorithm may be a better fit (/learn/mos-algorithm).',
    'Memory is extremely tight and a Fenwick (Binary Indexed) Tree covers the needed sum operations — see /learn/fenwick-tree.',
    'The workload is a single trivial scan — building a tree adds unnecessary complexity.',
    'You need range (not point) updates — continue to Lazy Propagation (/learn/lazy-propagation).',
  ],

  keyTakeaways: [
    'A Segment Tree is a binary tree over inclusive array intervals, not a BST of keys.',
    'Leaves store elements; parents merge children with + / min / max.',
    'Query cases: complete overlap, no overlap, partial overlap.',
    'Point updates recompute one leaf and its ancestors in O(log n).',
    'Build O(n), query/update O(log n), space O(n).',
    'Naive arrays win on single assignments but lose on repeated range queries.',
    'Indices are zero-based; ranges in this lesson are inclusive on both ends.',
    'Need range updates (add/assign) instead of point updates? Continue to Lazy Propagation (/learn/lazy-propagation).',
  ],

  thinkingGuide: {
    title: 'Three Query Cases',
    description:
      'Every recursive call on a node falls into exactly one of these cases for query range [qL, qR].',
    steps: [
      'Complete overlap: node’s [L, R] ⊆ [qL, qR] → return node.value immediately.',
      'No overlap: R < qL or L > qR → return the identity (0 / +∞ / −∞).',
      'Partial overlap: recurse left and right, then merge the two answers.',
      'Example: sumRange(1, 4) on [2, 4, 5, 7, 8, 9] collects disjoint complete segments that sum to 24.',
      'Never scan the whole array — the tree jumps over irrelevant segments.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement Segment Trees.',
    mistakes: [
      {
        title: 'Off-by-one on inclusive ranges',
        explanation:
          'This lesson uses inclusive [left, right]. Mixing exclusive ends silently breaks queries and mid calculations.',
      },
      {
        title: 'Wrong identity for min/max',
        explanation:
          'Skipped segments must contribute +∞ for min and −∞ for max — not 0.',
      },
      {
        title: 'Forgetting to recompute ancestors after an update',
        explanation:
          'Changing only the leaf leaves parents stale. Always merge children on the way back up.',
      },
      {
        title: 'Treating the tree like a complete heap array of size n',
        explanation:
          'Segment Trees usually allocate about 4n slots, and the shape is interval-based — not “n heap cells”.',
      },
      {
        title: 'Assuming every leaf has the same depth',
        explanation:
          'When n is not a power of two, the binary split still works; leaf depths can differ.',
      },
      {
        title: 'Mutating visualization snapshots',
        explanation:
          'Playback frames must clone state. Updating in place rewrites history when scrubbing steps.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Segment Tree vs Naive Array',
    eyebrow: 'COMPARE',
    description:
      'Both store the same values. The difference is how range work is shared across queries and updates.',
    items: [
      {
        title: 'Build',
        description:
          'Segment Tree O(n). Naive array O(n) to copy values — but no interval aggregates are precomputed.',
      },
      {
        title: 'Range Sum / Min / Max Query',
        description:
          'Segment Tree O(log n) via complete / no / partial overlap. Naive scan O(n) per query.',
      },
      {
        title: 'Point Update',
        description:
          'Segment Tree O(log n) along one root-to-leaf path. Naive array assignment O(1), but later queries stay O(n).',
      },
      {
        title: 'Space',
        description:
          'Segment Tree O(n) extra nodes (often ~4n array slots). Naive array O(1) extra beyond the values themselves.',
      },
    ],
  },

  previousLesson: {
    title: 'Fenwick Tree',
    href: '/learn/fenwick-tree',
  },

  nextLesson: {
    title: 'Lazy Propagation',
    href: '/learn/lazy-propagation',
  },

  categoryHref: '/data-structures',
}
