import {
  coveredInterval,
  lowbit,
  toBinary,
} from '../../algorithms/data-structures/fenwickTree'
import {
  decodeIndexList,
  parseFenwickSnapshot,
  type FenwickTreePhase,
} from '../../algorithms/data-structures/fenwickTreeSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type FenwickTreePanelsProps = {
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

function readPhase(meta: VisualizationStep['meta']): FenwickTreePhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as FenwickTreePhase) : null
}

function cellTone(options: {
  active: boolean
  visited: boolean
  covered: boolean
}): string {
  if (options.active) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30'
  }
  if (options.visited) {
    return 'border-sky-500/60 bg-sky-500/15 text-foreground ring-1 ring-sky-500/25 dark:border-sky-400/60 dark:bg-sky-400/15'
  }
  if (options.covered) {
    return 'border-emerald-500/50 bg-emerald-500/10 text-foreground dark:border-emerald-400/50 dark:bg-emerald-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

/**
 * Synchronized original-array + Fenwick BIT panels with binary / interval readout.
 */
export function FenwickTreePanels({
  step,
  className,
}: FenwickTreePanelsProps) {
  const meta = step?.meta
  const snapshot = parseFenwickSnapshot(
    typeof meta?.treeSnapshot === 'string' ? meta.treeSnapshot : '',
  )
  const phase = readPhase(meta)
  const activeOneBased = readNumber(meta, 'activeOneBased')
  const visited = decodeIndexList(readString(meta, 'visited'))
  const visitedSet = new Set(visited)
  const partialSum = readString(meta, 'partialSum')
  const result = readString(meta, 'result')
  const message = readString(meta, 'message')
  const binaryIndex = readString(meta, 'binaryIndex')
  const lowbitValue = readNumber(meta, 'lowbitValue')
  const coveredLeft = readNumber(meta, 'coveredLeft')
  const coveredRight = readNumber(meta, 'coveredRight')
  const queryLeft = readNumber(meta, 'queryLeft')
  const queryRight = readNumber(meta, 'queryRight')
  const prefixIndex = readNumber(meta, 'prefixIndex')
  const updateIndex = readNumber(meta, 'updateIndex')

  const values = snapshot.values
  const tree = snapshot.tree
  const n = values.length

  const coveredZero =
    coveredLeft !== null && coveredRight !== null
      ? { left: coveredLeft - 1, right: coveredRight - 1 }
      : null

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Original array"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Original array (0-based)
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
                const inPrefix = prefixIndex !== null && index <= prefixIndex
                const isUpdate = updateIndex === index
                const inCovered =
                  coveredZero !== null &&
                  index >= coveredZero.left &&
                  index <= coveredZero.right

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
                          active: isUpdate,
                          visited: inQuery || inPrefix,
                          covered: inCovered,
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
        aria-label="Fenwick tree array"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Fenwick BIT (1-based, index 0 unused)
        </p>
        {n === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty BIT — build an array to populate tree[1..n].
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div
              className="grid w-max gap-2"
              style={{
                gridTemplateColumns: `repeat(${n + 1}, minmax(3.25rem, 1fr))`,
              }}
            >
              {tree.map((value, oneBased) => {
                const isPad = oneBased === 0
                const isActive = activeOneBased === oneBased
                const isVisited = visitedSet.has(oneBased)
                const interval = !isPad ? coveredInterval(oneBased) : null

                return (
                  <div
                    key={`bit-${oneBased}`}
                    className="flex flex-col items-center gap-1"
                  >
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      {isPad ? 'pad' : oneBased}
                    </span>
                    <span
                      className={cn(
                        'flex h-11 min-w-11 items-center justify-center rounded-md border px-1 font-mono text-sm font-medium',
                        'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                        isPad
                          ? 'border-dashed border-border/70 bg-transparent text-muted-foreground'
                          : cellTone({
                              active: isActive,
                              visited: isVisited,
                              covered: false,
                            }),
                      )}
                    >
                      {value}
                    </span>
                    {!isPad ? (
                      <span className="max-w-[3.5rem] text-center font-mono text-[0.6rem] leading-tight text-muted-foreground">
                        {toBinary(oneBased)}
                        <br />
                        lb={lowbit(oneBased)}
                        {interval ? (
                          <>
                            <br />[{interval.left},{interval.right}]
                          </>
                        ) : null}
                      </span>
                    ) : (
                      <span className="font-mono text-[0.6rem] text-muted-foreground">
                        —
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-live="polite"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Walk details
        </p>
        <div className="mt-2 space-y-1 text-body-sm text-muted-foreground">
          {phase ? (
            <p>
              Phase:{' '}
              <span className="font-mono text-foreground">{phase}</span>
            </p>
          ) : null}
          {activeOneBased !== null ? (
            <p>
              Active i={activeOneBased}
              {binaryIndex ? (
                <>
                  {' '}
                  · binary{' '}
                  <span className="font-mono text-foreground">
                    {binaryIndex}
                  </span>
                </>
              ) : null}
              {lowbitValue !== null ? (
                <>
                  {' '}
                  · lowbit=
                  <span className="font-mono text-foreground">
                    {lowbitValue}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
          {coveredLeft !== null && coveredRight !== null ? (
            <p>
              Covered one-based interval:{' '}
              <span className="font-mono text-foreground">
                [{coveredLeft}, {coveredRight}]
              </span>
            </p>
          ) : null}
          {visited.length > 0 ? (
            <p>
              Visited BIT indices:{' '}
              <span className="font-mono text-foreground">
                [{visited.join(', ')}]
              </span>
            </p>
          ) : null}
          {partialSum !== null ? (
            <p>
              Accumulated sum:{' '}
              <span className="font-mono text-foreground">{partialSum}</span>
            </p>
          ) : null}
          {result !== null ? (
            <p>
              Result:{' '}
              <span className="font-mono text-foreground">{result}</span>
            </p>
          ) : null}
          {message ? <p>{message}</p> : null}
        </div>
      </div>
    </div>
  )
}
