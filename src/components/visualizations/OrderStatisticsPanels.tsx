import type { OrderApproach, OrderKind } from '../../algorithms/sorting/orderStatistics'
import {
  parseNumberList,
  type OrderStatisticsPhase,
} from '../../algorithms/sorting/orderStatisticsSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type OrderStatisticsPanelsProps = {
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

function readApproach(
  meta: VisualizationStep['meta'],
): OrderApproach | null {
  const value = meta?.approach
  if (
    value === 'sorting' ||
    value === 'quickselect' ||
    value === 'heap-extract' ||
    value === 'heap-bounded' ||
    value === 'frequency'
  ) {
    return value
  }
  return null
}

function readKind(meta: VisualizationStep['meta']): OrderKind | null {
  const value = meta?.kind
  return value === 'smallest' || value === 'largest' ? value : null
}

function readPhase(
  meta: VisualizationStep['meta'],
): OrderStatisticsPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as OrderStatisticsPhase) : null
}

type FrequencyEntry = { value: number; count: number }

function parseFrequencies(raw: string | null): FrequencyEntry[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter((entry): entry is FrequencyEntry => {
      if (typeof entry !== 'object' || entry === null) {
        return false
      }
      const record = entry as { value?: unknown; count?: unknown }
      return typeof record.value === 'number' && typeof record.count === 'number'
    })
  } catch {
    return []
  }
}

function cellTone(options: {
  active: boolean
  compared: boolean
  found: boolean
  left: boolean
  right: boolean
  eliminated: boolean
}): string {
  if (options.found) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (options.active || options.compared) {
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-1 ring-amber-500/25 dark:border-amber-400/60 dark:bg-amber-400/15'
  }
  if (options.left) {
    return 'border-sky-500/50 bg-sky-500/10 text-foreground dark:border-sky-400/50 dark:bg-sky-400/10'
  }
  if (options.right) {
    return 'border-violet-500/50 bg-violet-500/10 text-foreground dark:border-violet-400/50 dark:bg-violet-400/10'
  }
  if (options.eliminated) {
    return 'border-border/60 bg-muted/40 text-muted-foreground opacity-60'
  }
  return 'border-border bg-surface text-foreground'
}

function ValueRow({
  label,
  values,
  step,
  emptyLabel,
}: {
  label: string
  values: readonly number[]
  step: VisualizationStep | undefined
  emptyLabel: string
}) {
  const compared = new Set(step?.compared ?? [])
  const found = new Set(step?.found ?? [])
  const left = new Set(step?.left ?? [])
  const right = new Set(step?.right ?? [])
  const eliminated = new Set(step?.eliminated ?? [])
  const active = new Set([
    ...(step?.active ?? []),
    ...(step?.candidate ?? []),
    ...(step?.swapped ?? []),
  ])

  return (
    <div
      className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
      aria-label={label}
    >
      <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
        {label}
      </p>
      {values.length === 0 ? (
        <p className="mt-2 text-body-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <div className="mt-3 overflow-x-auto pb-1">
          <div className="flex w-max gap-1.5 sm:gap-2">
            {values.map((value, index) => (
              <div
                key={`${label}-${index}`}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={cn(
                    'flex min-h-12 min-w-12 flex-col items-center justify-center rounded-lg border px-1.5 font-mono text-sm',
                    'transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out',
                    'motion-reduce:transition-none motion-reduce:transform-none',
                    cellTone({
                      active: active.has(index),
                      compared: compared.has(index),
                      found: found.has(index),
                      left: left.has(index),
                      right: right.has(index),
                      eliminated: eliminated.has(index),
                    }),
                  )}
                >
                  {value}
                </div>
                <span className="font-mono text-[0.65rem] text-muted-foreground">
                  {index}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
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

export function OrderStatisticsPanels({
  step,
  className,
}: OrderStatisticsPanelsProps) {
  const approach = readApproach(step?.meta)
  const kind = readKind(step?.meta)
  const phase = readPhase(step?.meta)
  const original = parseNumberList(readString(step?.meta, 'original'))
  const working = parseNumberList(readString(step?.meta, 'working'))
  const heap = parseNumberList(readString(step?.meta, 'heap'))
  const extracted = parseNumberList(readString(step?.meta, 'extracted'))
  const frequencies = parseFrequencies(readString(step?.meta, 'frequencies'))
  const k = readNumber(step?.meta, 'k')
  const target = readNumber(step?.meta, 'targetIndex')
  const answer = readNumber(step?.meta, 'answer')
  const searchLow = readNumber(step?.meta, 'searchLow')
  const searchHigh = readNumber(step?.meta, 'searchHigh')
  const pivotIndex = readNumber(step?.meta, 'pivotIndex')
  const rank = readString(step?.meta, 'rankLabel')
  const heapKind = readString(step?.meta, 'heapKind')
  const displayArray = step?.array ?? working

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Rank" value={rank ?? '—'} />
        <Stat
          label="Target index"
          value={target === null ? '—' : String(target)}
        />
        <Stat
          label="Search region"
          value={
            searchLow === null || searchHigh === null
              ? '—'
              : `[${searchLow}..${searchHigh}]`
          }
        />
        <Stat
          label="Answer"
          value={answer === null ? '—' : String(answer)}
        />
      </div>

      <ValueRow
        label="Original input"
        values={original}
        step={undefined}
        emptyLabel="No input values."
      />

      <ValueRow
        label={
          approach === 'quickselect'
            ? 'Working array (partition in place on a copy)'
            : 'Current working values'
        }
        values={displayArray}
        step={step}
        emptyLabel="No working values yet."
      />

      {approach === 'quickselect' ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat
            label="Pivot index"
            value={pivotIndex === null ? '—' : String(pivotIndex)}
          />
          <Stat label="k" value={k === null ? '—' : String(k)} />
          <Stat
            label="Kind"
            value={kind === null ? '—' : `kth ${kind}`}
          />
        </div>
      ) : null}

      {approach === 'heap-extract' || approach === 'heap-bounded' ? (
        <div className="space-y-3">
          <ValueRow
            label={heapKind ? `${heapKind}-heap` : 'Heap'}
            values={heap}
            step={undefined}
            emptyLabel="Heap is empty."
          />
          {approach === 'heap-extract' ? (
            <ValueRow
              label="Extracted values"
              values={extracted}
              step={undefined}
              emptyLabel="No extractions yet."
            />
          ) : null}
        </div>
      ) : null}

      {approach === 'frequency' ? (
        <div
          className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
          aria-label="Frequencies"
        >
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Frequencies
          </p>
          {frequencies.length === 0 ? (
            <p className="mt-2 text-body-sm text-muted-foreground">
              Counts appear as values are scanned.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto pb-1">
              <div className="flex w-max gap-1.5 sm:gap-2">
                {frequencies.map((entry) => (
                  <div
                    key={`freq-${entry.value}`}
                    className="flex min-w-14 flex-col items-center rounded-lg border border-border bg-surface px-2 py-2"
                  >
                    <span className="font-mono text-sm text-foreground">
                      {entry.value}
                    </span>
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      ×{entry.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {phase ? (
        <p className="text-xs text-muted-foreground">
          Phase: <span className="font-mono text-foreground">{phase}</span>
          {kind ? ` · selecting kth ${kind}` : ''}
        </p>
      ) : null}
    </div>
  )
}
