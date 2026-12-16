import {
  blockBounds,
  blockIndex,
} from '../../algorithms/data-structures/sqrtDecomposition'
import {
  decodeIndexList,
  parseSqrtSnapshot,
  type SqrtDecompositionPhase,
} from '../../algorithms/data-structures/sqrtDecompositionSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type SqrtDecompositionPanelsProps = {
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

function readPhase(
  meta: VisualizationStep['meta'],
): SqrtDecompositionPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as SqrtDecompositionPhase) : null
}

function formatMin(value: number): string {
  if (!Number.isFinite(value)) {
    return '∞'
  }
  return String(value)
}

function elementTone(options: {
  active: boolean
  fullBlock: boolean
  partial: boolean
  inQuery: boolean
  updated: boolean
}): string {
  if (options.active) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30'
  }
  if (options.updated) {
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-1 ring-amber-500/30 dark:border-amber-400/60 dark:bg-amber-400/15'
  }
  if (options.fullBlock) {
    return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-1 ring-emerald-500/25 dark:border-emerald-400/60 dark:bg-emerald-400/15'
  }
  if (options.partial) {
    return 'border-sky-500/60 bg-sky-500/15 text-foreground ring-1 ring-sky-500/25 dark:border-sky-400/60 dark:bg-sky-400/15'
  }
  if (options.inQuery) {
    return 'border-violet-500/40 bg-violet-500/10 text-foreground dark:border-violet-400/40 dark:bg-violet-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

function blockTone(options: {
  active: boolean
  full: boolean
  partial: boolean
  updated: boolean
}): string {
  if (options.active) {
    return 'border-primary bg-primary/15 ring-2 ring-primary/30'
  }
  if (options.updated) {
    return 'border-amber-500/60 bg-amber-500/15 ring-1 ring-amber-500/30 dark:border-amber-400/60 dark:bg-amber-400/15'
  }
  if (options.full) {
    return 'border-emerald-500/60 bg-emerald-500/15 ring-1 ring-emerald-500/25 dark:border-emerald-400/60 dark:bg-emerald-400/15'
  }
  if (options.partial) {
    return 'border-sky-500/50 bg-sky-500/10 ring-1 ring-sky-500/20 dark:border-sky-400/50 dark:bg-sky-400/10'
  }
  return 'border-border bg-surface'
}

/**
 * Array + block aggregate panels for Square Root Decomposition playback.
 */
export function SqrtDecompositionPanels({
  step,
  className,
}: SqrtDecompositionPanelsProps) {
  const meta = step?.meta
  const snapshot = parseSqrtSnapshot(
    typeof meta?.decompSnapshot === 'string' ? meta.decompSnapshot : '',
  )
  const phase = readPhase(meta)
  const queryKind = readString(meta, 'queryKind')
  const activeBlock = readNumber(meta, 'activeBlock')
  const activeIndex = readNumber(meta, 'activeIndex')
  const queryLeft = readNumber(meta, 'queryLeft')
  const queryRight = readNumber(meta, 'queryRight')
  const updateIndex = readNumber(meta, 'updateIndex')
  const previousBlockSum = readNumber(meta, 'previousBlockSum')
  const previousBlockMin = readNumber(meta, 'previousBlockMin')
  const runningTotal = readString(meta, 'runningTotal')
  const result = readString(meta, 'result')
  const message = readString(meta, 'message')
  const compareSummary = readString(meta, 'compareSummary')
  const fullBlocks = new Set(decodeIndexList(readString(meta, 'fullBlocks')))
  const partialIndices = new Set(
    decodeIndexList(readString(meta, 'partialIndices')),
  )

  const values = snapshot.values
  const n = values.length
  const B = snapshot.blockSize
  const blockCount = snapshot.blockSums.length

  const partialBlocks = new Set<number>()
  for (const index of partialIndices) {
    if (n > 0) {
      partialBlocks.add(blockIndex(index, B))
    }
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Original array with block boundaries"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Array (0-based) · B = {B}
          {n > 0 ? ` · ${blockCount} block(s)` : ''}
        </p>
        {n === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty array — nothing to display.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div className="flex w-max gap-3">
              {Array.from({ length: blockCount }, (_, block) => {
                const bounds = blockBounds(block, B, n)
                const isFull = fullBlocks.has(block)
                const isPartial = partialBlocks.has(block)
                const isActive = activeBlock === block
                const isUpdated =
                  updateIndex !== null &&
                  blockIndex(updateIndex, B) === block &&
                  (phase === 'apply-delta' ||
                    phase === 'rescan-min' ||
                    phase === 'complete')

                return (
                  <div
                    key={`block-group-${block}`}
                    className={cn(
                      'rounded-lg border p-2',
                      'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                      blockTone({
                        active: isActive,
                        full: isFull,
                        partial: isPartial && !isFull,
                        updated: isUpdated,
                      }),
                    )}
                  >
                    <p className="mb-1.5 text-center font-mono text-[0.65rem] text-muted-foreground">
                      block {block}
                    </p>
                    <div className="flex gap-1.5">
                      {Array.from(
                        { length: bounds.right - bounds.left + 1 },
                        (_, offset) => {
                          const index = bounds.left + offset
                          const value = values[index]!
                          const inQuery =
                            queryLeft !== null &&
                            queryRight !== null &&
                            index >= queryLeft &&
                            index <= queryRight
                          return (
                            <div
                              key={`cell-${index}`}
                              className="flex flex-col items-center gap-1"
                            >
                              <span className="font-mono text-[0.65rem] text-muted-foreground">
                                {index}
                              </span>
                              <span
                                className={cn(
                                  'flex h-11 w-11 items-center justify-center rounded-md border font-mono text-sm font-medium',
                                  'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                                  elementTone({
                                    active: activeIndex === index,
                                    fullBlock: isFull && inQuery,
                                    partial: partialIndices.has(index),
                                    inQuery: inQuery && !isFull,
                                    updated: updateIndex === index,
                                  }),
                                )}
                              >
                                {value}
                              </span>
                            </div>
                          )
                        },
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Block aggregates"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Block aggregates · sum &amp; min
        </p>
        {blockCount === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty decomposition — build an array to populate block aggregates.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div
              className="grid w-max gap-2"
              style={{
                gridTemplateColumns: `repeat(${blockCount}, minmax(5.5rem, 1fr))`,
              }}
            >
              {snapshot.blockSums.map((sum, block) => {
                const bounds = blockBounds(block, B, n)
                const min = snapshot.blockMins[block]!
                const isFull = fullBlocks.has(block)
                const isPartial = partialBlocks.has(block)
                const isActive = activeBlock === block
                const isUpdated =
                  updateIndex !== null &&
                  blockIndex(updateIndex, B) === block &&
                  (phase === 'apply-delta' ||
                    phase === 'rescan-min' ||
                    phase === 'complete')

                return (
                  <div
                    key={`agg-${block}`}
                    className={cn(
                      'rounded-md border px-2 py-2 text-center',
                      'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                      blockTone({
                        active: isActive,
                        full: isFull,
                        partial: isPartial && !isFull,
                        updated: isUpdated,
                      }),
                    )}
                  >
                    <p className="font-mono text-[0.65rem] text-muted-foreground">
                      b{block} [{bounds.left}..{bounds.right}]
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium text-foreground">
                      Σ {sum}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      min {formatMin(min)}
                    </p>
                    {isUpdated && previousBlockSum !== null ? (
                      <p className="mt-1 font-mono text-[0.65rem] text-amber-700 dark:text-amber-300">
                        was Σ{previousBlockSum} / min
                        {formatMin(previousBlockMin ?? Number.POSITIVE_INFINITY)}
                      </p>
                    ) : null}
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
          Query / update readout
        </p>
        <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Phase</dt>
            <dd className="font-mono text-foreground">{phase ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Kind</dt>
            <dd className="font-mono text-foreground">{queryKind ?? '—'}</dd>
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
            <dt className="text-muted-foreground">Running / result</dt>
            <dd className="font-mono text-foreground">
              {runningTotal ?? result ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Full blocks</dt>
            <dd className="font-mono text-foreground">
              {fullBlocks.size > 0
                ? [...fullBlocks].sort((a, b) => a - b).join(', ')
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Partial indices</dt>
            <dd className="font-mono text-foreground">
              {partialIndices.size > 0
                ? [...partialIndices].sort((a, b) => a - b).join(', ')
                : '—'}
            </dd>
          </div>
        </dl>
        {compareSummary ? (
          <p className="mt-3 font-mono text-[0.75rem] text-muted-foreground">
            {compareSummary}
          </p>
        ) : null}
        {message ? (
          <p className="mt-3 text-muted-foreground">{message}</p>
        ) : null}
        <p className="mt-2 text-[0.75rem] text-muted-foreground">
          Emerald = full block · Sky = partial element · Amber = updated block ·
          Primary ring = active
        </p>
      </div>
    </div>
  )
}
