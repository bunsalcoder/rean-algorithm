import { parseNumberList } from '../../algorithms/searching/aggressiveCowsSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type AggressiveCowsPanelsProps = {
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

function parseIndexList(raw: string | null): number[] {
  if (!raw) {
    return []
  }
  return raw
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((value) => Number.isInteger(value))
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-sm text-foreground">{value}</p>
    </div>
  )
}

function stallTone(options: {
  index: number
  currentIndex: number | null
  placed: ReadonlySet<number>
  accepted: boolean | null
}): string {
  const { index, currentIndex, placed, accepted } = options
  if (currentIndex === index) {
    if (accepted === true) {
      return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-2 ring-emerald-500/30 scale-105 motion-reduce:scale-100'
    }
    if (accepted === false) {
      return 'border-rose-500/60 bg-rose-500/15 text-foreground ring-2 ring-rose-500/30 scale-105 motion-reduce:scale-100'
    }
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (placed.has(index)) {
    return 'border-violet-500/60 bg-violet-500/15 text-foreground dark:border-violet-400/60 dark:bg-violet-400/15'
  }
  return 'border-border bg-surface text-foreground'
}

/**
 * Stall, greedy-placement, and binary-search panels for Aggressive Cows.
 */
export function AggressiveCowsPanels({
  step,
  className,
}: AggressiveCowsPanelsProps) {
  const meta = step?.meta
  const phase = readString(meta, 'phase')
  const error = readString(meta, 'error')
  const original = parseNumberList(readString(meta, 'original'))
  const sorted = parseNumberList(readString(meta, 'sorted'))
  const stalls = sorted.length > 0 ? sorted : step?.array ? [...step.array] : []
  const k = readNumber(meta, 'k')
  const candidate = readNumber(meta, 'candidate')
  const previousPosition = readNumber(meta, 'previousPosition')
  const currentPosition = readNumber(meta, 'currentPosition')
  const gap = readNumber(meta, 'gap')
  const accepted = readBoolean(meta, 'accepted')
  const placedCount = readNumber(meta, 'placedCount')
  const placedPositions = parseNumberList(readString(meta, 'placedPositions'))
  const placedIndices = new Set(parseIndexList(readString(meta, 'placedIndices')))
  if (placedIndices.size === 0 && step?.found) {
    for (const index of step.found) {
      placedIndices.add(index)
    }
  }
  const currentIndex =
    readNumber(meta, 'currentIndex') ?? step?.active?.[0] ?? null
  const feasible = readBoolean(meta, 'feasible')
  const reason = readString(meta, 'reason')
  const low = readNumber(meta, 'low')
  const high = readNumber(meta, 'high')
  const mid = readNumber(meta, 'mid')
  const bestCandidate = readNumber(meta, 'bestCandidate')
  const answer = readNumber(meta, 'answer')
  const nextLow = readNumber(meta, 'nextLow')
  const nextHigh = readNumber(meta, 'nextHigh')

  const min = stalls.length > 0 ? Math.min(...stalls) : 0
  const max = stalls.length > 0 ? Math.max(...stalls) : 0
  const span = max - min

  return (
    <div className={cn('space-y-4', className)}>
      {error ? (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-body-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Stall Positions
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Original [{original.join(', ') || '—'}]
        </p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Sorted [{stalls.join(', ') || '—'}]
          {k !== null ? ` · k = ${k}` : ''}
        </p>

        {stalls.length > 0 ? (
          <div className="relative mt-6 mb-8 h-16 px-4">
            <div className="absolute left-4 right-4 top-7 h-px bg-border" />
            {stalls.map((position, index) => {
              const left =
                span === 0 ? 50 : ((position - min) / span) * 100
              const duplicateOffset =
                stalls.slice(0, index).filter((value) => value === position)
                  .length * 10
              const order = [...placedIndices]
                .sort((a, b) => a - b)
                .indexOf(index)
              return (
                <div
                  key={`${position}-${index}`}
                  className="absolute flex -translate-x-1/2 flex-col items-center"
                  style={{
                    left: `${left}%`,
                    top: `${duplicateOffset}px`,
                  }}
                >
                  <span
                    className={cn(
                      'inline-flex min-w-8 items-center justify-center rounded-md border px-1.5 py-1 font-mono text-xs transition-theme',
                      stallTone({
                        index,
                        currentIndex,
                        placed: placedIndices,
                        accepted,
                      }),
                    )}
                  >
                    {position}
                  </span>
                  {order >= 0 ? (
                    <span className="mt-1 text-[0.65rem] text-primary">
                      #{order + 1}
                    </span>
                  ) : (
                    <span className="mt-1 text-[0.65rem] text-muted-foreground">
                      {index}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="mt-3 text-body-sm text-muted-foreground">
            Enter stall positions to draw the number line.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Purple stalls hold placed objects. The order labels show placement
          sequence. Duplicate coordinates stack on the same tick.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Greedy Placement
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat
              label="Candidate distance"
              value={candidate === null ? '—' : String(candidate)}
            />
            <Stat
              label="Objects placed"
              value={placedCount === null ? '—' : String(placedCount)}
            />
            <Stat
              label="Previous placed"
              value={previousPosition === null ? '—' : String(previousPosition)}
            />
            <Stat
              label="Current stall"
              value={currentPosition === null ? '—' : String(currentPosition)}
            />
            <Stat label="Gap" value={gap === null ? '—' : String(gap)} />
            <Stat
              label="Decision"
              value={
                accepted === null ? '—' : accepted ? 'accepted' : 'rejected'
              }
            />
          </div>
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            Selected {placedPositions.length > 0 ? `[${placedPositions.join(', ')}]` : 'none yet'}
          </p>
          <p className="mt-3 text-body-sm text-foreground" aria-live="polite">
            {reason ??
              'Run a placement step to see why a stall is accepted or rejected.'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Binary Search
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat label="Low" value={low === null ? '—' : String(low)} />
            <Stat label="High" value={high === null ? '—' : String(high)} />
            <Stat
              label="Upper midpoint"
              value={mid === null ? '—' : String(mid)}
            />
            <Stat
              label="Feasible"
              value={feasible === null ? '—' : feasible ? 'true' : 'false'}
            />
            <Stat
              label="Updated interval"
              value={
                nextLow === null || nextHigh === null
                  ? '—'
                  : `[${nextLow}..${nextHigh}]`
              }
            />
            <Stat
              label="Current best"
              value={bestCandidate === null ? '—' : String(bestCandidate)}
            />
          </div>
          {phase === 'complete' && answer !== null ? (
            <p className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-sm text-foreground">
              Maximum minimum distance = {answer}.
            </p>
          ) : null}
        </div>
      </div>

      {step?.explanation ? (
        <p className="text-body-sm text-foreground">{step.explanation}</p>
      ) : null}
    </div>
  )
}
