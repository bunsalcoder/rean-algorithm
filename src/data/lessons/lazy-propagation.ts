import type { Lesson } from './types'

export const lazyPropagation: Lesson = {
  slug: 'lazy-propagation',
  title: 'Lazy Propagation',
  description:
    'Extend Segment Trees with Lazy Propagation for O(log n) range addition and range assignment: apply, push, pull, typed lazy tags, overlapping updates, and an interactive visualization.',
  category: 'Data Structures',
  difficulty: 'Advanced',
  estimatedTime: '50–60 min',
  tags: [
    'Data Structures',
    'Segment Tree',
    'Lazy Propagation',
    'Range Updates',
    'Range Addition',
    'Range Assignment',
    'Range Sum',
    'Trees',
    'Advanced',
  ],

  objectives: [
    'Explain why naive range updates on a Segment Tree are inefficient.',
    'Describe Lazy Propagation: store pending updates on internal nodes and push them only when needed.',
    'Apply range addition using sum += delta × segmentLength and a pending add tag.',
    'Apply range assignment with a typed lazy tag that replaces prior pending work.',
    'Compose overlapping add and assign operations in the correct order.',
    'Trace apply, push, pull, and query on a lazy Segment Tree.',
    'Compare O(log n) lazy range updates with O(n) naive per-element updates.',
  ],

  overview: [
    'A Segment Tree answers range queries and point updates in O(log n). Range updates are different: changing every index in [L, R] by walking each leaf would cost O(n) in the worst case — as slow as scanning the array.',
    'Lazy Propagation fixes this. When an update fully covers a node’s interval, update that node’s aggregate immediately and store a pending operation (lazy tag) for its children. Do not recurse into every leaf. Later, before descending into a partially covered node, push the pending tag one level down.',
    'This lesson uses the array [1, 2, 3, 4, 5, 6, 7, 8]. Range addition example: rangeAdd(2, 5, 3) → [1, 2, 6, 7, 8, 9, 7, 8]. Range assignment: rangeAssign(2, 5, 10) → [1, 2, 10, 10, 10, 10, 7, 8].',
    'Lazy tags are typed — none, add(delta), or assign(value) — never a numeric sentinel that could collide with valid data. Assignment replaces prior pending work; additions compose with existing tags.',
    'Prerequisite: the Segment Tree lesson (/learn/segment-tree) for build, complete / no / partial overlap, and point updates.',
  ],

  whyItMatters: [
    'Many competitive-programming problems mix range updates with range queries — Lazy Propagation is the standard Segment Tree extension for that mix.',
    'Understanding apply / push / pull transfers to Fenwick trees with range updates and other deferred-update structures.',
    'Typed lazy tags teach safe composition of heterogeneous operations (add vs assign) without sentinel-value bugs.',
    'Seeing that fully covered nodes stop the recursion makes the O(log n) bound intuitive.',
  ],

  visualization: {
    title: 'Lazy Propagation in action',
    description:
      'Build a lazy Segment Tree, apply range addition and assignment, push pending tags, and run range sum / min / max queries. Watch apply, push, and pull step by step.',
    type: 'lazy-propagation',
  },

  steps: [
    {
      title: 'What is Lazy Propagation?',
      description:
        'A technique that stores pending range updates on Segment Tree nodes. Fully covered nodes update their aggregate now and defer child work until a later push.',
    },
    {
      title: 'Why not update every leaf?',
      description:
        'A naive range update visits every index in [L, R] — O(n). With q updates that becomes O(n·q). Lazy Propagation keeps each range update at O(log n).',
    },
    {
      title: 'Core idea',
      description:
        'A node represents an interval. If an update fully covers it, update the aggregate and store a lazy tag. Only push to children when you must descend (partial overlap).',
    },
    {
      title: 'Apply',
      description:
        'Update the node’s aggregate from the tag, then compose the tag into the node’s lazy state. For sum addition: value += delta × length.',
    },
    {
      title: 'Push',
      description:
        'Before descending into children, propagate the parent’s pending tag to both children (apply on each), then clear the parent’s tag.',
    },
    {
      title: 'Pull',
      description:
        'After recursive child work, recompute the parent aggregate from its children: parent = merge(left, right).',
    },
    {
      title: 'Range Addition',
      description:
        'rangeAdd(2, 5, 3) on [1..8] → [1, 2, 6, 7, 8, 9, 7, 8]. Fully covered nodes store lazy add; partial nodes push then recurse.',
    },
    {
      title: 'Range Assignment',
      description:
        'rangeAssign(2, 5, 10) → [1, 2, 10, 10, 10, 10, 7, 8]. Assignment replaces previous pending tags on covered nodes.',
    },
    {
      title: 'Query with lazy tags',
      description:
        'Complete overlap can return the node value without push. Partial overlap must push first so children reflect pending updates.',
    },
    {
      title: 'Complexity',
      description:
        'Build O(n). Range add / assign / sum / min / max each O(log n). Space O(n). Fully covered intervals avoid unnecessary leaf visits.',
    },
  ],

  complexity: {
    time: {
      best: 'O(log n) per range update/query',
      average: 'O(n) build + O(log n) per op',
      worst: 'O(n) build + O(log n) per op',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Build is the same O(n) as a plain Segment Tree.',
        'Each range update or query visits O(log n) nodes: fully covered stops; partial descends after push.',
        'Without lazy tags, a range update that touches every leaf is O(n).',
        'Multiple pending updates stay deferred until a push is forced by a partial overlap.',
      ],
      space: [
        'Same O(n) node count as a Segment Tree, plus a typed lazy tag per node.',
        'Tags are none / add / assign — constant extra memory per node.',
      ],
    },
  },

  pseudocode: `Build(values, kind)
    build a Segment Tree; every lazy tag = none

Apply(node, tag, kind)
    node.value = applyTagToValue(kind, node.value, tag, length(node))
    node.lazy = composeLazy(node.lazy, tag)

Push(node, kind)
    if node.lazy is none
        return
    Apply(node.left, node.lazy, kind)
    Apply(node.right, node.lazy, kind)
    node.lazy = none

Pull(node, kind)
    node.value = merge(kind, node.left.value, node.right.value)

RangeUpdate(node, L, R, tag, kind)
    if no overlap
        return
    if complete overlap
        Apply(node, tag, kind)
        return
    Push(node, kind)
    RangeUpdate(node.left, L, R, tag, kind)
    RangeUpdate(node.right, L, R, tag, kind)
    Pull(node, kind)

RangeQuery(node, L, R, kind)
    if no overlap
        return identity(kind)
    if complete overlap
        return node.value
    Push(node, kind)
    return merge(kind,
        RangeQuery(node.left, L, R, kind),
        RangeQuery(node.right, L, R, kind))

composeLazy(existing, incoming)
    if incoming is assign
        return incoming          // replaces prior work
    if existing is none
        return incoming          // add
    if existing is add
        return add(existing.delta + incoming.delta)
    if existing is assign
        return assign(existing.value + incoming.delta)`,

  code: {
    python: `class LazySegmentTree:
    def __init__(self, values):
        self.n = len(values)
        self.values = list(values)
        self.tree = [0] * (4 * max(self.n, 1))
        self.lazy = [None] * (4 * max(self.n, 1))  # None | ("add", d) | ("set", v)
        if self.n:
            self._build(1, 0, self.n - 1)

    def _build(self, idx, left, right):
        if left == right:
            self.tree[idx] = self.values[left]
            return
        mid = (left + right) // 2
        self._build(idx * 2, left, mid)
        self._build(idx * 2 + 1, mid + 1, right)
        self.tree[idx] = self.tree[idx * 2] + self.tree[idx * 2 + 1]

    def _compose(self, existing, incoming):
        if incoming is None:
            return existing
        kind, val = incoming
        if kind == "set":
            return incoming
        # incoming is add
        if existing is None:
            return incoming
        ek, ev = existing
        if ek == "add":
            return ("add", ev + val)
        return ("set", ev + val)

    def _apply(self, idx, left, right, tag):
        if tag is None:
            return
        kind, val = tag
        length = right - left + 1
        if kind == "add":
            self.tree[idx] += val * length
        else:
            self.tree[idx] = val * length
        self.lazy[idx] = self._compose(self.lazy[idx], tag)

    def _push(self, idx, left, right):
        if self.lazy[idx] is None or left == right:
            self.lazy[idx] = None
            return
        mid = (left + right) // 2
        self._apply(idx * 2, left, mid, self.lazy[idx])
        self._apply(idx * 2 + 1, mid + 1, right, self.lazy[idx])
        self.lazy[idx] = None

    def range_add(self, left, right, delta):
        self._update(1, 0, self.n - 1, left, right, ("add", delta))
        for i in range(left, right + 1):
            self.values[i] += delta

    def range_assign(self, left, right, value):
        self._update(1, 0, self.n - 1, left, right, ("set", value))
        for i in range(left, right + 1):
            self.values[i] = value

    def _update(self, idx, seg_l, seg_r, left, right, tag):
        if seg_r < left or seg_l > right:
            return
        if left <= seg_l and seg_r <= right:
            self._apply(idx, seg_l, seg_r, tag)
            return
        self._push(idx, seg_l, seg_r)
        mid = (seg_l + seg_r) // 2
        self._update(idx * 2, seg_l, mid, left, right, tag)
        self._update(idx * 2 + 1, mid + 1, seg_r, left, right, tag)
        self.tree[idx] = self.tree[idx * 2] + self.tree[idx * 2 + 1]

    def range_sum(self, left, right):
        return self._query(1, 0, self.n - 1, left, right)

    def _query(self, idx, seg_l, seg_r, left, right):
        if seg_r < left or seg_l > right:
            return 0
        if left <= seg_l and seg_r <= right:
            return self.tree[idx]
        self._push(idx, seg_l, seg_r)
        mid = (seg_l + seg_r) // 2
        return self._query(idx * 2, seg_l, mid, left, right) + self._query(
            idx * 2 + 1, mid + 1, seg_r, left, right
        )


arr = [1, 2, 3, 4, 5, 6, 7, 8]
st = LazySegmentTree(arr)
st.range_add(2, 5, 3)
print(st.values)            # [1, 2, 6, 7, 8, 9, 7, 8]
print(st.range_sum(2, 5))   # 30
st.range_assign(2, 5, 10)
print(st.values)            # [1, 2, 10, 10, 10, 10, 7, 8]`,
    javascript: `class LazySegmentTree {
  constructor(values) {
    this.n = values.length;
    this.values = [...values];
    this.tree = new Array(4 * Math.max(this.n, 1)).fill(0);
    this.lazy = new Array(4 * Math.max(this.n, 1)).fill(null);
    if (this.n) this.#build(1, 0, this.n - 1);
  }

  #build(idx, left, right) {
    if (left === right) {
      this.tree[idx] = this.values[left];
      return;
    }
    const mid = Math.floor((left + right) / 2);
    this.#build(idx * 2, left, mid);
    this.#build(idx * 2 + 1, mid + 1, right);
    this.tree[idx] = this.tree[idx * 2] + this.tree[idx * 2 + 1];
  }

  #compose(existing, incoming) {
    if (!incoming) return existing;
    if (incoming.type === "assign") return { ...incoming };
    if (!existing) return { ...incoming };
    if (existing.type === "add") {
      return { type: "add", delta: existing.delta + incoming.delta };
    }
    return { type: "assign", value: existing.value + incoming.delta };
  }

  #apply(idx, left, right, tag) {
    if (!tag) return;
    const length = right - left + 1;
    if (tag.type === "add") this.tree[idx] += tag.delta * length;
    else this.tree[idx] = tag.value * length;
    this.lazy[idx] = this.#compose(this.lazy[idx], tag);
  }

  #push(idx, left, right) {
    if (!this.lazy[idx] || left === right) {
      this.lazy[idx] = null;
      return;
    }
    const mid = Math.floor((left + right) / 2);
    this.#apply(idx * 2, left, mid, this.lazy[idx]);
    this.#apply(idx * 2 + 1, mid + 1, right, this.lazy[idx]);
    this.lazy[idx] = null;
  }

  rangeAdd(left, right, delta) {
    this.#update(1, 0, this.n - 1, left, right, { type: "add", delta });
    for (let i = left; i <= right; i++) this.values[i] += delta;
  }

  rangeAssign(left, right, value) {
    this.#update(1, 0, this.n - 1, left, right, { type: "assign", value });
    for (let i = left; i <= right; i++) this.values[i] = value;
  }

  #update(idx, segL, segR, left, right, tag) {
    if (segR < left || segL > right) return;
    if (left <= segL && segR <= right) {
      this.#apply(idx, segL, segR, tag);
      return;
    }
    this.#push(idx, segL, segR);
    const mid = Math.floor((segL + segR) / 2);
    this.#update(idx * 2, segL, mid, left, right, tag);
    this.#update(idx * 2 + 1, mid + 1, segR, left, right, tag);
    this.tree[idx] = this.tree[idx * 2] + this.tree[idx * 2 + 1];
  }

  rangeSum(left, right) {
    return this.#query(1, 0, this.n - 1, left, right);
  }

  #query(idx, segL, segR, left, right) {
    if (segR < left || segL > right) return 0;
    if (left <= segL && segR <= right) return this.tree[idx];
    this.#push(idx, segL, segR);
    const mid = Math.floor((segL + segR) / 2);
    return (
      this.#query(idx * 2, segL, mid, left, right) +
      this.#query(idx * 2 + 1, mid + 1, segR, left, right)
    );
  }
}

const arr = [1, 2, 3, 4, 5, 6, 7, 8];
const st = new LazySegmentTree(arr);
st.rangeAdd(2, 5, 3);
console.log(st.values);          // [1, 2, 6, 7, 8, 9, 7, 8]
console.log(st.rangeSum(2, 5));  // 30
st.rangeAssign(2, 5, 10);
console.log(st.values);          // [1, 2, 10, 10, 10, 10, 7, 8]`,
    typescript: `type LazyTag =
  | { type: 'none' }
  | { type: 'add'; delta: number }
  | { type: 'assign'; value: number }

class LazySegmentTree {
  private readonly n: number
  private readonly values: number[]
  private readonly tree: number[]
  private readonly lazy: LazyTag[]

  constructor(values: readonly number[]) {
    this.n = values.length
    this.values = [...values]
    this.tree = new Array(4 * Math.max(this.n, 1)).fill(0)
    this.lazy = new Array(4 * Math.max(this.n, 1)).fill({ type: 'none' })
    if (this.n > 0) this.build(1, 0, this.n - 1)
  }

  private build(idx: number, left: number, right: number): void {
    if (left === right) {
      this.tree[idx] = this.values[left]!
      return
    }
    const mid = Math.floor((left + right) / 2)
    this.build(idx * 2, left, mid)
    this.build(idx * 2 + 1, mid + 1, right)
    this.tree[idx] = this.tree[idx * 2]! + this.tree[idx * 2 + 1]!
  }

  private compose(existing: LazyTag, incoming: LazyTag): LazyTag {
    if (incoming.type === 'none') return existing
    if (incoming.type === 'assign') return incoming
    switch (existing.type) {
      case 'none':
        return incoming
      case 'add':
        return { type: 'add', delta: existing.delta + incoming.delta }
      case 'assign':
        return { type: 'assign', value: existing.value + incoming.delta }
      default: {
        const _exhaustive: never = existing
        return _exhaustive
      }
    }
  }

  private apply(idx: number, left: number, right: number, tag: LazyTag): void {
    if (tag.type === 'none') return
    const length = right - left + 1
    if (tag.type === 'add') this.tree[idx]! += tag.delta * length
    else this.tree[idx] = tag.value * length
    this.lazy[idx] = this.compose(this.lazy[idx]!, tag)
  }

  private push(idx: number, left: number, right: number): void {
    const tag = this.lazy[idx]!
    if (tag.type === 'none' || left === right) {
      this.lazy[idx] = { type: 'none' }
      return
    }
    const mid = Math.floor((left + right) / 2)
    this.apply(idx * 2, left, mid, tag)
    this.apply(idx * 2 + 1, mid + 1, right, tag)
    this.lazy[idx] = { type: 'none' }
  }

  rangeAdd(left: number, right: number, delta: number): void {
    this.update(1, 0, this.n - 1, left, right, { type: 'add', delta })
    for (let i = left; i <= right; i += 1) this.values[i]! += delta
  }

  rangeAssign(left: number, right: number, value: number): void {
    this.update(1, 0, this.n - 1, left, right, { type: 'assign', value })
    for (let i = left; i <= right; i += 1) this.values[i] = value
  }

  private update(
    idx: number,
    segL: number,
    segR: number,
    left: number,
    right: number,
    tag: LazyTag,
  ): void {
    if (segR < left || segL > right) return
    if (left <= segL && segR <= right) {
      this.apply(idx, segL, segR, tag)
      return
    }
    this.push(idx, segL, segR)
    const mid = Math.floor((segL + segR) / 2)
    this.update(idx * 2, segL, mid, left, right, tag)
    this.update(idx * 2 + 1, mid + 1, segR, left, right, tag)
    this.tree[idx] = this.tree[idx * 2]! + this.tree[idx * 2 + 1]!
  }

  rangeSum(left: number, right: number): number {
    return this.query(1, 0, this.n - 1, left, right)
  }

  private query(
    idx: number,
    segL: number,
    segR: number,
    left: number,
    right: number,
  ): number {
    if (segR < left || segL > right) return 0
    if (left <= segL && segR <= right) return this.tree[idx]!
    this.push(idx, segL, segR)
    const mid = Math.floor((segL + segR) / 2)
    return (
      this.query(idx * 2, segL, mid, left, right) +
      this.query(idx * 2 + 1, mid + 1, segR, left, right)
    )
  }
}

const arr = [1, 2, 3, 4, 5, 6, 7, 8]
const st = new LazySegmentTree(arr)
st.rangeAdd(2, 5, 3)
console.log(st) // values [1, 2, 6, 7, 8, 9, 7, 8]
console.log(st.rangeSum(2, 5)) // 30`,
  },

  whenToUse: [
    'Many range updates mixed with range sum / min / max queries.',
    'You already need a Segment Tree and now need range (not just point) updates.',
    'Updates are additions, assignments, or a composed mix of both.',
    'Teaching deferred updates and canonical segment covers together.',
  ],

  whenNotToUse: [
    'Only point updates — the plain Segment Tree lesson is enough (/learn/segment-tree).',
    'Static arrays with no updates — Prefix Sum or a Sparse Table (/learn/sparse-table) may be simpler.',
    'Only point updates and O(√n) is fine — Square Root Decomposition is simpler (/learn/sqrt-decomposition).',
    'Single scan problems that never repeat the same range work.',
    'When a Fenwick tree with difference arrays covers your add-only needs with less code.',
  ],

  keyTakeaways: [
    'Lazy Propagation defers child updates by storing typed pending tags on nodes.',
    'Fully covered nodes: apply aggregate + store lazy; do not visit every leaf.',
    'Push before descending into partial overlaps; pull after recursive updates.',
    'Range add: sum += delta × length. Range assign replaces values and prior tags.',
    'Compose carefully: assign replaces; add accumulates onto add or assign.',
    'Build O(n); range add / assign / query O(log n); space O(n).',
    'Never use a numeric sentinel for “no lazy” — use an explicit none tag.',
  ],

  thinkingGuide: {
    title: 'Apply → Push → Pull',
    description:
      'Every lazy range operation is built from these three primitives.',
    steps: [
      'Apply: update node.value from the tag, then compose into node.lazy.',
      'Push: if you must look at children, apply the parent tag to both children and clear the parent.',
      'Pull: after children change, set parent.value = merge(left, right).',
      'Complete overlap on update → Apply only (stop). Partial → Push, recurse, Pull.',
      'Complete overlap on query → return value. Partial → Push, recurse, merge.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement Lazy Propagation.',
    mistakes: [
      {
        title: 'Updating every leaf on a range update',
        explanation:
          'That is O(n). Stop at fully covered nodes and store a lazy tag instead.',
      },
      {
        title: 'Forgetting to push before a partial query',
        explanation:
          'Children may still hold stale aggregates if the parent’s pending tag was never propagated.',
      },
      {
        title: 'Using a sentinel number for “no lazy”',
        explanation:
          'Any sentinel can collide with a real assign value. Prefer a typed none / add / assign tag.',
      },
      {
        title: 'Wrong composition of add after assign',
        explanation:
          'add on top of assign becomes assign(value + delta), not a separate add tag beside it.',
      },
      {
        title: 'Forgetting length when updating sums',
        explanation:
          'Adding delta across [L, R] changes the node sum by delta × (R − L + 1), not just delta.',
      },
      {
        title: 'Mutating visualization snapshots',
        explanation:
          'Playback frames must clone state. Updating in place rewrites history when scrubbing steps.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Plain Segment Tree vs Lazy Propagation',
    eyebrow: 'COMPARE',
    description:
      'Same interval tree shape. Lazy tags unlock efficient range updates without sacrificing query speed.',
    items: [
      {
        title: 'Point update',
        description:
          'Plain Segment Tree: O(log n) along one path. Lazy tree supports this too, but shines on ranges.',
      },
      {
        title: 'Range update',
        description:
          'Without lazy: O(n) worst case. With lazy: O(log n) via complete-overlap apply.',
      },
      {
        title: 'Range query',
        description:
          'Both O(log n). Lazy queries may push pending tags on partial overlaps first.',
      },
      {
        title: 'Space',
        description:
          'Both O(n). Lazy adds a constant-size tag per node.',
      },
    ],
  },

  previousLesson: {
    title: 'Segment Tree',
    href: '/learn/segment-tree',
  },

  nextLesson: {
    title: 'Sparse Table',
    href: '/learn/sparse-table',
  },

  categoryHref: '/data-structures',
}
