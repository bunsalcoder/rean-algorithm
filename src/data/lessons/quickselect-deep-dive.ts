import type { Lesson } from './types'

export const quickselectDeepDive: Lesson = {
  slug: 'quickselect-deep-dive',
  title: 'Quickselect Deep Dive: Partition Strategies and Randomized Selection',
  description:
    'Compare Lomuto, Hoare, and three-way partitioning inside Quickselect. Learn how pivot choice, interval narrowing, and duplicates change the search — without fully sorting the array.',
  category: 'Sorting',
  difficulty: 'Intermediate',
  estimatedTime: '45–55 min',
  tags: [
    'Quickselect',
    'Partitioning',
    'Lomuto',
    'Hoare',
    'Three-Way Partition',
    'Randomized Algorithms',
    'Order Statistics',
  ],

  objectives: [
    'Recap Quickselect: find a target sorted position without sorting the whole array.',
    'Trace Lomuto partitioning with low, high, i, and j, and use the pivot’s final index to narrow the search.',
    'Trace Hoare partitioning with inward pointers, and treat the returned boundary separately from the pivot’s final position.',
    'Partition into less-than, equal, and greater-than regions with lt, i, and gt.',
    'Explain why randomized pivots improve expected performance while leaving an O(n²) worst case.',
    'Compare partition operations and element comparisons from actual runs, not invented statistics.',
  ],

  overview: [
    'Quickselect finds the element that would occupy a target index after sorting, without sorting every value. Running example: [7, 10, 4, 3, 20, 15]. The 3rd smallest value sits at target index 2 and equals 7.',
    'Each round chooses a pivot, partitions the current search interval, compares the partition result with the target index, and discards the region that cannot contain that rank.',
    'The partition contract matters. Lomuto returns the pivot’s final index. Hoare returns a split boundary that may not hold the pivot. Three-way partitioning returns an equal-value block.',
    'This lesson keeps the same comparison rules used by selection: after a correct partition, every discarded index is known to be on the wrong side of the target.',
  ],

  whyItMatters: [
    'Medians, top-k cutoffs, and rank queries need one position, not a fully ordered array. Skipping unused halves is why average Quickselect is linear.',
    'A partition bug does not just slow the algorithm — it can return the wrong rank, loop forever, or drop the target from the remaining interval.',
    'Duplicate-heavy input is common in scores, IDs, and flags. Three-way partitioning finishes those cases without peeling one equal value at a time.',
    'Randomized pivots make consistently bad inputs unlikely, which is the practical way to keep expected linear time without claiming a guaranteed worst-case bound.',
  ],

  visualization: {
    title: 'Partition strategies in action',
    description:
      'Enter an integer array and k, choose kth smallest or kth largest, pick Lomuto, Hoare, or Three-Way, and select a last, first, or randomized pivot. Step through pointers, swaps, remaining intervals, and actual operation counters.',
    type: 'quickselect-deep-dive',
  },

  steps: [
    {
      title: 'Quickselect Recap',
      description:
        'On [7, 10, 4, 3, 20, 15], the 3rd smallest rank is target index 2. After sorting, that slot holds 7. Quickselect never needs the rest of the array in order: it only keeps the side that still contains index 2.',
    },
    {
      title: 'Understanding Partitioning',
      description:
        'A partition rearranges the current interval around a pivot. Afterward, selection compares the partition result with the target index. If the target is still left, search left. If it is still right, search right. If the contract says the target is already resolved, return the pivot value.',
    },
    {
      title: 'Lomuto Partition Scheme',
      description:
        'Lomuto uses the last element as the pivot in the basic version. Pointer i marks the end of the ≤ pivot region; j scans from low to high − 1. Values ≤ pivot swap into the left region. The final swap places the pivot at i + 1, its final partition index. One partition is O(n). Average Quickselect is O(n); the worst case is O(n²).',
    },
    {
      title: 'Hoare Partition Scheme',
      description:
        'Hoare starts pointers at opposite ends. The left pointer seeks a value that belongs on the right; the right pointer seeks a value that belongs on the left. Swap those misplaced values and stop when the pointers cross. The returned index is a boundary, not necessarily the pivot’s final position. Quickselect keeps [low..boundary] or [boundary+1..high]. Duplicates must still move the pointers so the loop terminates.',
    },
    {
      title: 'Three-Way Partitioning',
      description:
        'Dutch National Flag partitioning uses lt, i, and gt to build three regions: values < pivot, values = pivot, and values > pivot. If the target index is before the equal region, continue left. If it sits inside the equal region, return the pivot. If it is after the equal region, continue right. Equal values never need another partition.',
    },
    {
      title: 'Randomized Pivot Selection',
      description:
        'Always choosing the first or last element is cheap, but sorted or reverse-sorted input can make every pivot the current min or max. A random pivot makes that pattern unlikely. Expected Quickselect time becomes O(n), while the worst case remains O(n²) if unlucky pivots keep appearing. Tests inject a seeded random source so randomized runs stay reproducible.',
    },
    {
      title: 'Interactive Comparison',
      description:
        'Use the playground to edit the array, switch smallest/largest, pick a scheme and pivot strategy, then Play, Pause, Previous, Next, Reset, and change speed. Compare partition counts and element comparisons from the actual executed runs.',
    },
    {
      title: 'Complexity Analysis',
      description:
        'Lomuto, Hoare, and Three-Way Quickselect are all O(n) average and O(n²) worst. Randomized pivot selection is O(n) expected and still O(n²) worst. Practical speed depends on the partition contract, pivot strategy, and how many duplicate values the input contains.',
    },
    {
      title: 'Common Mistakes',
      description:
        'Do not treat Hoare’s boundary as the pivot’s final index. Narrow with the scheme’s own contract. Advance Hoare pointers even on equals. After a three-way swap with gt, leave i in place. Keep rank one-based and index zero-based. Copy the input. Randomized pivots do not guarantee O(n) worst-case time.',
    },
    {
      title: 'Practice Challenges',
      description:
        'Work the eight challenges below by hand, then confirm answers in the playground and the related practice problem.',
    },
    {
      title: 'Related Lessons',
      description:
        'Quick Sort supplies partitioning. Order Statistics, Heap, and Priority Queue offer other selection methods. Sorting Comparison, Counting Smaller Elements, and Inversion Count reuse ranking and divide-and-conquer ideas.',
    },
  ],

  complexity: {
    time: {
      best: 'O(n) when the first partition already resolves the target, or when three-way grouping absorbs a large equal block',
      average: 'O(n) for Lomuto, Hoare, and Three-Way Quickselect; O(n) expected with randomized pivots',
      worst: 'O(n²) for every scheme in this lesson, including randomized pivots',
    },
    space:
      'O(1) auxiliary space on a copied array for the iterative implementations in this lesson',
    notes: {
      time: [
        'One partition of a range of length m is O(m).',
        'Lomuto average Quickselect O(n), worst O(n²).',
        'Hoare average Quickselect O(n), worst O(n²).',
        'Three-Way average Quickselect O(n), worst O(n²). Three-Way is especially useful when many values equal the pivot, because the equal region is finished in one pass.',
        'Randomized pivot: O(n) expected, O(n²) worst. A random choice reduces the chance of repeatedly picking the current min or max; it does not forbid that sequence.',
        'Comparison table — Lomuto O(n) average / O(n²) worst; Hoare O(n) / O(n²); Three-Way O(n) / O(n²); Randomized pivot O(n) expected / O(n²) worst.',
        'Partition schemes have different implementation contracts. Practical performance depends on input distribution and pivot strategy, not on the Big-O row alone.',
      ],
      space: [
        'Public helpers copy the input so the caller’s array stays unchanged.',
        'Iterative Quickselect on the copy needs O(1) auxiliary space. Recursion would add O(log n) average stack space, or O(n) in the worst case.',
      ],
    },
  },

  pseudocode: `function targetIndex(n, k, kind):
  if k < 1 or k > n: error
  if kind is smallest: return k - 1
  return n - k

function lomutoPartition(a, low, high):
  pivot ← a[high]
  i ← low - 1
  for j ← low to high - 1:
    if a[j] ≤ pivot:
      i ← i + 1
      swap a[i], a[j]
  swap a[i + 1], a[high]
  return i + 1                         // pivot’s final index

function hoarePartition(a, low, high):
  pivot ← a[low]
  i ← low - 1
  j ← high + 1
  loop:
    repeat i ← i + 1 until a[i] ≥ pivot
    repeat j ← j - 1 until a[j] ≤ pivot
    if i ≥ j: return j                 // boundary, not a final pivot index
    swap a[i], a[j]

function threeWayPartition(a, low, high, pivot):
  lt ← low; i ← low; gt ← high
  while i ≤ gt:
    if a[i] < pivot:
      swap a[lt], a[i]; lt ← lt + 1; i ← i + 1
    else if a[i] > pivot:
      swap a[i], a[gt]; gt ← gt - 1    // do not advance i yet
    else:
      i ← i + 1
  return (lt, gt)                      // equal region is [lt..gt]

function quickselect(arr, k, kind, scheme):
  a ← clone(arr)
  target ← targetIndex(n, k, kind)
  low ← 0; high ← n - 1
  while low < high:
    choose a pivot (last, first, or random)
    if scheme is lomuto:
      place pivot at high
      p ← lomutoPartition(a, low, high)
      if p = target: return a[p]
      if p < target: low ← p + 1 else high ← p - 1
    else if scheme is hoare:
      place pivot at low
      j ← hoarePartition(a, low, high)
      if target ≤ j: high ← j else low ← j + 1
    else:
      (lt, gt) ← threeWayPartition(a, low, high, pivot)
      if target < lt: high ← lt - 1
      else if target > gt: low ← gt + 1
      else return pivot
  return a[low]`,

  code: {
    python: `def lomuto_partition(a, low, high):
    pivot = a[high]
    i = low - 1
    for j in range(low, high):
        if a[j] <= pivot:
            i += 1
            a[i], a[j] = a[j], a[i]
    a[i + 1], a[high] = a[high], a[i + 1]
    return i + 1


def hoare_partition(a, low, high):
    pivot = a[low]
    i, j = low - 1, high + 1
    while True:
        i += 1
        while a[i] < pivot:
            i += 1
        j -= 1
        while a[j] > pivot:
            j -= 1
        if i >= j:
            return j
        a[i], a[j] = a[j], a[i]


def three_way_partition(a, low, high, pivot):
    lt = i = low
    gt = high
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]
            gt -= 1
        else:
            i += 1
    return lt, gt


def quickselect(arr, k, kind="smallest", scheme="lomuto"):
    a = list(arr)
    target = k - 1 if kind == "smallest" else len(a) - k
    low, high = 0, len(a) - 1
    while low < high:
        if scheme == "lomuto":
            p = lomuto_partition(a, low, high)
            if p == target:
                return a[p]
            if p < target:
                low = p + 1
            else:
                high = p - 1
        elif scheme == "hoare":
            j = hoare_partition(a, low, high)
            if target <= j:
                high = j
            else:
                low = j + 1
        else:
            pivot = a[high]
            lt, gt = three_way_partition(a, low, high, pivot)
            if target < lt:
                high = lt - 1
            elif target > gt:
                low = gt + 1
            else:
                return pivot
    return a[low]`,
    javascript: `function lomutoPartition(a, low, high) {
  const pivot = a[high];
  let i = low - 1;
  for (let j = low; j < high; j++) {
    if (a[j] <= pivot) {
      i++;
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  [a[i + 1], a[high]] = [a[high], a[i + 1]];
  return i + 1;
}

function hoarePartition(a, low, high) {
  const pivot = a[low];
  let i = low - 1;
  let j = high + 1;
  while (true) {
    do { i++; } while (a[i] < pivot);
    do { j--; } while (a[j] > pivot);
    if (i >= j) return j;
    [a[i], a[j]] = [a[j], a[i]];
  }
}

function threeWayPartition(a, low, high, pivot) {
  let lt = low, i = low, gt = high;
  while (i <= gt) {
    if (a[i] < pivot) {
      [a[lt], a[i]] = [a[i], a[lt]];
      lt++; i++;
    } else if (a[i] > pivot) {
      [a[i], a[gt]] = [a[gt], a[i]];
      gt--;
    } else {
      i++;
    }
  }
  return { lt, gt };
}

function quickselect(arr, k, kind = 'smallest', scheme = 'lomuto') {
  const a = [...arr];
  const target = kind === 'smallest' ? k - 1 : a.length - k;
  let low = 0, high = a.length - 1;
  while (low < high) {
    if (scheme === 'lomuto') {
      const p = lomutoPartition(a, low, high);
      if (p === target) return a[p];
      if (p < target) low = p + 1;
      else high = p - 1;
    } else if (scheme === 'hoare') {
      const j = hoarePartition(a, low, high);
      if (target <= j) high = j;
      else low = j + 1;
    } else {
      const pivot = a[high];
      const { lt, gt } = threeWayPartition(a, low, high, pivot);
      if (target < lt) high = lt - 1;
      else if (target > gt) low = gt + 1;
      else return pivot;
    }
  }
  return a[low];
}`,
    typescript: `function lomutoPartition(a: number[], low: number, high: number): number {
  const pivot = a[high]!
  let i = low - 1
  for (let j = low; j < high; j += 1) {
    if (a[j]! <= pivot) {
      i += 1
      ;[a[i], a[j]] = [a[j]!, a[i]!]
    }
  }
  ;[a[i + 1], a[high]] = [a[high]!, a[i + 1]!]
  return i + 1
}

function hoarePartition(a: number[], low: number, high: number): number {
  const pivot = a[low]!
  let i = low - 1
  let j = high + 1
  while (true) {
    do {
      i += 1
    } while (a[i]! < pivot)
    do {
      j -= 1
    } while (a[j]! > pivot)
    if (i >= j) return j
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
}

function threeWayPartition(
  a: number[],
  low: number,
  high: number,
  pivot: number,
): { lt: number; gt: number } {
  let lt = low
  let i = low
  let gt = high
  while (i <= gt) {
    if (a[i]! < pivot) {
      ;[a[lt], a[i]] = [a[i]!, a[lt]!]
      lt += 1
      i += 1
    } else if (a[i]! > pivot) {
      ;[a[i], a[gt]] = [a[gt]!, a[i]!]
      gt -= 1
    } else {
      i += 1
    }
  }
  return { lt, gt }
}

function quickselect(
  arr: readonly number[],
  k: number,
  kind: 'smallest' | 'largest' = 'smallest',
  scheme: 'lomuto' | 'hoare' | 'three-way' = 'lomuto',
): number {
  const a = [...arr]
  const target = kind === 'smallest' ? k - 1 : a.length - k
  let low = 0
  let high = a.length - 1
  while (low < high) {
    if (scheme === 'lomuto') {
      const p = lomutoPartition(a, low, high)
      if (p === target) return a[p]!
      if (p < target) low = p + 1
      else high = p - 1
    } else if (scheme === 'hoare') {
      const j = hoarePartition(a, low, high)
      if (target <= j) high = j
      else low = j + 1
    } else {
      const pivot = a[high]!
      const { lt, gt } = threeWayPartition(a, low, high, pivot)
      if (target < lt) high = lt - 1
      else if (target > gt) low = gt + 1
      else return pivot
    }
  }
  return a[low]!
}`,
  },

  whenToUse: [
    'You need one rank and partitioning is already familiar from Quick Sort.',
    'Average linear time matters and you can accept an O(n²) worst case, or you randomize the pivot.',
    'The input has many duplicate values — prefer three-way partitioning.',
    'You are teaching or debugging selection and need to see how each partition contract narrows the interval.',
  ],

  whenNotToUse: [
    'You need the entire sorted order; sort once instead.',
    'You need a guaranteed O(n) worst-case selection; that requires median-of-medians or another worst-case linear method.',
    'Hoare or Lomuto code is being reused without matching Quickselect interval updates to that scheme’s return value.',
    'k is invalid or the array is empty; validate first.',
  ],

  keyTakeaways: [
    'Quickselect finds a target sorted position without fully sorting the array.',
    'Lomuto returns the pivot’s final index, so selection can discard that index and search one remaining side.',
    'Hoare returns a boundary. Using that boundary as if it were the pivot’s final index breaks interval narrowing.',
    'Three-way partitioning groups equals together. If the target lands in that block, the pivot value is the answer.',
    'Randomized pivots improve expected performance. They do not change the O(n²) worst case.',
    'Copy the input, keep comparison rules consistent, and validate k.',
  ],

  thinkingGuide: {
    title: 'Practice challenges',
    description:
      'Work these by hand, then confirm in the playground and the related practice problem.',
    steps: [
      '1. Trace a Lomuto partition of [7, 10, 4, 3, 20, 15] with last-element pivot 15. After the scan and final swap the array is [7, 10, 4, 3, 15, 20] and the pivot index is 4. Values left of 4 are ≤ 15; 20 is to the right.',
      '2. Trace a Hoare partition of the same array with first-element pivot 7. After the pointers cross, the array is [3, 4, 10, 7, 20, 15] and the returned boundary is 1. Index 1 holds 4, not the pivot 7, so the boundary is not the pivot’s final position.',
      '3. Identify the three regions after partitioning [5, 5, 2, 5, 8, 5, 5, 1] around pivot 5. Less than 5: [2, 1]. Equal to 5: five copies of 5. Greater than 5: [8]. Exact order inside the less-than and greater-than regions depends on swaps, but the three groups are fixed.',
      '4. Find the 3rd smallest element of [7, 10, 4, 3, 20, 15] using Quickselect. Target index 2. Expected answer: 7.',
      '5. Explain why Hoare’s returned boundary is not necessarily the pivot’s final position. Hoare only guarantees that values at or left of the boundary are ≤ the pivot and values to the right are ≥ the pivot. The pivot itself may sit anywhere that still satisfies those inequalities.',
      '6. Solve a duplicate-heavy array: [5, 5, 2, 5, 8, 5, 5, 1], 4th smallest. Sorted: [1, 2, 5, 5, 5, 5, 5, 8]. Expected: 5. Three-way partitioning around 5 places the target inside the equal region and returns 5 immediately.',
      '7. Compare deterministic and randomized pivot selection. Last-element pivots on an already sorted array repeatedly keep almost the whole range, which is the O(n²) pattern. A random pivot makes that pattern unlikely, so the expected time is O(n). Both still have an O(n²) worst case.',
      '8. Identify the correct search interval after partitioning. After the Lomuto trace in challenge 1, pivot index 4 is right of target index 2, so continue in [0..3]. After the Hoare trace in challenge 2, target 2 is right of boundary 1, so continue in [2..5]. Using Lomuto’s “exclude the pivot index” rule on Hoare’s boundary would drop or keep the wrong slots.',
    ],
  },

  commonMistakes: {
    description:
      'These mistakes show up when learners reuse one partition scheme’s return value with another scheme’s Quickselect updates.',
    mistakes: [
      {
        title: 'Treating Hoare’s boundary as the pivot’s final index',
        explanation:
          'Hoare returns a split point after the pointers cross. The pivot value may still sit somewhere else in the interval.',
      },
      {
        title: 'Incorrect interval narrowing',
        explanation:
          'Lomuto excludes the placed pivot: search [low..p−1] or [p+1..high]. Hoare keeps the boundary: search [low..j] or [j+1..high]. Mixing those rules drops the target or stalls.',
      },
      {
        title: 'Infinite loops in Hoare partition',
        explanation:
          'Pointers must move past equals. If both sides use ≤ / ≥ without advancing on equal values, i and j can stall and swap forever.',
      },
      {
        title: 'Incorrect pointer updates in three-way partition',
        explanation:
          'After swapping a greater-than value with gt, decrease gt and leave i unchanged so the swapped-in value is examined. Advancing i immediately can skip a value that still belongs on the left.',
      },
      {
        title: 'Mishandling equal values',
        explanation:
          'Lomuto’s ≤ rule sends equals left of the pivot. Three-way grouping collects every equal in one block. Dropping duplicates changes ranks.',
      },
      {
        title: 'Confusing rank with zero-based index',
        explanation:
          'The 3rd smallest value is rank 3 and target index 2. Using k itself as the index selects the wrong slot.',
      },
      {
        title: 'Mutating the original input unintentionally',
        explanation:
          'Every partition rearranges values. Copy the array first so the caller’s data stays intact.',
      },
      {
        title: 'Assuming a randomized pivot guarantees O(n) worst-case performance',
        explanation:
          'Random pivots make the quadratic case unlikely. A long streak of min/max pivots is still possible, so the worst case remains O(n²).',
      },
      {
        title: 'Using inconsistent comparison rules between partition and selection logic',
        explanation:
          'If the partition sends ≤ pivot left, selection must treat the returned index or region with that same rule. A mismatched < versus ≤ test can search the wrong side.',
      },
    ],
  },

  algorithmConnection: {
    title: 'Related lessons',
    eyebrow: 'CONNECTIONS',
    description:
      'How partition-based selection connects to sorting, ranking, heaps, and nearby order problems.',
    items: [
      {
        title: 'Quick Sort (/learn/quick-sort)',
        description:
          'Quick Sort partitions, then recurses into both sides. Quickselect reuses the partition and keeps only the side that still contains the target rank.',
      },
      {
        title: 'Order Statistics (/learn/order-statistics)',
        description:
          'The previous lesson introduced kth smallest / kth largest selection with sorting, Quickselect, heaps, and frequency counting. This lesson focuses on the partition step inside Quickselect.',
      },
      {
        title: 'Heap (/learn/heap)',
        description:
          'Heap extraction can also select a rank, with a guaranteed O(n log n)-style bound and a different memory trade-off.',
      },
      {
        title: 'Priority Queue (/learn/priority-queue)',
        description:
          'A bounded heap of size k is a priority queue that retains only the k most relevant candidates, which is useful when values arrive as a stream.',
      },
      {
        title: 'Sorting Comparison (/algorithms/sorting/comparison)',
        description:
          'Partition cost and pivot choice also decide Quick Sort’s practical speed. The comparison page places that sort beside the other sorting strategies.',
      },
      {
        title: 'Counting Smaller Elements to the Right (/learn/count-smaller-elements)',
        description:
          'That lesson ranks each index by later smaller values. Quickselect answers a related rank question for the whole array: which value occupies sorted position k.',
      },
      {
        title: 'Inversion Count (/learn/inversion-count)',
        description:
          'Inversion counting also uses divide and conquer, but it measures disorder instead of selecting one rank. Both rely on careful region contracts.',
      },
    ],
  },

  previousLesson: {
    title: 'Order Statistics: Kth Smallest and Kth Largest',
    href: '/learn/order-statistics',
  },

  nextLesson: {
    title: 'Median of Two Sorted Arrays',
    href: '/learn/median-of-two-sorted-arrays',
  },

  categoryHref: '/algorithms/sorting',
}
