import { parseNumberList } from '../../algorithms/searching/binarySearchOnAnswerSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type BinarySearchOnAnswerPanelsProps = {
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

function cellTone(options: {
  value: number
  low: number | null
  high: number | null
  mid: number | null
  answer: number | null
  eliminatedFrom: number | null
  eliminatedTo: number | null
  feasible: boolean | null
}): string {
  const {
    value,
    low,
    high,
    mid,
    answer,
    eliminatedFrom,
    eliminatedTo,
    feasible,
  } = options

  if (answer !== null && value === answer) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (
    eliminatedFrom !== null &&
    eliminatedTo !== null &&
    value >= eliminatedFrom &&
    value <= eliminatedTo
  ) {
    return 'border-border bg-muted/50 text-muted-foreground opacity-60'
  }
  if (mid !== null && value === mid) {
    if (feasible === true) {
      return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-1 ring-emerald-500/25'
    }
    if (feasible === false) {
      return 'border-rose-500/60 bg-rose-500/15 text-foreground ring-1 ring-rose-500/25'
    }
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-1 ring-amber-500/25'
  }
  if (low !== null && high !== null && value >= low && value <= high) {
    return 'border-violet-500/50 bg-violet-500/10 text-foreground dark:border-violet-400/50 dark:bg-violet-400/10'
  }
  return 'border-border bg-muted/40 text-muted-foreground'
}

function candidateCells(
  step: VisualizationStep | undefined,
  remainingFrom: number | null,
  remainingTo: number | null,
): number[] {
  const fromStep = step?.array ? [...step.array] : []
  if (
    fromStep.length > 0 &&
    fromStep.length <= 48 &&
    remainingFrom !== null &&
    fromStep.includes(remainingFrom)
  ) {
    return fromStep
  }
  if (
    remainingFrom !== null &&
    remainingTo !== null &&
    remainingTo >= remainingFrom &&
    remainingTo - remainingFrom + 1 <= 48
  ) {
    return Array.from(
      { length: remainingTo - remainingFrom + 1 },
      (_, index) => remainingFrom + index,
    )
  }
  return fromStep.length > 0 && fromStep.length <= 48 ? fromStep : []
}

/**
 * Search-space, feasibility, and answer panels for Binary Search on Answer.
 */
export function BinarySearchOnAnswerPanels({
  step,
  className,
}: BinarySearchOnAnswerPanelsProps) {
  const meta = step?.meta
  const demo = readString(meta, 'demo')
  const phase = readString(meta, 'phase')
  const low = readNumber(meta, 'low')
  const high = readNumber(meta, 'high')
  const mid = readNumber(meta, 'mid')
  const candidate = readNumber(meta, 'candidate')
  const feasible = readBoolean(meta, 'feasible')
  const bestCandidate = readNumber(meta, 'bestCandidate')
  const answer = readNumber(meta, 'answer')
  const calculation = readString(meta, 'calculation')
  const reason = readString(meta, 'reason')
  const remainingFrom = readNumber(meta, 'remainingFrom')
  const remainingTo = readNumber(meta, 'remainingTo')
  const eliminatedFrom = readNumber(meta, 'eliminatedFrom')
  const eliminatedTo = readNumber(meta, 'eliminatedTo')
  const required = readNumber(meta, 'required')
  const allowed = readNumber(meta, 'allowed')
  const validSearch = readBoolean(meta, 'validSearch')
  const error = readString(meta, 'error')
  const values = candidateCells(step, remainingFrom, remainingTo)

  const problemValues =
    demo === 'min-eating-speed'
      ? parseNumberList(readString(meta, 'piles'))
      : demo === 'shipping-capacity'
        ? parseNumberList(readString(meta, 'weights'))
        : demo === 'split-array'
          ? parseNumberList(readString(meta, 'values'))
          : []

  return (
    <div className={cn('space-y-4', className)}>
      {error ? (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-body-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      {validSearch === false ? (
        <p
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-body-sm text-amber-900 dark:text-amber-100"
          role="note"
        >
          This feasibility function is not monotonic. Binary search is shown
          only to demonstrate why a discarded half may still contain the answer.
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Search space
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Low" value={low === null ? '—' : String(low)} />
          <Stat label="High" value={high === null ? '—' : String(high)} />
          <Stat label="Midpoint" value={mid === null ? '—' : String(mid)} />
          <Stat
            label="Remaining"
            value={
              remainingFrom === null || remainingTo === null
                ? '—'
                : `[${remainingFrom}..${remainingTo}]`
            }
          />
        </div>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Eliminated range:{' '}
          <span className="font-mono text-foreground">
            {eliminatedFrom === null || eliminatedTo === null
              ? 'none yet'
              : `[${eliminatedFrom}..${eliminatedTo}]`}
          </span>
        </p>

        {values.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {values.map((value) => (
              <span
                key={value}
                className={cn(
                  'inline-flex min-w-9 items-center justify-center rounded-md border px-1.5 py-1 font-mono text-xs transition-theme',
                  cellTone({
                    value,
                    low,
                    high,
                    mid,
                    answer,
                    eliminatedFrom,
                    eliminatedTo,
                    feasible,
                  }),
                )}
              >
                {value}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-body-sm text-muted-foreground">
            The answer range is large, so the panel tracks low, high, and the
            remaining interval instead of drawing every candidate.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Feasibility
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat
              label="Candidate"
              value={candidate === null ? '—' : String(candidate)}
            />
            <Stat
              label="can(mid)"
              value={feasible === null ? '—' : feasible ? 'true' : 'false'}
            />
          </div>
          {required !== null && allowed !== null ? (
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              required {required} · allowed {allowed}
            </p>
          ) : null}
          <p className="mt-3 text-body-sm text-foreground" aria-live="polite">
            {reason ??
              'Run a feasibility check to see why a candidate succeeds or fails.'}
          </p>
          {calculation ? (
            <p className="mt-2 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-foreground">
              {calculation}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Answer
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat
              label="Current best"
              value={bestCandidate === null ? '—' : String(bestCandidate)}
            />
            <Stat
              label="Final result"
              value={answer === null ? 'searching…' : String(answer)}
            />
          </div>
          {problemValues.length > 0 ? (
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              Input [{problemValues.join(', ')}]
            </p>
          ) : null}
          {phase === 'complete' && answer !== null ? (
            <p className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-sm text-foreground">
              Search converged on {answer}.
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
