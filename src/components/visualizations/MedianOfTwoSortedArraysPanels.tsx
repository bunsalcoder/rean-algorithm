import {
  formatBoundary,
  formatMedian,
  type MedianApproach,
} from '../../algorithms/searching/medianOfTwoSortedArrays'
import {
  parseNumberList,
  type MedianPhase,
} from '../../algorithms/searching/medianOfTwoSortedArraysSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type MedianOfTwoSortedArraysPanelsProps = {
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
  return typeof value === 'number' ? value : null
}

function readBoolean(
  meta: VisualizationStep['meta'],
  key: string,
): boolean | null {
  const value = meta?.[key]
  return typeof value === 'boolean' ? value : null
}

function readApproach(
  meta: VisualizationStep['meta'],
): MedianApproach | null {
  const value = meta?.approach
  if (value === 'brute-force' || value === 'merge' || value === 'binary-search') {
    return value
  }
  return null
}

function readPhase(meta: VisualizationStep['meta']): MedianPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as MedianPhase) : null
}

function cellTone(options: {
  left: boolean
  right: boolean
  found: boolean
  active: boolean
}): string {
  if (options.found) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (options.active) {
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-1 ring-amber-500/25 dark:border-amber-400/60 dark:bg-amber-400/15'
  }
  if (options.left) {
    return 'border-sky-500/50 bg-sky-500/10 text-foreground dark:border-sky-400/50 dark:bg-sky-400/10'
  }
  if (options.right) {
    return 'border-violet-500/50 bg-violet-500/10 text-foreground dark:border-violet-400/50 dark:bg-violet-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

function ArrayPartitionRow({
  label,
  values,
  cut,
  valid,
  leftLabel,
  rightLabel,
  emptyLabel,
}: {
  label: string
  values: readonly number[]
  cut: number | null
  valid: boolean
  leftLabel: string
  rightLabel: string
  emptyLabel: string
}) {
  return (
    <div
      className={cn(
        'rounded-xl border p-3 sm:p-4',
        valid
          ? 'border-primary/50 bg-primary/5'
          : 'border-border bg-muted/40 dark:bg-muted/20',
      )}
      aria-label={label}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          {label}
        </p>
        {cut !== null ? (
          <p className="font-mono text-xs text-muted-foreground">
            cut = {cut}
          </p>
        ) : null}
      </div>
      {values.length === 0 ? (
        <p className="mt-2 text-body-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <div className="mt-3 overflow-x-auto pb-1">
          <div className="flex w-max items-end gap-1.5 sm:gap-2">
            {values.map((value, index) => {
              const onLeft = cut !== null && index < cut
              const onRight = cut !== null && index >= cut
              return (
                <div
                  key={`${label}-${index}`}
                  className="flex flex-col items-center gap-1"
                >
                  {cut === index ? (
                    <span className="text-[0.6rem] font-medium uppercase tracking-wide text-primary">
                      cut
                    </span>
                  ) : (
                    <span className="h-3" />
                  )}
                  <div
                    className={cn(
                      'flex min-h-12 min-w-12 flex-col items-center justify-center rounded-lg border px-1.5 font-mono text-sm',
                      'transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out',
                      'motion-reduce:transition-none motion-reduce:transform-none',
                      cellTone({
                        left: onLeft,
                        right: onRight,
                        found: valid && (onLeft || onRight),
                        active: cut === index || cut === index + 1,
                      }),
                    )}
                  >
                    <span>{value}</span>
                    <span className="text-[0.6rem] text-muted-foreground">
                      {index}
                    </span>
                  </div>
                </div>
              )
            })}
            {cut === values.length ? (
              <div className="flex h-12 items-center px-1 text-xs font-medium uppercase tracking-wide text-primary">
                cut
              </div>
            ) : null}
          </div>
        </div>
      )}
      <p className="mt-3 font-mono text-xs text-muted-foreground">
        {leftLabel} · {rightLabel}
      </p>
    </div>
  )
}

function Stat({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-sm text-foreground">{value}</p>
    </div>
  )
}

export function MedianOfTwoSortedArraysPanels({
  step,
  className,
}: MedianOfTwoSortedArraysPanelsProps) {
  const meta = step?.meta
  const a = parseNumberList(readString(meta, 'arrayA'))
  const b = parseNumberList(readString(meta, 'arrayB'))
  const approach = readApproach(meta)
  const phase = readPhase(meta)
  const i = readNumber(meta, 'i')
  const j = readNumber(meta, 'j')
  const half = readNumber(meta, 'half')
  const total = readNumber(meta, 'total')
  const lo = readNumber(meta, 'lo')
  const hi = readNumber(meta, 'hi')
  const cut = readNumber(meta, 'cut')
  const leftA = readNumber(meta, 'leftA')
  const rightA = readNumber(meta, 'rightA')
  const leftB = readNumber(meta, 'leftB')
  const rightB = readNumber(meta, 'rightB')
  const valid = readBoolean(meta, 'valid') === true
  const median = readNumber(meta, 'median')
  const operations = readNumber(meta, 'operations')
  const comparisons = readNumber(meta, 'comparisons')
  const merged = parseNumberList(readString(meta, 'merged'))
  const combined = parseNumberList(readString(meta, 'combined'))
  const pointerA = readNumber(meta, 'pointerA')
  const pointerB = readNumber(meta, 'pointerB')
  const searchA = readBoolean(meta, 'searchA')

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-3 lg:grid-cols-2">
        <ArrayPartitionRow
          label="Array A"
          values={a}
          cut={approach === 'binary-search' ? i : pointerA}
          valid={valid && approach === 'binary-search'}
          leftLabel={
            leftA === null ? 'leftA: —' : `leftA = ${formatBoundary(leftA)}`
          }
          rightLabel={
            rightA === null ? 'rightA: —' : `rightA = ${formatBoundary(rightA)}`
          }
          emptyLabel="Array A is empty. Boundary values use ±∞."
        />
        <ArrayPartitionRow
          label="Array B"
          values={b}
          cut={approach === 'binary-search' ? j : pointerB}
          valid={valid && approach === 'binary-search'}
          leftLabel={
            leftB === null ? 'leftB: —' : `leftB = ${formatBoundary(leftB)}`
          }
          rightLabel={
            rightB === null ? 'rightB: —' : `rightB = ${formatBoundary(rightB)}`
          }
          emptyLabel="Array B is empty. Boundary values use ±∞."
        />
      </div>

      {approach === 'binary-search' ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Partition explanation
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="i" value={i === null ? '—' : String(i)} />
            <Stat label="j" value={j === null ? '—' : String(j)} />
            <Stat
              label="Left partition size"
              value={half === null ? '—' : String(half)}
            />
            <Stat
              label="Total combined size"
              value={total === null ? '—' : String(total)}
            />
            <Stat
              label="leftA"
              value={leftA === null ? '—' : formatBoundary(leftA)}
            />
            <Stat
              label="rightA"
              value={rightA === null ? '—' : formatBoundary(rightA)}
            />
            <Stat
              label="leftB"
              value={leftB === null ? '—' : formatBoundary(leftB)}
            />
            <Stat
              label="rightB"
              value={rightB === null ? '—' : formatBoundary(rightB)}
            />
          </div>
          <p
            className={cn(
              'mt-3 rounded-lg px-3 py-2 text-body-sm',
              valid
                ? 'border border-primary/40 bg-primary/10 text-foreground'
                : 'border border-border bg-surface text-muted-foreground',
            )}
            aria-live="polite"
          >
            {valid
              ? 'Valid partition: leftA ≤ rightB and leftB ≤ rightA.'
              : phase === 'initialize'
                ? 'Choose a cut, then check the four boundary values.'
                : 'Current partition is not valid yet.'}
            {searchA === false
              ? ' Binary search is running on the smaller array B.'
              : searchA === true
                ? ' Binary search is running on the smaller array A.'
                : ''}
          </p>
        </div>
      ) : null}

      {approach === 'binary-search' ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Binary-search process
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <Stat
              label="Search interval"
              value={
                lo === null || hi === null ? '—' : `[${lo}..${hi}]`
              }
            />
            <Stat
              label="Midpoint"
              value={
                cut !== null
                  ? String(cut)
                  : lo === null || hi === null
                    ? '—'
                    : String(lo + Math.floor((hi - lo) / 2))
              }
            />
            <Stat
              label="Partition checks"
              value={operations === null ? '—' : String(operations)}
            />
          </div>
          {step?.explanation ? (
            <p className="mt-3 text-body-sm text-foreground">{step.explanation}</p>
          ) : null}
        </div>
      ) : null}

      {approach === 'merge' ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Merge progress
          </p>
          <p className="mt-2 font-mono text-sm text-foreground">
            {merged.length === 0 ? 'No values taken yet.' : `[${merged.join(', ')}]`}
          </p>
          <p className="mt-2 text-body-sm text-muted-foreground">
            Pointers i = {pointerA ?? 0}, j = {pointerB ?? 0}
            {comparisons !== null ? ` · comparisons = ${comparisons}` : ''}
          </p>
        </div>
      ) : null}

      {approach === 'brute-force' && combined.length > 0 ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Combined array
          </p>
          <p className="mt-2 font-mono text-sm text-foreground">
            [{combined.join(', ')}]
          </p>
        </div>
      ) : null}

      {median !== null ? (
        <p
          className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-sm text-foreground"
          aria-live="polite"
        >
          Median = {formatMedian(median)}
        </p>
      ) : null}
    </div>
  )
}
