import type { Lesson } from './types'

export const mosAlgorithm: Lesson = {
  slug: 'mos-algorithm',
  title: "Mo's Algorithm",
  description:
    "Learn Mo's Algorithm for offline range queries: sort queries by block decomposition, maintain a sliding interval with add/remove, and answer many static queries efficiently — including distinct counts.",
  category: 'Data Structures',
  difficulty: 'Advanced',
  estimatedTime: '45–50 min',
  tags: [
    'Data Structures',
    "Mo's Algorithm",
    'Offline Queries',
    'Range Queries',
    'Block Decomposition',
    'Distinct Count',
    'Advanced',
  ],

  objectives: [
    'Explain offline vs online queries and why Mo’s Algorithm needs all queries up front.',
    'Sort queries by left-block (ordinary or snake ordering) with B ≈ √n.',
    'Maintain an active interval [currentL, currentR] starting from an empty state.',
    'Expand and shrink pointers with add/remove while updating a frequency map.',
    'Answer distinct-count (and sum) queries, storing results by original index.',
    'Compare Mo’s Algorithm with Square Root Decomposition and Segment Trees.',
  ],

  overview: [
    "Mo's Algorithm optimizes many range queries on a static array by processing them offline: receive every query first, reorder them, then answer while sliding two pointers.",
    'Independently scanning each query costs about O(N) per query — O(NQ) total. Reordering so nearby queries share similar intervals reduces how far the pointers travel.',
    'Example array [1, 2, 1, 3, 2, 4, 1, 3] with queries [0,4], [1,3], [2,7], [5,7], [0,7]. Processing in original order can jump the right pointer back and forth; Mo’s sort groups by left block first.',
    'Default block size B = floor(√n) is a useful heuristic that yields the classic O((N + Q)√N) movement bound — not a guarantee that every input is faster than a naive scan.',
    'This lesson focuses on distinct values in a range (frequency map). The same pointer machinery can maintain sum or other states when add/remove is efficient — not every range problem fits Mo’s.',
  ],

  whyItMatters: [
    'Competitive-programming problems often ask many static range questions where updates are absent and offline reordering is allowed.',
    'Mo’s Algorithm connects Square Root Decomposition’s block idea to offline query ordering — a natural next step after √decomp.',
    'Seeing add/remove on a sliding interval builds intuition shared with sliding-window techniques, but for arbitrary (reordered) ranges.',
    'Understanding when Mo’s helps — and when a Segment Tree or √decomp is simpler — avoids overusing a specialized tool.',
  ],

  visualization: {
    title: "Mo's Algorithm in action",
    description:
      'Enter an array and queries, choose ordinary or snake ordering, step through pointer expands/shrinks, and inspect distinct-count or sum results in original order.',
    type: 'mos-algorithm',
  },

  steps: [
    {
      title: "What is Mo's Algorithm?",
      description:
        'An offline technique: sort range queries by blocks, maintain one active interval, and answer each query after moving left/right pointers with add/remove.',
    },
    {
      title: 'Offline vs online',
      description:
        'Online: answer each query before knowing later ones. Offline: collect all queries, reorder freely, then return answers in the original order. Mo’s requires the offline setting.',
    },
    {
      title: 'Why query order matters',
      description:
        'On [1, 2, 1, 3, 2, 4, 1, 3], answering [0,7] then [1,3] forces a large shrink. Sorting by left block keeps consecutive intervals closer and cuts pointer travel.',
    },
    {
      title: 'Block-based sorting',
      description:
        'block = floor(left / B). Sort by block ascending, then by right (ordinary ascending, or snake alternating direction). B ≈ √n is the common heuristic.',
    },
    {
      title: 'Empty interval start',
      description:
        'currentL = 0, currentR = −1. Expand left/right to cover the first query, then adjust for each subsequent sorted query.',
    },
    {
      title: 'Pointer movement order',
      description:
        'For target [L, R]: while currentL > L add(--currentL); while currentR < R add(++currentR); while currentL < L remove(currentL++); while currentR > R remove(currentR--).',
    },
    {
      title: 'Distinct count with frequencies',
      description:
        'Add increases frequency; distinct grows when 0→1. Remove decreases frequency; distinct shrinks when 1→0. Store the answer at the query’s originalIndex.',
    },
    {
      title: 'Complexity',
      description:
        'Sorting O(Q log Q). With B ≈ √n, total pointer movement is commonly bounded by O((N + Q)√N). Space O(N + Q). Counts are analytical, not benchmarks.',
    },
    {
      title: 'When to use Mo’s',
      description:
        'Many static offline queries with efficient add/remove. Prefer √decomp or Segment Trees for online queries or point/range updates.',
    },
  ],

  complexity: {
    time: {
      best: 'O((N + Q)√N) with B ≈ √n (typical bound)',
      average: 'O(Q log Q + (N + Q)√N) process',
      worst: 'Depends on pointer travel; bound assumes suitable B',
    },
    space: 'O(N + Q)',
    notes: {
      time: [
        'Query sorting costs O(Q log Q).',
        'Processing cost is driven by total left/right pointer movement across sorted queries.',
        'With block size B ≈ √N, a standard analysis bounds movement by about O((N + Q)√N) for ordinary Mo’s.',
        'This is a general bound, not a guarantee that every input beats a naive O(NQ) scan in wall-clock time.',
        'Snake ordering can reduce right-pointer zigzag between blocks; movement counts in the playground are educational simulations.',
      ],
      space: [
        'Store the array O(N), queries O(Q), frequency map O(universe size) — typically O(N) after coordinate compression (/learn/coordinate-compression) in practice.',
        'Answers array O(Q) restores original order.',
      ],
    },
  },

  pseudocode: `MoProcess(values, queries, B = floor(sqrt(n)), ordering):
    # queries[i] = (L, R, originalIndex)
    sort queries by (floor(L / B), then R asc
         or snake: R desc when block is odd)

    currentL, currentR = 0, -1
    freq = empty map; distinct = 0
    answers = array of size Q

    add(i):
        v = values[i]
        if freq[v] == 0: distinct += 1
        freq[v] += 1

    remove(i):
        v = values[i]
        freq[v] -= 1
        if freq[v] == 0: distinct -= 1

    for each query (L, R, idx) in sorted order:
        while currentL > L: currentL -= 1; add(currentL)
        while currentR < R: currentR += 1; add(currentR)
        while currentL < L: remove(currentL); currentL += 1
        while currentR > R: remove(currentR); currentR -= 1
        answers[idx] = distinct

    return answers`,

  code: {
    python: `import math
from collections import defaultdict

def mos_distinct(values, queries, block_size=None, snake=False):
    """queries: list of (left, right) inclusive. Returns answers in original order."""
    n, q = len(values), len(queries)
    if q == 0:
        return []
    B = block_size or max(1, int(math.sqrt(n)) if n else 1)
    tagged = [(L, R, i) for i, (L, R) in enumerate(queries)]

    def key(item):
        L, R, _ = item
        block = L // B
        if snake and block % 2 == 1:
            return (block, -R)
        return (block, R)

    tagged.sort(key=key)

    cur_l, cur_r = 0, -1
    freq = defaultdict(int)
    distinct = 0
    answers = [0] * q

    def add(i):
        nonlocal distinct
        v = values[i]
        if freq[v] == 0:
            distinct += 1
        freq[v] += 1

    def remove(i):
        nonlocal distinct
        v = values[i]
        freq[v] -= 1
        if freq[v] == 0:
            distinct -= 1

    for L, R, idx in tagged:
        while cur_l > L:
            cur_l -= 1
            add(cur_l)
        while cur_r < R:
            cur_r += 1
            add(cur_r)
        while cur_l < L:
            remove(cur_l)
            cur_l += 1
        while cur_r > R:
            remove(cur_r)
            cur_r -= 1
        answers[idx] = distinct

    return answers

arr = [1, 2, 1, 3, 2, 4, 1, 3]
qs = [(0, 4), (1, 3), (2, 7), (5, 7), (0, 7)]
print(mos_distinct(arr, qs))  # [3, 3, 4, 3, 4]`,
    javascript: `function mosDistinct(values, queries, blockSize = null, snake = false) {
  const n = values.length;
  const q = queries.length;
  if (q === 0) return [];
  const B = blockSize ?? (n > 0 ? Math.max(1, Math.floor(Math.sqrt(n))) : 1);
  const tagged = queries.map(([L, R], i) => ({ L, R, i }));
  tagged.sort((a, b) => {
    const ba = Math.floor(a.L / B);
    const bb = Math.floor(b.L / B);
    if (ba !== bb) return ba - bb;
    if (snake && ba % 2 === 1) return b.R - a.R;
    return a.R - b.R;
  });

  let curL = 0;
  let curR = -1;
  const freq = new Map();
  let distinct = 0;
  const answers = Array(q).fill(0);

  const add = (i) => {
    const v = values[i];
    const prev = freq.get(v) ?? 0;
    if (prev === 0) distinct += 1;
    freq.set(v, prev + 1);
  };
  const remove = (i) => {
    const v = values[i];
    const prev = freq.get(v) ?? 0;
    if (prev === 1) {
      distinct -= 1;
      freq.delete(v);
    } else {
      freq.set(v, prev - 1);
    }
  };

  for (const { L, R, i } of tagged) {
    while (curL > L) add(--curL);
    while (curR < R) add(++curR);
    while (curL < L) remove(curL++);
    while (curR > R) remove(curR--);
    answers[i] = distinct;
  }
  return answers;
}

const arr = [1, 2, 1, 3, 2, 4, 1, 3];
const qs = [[0, 4], [1, 3], [2, 7], [5, 7], [0, 7]];
console.log(mosDistinct(arr, qs)); // [3, 3, 4, 3, 4]`,
    typescript: `type MosQuery = { left: number; right: number; originalIndex: number }

function mosDistinct(
  values: readonly number[],
  queries: readonly MosQuery[],
  blockSize: number | null = null,
  snake = false,
): number[] {
  const n = values.length
  const q = queries.length
  if (q === 0) return []
  const B =
    blockSize ?? (n > 0 ? Math.max(1, Math.floor(Math.sqrt(n))) : 1)
  const tagged = [...queries].sort((a, b) => {
    const ba = Math.floor(a.left / B)
    const bb = Math.floor(b.left / B)
    if (ba !== bb) return ba - bb
    if (snake && ba % 2 === 1) return b.right - a.right
    return a.right - b.right
  })

  let curL = 0
  let curR = -1
  const freq = new Map<number, number>()
  let distinct = 0
  const answers = Array.from({ length: q }, () => 0)

  const add = (i: number) => {
    const v = values[i]!
    const prev = freq.get(v) ?? 0
    if (prev === 0) distinct += 1
    freq.set(v, prev + 1)
  }
  const remove = (i: number) => {
    const v = values[i]!
    const prev = freq.get(v) ?? 0
    if (prev === 1) {
      distinct -= 1
      freq.delete(v)
    } else {
      freq.set(v, prev - 1)
    }
  }

  for (const query of tagged) {
    const { left: L, right: R, originalIndex } = query
    while (curL > L) add(--curL)
    while (curR < R) add(++curR)
    while (curL < L) remove(curL++)
    while (curR > R) remove(curR--)
    answers[originalIndex] = distinct
  }
  return answers
}

const arr = [1, 2, 1, 3, 2, 4, 1, 3]
const qs: MosQuery[] = [
  { left: 0, right: 4, originalIndex: 0 },
  { left: 1, right: 3, originalIndex: 1 },
  { left: 2, right: 7, originalIndex: 2 },
  { left: 5, right: 7, originalIndex: 3 },
  { left: 0, right: 7, originalIndex: 4 },
]
console.log(mosDistinct(arr, qs)) // [3, 3, 4, 3, 4]`,
  },

  whenToUse: [
    'Many range queries on a static array when all queries are known in advance (offline).',
    'Distinct counts, frequency of a value, or counts of values with frequency k — when one-element add/remove is O(1) or O(log).',
    'Problems where O((N + Q)√N) is acceptable and a Segment Tree for the same statistic is awkward.',
  ],

  whenNotToUse: [
    'Online queries (must answer before seeing later queries) — prefer Segment Tree, Fenwick, or Square Root Decomposition.',
    'Arrays with updates between queries — basic Mo’s is for static arrays (Hilbert-order / update-Mo variants exist but are advanced).',
    'Queries without an efficient add/remove model — Mo’s does not support arbitrary range functions.',
    'Few queries or tiny N — a naive scan per query may be simpler and fast enough.',
  ],

  keyTakeaways: [
    'Mo’s Algorithm = offline reordering + sliding interval + incremental add/remove.',
    'Sort by left block, then right (optionally snake) to cut pointer travel.',
    'Start from an empty interval; expand/shrink in a fixed order for each query.',
    'Store answers by originalIndex so the caller sees results in input order.',
    'B ≈ √n yields the classic O((N + Q)√N) bound — a heuristic, not magic for every input.',
    'Works best when maintaining the answer under add/remove is cheap; not a general-purpose range engine.',
  ],

  thinkingGuide: {
    title: 'How to think about Mo’s Algorithm',
    description:
      'Treat the active interval as a sliding window that you are allowed to reorder queries to keep cheap.',
    steps: [
      'Confirm the problem is offline. Tag each query with its original index before sorting.',
      'Start with B = floor(√n). Experiment in the playground — B is a tradeoff, not a single optimum.',
      'Write the frequency (or sum) add/remove updates first. If they are messy, Mo’s may be the wrong tool.',
      'Always expand before shrink (or follow one consistent order) so indices stay valid while updating state.',
      'Write answers[originalIndex] so results return in the caller’s original order.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up often when learners first implement Mo’s Algorithm.',
    mistakes: [
      {
        title: 'Forgetting original indices',
        explanation:
          'After sorting, answers must be written back to the query’s original position — otherwise results look “wrong.”',
      },
      {
        title: 'Starting with a non-empty interval incorrectly',
        explanation:
          'Initialize currentR = −1 (empty). Starting at [0,0] without adding values[0] desyncs the frequency map.',
      },
      {
        title: 'Using Mo’s for online updates',
        explanation:
          'Basic Mo’s assumes a static array. Point updates between queries need a different structure or an advanced Mo-with-updates variant.',
      },
      {
        title: 'Assuming every range problem fits',
        explanation:
          'If you cannot update the answer when one endpoint moves by one index, Mo’s does not apply.',
      },
      {
        title: 'Treating movement counts as benchmarks',
        explanation:
          'Simulated pointer moves illustrate the idea; wall-clock speed depends on constants and cache behavior.',
      },
    ],
  },

  algorithmConnection: {
    title: "Mo's Algorithm vs Square Root Decomposition vs Segment Tree",
    eyebrow: 'COMPARE',
    description:
      'All three tackle range questions, but they differ on offline reordering, updates, and what state you maintain.',
    items: [
      {
        title: 'Query input',
        description:
          'Mo’s: offline (reorder). √decomp / Segment Tree: usually online.',
      },
      {
        title: 'Query ordering',
        description:
          'Mo’s reorders by blocks. √decomp and Segment Trees answer each query independently.',
      },
      {
        title: 'Range queries',
        description:
          'Mo’s depends on efficient add/remove. √decomp uses block aggregates. Segment Trees use tree aggregates.',
      },
      {
        title: 'Point updates',
        description:
          'Not in basic Mo’s. Supported by √decomp and Segment Trees.',
      },
      {
        title: 'Typical use',
        description:
          'Mo’s: many static offline queries. √decomp: simple O(√n) online. Segment Tree: dynamic / general aggregates.',
      },
    ],
  },

  previousLesson: {
    title: 'Square Root Decomposition',
    href: '/learn/sqrt-decomposition',
  },

  nextLesson: {
    title: 'Coordinate Compression',
    href: '/learn/coordinate-compression',
  },

  categoryHref: '/data-structures',
}
