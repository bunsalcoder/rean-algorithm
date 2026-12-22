import type {
  OrderKind,
  PartitionScheme,
  PivotStrategy,
} from '../../algorithms/sorting/quickselectDeepDive'
import { parseNumberList } from '../../algorithms/sorting/quickselectDeepDiveSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type QuickselectDeepDivePanelsProps = {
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

function readScheme(meta: VisualizationStep['meta']): PartitionScheme | null {
  const value = meta?.scheme
  if (value === 'lomuto' || value === 'hoare' || value === 'three-way') {
    return value
  }
  return null
}

function readKind(meta: VisualizationStep['meta']): OrderKind | null {
  const value = meta?.kind
  return value === 'smallest' || value === 'largest' ? value : null
}

function readStrategy(
  meta: VisualizationStep['meta'],
): PivotStrategy | null {
  const value = meta?.pivotStrategy
  if (value === 'last' || value === 'first' || value === 'random') {
    return value
  }
  return null
}

function cellTone(options: {
  active: boolean
  compared: boolean
  found: boolean
  left: boolean
  right: boolean
  equal: boolean
  eliminated: boolean
}): string {
  if (options.found || options.equal) {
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
  equalRegion,
}: {
  label: string
  values: readonly number[]
  step: VisualizationStep | undefined
  emptyLabel: string
  equalRegion: boolean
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
                      found: !equalRegion && found.has(index),
                      left: left.has(index),
                      right: right.has(index),
                      equal: equalRegion && found.has(index),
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

function formatOptional(value: number | null): string {
  return value === null ? '—' : String(value)
}

export function QuickselectDeepDivePanels({
  step,
  className,
}: QuickselectDeepDivePanelsProps) {
  const scheme = readScheme(step?.meta)
  const kind = readKind(step?.meta)
  const strategy = readStrategy(step?.meta)
  const original = parseNumberList(readString(step?.meta, 'original'))
  const working = parseNumberList(readString(step?.meta, 'working'))
  const k = readNumber(step?.meta, 'k')
  const target = readNumber(step?.meta, 'targetIndex')
  const answer = readNumber(step?.meta, 'answer')
  const searchLow = readNumber(step?.meta, 'searchLow')
  const searchHigh = readNumber(step?.meta, 'searchHigh')
  const pivotIndex = readNumber(step?.meta, 'pivotIndex')
  const pivotValue = readNumber(step?.meta, 'pivotValue')
  const boundary = readNumber(step?.meta, 'boundary')
  const lt = readNumber(step?.meta, 'lt')
  const gt = readNumber(step?.meta, 'gt')
  const i = readNumber(step?.meta, 'i')
  const j = readNumber(step?.meta, 'j')
  const partitions = readNumber(step?.meta, 'partitions')
  const comparisons = readNumber(step?.meta, 'comparisons')
  const swaps = readNumber(step?.meta, 'swaps')
  const rank = readString(step?.meta, 'rankLabel')
  const phase = readString(step?.meta, 'phase')
  const displayArray = step?.array ?? working

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Rank" value={rank ?? '—'} />
        <Stat label="Target index" value={formatOptional(target)} />
        <Stat
          label="Search region"
          value={
            searchLow === null || searchHigh === null
              ? '—'
              : `[${searchLow}..${searchHigh}]`
          }
        />
        <Stat label="Answer" value={formatOptional(answer)} />
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Pivot"
          value={
            pivotValue === null
              ? '—'
              : `${pivotValue}${pivotIndex === null ? '' : ` @ ${pivotIndex}`}`
          }
        />
        <Stat label="Partitions" value={formatOptional(partitions)} />
        <Stat label="Comparisons" value={formatOptional(comparisons)} />
        <Stat label="Swaps" value={formatOptional(swaps)} />
      </div>

      <ValueRow
        label="Original input"
        values={original}
        step={undefined}
        emptyLabel="No input values."
        equalRegion={false}
      />

      <ValueRow
        label="Working array (partition in place on a copy)"
        values={displayArray}
        step={step}
        emptyLabel="No working values yet."
        equalRegion={scheme === 'three-way'}
      />

      {scheme === 'lomuto' ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="i (left boundary)" value={formatOptional(i)} />
          <Stat label="j (scan)" value={formatOptional(j)} />
          <Stat label="k" value={formatOptional(k)} />
        </div>
      ) : null}

      {scheme === 'hoare' ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="Left pointer i" value={formatOptional(i)} />
          <Stat label="Right pointer j" value={formatOptional(j)} />
          <Stat
            label="Hoare boundary"
            value={
              boundary === null
                ? '—'
                : `${boundary} (not necessarily the pivot index)`
            }
          />
        </div>
      ) : null}

      {scheme === 'three-way' ? (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-3">
            <Stat label="lt (equal start)" value={formatOptional(lt)} />
            <Stat label="i (scan)" value={formatOptional(i)} />
            <Stat label="gt (equal end)" value={formatOptional(gt)} />
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-1">
              Less than pivot
            </span>
            <span className="rounded-md border border-primary/40 bg-primary/10 px-2 py-1">
              Equal to pivot
            </span>
            <span className="rounded-md border border-violet-500/40 bg-violet-500/10 px-2 py-1">
              Greater than pivot
            </span>
          </div>
        </div>
      ) : null}

      {phase ? (
        <p className="text-xs text-muted-foreground">
          Phase: <span className="font-mono text-foreground">{phase}</span>
          {scheme ? ` · ${scheme}` : ''}
          {strategy ? ` · pivot ${strategy}` : ''}
          {kind ? ` · selecting kth ${kind}` : ''}
        </p>
      ) : null}
    </div>
  )
}
