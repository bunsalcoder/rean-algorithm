import type { Lesson } from './types'

export const sparseTable: Lesson = {
  slug: 'sparse-table',
  title: 'Sparse Table',
  description:
    'Learn Sparse Tables for static range queries: power-of-two preprocessing, overlapping-interval RMQ / range max / GCD in O(1), logarithm lookup, and when to prefer them over Segment or Fenwick Trees.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '40–45 min',
  tags: [
    'Data Structures',
    'Sparse Table',
    'Range Queries',
    'RMQ',
    'GCD',
    'Static Arrays',
    'Idempotent',
    'Intermediate',
  ],

  objectives: [
    'Explain what a Sparse Table is and why static arrays benefit from power-of-two preprocessing.',
    'Describe levels where st[k][i] stores the aggregate of [i, i + 2^k − 1].',
    'Build a Sparse Table level-by-level using the recurrence from the previous level.',
    'Answer range minimum, maximum, and GCD queries in O(1) with two overlapping intervals.',
    'Use a precomputed log2 lookup so queries avoid repeated logarithm calculations.',
    'Choose among Sparse Table, Segment Tree, and Fenwick Tree based on updates and aggregates.',
  ],

  overview: [
    'A Sparse Table is a static range-query structure. It precomputes answers for every interval whose length is a power of two, then answers inclusive queries by merging exactly two such intervals.',
    'Why do we need it? A plain array scan answers each range in O(n). Segment Trees keep queries and updates at O(log n). When the array never changes and the merge is idempotent (min, max, gcd), a Sparse Table trades O(n log n) preprocessing for true O(1) queries.',
    'A static array means values are fixed after construction — any change requires rebuilding the table. A range query asks for an aggregate over an inclusive index interval, for example min on [1, 5] of [4, 6, 1, 5, 7, 3, 2, 8].',
    'Preprocessing fills st[k][i] for k = 0 … floor(log2(n)) so each cell covers length 2^k starting at i. Incomplete intervals near the end of the array are simply omitted.',
    'Choose a Sparse Table instead of a Segment Tree when you need many static RMQ / max / GCD queries and never update. Prefer a Segment Tree (or Fenwick Tree for sums) when point or range updates matter.',
  ],

  whyItMatters: [
    'Static RMQ appears in competitive programming, LCA reduction tricks, and interview problems where the array is fixed.',
    'Overlapping intervals only work for idempotent merges — understanding that boundary stops you from mis-applying the technique to ordinary sums.',
    'Seeing O(n log n) prep unlock O(1) queries makes the Sparse Table vs Segment Tree tradeoff concrete.',
    'The same table shape supports min, max, and GCD by swapping the merge function.',
  ],

  visualization: {
    title: 'Sparse Table in action',
    description:
      'Build power-of-two levels over an array, inspect the log2 lookup, and step through O(1) overlapping-interval queries for min, max, and GCD.',
    type: 'sparse-table',
  },

  steps: [
    {
      title: 'What is a Sparse Table?',
      description:
        'A 2D table of precomputed aggregates for intervals of length 1, 2, 4, 8, …. Queries combine two overlapping power-of-two intervals instead of scanning the range.',
    },
    {
      title: 'Static arrays and range queries',
      description:
        'The input does not change after build. A range query asks for min / max / gcd on inclusive [L, R]. Preprocessing once makes many later queries cheap.',
    },
    {
      title: 'Levels and st[k][i]',
      description:
        'Level 0 = length 1, level 1 = length 2, level 2 = length 4, and so on. st[k][i] stores the aggregate of [i, i + 2^k − 1].',
    },
    {
      title: 'Preprocessing recurrence',
      description:
        'st[k][i] = merge(st[k − 1][i], st[k − 1][i + 2^(k − 1)]). For minimum on [4, 6, 1, 5, 7, 3, 2, 8], level 0 copies the array; higher levels merge halves.',
    },
    {
      title: 'Range Minimum Query',
      description:
        'length = R − L + 1, k = floor(log2(length)), then min(st[k][L], st[k][R − 2^k + 1]). The two intervals cover [L, R] and may overlap.',
    },
    {
      title: 'Maximum and GCD',
      description:
        'Same overlapping technique with Math.max or gcd. Both are idempotent: max(x, x) = x and gcd(x, x) = x, so overlap is safe.',
    },
    {
      title: 'Why not ordinary sum?',
      description:
        'Sum is not idempotent. Overlapping intervals would double-count shared elements. Use Prefix Sum, Fenwick Tree, or Segment Tree for range sums.',
    },
    {
      title: 'Logarithm lookup',
      description:
        'Precompute log2[i] = log2[⌊i / 2⌋] + 1 for i ≥ 2. Queries read k = log2[length] in O(1) without calling a floating-point log each time.',
    },
    {
      title: 'Complexity and comparisons',
      description:
        'Build O(n log n), query O(1), space O(n log n). Segment Trees update in O(log n); Fenwick Trees excel at dynamic sums. Pick based on updates and the aggregate.',
    },
  ],

  complexity: {
    time: {
      best: 'O(1) per query',
      average: 'O(n log n) build + O(1) per query',
      worst: 'O(n log n) build + O(1) per query',
    },
    space: 'O(n log n)',
    notes: {
      time: [
        'Build fills floor(log2(n)) + 1 levels; each element participates in O(log n) cells → O(n log n).',
        'Supported idempotent queries (min / max / gcd) merge two cells in O(1).',
        'Any update forces a full rebuild — there is no O(log n) point-update path.',
        'O(1) query time assumes the overlapping-interval technique for idempotent merges.',
      ],
      space: [
        'About n cells per level across O(log n) levels → O(n log n).',
        'An extra O(n) log2 lookup table answers floor(log2(length)) instantly.',
      ],
    },
  },

  pseudocode: `Build(values, merge):
    n = length(values)
    LOG = floor(log2(n)) + 1
    st[0][i] = values[i] for all i
    log2[1] = 0
    for i = 2..n:
        log2[i] = log2[floor(i / 2)] + 1
    for k = 1..LOG-1:
        for i = 0..n - 2^k:
            st[k][i] = merge(st[k-1][i], st[k-1][i + 2^(k-1)])
    return st, log2

Query(st, log2, left, right, merge):     # inclusive; O(1)
    length = right - left + 1
    k = log2[length]
    return merge(st[k][left], st[k][right - 2^k + 1])

# merge = min | max | gcd   (idempotent)
# do NOT use merge = + for this overlapping query`,

  code: {
    python: `def gcd(a, b):
    a, b = abs(a), abs(b)
    while b:
        a, b = b, a % b
    return a

class SparseTable:
    def __init__(self, values, op="min"):
        self.values = list(values)
        self.op = op
        self.n = len(values)
        self.st = []
        self.logs = [0] * (self.n + 1)
        if self.n == 0:
            return
        for i in range(2, self.n + 1):
            self.logs[i] = self.logs[i // 2] + 1
        levels = self.logs[self.n] + 1
        self.st = [[0] * self.n for _ in range(levels)]
        self.st[0] = self.values[:]
        for k in range(1, levels):
            span = 1 << k
            half = 1 << (k - 1)
            for i in range(self.n - span + 1):
                self.st[k][i] = self.merge(self.st[k - 1][i], self.st[k - 1][i + half])

    def merge(self, a, b):
        if self.op == "min":
            return min(a, b)
        if self.op == "max":
            return max(a, b)
        return gcd(a, b)

    def query(self, left, right):
        length = right - left + 1
        k = self.logs[length]
        return self.merge(self.st[k][left], self.st[k][right - (1 << k) + 1])


arr = [4, 6, 1, 5, 7, 3, 2, 8]
st = SparseTable(arr, "min")
print(st.query(1, 5))  # 1
print(st.query(0, 7))  # 1`,

    javascript: `function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

class SparseTable {
  constructor(values = [], op = "min") {
    this.values = [...values];
    this.op = op;
    this.n = this.values.length;
    this.logs = Array(this.n + 1).fill(0);
    this.st = [];
    if (this.n === 0) return;
    for (let i = 2; i <= this.n; i++) this.logs[i] = this.logs[Math.floor(i / 2)] + 1;
    const levels = this.logs[this.n] + 1;
    this.st = Array.from({ length: levels }, () => Array(this.n).fill(0));
    this.st[0] = [...this.values];
    for (let k = 1; k < levels; k++) {
      const span = 1 << k;
      const half = 1 << (k - 1);
      for (let i = 0; i <= this.n - span; i++) {
        this.st[k][i] = this.merge(this.st[k - 1][i], this.st[k - 1][i + half]);
      }
    }
  }

  merge(a, b) {
    if (this.op === "min") return Math.min(a, b);
    if (this.op === "max") return Math.max(a, b);
    return gcd(a, b);
  }

  query(left, right) {
    const length = right - left + 1;
    const k = this.logs[length];
    return this.merge(this.st[k][left], this.st[k][right - (1 << k) + 1]);
  }
}

const arr = [4, 6, 1, 5, 7, 3, 2, 8];
const st = new SparseTable(arr, "min");
console.log(st.query(1, 5)); // 1
console.log(st.query(0, 7)); // 1`,

    typescript: `type SparseOp = 'min' | 'max' | 'gcd'

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const next = x % y
    x = y
    y = next
  }
  return x
}

class SparseTable {
  private values: number[]
  private st: number[][]
  private logs: number[]
  private op: SparseOp
  private n: number

  constructor(values: readonly number[] = [], op: SparseOp = 'min') {
    this.values = [...values]
    this.op = op
    this.n = this.values.length
    this.logs = Array(this.n + 1).fill(0)
    this.st = []
    if (this.n === 0) {
      return
    }
    for (let i = 2; i <= this.n; i += 1) {
      this.logs[i] = this.logs[Math.floor(i / 2)]! + 1
    }
    const levels = this.logs[this.n]! + 1
    this.st = Array.from({ length: levels }, () => Array(this.n).fill(0))
    this.st[0] = [...this.values]
    for (let k = 1; k < levels; k += 1) {
      const span = 1 << k
      const half = 1 << (k - 1)
      for (let i = 0; i <= this.n - span; i += 1) {
        this.st[k]![i] = this.merge(this.st[k - 1]![i]!, this.st[k - 1]![i + half]!)
      }
    }
  }

  private merge(a: number, b: number): number {
    if (this.op === 'min') return Math.min(a, b)
    if (this.op === 'max') return Math.max(a, b)
    return gcd(a, b)
  }

  query(left: number, right: number): number {
    const length = right - left + 1
    const k = this.logs[length]!
    return this.merge(this.st[k]![left]!, this.st[k]![right - (1 << k) + 1]!)
  }

  getTable(): readonly (readonly number[])[] {
    return this.st
  }

  getLogs(): readonly number[] {
    return this.logs
  }

  getLevels(): number {
    return this.st.length
  }
}

const arr = [4, 6, 1, 5, 7, 3, 2, 8]
const st = new SparseTable(arr, 'min')
console.log(st.query(1, 5)) // 1
console.log(st.query(0, 7)) // 1
console.log(st.getLevels()) // 4`,
  },

  whenToUse: [
    'The array is static — no point or range updates after construction.',
    'You need many range minimum, maximum, or GCD queries.',
    'O(n log n) preprocessing and O(n log n) memory are acceptable for O(1) queries.',
    'Teaching idempotent merges and overlapping power-of-two covers.',
  ],

  whenNotToUse: [
    'The array receives updates — rebuild is required; prefer a Segment Tree (/learn/segment-tree), Fenwick Tree (/learn/fenwick-tree), or Square Root Decomposition (/learn/sqrt-decomposition). Many static offline queries may fit Mo’s Algorithm (/learn/mos-algorithm).',
    'You need range sums — overlapping intervals double-count; use Prefix Sum, Fenwick, Segment Tree, or Square Root Decomposition.',
    'You need range updates — continue to Lazy Propagation (/learn/lazy-propagation).',
    'A single scan or a handful of queries — building the table adds unnecessary work.',
  ],

  keyTakeaways: [
    'Sparse Tables precompute power-of-two intervals: st[k][i] covers [i, i + 2^k − 1].',
    'Build uses st[k][i] = merge(st[k − 1][i], st[k − 1][i + 2^(k − 1)]).',
    'Query: k = floor(log2(R − L + 1)), then merge two overlapping intervals of length 2^k.',
    'Min, max, and gcd work because they are idempotent; ordinary sum does not.',
    'log2[i] = log2[⌊i / 2⌋] + 1 avoids repeated logarithm work.',
    'Build O(n log n), query O(1), space O(n log n). Updates require a full rebuild.',
    'Prefer Segment / Fenwick Trees when the array changes; prefer Sparse Tables for static idempotent RMQ-style work.',
  ],

  thinkingGuide: {
    title: 'Two Overlapping Intervals',
    description:
      'Every supported query reduces to picking k and merging two cells.',
    steps: [
      'Compute length = right − left + 1.',
      'Look up k = log2[length] (or floor(log2(length))).',
      'Read A = st[k][left] covering [left, left + 2^k − 1].',
      'Read B = st[k][right − 2^k + 1] covering [right − 2^k + 1, right].',
      'Return merge(A, B). Overlap is fine when merge(x, x) = x.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement Sparse Tables.',
    mistakes: [
      {
        title: 'Using overlapping intervals for sum',
        explanation:
          'Sum is not idempotent. Shared elements would be counted twice. Use Prefix Sum / Fenwick / Segment Tree instead.',
      },
      {
        title: 'Off-by-one on inclusive ends',
        explanation:
          'This lesson uses inclusive [left, right]. The second start index is right − 2^k + 1, not right − 2^k.',
      },
      {
        title: 'Filling incomplete intervals past n',
        explanation:
          'Only store starts where i + 2^k − 1 < n. Writing past the end invents fake cells.',
      },
      {
        title: 'Assuming updates are free',
        explanation:
          'Sparse Tables are static. Changing one value requires rebuilding every affected level.',
      },
      {
        title: 'Wrong gcd on negatives',
        explanation:
          'Normalize with absolute values (or an equivalent convention) so gcd(−12, 18) behaves as expected.',
      },
      {
        title: 'Mutating visualization snapshots',
        explanation:
          'Playback frames must clone state. Updating in place rewrites history when scrubbing steps.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Sparse Table vs Segment Tree vs Fenwick Tree',
    eyebrow: 'COMPARE',
    description:
      'All three answer range questions, but they differ on updates, supported aggregates, and query cost.',
    items: [
      {
        title: 'Static range minimum / maximum',
        description:
          'Sparse Table O(1). Segment Tree O(log n). Fenwick Tree is not a natural fit for classic RMQ.',
      },
      {
        title: 'Static range GCD',
        description:
          'Sparse Table O(1) with the same overlapping technique. Segment Tree O(log n).',
      },
      {
        title: 'Range sum',
        description:
          'Standard overlapping Sparse Table query does not support sum. Segment Tree and Fenwick Tree answer sums in O(log n); Prefix Sum is O(1) when static.',
      },
      {
        title: 'Point / range updates',
        description:
          'Sparse Table: rebuild required. Segment Tree: O(log n) point updates; Lazy Propagation for range updates. Fenwick Tree: O(log n) point updates for sums.',
      },
      {
        title: 'Preprocessing',
        description:
          'Sparse Table O(n log n). Segment Tree O(n). Fenwick Tree O(n) with linear construction.',
      },
    ],
  },

  previousLesson: {
    title: 'Lazy Propagation',
    href: '/learn/lazy-propagation',
  },

  nextLesson: {
    title: 'Square Root Decomposition',
    href: '/learn/sqrt-decomposition',
  },

  categoryHref: '/data-structures',
}
