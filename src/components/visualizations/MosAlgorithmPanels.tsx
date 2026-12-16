import {
  defaultBlockSize,
} from '../../algorithms/data-structures/mosAlgorithm'
import {
  parseMosSnapshot,
  parseNumberList,
  parseQueries,
  type MosAlgorithmPhase,
} from '../../algorithms/data-structures/mosAlgorithmSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type MosAlgorithmPanelsProps = {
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

function readBoolean(
  meta: VisualizationStep['meta'],
  key: string,
): boolean | null {
  const value = meta?.[key]
  return typeof value === 'boolean' ? value : null
}

function readPhase(meta: VisualizationStep['meta']): MosAlgorithmPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as MosAlgorithmPhase) : null
}

function elementTone(options: {
  active: boolean
  inInterval: boolean
  isLeft: boolean
  isRight: boolean
  added: boolean | null
}): string {
  if (options.active && options.added === true) {
    return 'border-emerald-500/60 bg-emerald-500/15 text-foreground shadow-sm ring-2 ring-emerald-500/30 dark:border-emerald-400/60 dark:bg-emerald-400/15'
  }
  if (options.active && options.added === false) {
    return 'border-rose-500/60 bg-rose-500/15 text-foreground shadow-sm ring-2 ring-rose-500/30 dark:border-rose-400/60 dark:bg-rose-400/15'
  }
  if (options.active) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30'
  }
  if (options.isLeft || options.isRight) {
    return 'border-sky-500/60 bg-sky-500/15 text-foreground ring-1 ring-sky-500/25 dark:border-sky-400/60 dark:bg-sky-400/15'
  }
  if (options.inInterval) {
    return 'border-violet-500/40 bg-violet-500/10 text-foreground dark:border-violet-400/40 dark:bg-violet-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

function queryTone(options: {
  isCurrent: boolean
  answered: boolean
  inSortedFocus: boolean
}): string {
  if (options.isCurrent) {
    return 'border-primary bg-primary/15 ring-2 ring-primary/30'
  }
  if (options.answered) {
    return 'border-emerald-500/50 bg-emerald-500/10 dark:border-emerald-400/50 dark:bg-emerald-400/10'
  }
  if (options.inSortedFocus) {
    return 'border-sky-500/40 bg-sky-500/10 dark:border-sky-400/40 dark:bg-sky-400/10'
  }
  return 'border-border bg-surface'
}

/**
 * Array + query list + maintained state panels for Mo's Algorithm playback.
 */
export function MosAlgorithmPanels({
  step,
  className,
}: MosAlgorithmPanelsProps) {
  const meta = step?.meta
  const snapshot = parseMosSnapshot(
    typeof meta?.mosSnapshot === 'string' ? meta.mosSnapshot : '',
  )
  const phase = readPhase(meta)
  const currentL = readNumber(meta, 'currentL') ?? snapshot.currentL
  const currentR = readNumber(meta, 'currentR') ?? snapshot.currentR
  const queryLeft = readNumber(meta, 'queryLeft')
  const queryRight = readNumber(meta, 'queryRight')
  const queryOriginalIndex = readNumber(meta, 'queryOriginalIndex')
  const changedIndex = readNumber(meta, 'changedIndex')
  const changedValue = readNumber(meta, 'changedValue')
  const added = readBoolean(meta, 'added')
  const distinctCount = readNumber(meta, 'distinctCount') ?? snapshot.distinctCount
  const rangeSum = readNumber(meta, 'rangeSum') ?? snapshot.rangeSum
  const answer = readNumber(meta, 'answer')
  const movementCount = readNumber(meta, 'movementCount') ?? snapshot.movementCount
  const message = readString(meta, 'message')
  const compareSummary = readString(meta, 'compareSummary')
  const ordering = readString(meta, 'ordering') ?? snapshot.ordering
  const statistic = readString(meta, 'statistic') ?? snapshot.statistic
  const blockSize =
    readNumber(meta, 'blockSize') ??
    snapshot.blockSize ??
    defaultBlockSize(snapshot.values.length)

  const answers = parseNumberList(readString(meta, 'answersJson') ?? '')
  const sortedOrder = parseNumberList(readString(meta, 'sortedOrderJson') ?? '')
    .filter((value): value is number => value !== null)
  const queries = parseQueries(readString(meta, 'originalQueriesJson') ?? '')

  const values = snapshot.values
  const n = values.length
  const hasInterval = currentL <= currentR

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
        aria-label="Original array with Mo pointers"
      >
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Array (0-based) · B = {blockSize}
          {n > 0 ? ` · blocks ≈ ${Math.ceil(n / Math.max(1, blockSize))}` : ''}
          {' · '}
          {ordering} ordering
        </p>
        {n === 0 ? (
          <p className="mt-2 text-body-sm text-muted-foreground">
            Empty array — nothing to display.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div className="flex w-max gap-1.5 sm:gap-2">
              {values.map((value, index) => {
                const inInterval =
                  hasInterval && index >= currentL && index <= currentR
                const isLeft = hasInterval && index === currentL
                const isRight = hasInterval && index === currentR
                const isActive = changedIndex === index
                const block = Math.floor(index / Math.max(1, blockSize))
                const prevBlock =
                  index > 0
                    ? Math.floor((index - 1) / Math.max(1, blockSize))
                    : block
                const showBlockGap = index > 0 && block !== prevBlock

                return (
                  <div key={`cell-${index}`} className="flex items-stretch gap-1.5 sm:gap-2">
                    {showBlockGap ? (
                      <div
                        className="w-px self-stretch bg-border"
                        aria-hidden
                      />
                    ) : null}
                    <div className="flex flex-col items-center gap-1">
                      <div
                        className={cn(
                          'flex h-12 w-12 flex-col items-center justify-center rounded-lg border font-mono text-sm',
                          'transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out',
                          'motion-reduce:transition-none motion-reduce:transform-none',
                          isActive && added !== null ? 'scale-105' : '',
                          elementTone({
                            active: isActive,
                            inInterval,
                            isLeft,
                            isRight,
                            added,
                          }),
                        )}
                      >
                        <span>{value}</span>
                      </div>
                      <span className="font-mono text-[0.65rem] text-muted-foreground">
                        {index}
                        {isLeft ? ' L' : ''}
                        {isRight && !isLeft ? ' R' : ''}
                        {isLeft && isRight ? '/R' : ''}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div
          className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
          aria-label="Query order"
        >
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Queries · original vs sorted
          </p>
          {queries.length === 0 ? (
            <p className="mt-2 text-body-sm text-muted-foreground">
              No queries yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {queries.map((query) => {
                const sortedPosition = sortedOrder.indexOf(query.originalIndex)
                const answered =
                  answers[query.originalIndex] !== undefined &&
                  answers[query.originalIndex] !== null
                const isCurrent =
                  queryOriginalIndex === query.originalIndex &&
                  phase !== 'complete' &&
                  phase !== 'sort-queries' &&
                  phase !== 'initialize'

                return (
                  <li
                    key={`query-${query.originalIndex}`}
                    className={cn(
                      'rounded-lg border px-3 py-2 font-mono text-xs sm:text-sm',
                      'transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none',
                      queryTone({
                        isCurrent,
                        answered: Boolean(answered),
                        inSortedFocus: sortedPosition === 0 && !answered,
                      }),
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        #{query.originalIndex} [{query.left}, {query.right}]
                        <span className="text-muted-foreground">
                          {' '}
                          · block {Math.floor(query.left / Math.max(1, blockSize))}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        {sortedPosition >= 0
                          ? `sort #${sortedPosition}`
                          : 'unsorted'}
                        {answered
                          ? ` · ans ${answers[query.originalIndex]}`
                          : ''}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div
          className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
          aria-label="Maintained Mo state"
        >
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Maintained state
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-body-sm">
            <div>
              <dt className="text-muted-foreground">Phase</dt>
              <dd className="font-mono">{phase ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Statistic</dt>
              <dd className="font-mono">{statistic}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Interval</dt>
              <dd className="font-mono">
                {hasInterval ? `[${currentL}, ${currentR}]` : 'empty'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Target query</dt>
              <dd className="font-mono">
                {queryLeft !== null && queryRight !== null
                  ? `[${queryLeft}, ${queryRight}]`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Distinct</dt>
              <dd className="font-mono">{distinctCount}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Sum</dt>
              <dd className="font-mono">{rangeSum}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Answer</dt>
              <dd className="font-mono">{answer ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Movements</dt>
              <dd className="font-mono">{movementCount}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Last change</dt>
              <dd className="font-mono">
                {changedIndex !== null
                  ? `${added ? 'add' : 'remove'} index ${changedIndex} (value ${changedValue})`
                  : '—'}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Frequencies</dt>
              <dd className="font-mono">
                {snapshot.frequencies.length === 0
                  ? '∅'
                  : snapshot.frequencies
                      .map((entry) => `${entry.value}→${entry.count}`)
                      .join(', ')}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Results (original order)</dt>
              <dd className="font-mono">
                [
                {answers
                  .map((value) => (value === null ? '?' : String(value)))
                  .join(', ')}
                ]
              </dd>
            </div>
          </dl>
          {compareSummary ? (
            <p className="mt-3 text-body-sm text-muted-foreground">
              {compareSummary}
            </p>
          ) : null}
          {message ? (
            <p className="mt-2 text-body-sm text-foreground/90">{message}</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
