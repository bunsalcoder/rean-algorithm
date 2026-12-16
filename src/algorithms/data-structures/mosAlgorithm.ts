/**
 * Mo's Algorithm — pure offline range-query module.
 *
 * Sorts queries by block decomposition, maintains a sliding interval with
 * add/remove operations, and answers many static range queries. Focused on
 * distinct-count (and optional range sum) as educational query states.
 * Independent of React; mutating helpers return immutable snapshots.
 */

/** Inclusive zero-based range query with original order index. */
export type MosQuery = {
  readonly left: number
  readonly right: number
  /** Zero-based index in the caller's original query list. */
  readonly originalIndex: number
}

/** Block ordering strategy for Mo's sort. */
export type MosOrdering = 'ordinary' | 'snake'

/** Supported incremental query statistics. */
export type MosStatistic = 'distinct' | 'sum'

/** One frequency entry for visualization / serialization. */
export type MosFrequencyEntry = {
  readonly value: number
  readonly count: number
}

/**
 * Immutable Mo's processing snapshot for visualization history.
 * `currentL > currentR` means the active interval is empty.
 */
export type MosSnapshot = {
  readonly values: readonly number[]
  readonly blockSize: number
  readonly ordering: MosOrdering
  readonly statistic: MosStatistic
  readonly currentL: number
  readonly currentR: number
  readonly frequencies: readonly MosFrequencyEntry[]
  readonly distinctCount: number
  readonly rangeSum: number
  readonly answer: number | null
  readonly movementCount: number
  readonly currentQueryOriginalIndex: number | null
  readonly currentQueryLeft: number | null
  readonly currentQueryRight: number | null
}

export type MosProcessOptions = {
  readonly blockSize?: number | null
  readonly ordering?: MosOrdering
  readonly statistic?: MosStatistic
}

export type MosSortResult = {
  readonly ok: boolean
  readonly error: string | null
  readonly blockSize: number
  readonly ordering: MosOrdering
  readonly sorted: readonly MosQuery[]
}

export type MosProcessResult = {
  readonly ok: boolean
  readonly error: string | null
  readonly blockSize: number
  readonly ordering: MosOrdering
  readonly statistic: MosStatistic
  /** Answers in original query order. */
  readonly answers: readonly number[]
  readonly sortedQueries: readonly MosQuery[]
  readonly movementCount: number
  readonly finalSnapshot: MosSnapshot
}

export type MosPointerAction =
  | 'expand-left'
  | 'expand-right'
  | 'shrink-left'
  | 'shrink-right'
  | 'record-answer'
  | 'sort'
  | 'initialize'
  | 'complete'
  | 'invalid'

/** One immutable visualization frame from processing. */
export type MosQueryStep = {
  readonly id: string
  readonly action: MosPointerAction
  readonly title: string
  readonly explanation: string
  readonly detail?: string
  readonly snapshot: MosSnapshot
  readonly changedIndex: number | null
  readonly changedValue: number | null
  readonly added: boolean | null
  readonly queryOriginalIndex: number | null
  readonly queryLeft: number | null
  readonly queryRight: number | null
  readonly answersSoFar: readonly (number | null)[]
  readonly sortedOrder: readonly number[]
  readonly movementCount: number
}

export const MOS_DEFAULT_ARRAY = [1, 2, 1, 3, 2, 4, 1, 3] as const

export const MOS_DEFAULT_QUERIES: readonly Omit<MosQuery, 'originalIndex'>[] = [
  { left: 0, right: 4 },
  { left: 1, right: 3 },
  { left: 2, right: 7 },
  { left: 5, right: 7 },
  { left: 0, right: 7 },
] as const

export const MOS_REPEATED_VALUES = [2, 2, 2, 2, 2, 2] as const

export const MOS_WITH_NEGATIVES = [-2, 1, -2, 3, 1, -5, 3] as const

export const MOS_OVERLAPPING_QUERIES: readonly Omit<
  MosQuery,
  'originalIndex'
>[] = [
  { left: 0, right: 3 },
  { left: 1, right: 4 },
  { left: 2, right: 5 },
  { left: 0, right: 5 },
] as const

export const MOS_DISJOINT_QUERIES: readonly Omit<MosQuery, 'originalIndex'>[] =
  [
    { left: 0, right: 1 },
    { left: 3, right: 4 },
    { left: 6, right: 7 },
  ] as const

export const MOS_REVERSE_ORDER_QUERIES: readonly Omit<
  MosQuery,
  'originalIndex'
>[] = [
  { left: 5, right: 7 },
  { left: 3, right: 6 },
  { left: 1, right: 4 },
  { left: 0, right: 2 },
] as const

export const MOS_ARRAY_PRESETS = [
  {
    id: 'distinct-lesson',
    label: 'Distinct lesson [1, 2, 1, 3, 2, 4, 1, 3]',
    values: MOS_DEFAULT_ARRAY,
    queries: MOS_DEFAULT_QUERIES,
  },
  {
    id: 'repeated',
    label: 'Repeated values [2, 2, 2, 2, 2, 2]',
    values: MOS_REPEATED_VALUES,
    queries: [
      { left: 0, right: 5 },
      { left: 1, right: 3 },
      { left: 2, right: 2 },
    ] as const,
  },
  {
    id: 'negatives',
    label: 'Negatives [-2, 1, -2, 3, 1, -5, 3]',
    values: MOS_WITH_NEGATIVES,
    queries: [
      { left: 0, right: 3 },
      { left: 2, right: 6 },
      { left: 4, right: 5 },
    ] as const,
  },
  {
    id: 'overlapping',
    label: 'Overlapping ranges',
    values: MOS_DEFAULT_ARRAY,
    queries: MOS_OVERLAPPING_QUERIES,
  },
  {
    id: 'disjoint',
    label: 'Disjoint ranges',
    values: MOS_DEFAULT_ARRAY,
    queries: MOS_DISJOINT_QUERIES,
  },
  {
    id: 'reverse-order',
    label: 'Queries in reverse order',
    values: MOS_DEFAULT_ARRAY,
    queries: MOS_REVERSE_ORDER_QUERIES,
  },
] as const

/** Default block size ≈ √n (at least 1 when n > 0). */
export function defaultBlockSize(n: number): number {
  if (!Number.isInteger(n) || n <= 0) {
    return 1
  }
  return Math.max(1, Math.floor(Math.sqrt(n)))
}

/**
 * Normalize a requested block size.
 * Falls back to √n when omitted, non-finite, or non-positive.
 */
export function resolveBlockSize(
  n: number,
  requested?: number | null,
): number {
  if (n <= 0) {
    return 1
  }
  if (
    requested === undefined ||
    requested === null ||
    !Number.isFinite(requested) ||
    !Number.isInteger(requested) ||
    requested <= 0
  ) {
    return defaultBlockSize(n)
  }
  return requested
}

/** Attach original indices to raw [left, right] pairs. */
export function withOriginalIndices(
  queries: readonly { readonly left: number; readonly right: number }[],
): MosQuery[] {
  return queries.map((query, originalIndex) => ({
    left: query.left,
    right: query.right,
    originalIndex,
  }))
}

/** Validate inclusive zero-based bounds against array length n. */
export function isValidRange(
  n: number,
  left: number,
  right: number,
): boolean {
  return (
    Number.isInteger(left) &&
    Number.isInteger(right) &&
    left >= 0 &&
    right < n &&
    left <= right
  )
}

export function validateQueries(
  n: number,
  queries: readonly MosQuery[],
): string | null {
  if (!Number.isInteger(n) || n < 0) {
    return 'Array length must be a non-negative integer.'
  }
  for (const query of queries) {
    if (
      !Number.isInteger(query.originalIndex) ||
      query.originalIndex < 0 ||
      query.originalIndex >= queries.length
    ) {
      return `Query originalIndex ${query.originalIndex} is out of range.`
    }
    if (n === 0) {
      return 'Cannot query an empty array.'
    }
    if (!isValidRange(n, query.left, query.right)) {
      return `Invalid query [${query.left}, ${query.right}] for array length ${n} (need 0 ≤ left ≤ right ≤ ${n - 1}).`
    }
  }
  const seen = new Set<number>()
  for (const query of queries) {
    if (seen.has(query.originalIndex)) {
      return `Duplicate originalIndex ${query.originalIndex}.`
    }
    seen.add(query.originalIndex)
  }
  return null
}

/** Empty / initial processing snapshot. */
export function emptySnapshot(
  values: readonly number[] = [],
  options: MosProcessOptions = {},
): MosSnapshot {
  const n = values.length
  return {
    values: [...values],
    blockSize: resolveBlockSize(n, options.blockSize),
    ordering: options.ordering ?? 'ordinary',
    statistic: options.statistic ?? 'distinct',
    currentL: 0,
    currentR: -1,
    frequencies: [],
    distinctCount: 0,
    rangeSum: 0,
    answer: null,
    movementCount: 0,
    currentQueryOriginalIndex: null,
    currentQueryLeft: null,
    currentQueryRight: null,
  }
}

export function cloneSnapshot(snapshot: MosSnapshot): MosSnapshot {
  return {
    values: [...snapshot.values],
    blockSize: snapshot.blockSize,
    ordering: snapshot.ordering,
    statistic: snapshot.statistic,
    currentL: snapshot.currentL,
    currentR: snapshot.currentR,
    frequencies: snapshot.frequencies.map((entry) => ({ ...entry })),
    distinctCount: snapshot.distinctCount,
    rangeSum: snapshot.rangeSum,
    answer: snapshot.answer,
    movementCount: snapshot.movementCount,
    currentQueryOriginalIndex: snapshot.currentQueryOriginalIndex,
    currentQueryLeft: snapshot.currentQueryLeft,
    currentQueryRight: snapshot.currentQueryRight,
  }
}

function mapToFrequencies(map: Map<number, number>): MosFrequencyEntry[] {
  return [...map.entries()]
    .filter(([, count]) => count > 0)
    .sort((a, b) => a[0] - b[0])
    .map(([value, count]) => ({ value, count }))
}

/**
 * Sort queries by Mo's block order.
 * Ordinary: left-block ascending, then right ascending.
 * Snake: alternate right direction by block parity.
 */
export function sortQueries(
  queries: readonly MosQuery[],
  blockSize: number,
  ordering: MosOrdering = 'ordinary',
): MosSortResult {
  if (!Number.isInteger(blockSize) || blockSize <= 0) {
    return {
      ok: false,
      error: 'Block size must be a positive integer.',
      blockSize: 1,
      ordering,
      sorted: [],
    }
  }

  const sorted = [...queries].sort((a, b) => {
    const blockA = Math.floor(a.left / blockSize)
    const blockB = Math.floor(b.left / blockSize)
    if (blockA !== blockB) {
      return blockA - blockB
    }
    if (ordering === 'snake' && blockA % 2 === 1) {
      return b.right - a.right
    }
    return a.right - b.right
  })

  return {
    ok: true,
    error: null,
    blockSize,
    ordering,
    sorted,
  }
}

type MutableState = {
  currentL: number
  currentR: number
  freq: Map<number, number>
  distinctCount: number
  rangeSum: number
  movementCount: number
}

function createMutableState(): MutableState {
  return {
    currentL: 0,
    currentR: -1,
    freq: new Map(),
    distinctCount: 0,
    rangeSum: 0,
    movementCount: 0,
  }
}

function addElement(state: MutableState, values: readonly number[], index: number): void {
  const value = values[index]!
  const previous = state.freq.get(value) ?? 0
  if (previous === 0) {
    state.distinctCount += 1
  }
  state.freq.set(value, previous + 1)
  state.rangeSum += value
  state.movementCount += 1
}

function removeElement(
  state: MutableState,
  values: readonly number[],
  index: number,
): void {
  const value = values[index]!
  const previous = state.freq.get(value) ?? 0
  if (previous <= 0) {
    return
  }
  if (previous === 1) {
    state.distinctCount -= 1
    state.freq.delete(value)
  } else {
    state.freq.set(value, previous - 1)
  }
  state.rangeSum -= value
  state.movementCount += 1
}

function currentAnswer(state: MutableState, statistic: MosStatistic): number {
  return statistic === 'sum' ? state.rangeSum : state.distinctCount
}

function snapshotFromState(
  values: readonly number[],
  blockSize: number,
  ordering: MosOrdering,
  statistic: MosStatistic,
  state: MutableState,
  extras: {
    answer?: number | null
    currentQueryOriginalIndex?: number | null
    currentQueryLeft?: number | null
    currentQueryRight?: number | null
  } = {},
): MosSnapshot {
  return {
    values: [...values],
    blockSize,
    ordering,
    statistic,
    currentL: state.currentL,
    currentR: state.currentR,
    frequencies: mapToFrequencies(state.freq),
    distinctCount: state.distinctCount,
    rangeSum: state.rangeSum,
    answer: extras.answer ?? null,
    movementCount: state.movementCount,
    currentQueryOriginalIndex: extras.currentQueryOriginalIndex ?? null,
    currentQueryLeft: extras.currentQueryLeft ?? null,
    currentQueryRight: extras.currentQueryRight ?? null,
  }
}

/** Brute-force distinct count on [left, right] inclusive. */
export function naiveDistinct(
  values: readonly number[],
  left: number,
  right: number,
): number {
  const seen = new Set<number>()
  for (let i = left; i <= right; i += 1) {
    seen.add(values[i]!)
  }
  return seen.size
}

/** Brute-force range sum on [left, right] inclusive. */
export function naiveSum(
  values: readonly number[],
  left: number,
  right: number,
): number {
  let total = 0
  for (let i = left; i <= right; i += 1) {
    total += values[i]!
  }
  return total
}

export function naiveAnswer(
  values: readonly number[],
  left: number,
  right: number,
  statistic: MosStatistic,
): number {
  return statistic === 'sum'
    ? naiveSum(values, left, right)
    : naiveDistinct(values, left, right)
}

/**
 * Process all queries with Mo's Algorithm.
 * Returns answers in the original query order.
 */
export function processQueries(
  values: readonly number[],
  queries: readonly MosQuery[],
  options: MosProcessOptions = {},
): MosProcessResult {
  const ordering = options.ordering ?? 'ordinary'
  const statistic = options.statistic ?? 'distinct'
  const blockSize = resolveBlockSize(values.length, options.blockSize)

  if (queries.length === 0) {
    return {
      ok: true,
      error: null,
      blockSize,
      ordering,
      statistic,
      answers: [],
      sortedQueries: [],
      movementCount: 0,
      finalSnapshot: emptySnapshot(values, { blockSize, ordering, statistic }),
    }
  }

  const validationError = validateQueries(values.length, queries)
  if (validationError) {
    return {
      ok: false,
      error: validationError,
      blockSize,
      ordering,
      statistic,
      answers: [],
      sortedQueries: [],
      movementCount: 0,
      finalSnapshot: emptySnapshot(values, { blockSize, ordering, statistic }),
    }
  }

  const sortResult = sortQueries(queries, blockSize, ordering)
  if (!sortResult.ok) {
    return {
      ok: false,
      error: sortResult.error,
      blockSize,
      ordering,
      statistic,
      answers: [],
      sortedQueries: [],
      movementCount: 0,
      finalSnapshot: emptySnapshot(values, { blockSize, ordering, statistic }),
    }
  }

  const state = createMutableState()
  const answers = Array.from({ length: queries.length }, () => 0)

  for (const query of sortResult.sorted) {
    const { left: L, right: R, originalIndex } = query

    while (state.currentL > L) {
      state.currentL -= 1
      addElement(state, values, state.currentL)
    }
    while (state.currentR < R) {
      state.currentR += 1
      addElement(state, values, state.currentR)
    }
    while (state.currentL < L) {
      removeElement(state, values, state.currentL)
      state.currentL += 1
    }
    while (state.currentR > R) {
      removeElement(state, values, state.currentR)
      state.currentR -= 1
    }

    answers[originalIndex] = currentAnswer(state, statistic)
  }

  return {
    ok: true,
    error: null,
    blockSize,
    ordering,
    statistic,
    answers,
    sortedQueries: sortResult.sorted,
    movementCount: state.movementCount,
    finalSnapshot: snapshotFromState(
      values,
      blockSize,
      ordering,
      statistic,
      state,
      {
        answer: answers.length > 0 ? answers[answers.length - 1]! : null,
        currentQueryOriginalIndex:
          sortResult.sorted.length > 0
            ? sortResult.sorted[sortResult.sorted.length - 1]!.originalIndex
            : null,
        currentQueryLeft:
          sortResult.sorted.length > 0
            ? sortResult.sorted[sortResult.sorted.length - 1]!.left
            : null,
        currentQueryRight:
          sortResult.sorted.length > 0
            ? sortResult.sorted[sortResult.sorted.length - 1]!.right
            : null,
      },
    ),
  }
}

/**
 * Generate immutable per-pointer-move steps for visualization.
 */
export function getQuerySteps(
  values: readonly number[],
  queries: readonly MosQuery[],
  options: MosProcessOptions = {},
): {
  readonly ok: boolean
  readonly error: string | null
  readonly steps: readonly MosQueryStep[]
  readonly result: MosProcessResult
} {
  const ordering = options.ordering ?? 'ordinary'
  const statistic = options.statistic ?? 'distinct'
  const blockSize = resolveBlockSize(values.length, options.blockSize)
  const steps: MosQueryStep[] = []
  let stepCounter = 0

  const push = (
    partial: Omit<MosQueryStep, 'id' | 'answersSoFar' | 'sortedOrder'> & {
      answersSoFar: readonly (number | null)[]
      sortedOrder: readonly number[]
    },
  ) => {
    stepCounter += 1
    steps.push({
      id: `mos-${stepCounter}`,
      ...partial,
      snapshot: cloneSnapshot(partial.snapshot),
      answersSoFar: [...partial.answersSoFar],
      sortedOrder: [...partial.sortedOrder],
    })
  }

  if (queries.length === 0) {
    const emptyResult = processQueries(values, queries, options)
    push({
      action: 'complete',
      title: 'No queries',
      explanation:
        'The query list is empty — Mo’s Algorithm has nothing to reorder or process.',
      snapshot: emptyResult.finalSnapshot,
      changedIndex: null,
      changedValue: null,
      added: null,
      queryOriginalIndex: null,
      queryLeft: null,
      queryRight: null,
      answersSoFar: [],
      sortedOrder: [],
      movementCount: 0,
    })
    return { ok: true, error: null, steps, result: emptyResult }
  }

  const validationError = validateQueries(values.length, queries)
  if (validationError) {
    const failed = processQueries(values, queries, options)
    push({
      action: 'invalid',
      title: 'Invalid queries',
      explanation: validationError,
      snapshot: failed.finalSnapshot,
      changedIndex: null,
      changedValue: null,
      added: null,
      queryOriginalIndex: null,
      queryLeft: null,
      queryRight: null,
      answersSoFar: Array.from({ length: queries.length }, () => null),
      sortedOrder: [],
      movementCount: 0,
    })
    return { ok: false, error: validationError, steps, result: failed }
  }

  const sortResult = sortQueries(queries, blockSize, ordering)
  const sortedOrder = sortResult.sorted.map((q) => q.originalIndex)
  const answersSoFar: (number | null)[] = Array.from(
    { length: queries.length },
    () => null,
  )

  const state = createMutableState()
  push({
    action: 'initialize',
    title: 'Start with an empty interval',
    explanation: `Initialize currentL = 0 and currentR = −1 (empty). Block size B = ${blockSize}, ordering = ${ordering}.`,
    detail: `Statistic: ${statistic}. Answers will be stored by each query’s originalIndex.`,
    snapshot: snapshotFromState(values, blockSize, ordering, statistic, state),
    changedIndex: null,
    changedValue: null,
    added: null,
    queryOriginalIndex: null,
    queryLeft: null,
    queryRight: null,
    answersSoFar,
    sortedOrder,
    movementCount: 0,
  })

  push({
    action: 'sort',
    title: 'Sort queries by Mo’s order',
    explanation:
      ordering === 'snake'
        ? `Sort by left-block ascending; within odd blocks sort right descending (snake), even blocks ascending.`
        : `Sort by left-block ascending, then right ascending within the same block.`,
    detail: `Sorted original indices: [${sortedOrder.join(', ')}]`,
    snapshot: snapshotFromState(values, blockSize, ordering, statistic, state),
    changedIndex: null,
    changedValue: null,
    added: null,
    queryOriginalIndex: null,
    queryLeft: null,
    queryRight: null,
    answersSoFar,
    sortedOrder,
    movementCount: 0,
  })

  for (const query of sortResult.sorted) {
    const { left: L, right: R, originalIndex } = query

    while (state.currentL > L) {
      state.currentL -= 1
      const index = state.currentL
      const value = values[index]!
      addElement(state, values, index)
      push({
        action: 'expand-left',
        title: `Expand left → add index ${index}`,
        explanation: `currentL moved left to ${index}. Added value ${value} into the maintained interval.`,
        detail:
          statistic === 'distinct'
            ? `Distinct count is now ${state.distinctCount}.`
            : `Range sum is now ${state.rangeSum}.`,
        snapshot: snapshotFromState(
          values,
          blockSize,
          ordering,
          statistic,
          state,
          {
            currentQueryOriginalIndex: originalIndex,
            currentQueryLeft: L,
            currentQueryRight: R,
          },
        ),
        changedIndex: index,
        changedValue: value,
        added: true,
        queryOriginalIndex: originalIndex,
        queryLeft: L,
        queryRight: R,
        answersSoFar,
        sortedOrder,
        movementCount: state.movementCount,
      })
    }

    while (state.currentR < R) {
      state.currentR += 1
      const index = state.currentR
      const value = values[index]!
      addElement(state, values, index)
      push({
        action: 'expand-right',
        title: `Expand right → add index ${index}`,
        explanation: `currentR moved right to ${index}. Added value ${value} into the maintained interval.`,
        detail:
          statistic === 'distinct'
            ? `Distinct count is now ${state.distinctCount}.`
            : `Range sum is now ${state.rangeSum}.`,
        snapshot: snapshotFromState(
          values,
          blockSize,
          ordering,
          statistic,
          state,
          {
            currentQueryOriginalIndex: originalIndex,
            currentQueryLeft: L,
            currentQueryRight: R,
          },
        ),
        changedIndex: index,
        changedValue: value,
        added: true,
        queryOriginalIndex: originalIndex,
        queryLeft: L,
        queryRight: R,
        answersSoFar,
        sortedOrder,
        movementCount: state.movementCount,
      })
    }

    while (state.currentL < L) {
      const index = state.currentL
      const value = values[index]!
      removeElement(state, values, index)
      state.currentL += 1
      push({
        action: 'shrink-left',
        title: `Shrink left → remove index ${index}`,
        explanation: `Removed value ${value} at index ${index}, then advanced currentL to ${state.currentL}.`,
        detail:
          statistic === 'distinct'
            ? `Distinct count is now ${state.distinctCount}.`
            : `Range sum is now ${state.rangeSum}.`,
        snapshot: snapshotFromState(
          values,
          blockSize,
          ordering,
          statistic,
          state,
          {
            currentQueryOriginalIndex: originalIndex,
            currentQueryLeft: L,
            currentQueryRight: R,
          },
        ),
        changedIndex: index,
        changedValue: value,
        added: false,
        queryOriginalIndex: originalIndex,
        queryLeft: L,
        queryRight: R,
        answersSoFar,
        sortedOrder,
        movementCount: state.movementCount,
      })
    }

    while (state.currentR > R) {
      const index = state.currentR
      const value = values[index]!
      removeElement(state, values, index)
      state.currentR -= 1
      push({
        action: 'shrink-right',
        title: `Shrink right → remove index ${index}`,
        explanation: `Removed value ${value} at index ${index}, then moved currentR to ${state.currentR}.`,
        detail:
          statistic === 'distinct'
            ? `Distinct count is now ${state.distinctCount}.`
            : `Range sum is now ${state.rangeSum}.`,
        snapshot: snapshotFromState(
          values,
          blockSize,
          ordering,
          statistic,
          state,
          {
            currentQueryOriginalIndex: originalIndex,
            currentQueryLeft: L,
            currentQueryRight: R,
          },
        ),
        changedIndex: index,
        changedValue: value,
        added: false,
        queryOriginalIndex: originalIndex,
        queryLeft: L,
        queryRight: R,
        answersSoFar,
        sortedOrder,
        movementCount: state.movementCount,
      })
    }

    const answer = currentAnswer(state, statistic)
    answersSoFar[originalIndex] = answer
    push({
      action: 'record-answer',
      title: `Record answer for query #${originalIndex}`,
      explanation: `Interval [${L}, ${R}] matches the query. Store answer ${answer} at originalIndex ${originalIndex}.`,
      detail: `Active interval [${state.currentL}, ${state.currentR}] · movements so far: ${state.movementCount}`,
      snapshot: snapshotFromState(
        values,
        blockSize,
        ordering,
        statistic,
        state,
        {
          answer,
          currentQueryOriginalIndex: originalIndex,
          currentQueryLeft: L,
          currentQueryRight: R,
        },
      ),
      changedIndex: null,
      changedValue: null,
      added: null,
      queryOriginalIndex: originalIndex,
      queryLeft: L,
      queryRight: R,
      answersSoFar,
      sortedOrder,
      movementCount: state.movementCount,
    })
  }

  const result = processQueries(values, queries, options)
  push({
    action: 'complete',
    title: 'All queries answered',
    explanation: `Finished Mo’s Algorithm with ${state.movementCount} pointer movement(s). Results are in original query order: [${result.answers.join(', ')}].`,
    detail:
      'Movement counts are educational simulations, not wall-clock benchmarks.',
    snapshot: result.finalSnapshot,
    changedIndex: null,
    changedValue: null,
    added: null,
    queryOriginalIndex: null,
    queryLeft: null,
    queryRight: null,
    answersSoFar: result.answers,
    sortedOrder,
    movementCount: state.movementCount,
  })

  return { ok: true, error: null, steps, result }
}

/**
 * Compare ordinary vs snake ordering movement counts for the same inputs.
 * Educational only — not a performance benchmark.
 */
export function compareOrderings(
  values: readonly number[],
  queries: readonly MosQuery[],
  blockSize?: number | null,
  statistic: MosStatistic = 'distinct',
): {
  readonly ordinary: MosProcessResult
  readonly snake: MosProcessResult
} {
  return {
    ordinary: processQueries(values, queries, {
      blockSize,
      ordering: 'ordinary',
      statistic,
    }),
    snake: processQueries(values, queries, {
      blockSize,
      ordering: 'snake',
      statistic,
    }),
  }
}

export function formatMosSummary(snapshot: MosSnapshot): string {
  if (snapshot.values.length === 0) {
    return 'empty Mo’s state'
  }
  const interval =
    snapshot.currentL > snapshot.currentR
      ? 'empty'
      : `[${snapshot.currentL}, ${snapshot.currentR}]`
  const answer =
    snapshot.statistic === 'sum'
      ? `sum=${snapshot.rangeSum}`
      : `distinct=${snapshot.distinctCount}`
  return `Mo n=${snapshot.values.length} B=${snapshot.blockSize} ${snapshot.ordering} interval=${interval} ${answer} moves=${snapshot.movementCount}`
}

/**
 * Mutable façade matching the lesson API surface.
 * Internally stores last process result / steps; methods do not share mutable history.
 */
export class MosAlgorithm {
  private values: number[] = []
  private queries: MosQuery[] = []
  private options: MosProcessOptions = {
    ordering: 'ordinary',
    statistic: 'distinct',
  }
  private lastResult: MosProcessResult | null = null
  private lastSteps: readonly MosQueryStep[] = []

  constructor(
    values?: readonly number[],
    queries?: readonly { readonly left: number; readonly right: number }[],
    options?: MosProcessOptions,
  ) {
    if (Array.isArray(values)) {
      this.values = [...values]
    }
    if (Array.isArray(queries)) {
      this.queries = withOriginalIndices(queries)
    }
    if (options) {
      this.options = { ...this.options, ...options }
    }
  }

  processQueries(
    values?: readonly number[],
    queries?: readonly MosQuery[],
    options?: MosProcessOptions,
  ): MosProcessResult {
    if (values) {
      this.values = [...values]
    }
    if (queries) {
      this.queries = queries.map((q) => ({ ...q }))
    }
    if (options) {
      this.options = { ...this.options, ...options }
    }
    const generated = getQuerySteps(this.values, this.queries, this.options)
    this.lastSteps = generated.steps
    this.lastResult = generated.result
    return {
      ...generated.result,
      answers: [...generated.result.answers],
      sortedQueries: generated.result.sortedQueries.map((q) => ({ ...q })),
      finalSnapshot: cloneSnapshot(generated.result.finalSnapshot),
    }
  }

  sortQueries(
    queries?: readonly MosQuery[],
    blockSize?: number | null,
    ordering?: MosOrdering,
  ): MosSortResult {
    const q = queries ?? this.queries
    const B = resolveBlockSize(
      this.values.length,
      blockSize ?? this.options.blockSize,
    )
    const order = ordering ?? this.options.ordering ?? 'ordinary'
    return sortQueries(q, B, order)
  }

  getQuerySteps(): readonly MosQueryStep[] {
    return this.lastSteps.map((step) => ({
      ...step,
      snapshot: cloneSnapshot(step.snapshot),
      answersSoFar: [...step.answersSoFar],
      sortedOrder: [...step.sortedOrder],
    }))
  }

  getResults(): readonly number[] {
    return this.lastResult ? [...this.lastResult.answers] : []
  }

  getMovementCount(): number {
    return this.lastResult?.movementCount ?? 0
  }

  getSnapshot(): MosSnapshot {
    return cloneSnapshot(
      this.lastResult?.finalSnapshot ??
        emptySnapshot(this.values, this.options),
    )
  }

  reset(): void {
    this.values = []
    this.queries = []
    this.options = { ordering: 'ordinary', statistic: 'distinct' }
    this.lastResult = null
    this.lastSteps = []
  }
}
