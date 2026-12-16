import type { Lesson } from './types'

export const fenwickTree: Lesson = {
  slug: 'fenwick-tree',
  title: 'Fenwick Tree (Binary Indexed Tree)',
  description:
    'Learn Fenwick Trees for prefix sums, point updates, and range sums: lowbit navigation, one-based BIT indexing, linear construction, complexity tradeoffs versus Segment Trees, and an interactive visualization.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '40–45 min',
  tags: [
    'Data Structures',
    'Fenwick Tree',
    'Binary Indexed Tree',
    'Prefix Sum',
    'Range Queries',
    'Point Updates',
    'BIT',
    'Trees',
    'Intermediate',
  ],

  objectives: [
    'Explain what a Fenwick Tree is and why it is also called a Binary Indexed Tree.',
    'Use lowbit(i) = i & −i to describe the interval each BIT position stores.',
    'Build a Fenwick Tree in linear time and relate public zero-based indices to the one-based internal array.',
    'Compute prefix sums by walking i −= lowbit(i) and accumulate visited BIT values.',
    'Apply point updates / set operations by walking i += lowbit(i).',
    'Answer inclusive range sums with prefixSum(right) − prefixSum(left − 1).',
    'Compare Fenwick Trees with Segment Trees for sum-focused workloads.',
  ],

  overview: [
    'A Fenwick Tree (Binary Indexed Tree, BIT) stores partial prefix sums in an array whose indices are interpreted through their binary representation. Each position i (one-based) holds the sum of a contiguous block whose length equals lowbit(i) = i & −i — the least significant set bit of i.',
    'Why prefix sums? Many problems ask for the sum of the first k elements, cumulative frequencies, or range sums that reduce to two prefixes. Scanning the array for every query is O(n). A static prefix array answers queries in O(1) but forces an O(n) rebuild after each update. A Fenwick Tree keeps both point updates and prefix queries at O(log n).',
    'Running example: [2, 1, 3, 4, 5, 2, 1, 6]. After a linear build, tree[4] stores 2+1+3+4 = 10 (covers one-based [1, 4]), while tree[5] stores only 5 (covers [5, 5]). The structure stores carefully chosen partial sums — not simply a copy of every original element.',
    'Public APIs in this lesson use zero-based indices (prefixSum(4) sums values[0..4]). Internally the BIT is one-based so textbook formulas apply directly: start at i = index + 1, then move with ± lowbit(i).',
    'Fenwick Trees shine for cumulative frequency tables, dynamic range sums, inversion counting with coordinate compression (/learn/coordinate-compression), and other sum-centric problems. For range minimum/maximum or lazy range updates, prefer a Segment Tree (/learn/segment-tree) or Lazy Propagation (/learn/lazy-propagation).',
  ],

  whyItMatters: [
    'Competitive programming and interviews often need many prefix or range-sum queries mixed with point updates — Fenwick Trees are the lightweight default for that mix.',
    'Understanding lowbit navigation makes binary index manipulation concrete instead of magical.',
    'The same frequency-tree idea powers inversion counting, counting smaller elements to the right, and online order-statistic sketches after compression.',
    'Comparing Fenwick and Segment Trees clarifies when a simpler sum-only structure is enough versus when general aggregates or range updates are required.',
  ],

  visualization: {
    title: 'Fenwick Tree in action',
    description:
      'Build a BIT over an array, step through prefix and range sums, and apply point additions or sets. Watch binary indices, covered intervals, and every visited BIT position.',
    type: 'fenwick-tree',
  },

  steps: [
    {
      title: 'What is a Fenwick Tree?',
      description:
        'An array-backed structure that stores partial sums so prefix queries and point updates both run in O(log n). It is called a Binary Indexed Tree because navigation follows the binary representation of indices via lowbit.',
    },
    {
      title: 'Why not recompute prefixes?',
      description:
        'Naive prefix sums rescan 0..i every time — O(n) per query. A static prefix array is O(1) to query but O(n) to rebuild after an update. Fenwick Trees share work across overlapping prefixes.',
    },
    {
      title: 'lowbit and covered intervals',
      description:
        'lowbit(i) = i & −i. Position i stores the sum of one-based indices [i − lowbit(i) + 1, i]. Example: i = 6 (110₂), lowbit = 2, covers [5, 6].',
    },
    {
      title: 'Linear construction',
      description:
        'Seed tree[i] = values[i − 1], then for each i add tree[i] into parent i + lowbit(i) when that parent exists. Each position propagates once → O(n) build.',
    },
    {
      title: 'Prefix sum query',
      description:
        'prefixSum(index) with zero-based index: set i = index + 1, add tree[i], then i −= lowbit(i) until i = 0. Example: prefixSum(4) visits one-based 5 then 4 and yields 15.',
    },
    {
      title: 'Point update and set',
      description:
        'update(index, delta) adds delta along i += lowbit(i). set(index, value) computes delta = value − previous, then reuses the same walk. Lesson demo: add 3 at index 2.',
    },
    {
      title: 'Range sum',
      description:
        'rangeSum(left, right) = prefixSum(right) − prefixSum(left − 1). When left = 0, subtract nothing. Inclusive zero-based ranges stay consistent with the rest of the platform.',
    },
    {
      title: 'Fenwick vs Segment Tree',
      description:
        'Both give O(log n) point updates and range sums. Fenwick is simpler and leaner for sums; Segment Trees generalize to min/max and (with lazy tags) range updates.',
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
        'Linear construction touches each index a constant number of times → O(n).',
        'Prefix, range, and point update each follow O(log n) lowbit jumps.',
        'lowbit skips whole blocks of indices that are already summarized, which is why the walk is logarithmic.',
        'Naive array: assignment O(1), but each prefix/range scan is O(n).',
      ],
      space: [
        'One BIT array of length n + 1 (index 0 unused) plus the original values → O(n).',
        'Typically less metadata than an explicit Segment Tree node graph.',
      ],
    },
  },

  pseudocode: `lowbit(i) = i & -i

Build(values):                          # O(n)
    n = length(values)
    tree = array of n+1 zeros           # one-based; tree[0] unused
    for i = 1..n:
        tree[i] = values[i - 1]
    for i = 1..n:
        parent = i + lowbit(i)
        if parent <= n:
            tree[parent] += tree[i]
    return tree

PrefixSum(tree, index):                 # zero-based inclusive; O(log n)
    i = index + 1
    sum = 0
    while i > 0:
        sum += tree[i]
        i -= lowbit(i)
    return sum

Update(tree, index, delta):             # zero-based; O(log n)
    i = index + 1
    while i <= n:
        tree[i] += delta
        i += lowbit(i)

Set(tree, values, index, value):
    delta = value - values[index]
    values[index] = value
    Update(tree, index, delta)

RangeSum(tree, left, right):            # zero-based inclusive; O(log n)
    if left == 0:
        return PrefixSum(tree, right)
    return PrefixSum(tree, right) - PrefixSum(tree, left - 1)`,

  code: {
    python: `class FenwickTree:
    def __init__(self, values=None):
        values = list(values or [])
        self.n = len(values)
        self.values = values
        self.tree = [0] * (self.n + 1)
        for i, value in enumerate(values, start=1):
            self.tree[i] = value
        for i in range(1, self.n + 1):
            parent = i + (i & -i)
            if parent <= self.n:
                self.tree[parent] += self.tree[i]

    def prefix_sum(self, index):
        i, total = index + 1, 0
        while i > 0:
            total += self.tree[i]
            i -= i & -i
        return total

    def update(self, index, delta):
        self.values[index] += delta
        i = index + 1
        while i <= self.n:
            self.tree[i] += delta
            i += i & -i

    def set(self, index, value):
        self.update(index, value - self.values[index])

    def range_sum(self, left, right):
        if left == 0:
            return self.prefix_sum(right)
        return self.prefix_sum(right) - self.prefix_sum(left - 1)


arr = [2, 1, 3, 4, 5, 2, 1, 6]
ft = FenwickTree(arr)
print(ft.prefix_sum(4))   # 15
print(ft.range_sum(1, 4)) # 13
ft.update(2, 3)
print(ft.values)          # [2, 1, 6, 4, 5, 2, 1, 6]`,

    javascript: `class FenwickTree {
  constructor(values = []) {
    this.values = [...values];
    this.n = this.values.length;
    this.tree = Array(this.n + 1).fill(0);
    for (let i = 1; i <= this.n; i++) this.tree[i] = this.values[i - 1];
    for (let i = 1; i <= this.n; i++) {
      const parent = i + (i & -i);
      if (parent <= this.n) this.tree[parent] += this.tree[i];
    }
  }

  prefixSum(index) {
    let i = index + 1;
    let sum = 0;
    while (i > 0) {
      sum += this.tree[i];
      i -= i & -i;
    }
    return sum;
  }

  update(index, delta) {
    this.values[index] += delta;
    let i = index + 1;
    while (i <= this.n) {
      this.tree[i] += delta;
      i += i & -i;
    }
  }

  set(index, value) {
    this.update(index, value - this.values[index]);
  }

  rangeSum(left, right) {
    if (left === 0) return this.prefixSum(right);
    return this.prefixSum(right) - this.prefixSum(left - 1);
  }
}

const arr = [2, 1, 3, 4, 5, 2, 1, 6];
const ft = new FenwickTree(arr);
console.log(ft.prefixSum(4));   // 15
console.log(ft.rangeSum(1, 4)); // 13
ft.update(2, 3);
console.log(ft.values);         // [2, 1, 6, 4, 5, 2, 1, 6]`,

    typescript: `class FenwickTree {
  private values: number[]
  private tree: number[]
  private n: number

  constructor(values: readonly number[] = []) {
    this.values = [...values]
    this.n = this.values.length
    this.tree = Array(this.n + 1).fill(0)
    for (let i = 1; i <= this.n; i += 1) {
      this.tree[i] = this.values[i - 1]!
    }
    for (let i = 1; i <= this.n; i += 1) {
      const parent = i + (i & -i)
      if (parent <= this.n) {
        this.tree[parent]! += this.tree[i]!
      }
    }
  }

  prefixSum(index: number): number {
    let i = index + 1
    let sum = 0
    while (i > 0) {
      sum += this.tree[i]!
      i -= i & -i
    }
    return sum
  }

  update(index: number, delta: number): void {
    this.values[index] = this.values[index]! + delta
    let i = index + 1
    while (i <= this.n) {
      this.tree[i] = this.tree[i]! + delta
      i += i & -i
    }
  }

  set(index: number, value: number): void {
    this.update(index, value - this.values[index]!)
  }

  rangeSum(left: number, right: number): number {
    if (left === 0) {
      return this.prefixSum(right)
    }
    return this.prefixSum(right) - this.prefixSum(left - 1)
  }

  getValues(): readonly number[] {
    return this.values
  }

  getTreeArray(): readonly number[] {
    return this.tree
  }
}

const arr = [2, 1, 3, 4, 5, 2, 1, 6]
const ft = new FenwickTree(arr)
console.log(ft.prefixSum(4)) // 15
console.log(ft.rangeSum(1, 4)) // 13
ft.update(2, 3)
console.log(ft.getValues()) // [2, 1, 6, 4, 5, 2, 1, 6]`,
  },

  whenToUse: [
    'Many prefix-sum or range-sum queries mixed with point updates.',
    'Cumulative frequency tables and dynamic counting problems.',
    'Inversion counting or “count smaller to the right” after coordinate compression.',
    'When you want a simpler sum-only structure than a full Segment Tree.',
  ],

  whenNotToUse: [
    'Static arrays with no updates — a plain Prefix Sum array (/learn/prefix-sum) is enough.',
    'Range minimum / maximum or other non-invertible aggregates — use a Segment Tree (/learn/segment-tree), a Sparse Table (/learn/sparse-table) when the array is static, or Square Root Decomposition (/learn/sqrt-decomposition) for a simple O(√n) option.',
    'Range additions or assignments — continue to Lazy Propagation (/learn/lazy-propagation).',
    'Tiny inputs where a linear scan is clearer and fast enough.',
  ],

  keyTakeaways: [
    'Fenwick Trees store partial sums indexed by binary structure: lowbit(i) = i & −i.',
    'Public APIs can stay zero-based while the BIT itself is one-based.',
    'Prefix walks subtract lowbit; update walks add lowbit — both O(log n).',
    'rangeSum(L, R) = prefix(R) − prefix(L − 1), with a clean left = 0 special case.',
    'Prefer Fenwick for sums and frequencies; prefer Segment Trees for general range aggregates and lazy range updates.',
    'Worked inversion idea: walk the array right-to-left, query how many smaller ranks are already in the frequency BIT, then add the current rank.',
  ],

  algorithmConnection: {
    title: 'Fenwick Tree vs Segment Tree',
    eyebrow: 'COMPARE',
    description:
      'Both structures answer dynamic range problems in O(log n). Choose based on which operations you need.',
    items: [
      {
        title: 'Implementation',
        description:
          'Fenwick Tree: compact BIT array + lowbit arithmetic. Segment Tree: explicit interval nodes (or a 4n array) with merge logic.',
      },
      {
        title: 'Memory',
        description:
          'Both are O(n). Fenwick typically stores n + 1 slots; Segment Trees often allocate about 4n slots or an explicit node list.',
      },
      {
        title: 'Point update & range sum',
        description:
          'Both O(log n). Fenwick expresses range sum as two prefixes; Segment Trees walk canonical complete-overlap nodes.',
      },
      {
        title: 'Range min / max',
        description:
          'Not straightforward on a classic sum Fenwick Tree. Segment Trees support min/max by swapping the merge function.',
      },
      {
        title: 'Lazy range updates',
        description:
          'Not standard on Fenwick Trees. Segment Trees + lazy tags (/learn/lazy-propagation) keep range add/assign at O(log n).',
      },
      {
        title: 'Best fit',
        description:
          'Fenwick: cumulative frequencies and sum problems. Segment Tree: general range aggregates and deferred range updates.',
      },
    ],
  },

  previousLesson: {
    title: 'Prefix Sum',
    href: '/learn/prefix-sum',
  },

  nextLesson: {
    title: 'Segment Tree',
    href: '/learn/segment-tree',
  },

  categoryHref: '/data-structures',
}
