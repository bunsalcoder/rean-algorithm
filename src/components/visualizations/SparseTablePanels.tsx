import {
  formatAggregate,
  kindLabel,
  type SparseTableKind,
} from '../../algorithms/data-structures/sparseTable'
import {
  decodeCellList,
  parseSparseSnapshot,
  type SparseTablePhase,
} from '../../algorithms/data-structures/sparseTableSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type SparseTablePanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

function readString(
  meta: VisualizationStep['meta'],
  key: string,
): string | null {
  const value = meta?.[key]
  return typeof value === 'string' ? value : null
}

function readNumber(
  meta: VisualizationStep['meta'],
  key: string,
): number | null {
  const value = meta?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readPhase(meta: VisualizationStep['meta']): SparseTablePhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as SparseTablePhase) : null
}

function readKind(meta: VisualizationStep['meta']): SparseTableKind {
  const value = meta?.kind
  if (value === 'min' || value === 'max' || value === 'gcd') {
    return value
  }
  return 'min'
}

function cellTone(options: {
  active: boolean
  visited: boolean
  intervalA: boolean
  intervalB: boolean
  overlap: boolean
  inQuery: boolean
}): string {
  if (options.active) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30'
  }
  if (options.overlap) {
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-1 ring-amber-500/30 dark:border-amber-400/60 dark:bg-amber-400/15'
  }
  if (options.intervalA) {
    return 'border-sky-500/60 bg-sky-500/15 text-foreground ring-1 ring-sky-500/25 dark:border-sky-400/60 dark:bg-sky-400/15'
  }
  if (options.intervalB) {
    return 'border-violet-500/60 bg-violet-500/15 text-foreground ring-1 ring-violet-500/25 dark:border-violet-400/60 dark:bg-violet-400/15'
  }
  if (options.visited || options.inQuery) {
    return 'border-emerald-500/50 bg-emerald-500/10 text-foreground dark:border-emerald-400/50 dark:bg-emerald-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

/**
 * Synchronized original-array + Sparse Table level grid with log lookup readout.
 */
export function SparseTablePanels({
  step,
  className,
}: SparseTablePanelsProps) {
  const meta = step?.meta
  const snapshot = parseSparseSnapshot(
    typeof meta?.tableSnapshot === 'string' ? meta.tableSnapshot : '',
  )
  const phase = readPhase(meta)
  const kind = readKind(meta)
  const activeLevel = readNumber(meta, 'activeLevel')
  const activeIndex = readNumber(meta, 'activeIndex')
  const visited = decodeCellList(readString(meta, 'visitedCells'))
  const visitedSet = new Set(visited.map((cell) => `${cell.k}:${cell.i}`))
  const queryLeft = readNumber(meta, 'queryLeft')
  const queryRight = readNumber(meta, 'queryRight')
  const intervalALeft = readNumber(meta, 'intervalALeft')
  const intervalARight = readNumber(meta, 'intervalARight')
  const intervalBLeft = readNumber(meta, 'intervalBLeft')
  const intervalBRight = readNumber(meta, 'intervalBRight')
  const k = readNumber(meta, 'k')
  const result = readString(meta, 'result')
  const message = readString(meta, 'message')
  const logIndex = readNumber(meta, 'logIndex')
  const logValue = readNumber(meta, 'logValue')

  const values = snapshot.values
  const n = values.length

  const inInterval = (
    index: number,
    left: number | null,
    right: number | null,
  ) => left !== null && right !== null && index >= left && index <= right

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Original array"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Original array (0-based) · {kindLabel(kind)}
        </p>
        {n === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty array — nothing to display.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div
              className="grid w-max gap-2"
              style={{
                gridTemplateColumns: `repeat(${n}, minmax(2.75rem, 1fr))`,
              }}
            >
              {values.map((value, index) => {
                const inQuery =
                  queryLeft !== null &&
                  queryRight !== null &&
                  index >= queryLeft &&
                  index <= queryRight
                const inA = inInterval(index, intervalALeft, intervalARight)
                const inB = inInterval(index, intervalBLeft, intervalBRight)
                const overlap = inA && inB

                return (
                  <div
                    key={`original-${index}`}
                    className="flex flex-col items-center gap-1"
                  >
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      {index}
                    </span>
                    <span
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-md border font-mono text-sm font-medium',
                        'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                        cellTone({
                          active: false,
                          visited: false,
                          intervalA: inA && !overlap,
                          intervalB: inB && !overlap,
                          overlap,
                          inQuery: inQuery && !inA && !inB,
                        }),
                      )}
                    >
                      {value}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Sparse table levels"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Sparse Table levels · st[k][i]
        </p>
        {snapshot.table.length === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty table — build an array to populate power-of-two intervals.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {snapshot.table.map((row, level) => {
              const span = 1 << level
              const levelActive = activeLevel === level
              return (
                <div key={`level-${level}`}>
                  <p className="mb-1.5 font-mono text-[0.7rem] text-muted-foreground">
                    k={level} · length {span}
                    {levelActive ? ' · active' : ''}
                  </p>
                  <div className="overflow-x-auto pb-1">
                    <div
                      className="grid w-max gap-2"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(row.length, 1)}, minmax(3.25rem, 1fr))`,
                      }}
                    >
                      {row.map((value, index) => {
                        const cellKey = `${level}:${index}`
                        const isActive =
                          activeLevel === level && activeIndex === index
                        const isVisited = visitedSet.has(cellKey)
                        const coversA =
                          intervalALeft !== null &&
                          intervalARight !== null &&
                          k === level &&
                          index === intervalALeft
                        const coversB =
                          intervalBLeft !== null &&
                          intervalBRight !== null &&
                          k === level &&
                          index === intervalBLeft

                        return (
                          <div
                            key={cellKey}
                            className="flex flex-col items-center gap-1"
                          >
                            <span className="font-mono text-[0.65rem] text-muted-foreground">
                              i={index}
                            </span>
                            <span
                              className={cn(
                                'flex h-11 min-w-11 items-center justify-center rounded-md border px-1 font-mono text-sm font-medium',
                                'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                                cellTone({
                                  active: isActive,
                                  visited: isVisited && !coversA && !coversB,
                                  intervalA: coversA && !coversB,
                                  intervalB: coversB && !coversA,
                                  overlap: coversA && coversB,
                                  inQuery: false,
                                }),
                              )}
                              title={`st[${level}][${index}] covers [${index}, ${index + span - 1}]`}
                            >
                              {formatAggregate(value)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Logarithm lookup"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Logarithm lookup · log2[i]
        </p>
        {snapshot.logs.length <= 1 && n === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            No log table until a non-empty array is built.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div
              className="grid w-max gap-2"
              style={{
                gridTemplateColumns: `repeat(${snapshot.logs.length}, minmax(2.5rem, 1fr))`,
              }}
            >
              {snapshot.logs.map((value, index) => {
                const isActive = logIndex === index
                return (
                  <div
                    key={`log-${index}`}
                    className="flex flex-col items-center gap-1"
                  >
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      {index}
                    </span>
                    <span
                      className={cn(
                        'flex h-9 min-w-9 items-center justify-center rounded-md border px-1 font-mono text-xs font-medium',
                        'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                        isActive
                          ? 'border-primary bg-primary/15 ring-2 ring-primary/30'
                          : 'border-border bg-surface',
                      )}
                    >
                      {value}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className="rounded-xl border border-border bg-muted/30 p-3 text-body-sm dark:bg-muted/15 sm:p-4"
        aria-live="polite"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Query readout
        </p>
        <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Phase</dt>
            <dd className="font-mono text-foreground">{phase ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">k / log</dt>
            <dd className="font-mono text-foreground">
              {k !== null
                ? `k=${k}`
                : logIndex !== null
                  ? `log2[${logIndex}]=${logValue}`
                  : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Interval A</dt>
            <dd className="font-mono text-foreground">
              {intervalALeft !== null && intervalARight !== null
                ? `[${intervalALeft}, ${intervalARight}]`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Interval B</dt>
            <dd className="font-mono text-foreground">
              {intervalBLeft !== null && intervalBRight !== null
                ? `[${intervalBLeft}, ${intervalBRight}]`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Query range</dt>
            <dd className="font-mono text-foreground">
              {queryLeft !== null && queryRight !== null
                ? `[${queryLeft}, ${queryRight}]`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Result</dt>
            <dd className="font-mono text-foreground">{result ?? '—'}</dd>
          </div>
        </dl>
        {message ? (
          <p className="mt-3 text-muted-foreground">{message}</p>
        ) : null}
        <p className="mt-2 text-[0.75rem] text-muted-foreground">
          Sky = interval A · Violet = interval B · Amber = overlap · Emerald =
          query / visited
        </p>
      </div>
    </div>
  )
}
