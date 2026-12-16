import type { Lesson } from './types'

export const sqrtDecomposition: Lesson = {
  slug: 'sqrt-decomposition',
  title: 'Square Root Decomposition',
  description:
    'Learn Square Root Decomposition for block-based range queries: choose B ≈ √n, answer range sums and minima with partial scans plus full-block aggregates, and refresh blocks after point updates.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '40–45 min',
  tags: [
    'Data Structures',
    'Square Root Decomposition',
    'Range Queries',
    'RMQ',
    'Block Size',
    'Point Updates',
    'Intermediate',
  ],

  objectives: [
    'Explain why dividing an array into blocks of size ≈ √n balances leftover scans against the number of blocks.',
    'Build block sum and minimum aggregates for an array with automatic or custom block size.',
    'Answer inclusive rangeSum queries with partial prefix, full blocks, and partial suffix.',
    'Answer inclusive rangeMin queries with the same three-way structure.',
    'Apply point updates that refresh one block sum with a delta and rescan that block for minimum.',
    'Compare Square Root Decomposition with Fenwick Tree, Segment Tree, and Sparse Table trade-offs.',
  ],

  overview: [
    'Square Root Decomposition is a general technique: split an array into contiguous blocks of length B ≈ √n, store an aggregate per block, and answer range questions by combining a few element scans with O(1) full-block lookups.',
    'Why blocks? A naive scan costs O(n) per query. Precomputing one value per block lets you skip entire segments. Choosing B near √n balances “how many leftover elements?” against “how many blocks?” so typical queries cost about O(√n).',
    'Example array [2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1] has n = 12, so B = floor(√12) = 3 and four blocks: [2,4,1], [7,3,6], [8,5,9], [2,4,1].',
    'Range sum on [2, 9] scans leftovers at the ends and adds precomputed sums for fully covered middle blocks. Full blocks are O(1) each because their aggregates were computed during build.',
    'Prefer this structure when implementation simplicity matters and O(√n) is acceptable. Prefer Fenwick or Segment Trees for tighter O(log n) bounds, or a Sparse Table for static O(1) idempotent RMQ.',
  ],

  whyItMatters: [
    'Many competitive-programming problems accept O((n + q) √n) solutions when a Segment Tree feels heavy.',
    'The same block idea extends to frequency maps, Mo’s algorithm (offline queries), and other √n techniques.',
    'Seeing the B vs n/B tradeoff makes Jump Search’s √n step and this structure click as the same balancing idea.',
    'Point updates stay local: only one block’s aggregates change, so you avoid rebuilding the whole array.',
  ],

  visualization: {
    title: 'Square Root Decomposition in action',
    description:
      'Build blocks over an array, step through range sum and range minimum queries, apply point updates, and compare analytical work across block sizes.',
    type: 'sqrt-decomposition',
  },

  steps: [
    {
      title: 'What is Square Root Decomposition?',
      description:
        'Divide the array into contiguous blocks, store an aggregate for each block, and answer ranges by scanning leftovers plus reading full-block aggregates.',
    },
    {
      title: 'Why √n?',
      description:
        'blockSize = floor(√n) balances leftover element work (O(B)) against the number of blocks touched (O(n/B)). Both terms become about √n.',
    },
    {
      title: 'Build blocks',
      description:
        'For each block, scan its elements once to store sum and minimum. Construction is O(n). Custom B is allowed for experimentation.',
    },
    {
      title: 'Range sum — three phases',
      description:
        'Scan until the next block boundary, add complete block sums in O(1) each, then scan the trailing partial block. Example: rangeSum(2, 9) on the lesson array.',
    },
    {
      title: 'Why full blocks are O(1)',
      description:
        'The block sum was precomputed. Touching a fully covered block costs one addition, not a scan of B elements.',
    },
    {
      title: 'Point updates',
      description:
        'Locate the block, write the new array value, add Δ to the block sum (O(1)), and rescan that block for the new minimum (O(B)).',
    },
    {
      title: 'Range minimum',
      description:
        'Same three-way structure using block minima. Updates for min must rescan because a single value does not uniquely determine the old minimum.',
    },
    {
      title: 'Block-size experiments',
      description:
        'Try B = 1, √n, and n. Analytical work (partials + full blocks) shows the tradeoff — these are not wall-clock benchmarks.',
    },
    {
      title: 'Complexity and comparisons',
      description:
        'With B ≈ √n: query O(√n), update O(√n) for min (O(1) sum with delta), space O(n). Fenwick / Segment Trees are O(log n); Sparse Table is O(1) static RMQ.',
    },
  ],

  complexity: {
    time: {
      best: 'O(√n) query with B ≈ √n',
      average: 'O(n) build + O(√n) query/update',
      worst: 'O(B + n/B) query; O(B) min update',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Number of blocks ≈ n/B. Range query work is O(B) leftover elements plus O(n/B) full blocks → O(B + n/B).',
        'Choosing B ≈ √n yields about O(√n) per query.',
        'Point update for sum can apply a delta in O(1); refreshing a block minimum rescans O(B) elements.',
        'Actual wall-clock time depends on constants, cache behavior, and the chosen B — do not treat analytical work units as benchmarks.',
      ],
      space: [
        'Original array O(n) plus O(n/B) block aggregates → O(n) overall.',
        'No O(n log n) table like a Sparse Table; memory stays linear.',
      ],
    },
  },

  pseudocode: `Build(values, B = floor(sqrt(n))):
    for each block b:
        blockSum[b] = sum of elements in block b
        blockMin[b] = min of elements in block b

RangeSum(left, right):            # inclusive, zero-based
    sum = 0
    i = left
    while i <= right and i % B != 0:   # partial prefix
        sum += values[i]; i += 1
    while i + B - 1 <= right:          # full blocks
        sum += blockSum[i / B]; i += B
    while i <= right:                  # partial suffix
        sum += values[i]; i += 1
    return sum

RangeMin(left, right):                 # same shape with blockMin / Math.min

Update(index, newValue):
    b = floor(index / B)
    delta = newValue - values[index]
    values[index] = newValue
    blockSum[b] += delta               # O(1)
    blockMin[b] = min over block b     # O(B)`,

  code: {
    python: `import math

class SqrtDecomposition:
    def __init__(self, values, block_size=None):
        self.values = list(values)
        n = len(self.values)
        self.B = block_size if block_size else max(1, int(math.sqrt(n)) if n else 1)
        self.block_sums = []
        self.block_mins = []
        self._rebuild()

    def _rebuild(self):
        self.block_sums.clear()
        self.block_mins.clear()
        n, B = len(self.values), self.B
        for start in range(0, n, B):
            chunk = self.values[start:start + B]
            self.block_sums.append(sum(chunk))
            self.block_mins.append(min(chunk))

    def range_sum(self, left, right):
        total, i, B = 0, left, self.B
        while i <= right and i % B != 0:
            total += self.values[i]
            i += 1
        while i + B - 1 <= right:
            total += self.block_sums[i // B]
            i += B
        while i <= right:
            total += self.values[i]
            i += 1
        return total

    def range_min(self, left, right):
        answer, i, B = float("inf"), left, self.B
        while i <= right and i % B != 0:
            answer = min(answer, self.values[i])
            i += 1
        while i + B - 1 <= right:
            answer = min(answer, self.block_mins[i // B])
            i += B
        while i <= right:
            answer = min(answer, self.values[i])
            i += 1
        return answer

    def update(self, index, new_value):
        b = index // self.B
        delta = new_value - self.values[index]
        self.values[index] = new_value
        self.block_sums[b] += delta
        start = b * self.B
        chunk = self.values[start:start + self.B]
        self.block_mins[b] = min(chunk)

arr = [2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1]
sd = SqrtDecomposition(arr)
print(sd.range_sum(2, 9))  # 41
print(sd.range_min(2, 9))  # 1
sd.update(4, 10)
print(sd.range_sum(2, 9))  # 48`,
    javascript: `class SqrtDecomposition {
  constructor(values, blockSize = null) {
    this.values = [...values];
    const n = this.values.length;
    this.B =
      blockSize ?? (n > 0 ? Math.max(1, Math.floor(Math.sqrt(n))) : 1);
    this.blockSums = [];
    this.blockMins = [];
    this._rebuild();
  }

  _rebuild() {
    this.blockSums = [];
    this.blockMins = [];
    const { values, B } = this;
    for (let start = 0; start < values.length; start += B) {
      const chunk = values.slice(start, start + B);
      this.blockSums.push(chunk.reduce((a, b) => a + b, 0));
      this.blockMins.push(Math.min(...chunk));
    }
  }

  rangeSum(left, right) {
    let sum = 0;
    let i = left;
    const { values, B, blockSums } = this;
    while (i <= right && i % B !== 0) {
      sum += values[i++];
    }
    while (i + B - 1 <= right) {
      sum += blockSums[Math.floor(i / B)];
      i += B;
    }
    while (i <= right) {
      sum += values[i++];
    }
    return sum;
  }

  rangeMin(left, right) {
    let answer = Infinity;
    let i = left;
    const { values, B, blockMins } = this;
    while (i <= right && i % B !== 0) {
      answer = Math.min(answer, values[i++]);
    }
    while (i + B - 1 <= right) {
      answer = Math.min(answer, blockMins[Math.floor(i / B)]);
      i += B;
    }
    while (i <= right) {
      answer = Math.min(answer, values[i++]);
    }
    return answer;
  }

  update(index, newValue) {
    const b = Math.floor(index / this.B);
    const delta = newValue - this.values[index];
    this.values[index] = newValue;
    this.blockSums[b] += delta;
    const start = b * this.B;
    const chunk = this.values.slice(start, start + this.B);
    this.blockMins[b] = Math.min(...chunk);
  }
}

const arr = [2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1];
const sd = new SqrtDecomposition(arr);
console.log(sd.rangeSum(2, 9)); // 41
console.log(sd.rangeMin(2, 9)); // 1
sd.update(4, 10);
console.log(sd.rangeSum(2, 9)); // 48`,
    typescript: `class SqrtDecomposition {
  private values: number[]
  private B: number
  private blockSums: number[] = []
  private blockMins: number[] = []

  constructor(values: readonly number[], blockSize: number | null = null) {
    this.values = [...values]
    const n = this.values.length
    this.B =
      blockSize ?? (n > 0 ? Math.max(1, Math.floor(Math.sqrt(n))) : 1)
    this.rebuild()
  }

  private rebuild(): void {
    this.blockSums = []
    this.blockMins = []
    const { values, B } = this
    for (let start = 0; start < values.length; start += B) {
      const chunk = values.slice(start, start + B)
      this.blockSums.push(chunk.reduce((a, b) => a + b, 0))
      this.blockMins.push(Math.min(...chunk))
    }
  }

  rangeSum(left: number, right: number): number {
    let sum = 0
    let i = left
    const { values, B, blockSums } = this
    while (i <= right && i % B !== 0) {
      sum += values[i++]!
    }
    while (i + B - 1 <= right) {
      sum += blockSums[Math.floor(i / B)]!
      i += B
    }
    while (i <= right) {
      sum += values[i++]!
    }
    return sum
  }

  rangeMin(left: number, right: number): number {
    let answer = Number.POSITIVE_INFINITY
    let i = left
    const { values, B, blockMins } = this
    while (i <= right && i % B !== 0) {
      answer = Math.min(answer, values[i++]!)
    }
    while (i + B - 1 <= right) {
      answer = Math.min(answer, blockMins[Math.floor(i / B)]!)
      i += B
    }
    while (i <= right) {
      answer = Math.min(answer, values[i++]!)
    }
    return answer
  }

  update(index: number, newValue: number): void {
    const b = Math.floor(index / this.B)
    const delta = newValue - this.values[index]!
    this.values[index] = newValue
    this.blockSums[b]! += delta
    const start = b * this.B
    const chunk = this.values.slice(start, start + this.B)
    this.blockMins[b] = Math.min(...chunk)
  }

  getBlockSize(): number {
    return this.B
  }
}

const arr = [2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1]
const sd = new SqrtDecomposition(arr)
console.log(sd.rangeSum(2, 9)) // 41
console.log(sd.rangeMin(2, 9)) // 1
sd.update(4, 10)
console.log(sd.rangeSum(2, 9)) // 48`,
  },

  whenToUse: [
    'You need range sums or minima with occasional point updates and O(√n) is acceptable.',
    'Implementation simplicity matters more than the tightest asymptotic bound.',
    'You want to experiment with block size or teach the B vs n/B tradeoff.',
    'Offline / Mo’s-style workflows where √n blocking is already part of the approach.',
  ],

  whenNotToUse: [
    'You need guaranteed O(log n) queries and updates — prefer a Segment Tree (/learn/segment-tree) or Fenwick Tree (/learn/fenwick-tree).',
    'The array is static and you need O(1) idempotent RMQ — use a Sparse Table (/learn/sparse-table).',
    'Only static range sums are required — Prefix Sum answers those in O(1) (/learn/prefix-sum).',
    'You need range updates (add/assign) — continue to Lazy Propagation (/learn/lazy-propagation).',
  ],

  keyTakeaways: [
    'Square Root Decomposition stores one aggregate per block of size B ≈ √n.',
    'Range queries scan leftover elements and add full-block aggregates in O(1) each.',
    'With B ≈ √n, query cost is about O(√n); space stays O(n).',
    'Point updates touch one block: sum via Δ in O(1), minimum via a block rescan in O(B).',
    'Smaller B → more blocks; larger B → longer leftover scans — √n balances both.',
    'It is a technique family (sums, mins, frequencies, Mo’s algorithm), not a single fixed tree shape.',
    'Choose Fenwick / Segment Tree for O(log n), Sparse Table for static O(1) RMQ, or √decomp when simplicity + O(√n) is enough.',
  ],

  thinkingGuide: {
    title: 'Three Query Phases',
    description:
      'Every inclusive range query walks leftovers, then full blocks, then leftovers again.',
    steps: [
      'Walk i from left while i ≤ right and i is not on a block boundary — add/min each element.',
      'While a full block fits inside the remaining range, apply blockSum[b] or blockMin[b] in O(1).',
      'Finish any trailing indices one-by-one.',
      'Example: rangeSum(2, 9) on [2,4,1,7,3,6,8,5,9,2,4,1] with B=3 uses element 2, full blocks 1–2, then element 9.',
      'Never rescan a fully covered block — that is why preprocessing pays off.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement Square Root Decomposition.',
    mistakes: [
      {
        title: 'Forgetting inclusive ends',
        explanation:
          'This lesson uses inclusive [left, right]. Off-by-one errors break both partial scans and the “full block fits” test i + B − 1 ≤ right.',
      },
      {
        title: 'Treating every block as full',
        explanation:
          'Partial blocks at the ends must be scanned element-by-element. Only completely covered blocks use the precomputed aggregate.',
      },
      {
        title: 'Updating min with a delta',
        explanation:
          'Unlike sum, minimum is not invertible from a single old value. Rescan the affected block (or rebuild that block).',
      },
      {
        title: 'Assuming √n is mandatory',
        explanation:
          '√n is the usual balance point, but custom B is valid. Extreme sizes (1 or n) just shift work between partials and blocks.',
      },
      {
        title: 'Calling analytical work a benchmark',
        explanation:
          'Counting partials + full blocks teaches the tradeoff. It is not a measured runtime on your machine.',
      },
      {
        title: 'Mutating visualization snapshots',
        explanation:
          'Playback frames must clone state. Updating in place rewrites history when scrubbing steps.',
      },
    ],
  },

  algorithmConnection: {
    title:
      'Square Root Decomposition vs Fenwick vs Segment Tree vs Sparse Table',
    eyebrow: 'COMPARE',
    description:
      'All four answer range questions, but they differ on updates, supported aggregates, and asymptotic cost.',
    items: [
      {
        title: 'Range sum',
        description:
          '√decomp O(√n). Fenwick O(log n). Segment Tree O(log n). Sparse Table is not standard for sum (overlap double-counts).',
      },
      {
        title: 'Range minimum',
        description:
          '√decomp O(√n). Fenwick is awkward for classic RMQ. Segment Tree O(log n). Sparse Table O(1) when static.',
      },
      {
        title: 'Point update',
        description:
          '√decomp O(√n) for general aggregates (O(1) sum with delta). Fenwick / Segment Tree O(log n). Sparse Table requires rebuild.',
      },
      {
        title: 'Range update',
        description:
          '√decomp has specialized variants. Fenwick needs extra techniques. Segment Tree + Lazy Propagation handles range add/assign. Sparse Table: rebuild.',
      },
      {
        title: 'Implementation',
        description:
          '√decomp is relatively simple arrays. Fenwick is compact. Segment Trees are more complex. Sparse Tables are moderate but static-only.',
      },
    ],
  },

  previousLesson: {
    title: 'Sparse Table',
    href: '/learn/sparse-table',
  },

  nextLesson: {
    title: "Mo's Algorithm",
    href: '/learn/mos-algorithm',
  },

  categoryHref: '/data-structures',
}
