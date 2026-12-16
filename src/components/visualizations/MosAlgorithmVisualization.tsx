import { useMemo, useState } from 'react'
import {
  MOS_ARRAY_PRESETS,
  MOS_DEFAULT_ARRAY,
  MOS_DEFAULT_QUERIES,
  compareOrderings,
  defaultBlockSize,
  formatMosSummary,
  processQueries,
  withOriginalIndices,
  type MosOrdering,
  type MosQuery,
  type MosStatistic,
} from '../../algorithms/data-structures/mosAlgorithm'
import {
  buildMosAlgorithmSteps,
  type MosAlgorithmOperation,
} from '../../algorithms/data-structures/mosAlgorithmSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { MosAlgorithmPanels } from './MosAlgorithmPanels'

const OPERATIONS: {
  id: MosAlgorithmOperation
  label: string
}[] = [
  { id: 'process', label: 'Process queries' },
  { id: 'sort-only', label: 'Sort queries' },
  { id: 'compare-orderings', label: 'Compare orderings' },
  { id: 'clear', label: 'Clear' },
]

function parseNumberList(raw: string): number[] | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return []
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean)
  const values: number[] = []
  for (const part of parts) {
    const value = Number(part)
    if (!Number.isFinite(value)) {
      return null
    }
    values.push(value)
  }
  return values
}

function parseInteger(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return null
  }
  return value
}

function formatQueries(queries: readonly MosQuery[]): string {
  return queries.map((q) => `${q.left}-${q.right}`).join(', ')
}

/**
 * Parse queries like "0-4, 1-3, 2-7" or "0 4; 1 3".
 */
function parseQueriesInput(raw: string): MosQuery[] | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return []
  }
  const parts = trimmed.split(/[,;]+/).map((part) => part.trim()).filter(Boolean)
  const pairs: { left: number; right: number }[] = []
  for (const part of parts) {
    const tokens = part.split(/[\s\-–—:]+/).filter(Boolean)
    if (tokens.length !== 2) {
      return null
    }
    const left = Number(tokens[0])
    const right = Number(tokens[1])
    if (
      !Number.isFinite(left) ||
      !Number.isInteger(left) ||
      !Number.isFinite(right) ||
      !Number.isInteger(right)
    ) {
      return null
    }
    pairs.push({ left, right })
  }
  return withOriginalIndices(pairs)
}

function previewResult(
  operation: MosAlgorithmOperation,
  values: number[] | null,
  queries: MosQuery[] | null,
  blockSize: number | null,
  autoBlockSize: boolean,
  ordering: MosOrdering,
  statistic: MosStatistic,
): string {
  if (operation === 'clear') {
    return 'clear() → empty Mo’s state'
  }
  if (values === null) {
    return 'Enter a comma-separated array'
  }
  if (queries === null) {
    return 'Enter queries as L-R pairs (e.g. 0-4, 1-3)'
  }
  const B = autoBlockSize
    ? defaultBlockSize(values.length)
    : (blockSize ?? defaultBlockSize(values.length))

  if (operation === 'sort-only') {
    return `sort ${queries.length} queries with B=${B}, ${ordering}`
  }
  if (operation === 'compare-orderings') {
    const comparison = compareOrderings(values, queries, B, statistic)
    if (!comparison.ordinary.ok || !comparison.snake.ok) {
      return comparison.ordinary.error ?? comparison.snake.error ?? 'Invalid'
    }
    return `ordinary moves=${comparison.ordinary.movementCount} · snake moves=${comparison.snake.movementCount}`
  }

  const result = processQueries(values, queries, {
    blockSize: B,
    ordering,
    statistic,
  })
  if (!result.ok) {
    return result.error ?? 'Invalid'
  }
  return `answers=[${result.answers.join(', ')}] · moves=${result.movementCount}`
}

/**
 * Interactive Mo's Algorithm playground.
 */
export function MosAlgorithmVisualization() {
  const [operation, setOperation] = useState<MosAlgorithmOperation>('process')
  const [arrayInput, setArrayInput] = useState(MOS_DEFAULT_ARRAY.join(', '))
  const [queriesInput, setQueriesInput] = useState(
    formatQueries(withOriginalIndices(MOS_DEFAULT_QUERIES)),
  )
  const [autoBlockSize, setAutoBlockSize] = useState(true)
  const [blockSizeInput, setBlockSizeInput] = useState(
    String(defaultBlockSize(MOS_DEFAULT_ARRAY.length)),
  )
  const [ordering, setOrdering] = useState<MosOrdering>('ordinary')
  const [statistic, setStatistic] = useState<MosStatistic>('distinct')

  const values = parseNumberList(arrayInput)
  const queries = parseQueriesInput(queriesInput)
  const blockSize = parseInteger(blockSizeInput)

  const arrayError =
    values === null ? 'Use comma- or space-separated finite numbers.' : null
  const queriesError =
    queries === null
      ? 'Use L-R pairs like 0-4, 1-3 (inclusive zero-based indices).'
      : null
  const blockSizeError =
    !autoBlockSize && (blockSize === null || blockSize <= 0)
      ? 'Block size must be a positive integer (or use automatic √n).'
      : null

  const resolvedBlockSize = autoBlockSize
    ? null
    : (blockSize ?? defaultBlockSize(values?.length ?? 0))

  const steps = useMemo(() => {
    if (operation === 'clear') {
      return buildMosAlgorithmSteps({ operation: 'clear' })
    }
    if (values === null || queries === null) {
      return []
    }
    if (operation === 'sort-only') {
      return buildMosAlgorithmSteps({
        operation: 'sort-only',
        values,
        queries,
        blockSize: resolvedBlockSize,
        ordering,
      })
    }
    if (operation === 'compare-orderings') {
      return buildMosAlgorithmSteps({
        operation: 'compare-orderings',
        values,
        queries,
        blockSize: resolvedBlockSize,
        statistic,
      })
    }
    return buildMosAlgorithmSteps({
      operation: 'process',
      values,
      queries,
      blockSize: resolvedBlockSize,
      ordering,
      statistic,
    })
  }, [
    operation,
    values,
    queries,
    resolvedBlockSize,
    ordering,
    statistic,
  ])

  const indexArray = useMemo(
    () => (values ?? []).map((_, index) => index),
    [values],
  )

  const applyPreset = (presetId: string) => {
    const preset = MOS_ARRAY_PRESETS.find((item) => item.id === presetId)
    if (!preset) {
      return
    }
    setArrayInput(preset.values.join(', '))
    setQueriesInput(
      formatQueries(withOriginalIndices([...preset.queries])),
    )
    setBlockSizeInput(String(defaultBlockSize(preset.values.length)))
    setAutoBlockSize(true)
    setOperation('process')
  }

  const resetLesson = () => {
    setOperation('process')
    setArrayInput(MOS_DEFAULT_ARRAY.join(', '))
    setQueriesInput(
      formatQueries(withOriginalIndices(MOS_DEFAULT_QUERIES)),
    )
    setAutoBlockSize(true)
    setBlockSizeInput(String(defaultBlockSize(MOS_DEFAULT_ARRAY.length)))
    setOrdering('ordinary')
    setStatistic('distinct')
  }

  const summaryValues = values ?? []
  const summaryQueries = queries ?? []
  const summaryB = autoBlockSize
    ? defaultBlockSize(summaryValues.length)
    : (blockSize ?? defaultBlockSize(summaryValues.length))
  const previewProcess =
    values && queries
      ? processQueries(values, queries, {
          blockSize: summaryB,
          ordering,
          statistic,
        })
      : null

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2',
          'text-body-sm text-sky-950 dark:text-sky-100',
        )}
        role="note"
      >
        Mo&apos;s Algorithm answers many offline range queries by sorting them
        into blocks, then sliding left/right pointers while maintaining a
        frequency (or sum) state. Movement counts here are educational
        simulations — not wall-clock benchmarks.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          {previewProcess?.ok
            ? formatMosSummary(previewProcess.finalSnapshot)
            : `Mo n=${summaryValues.length} B=${summaryB} ${ordering}`}
          {' · '}
          queries={summaryQueries.length}
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">
            {previewResult(
              operation,
              values,
              queries,
              blockSize,
              autoBlockSize,
              ordering,
              statistic,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`mos-${operation}-${arrayInput}-${queriesInput}-${blockSizeInput}-${autoBlockSize}-${ordering}-${statistic}`}
        title="Mo's Algorithm in action"
        category="Data Structures"
        array={indexArray}
        steps={steps}
        hideArray
        showLegend={false}
        showFullscreen
        inputSlot={
          <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Operation
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {OPERATIONS.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={operation === item.id ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setOperation(item.id)}
                    aria-pressed={operation === item.id}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {operation !== 'clear' ? (
              <>
                <label className="block min-w-0 max-w-xl">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Array
                  </span>
                  <input
                    type="text"
                    value={arrayInput}
                    onChange={(event) => setArrayInput(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'placeholder:text-muted-foreground',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      arrayError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 1, 2, 1, 3, 2, 4, 1, 3"
                    aria-label="Array values for Mo's Algorithm"
                    aria-invalid={arrayError ? true : undefined}
                  />
                  {arrayError ? (
                    <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                      {arrayError}
                    </p>
                  ) : null}
                </label>

                <label className="block min-w-0 max-w-xl">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Queries (L-R inclusive)
                  </span>
                  <input
                    type="text"
                    value={queriesInput}
                    onChange={(event) => setQueriesInput(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'placeholder:text-muted-foreground',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      queriesError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 0-4, 1-3, 2-7, 5-7, 0-7"
                    aria-label="Range queries as left-right pairs"
                    aria-invalid={queriesError ? true : undefined}
                  />
                  {queriesError ? (
                    <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                      {queriesError}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-body-sm text-muted-foreground">
                      Edit or remove pairs freely. Empty list is valid (no
                      work).
                    </p>
                  )}
                </label>

                <div>
                  <p className="text-label text-[0.65rem] tracking-[0.08em]">
                    Presets
                  </p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {MOS_ARRAY_PRESETS.map((preset) => (
                      <Button
                        key={preset.id}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => applyPreset(preset.id)}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button
                      type="button"
                      variant={autoBlockSize ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setAutoBlockSize(true)}
                      aria-pressed={autoBlockSize}
                    >
                      Automatic √n
                    </Button>
                    <Button
                      type="button"
                      variant={!autoBlockSize ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setAutoBlockSize(false)}
                      aria-pressed={!autoBlockSize}
                    >
                      Custom block size
                    </Button>
                  </div>
                  {!autoBlockSize ? (
                    <label className="block max-w-xs">
                      <span className="text-label text-[0.65rem] tracking-[0.08em]">
                        Block size B
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={blockSizeInput}
                        onChange={(event) =>
                          setBlockSizeInput(event.target.value)
                        }
                        className={cn(
                          'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                          'font-mono text-sm text-foreground shadow-sm transition-theme',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          blockSizeError && 'border-rose-500/60',
                        )}
                        placeholder="e.g. 3"
                        aria-label="Custom Mo block size"
                      />
                    </label>
                  ) : (
                    <p className="text-body-sm text-muted-foreground">
                      Using B = floor(√n)
                      {values ? ` = ${defaultBlockSize(values.length)}` : ''}
                      . This is a heuristic, not a universal optimum.
                    </p>
                  )}
                  {blockSizeError ? (
                    <p className="text-body-sm text-rose-600 dark:text-rose-400">
                      {blockSizeError}
                    </p>
                  ) : null}
                </div>

                {operation !== 'compare-orderings' ? (
                  <div>
                    <p className="text-label text-[0.65rem] tracking-[0.08em]">
                      Ordering
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <Button
                        type="button"
                        variant={
                          ordering === 'ordinary' ? 'secondary' : 'outline'
                        }
                        size="sm"
                        onClick={() => setOrdering('ordinary')}
                        aria-pressed={ordering === 'ordinary'}
                      >
                        Ordinary
                      </Button>
                      <Button
                        type="button"
                        variant={ordering === 'snake' ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={() => setOrdering('snake')}
                        aria-pressed={ordering === 'snake'}
                      >
                        Snake
                      </Button>
                    </div>
                  </div>
                ) : null}

                {operation !== 'sort-only' ? (
                  <div>
                    <p className="text-label text-[0.65rem] tracking-[0.08em]">
                      Maintained statistic
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <Button
                        type="button"
                        variant={
                          statistic === 'distinct' ? 'secondary' : 'outline'
                        }
                        size="sm"
                        onClick={() => setStatistic('distinct')}
                        aria-pressed={statistic === 'distinct'}
                      >
                        Distinct count
                      </Button>
                      <Button
                        type="button"
                        variant={statistic === 'sum' ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={() => setStatistic('sum')}
                        aria-pressed={statistic === 'sum'}
                      >
                        Range sum
                      </Button>
                    </div>
                    <p className="mt-1.5 text-body-sm text-muted-foreground">
                      Mo&apos;s works when add/remove of one endpoint is
                      efficient — not for arbitrary range problems.
                    </p>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-body-sm text-muted-foreground">
                Clear resets the visualization to an empty Mo&apos;s state.
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button type="button" variant="outline" size="sm" onClick={resetLesson}>
                Reset playground
              </Button>
            </div>
          </div>
        }
        canvasAddon={(step) => <MosAlgorithmPanels step={step} />}
      />
    </div>
  )
}
