import {
  parseFenwickSnapshot,
} from '../../algorithms/data-structures/fenwickTreeSteps'
import {
  parseInversionPairs,
  parseNumberList,
  type InversionCountPhase,
} from '../../algorithms/data-structures/inversionCountSteps'
import type { InversionCountApproach } from '../../algorithms/data-structures/inversionCount'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type InversionCountPanelsProps = {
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
): InversionCountApproach | null {
  const value = meta?.approach
  if (
    value === 'brute-force' ||
    value === 'merge-sort' ||
    value === 'fenwick'
  ) {
    return value
  }
  return null
}

function readPhase(
  meta: VisualizationStep['meta'],
): InversionCountPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as InversionCountPhase) : null
}

function cellTone(options: {
  active: boolean
  compared: boolean
  found: boolean
  left: boolean
  right: boolean
}): string {
  if (options.active || options.found) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (options.compared) {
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

function ValueRow({
  label,
  values,
  activeIndex,
  compared,
  found,
  left,
  right,
  emptyLabel,
}: {
  label: string
  values: readonly number[]
  activeIndex: number | null
  compared?: ReadonlySet<number>
  found?: ReadonlySet<number>
  left?: ReadonlySet<number>
  right?: ReadonlySet<number>
  emptyLabel: string
}) {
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
                      active: activeIndex === index,
                      compared: compared?.has(index) ?? false,
                      found: found?.has(index) ?? false,
                      left: left?.has(index) ?? false,
                      right: right?.has(index) ?? false,
                    }),
                  )}
                >
                  <span>{value}</span>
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

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-sm text-foreground">{value}</p>
    </div>
  )
}

/**
 * Synchronized panels for Counting Inversions playback.
 */
export function InversionCountPanels({
  step,
  className,
}: InversionCountPanelsProps) {
  const meta = step?.meta
  const approach = readApproach(meta)
  const phase = readPhase(meta)
  const message = readString(meta, 'message')
  const original = parseNumberList(readString(meta, 'originalJson'))
  const arrayValues = step?.array ?? parseNumberList(readString(meta, 'arrayJson'))
  const compressed = parseNumberList(readString(meta, 'compressedJson'))
  const sortedUnique = parseNumberList(readString(meta, 'sortedUniqueJson'))
  const leftHalf = parseNumberList(readString(meta, 'leftHalfJson'))
  const rightHalf = parseNumberList(readString(meta, 'rightHalfJson'))
  const pairs = parseInversionPairs(readString(meta, 'detectedPairsJson'))
  const inversionCount = readNumber(meta, 'inversionCount') ?? 0
  const contribution = readNumber(meta, 'contribution')
  const comparison = readString(meta, 'comparison')
  const mergeRange = readString(meta, 'mergeRange')
  const currentIndex = readNumber(meta, 'currentIndex')
  const currentRank = readNumber(meta, 'currentRank')
  const queryPrefixIndex = readNumber(meta, 'queryPrefixIndex')
  const queryResult = readNumber(meta, 'queryResult')
  const bruteForce = readNumber(meta, 'bruteForce')
  const mergeSortCount = readNumber(meta, 'mergeSortCount')
  const fenwickCount = readNumber(meta, 'fenwickCount')

  const snapshot = parseFenwickSnapshot(readString(meta, 'treeSnapshot') ?? '')
  const compared = new Set(step?.compared ?? [])
  const found = new Set(step?.found ?? [])
  const left = new Set(step?.left ?? [])
  const right = new Set(step?.right ?? [])
  const activeIndex =
    step?.active?.[0] ?? currentIndex ?? step?.compared?.[0] ?? null

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip label="Approach" value={approach ?? '—'} />
        <StatChip label="Phase" value={phase ?? '—'} />
        <StatChip label="Inversions" value={String(inversionCount)} />
        <StatChip
          label="Contribution"
          value={contribution === null ? '—' : `+${contribution}`}
        />
      </div>

      {message ? (
        <p
          className={cn(
            'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
            'text-body-sm text-violet-950 dark:text-violet-100',
          )}
          role="status"
        >
          {message}
          {comparison && comparison !== '—' ? (
            <span className="mt-1 block font-mono text-xs opacity-90">
              {comparison}
              {mergeRange && mergeRange !== '—' ? ` · ${mergeRange}` : ''}
            </span>
          ) : null}
        </p>
      ) : null}

      <ValueRow
        label="Working array"
        values={arrayValues}
        activeIndex={activeIndex}
        compared={compared}
        found={found}
        left={left}
        right={right}
        emptyLabel="Empty array"
      />

      {approach === 'brute-force' && pairs.length > 0 ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Detected inversions
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {pairs.map((pair) => (
              <span
                key={`${pair.i}-${pair.j}`}
                className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 font-mono text-xs text-foreground"
              >
                ({pair.left}, {pair.right}) @ [{pair.i},{pair.j}]
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {approach === 'merge-sort' && (leftHalf.length > 0 || rightHalf.length > 0) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <ValueRow
            label="Left half (sorted)"
            values={leftHalf}
            activeIndex={null}
            emptyLabel="—"
          />
          <ValueRow
            label="Right half (sorted)"
            values={rightHalf}
            activeIndex={null}
            emptyLabel="—"
          />
        </div>
      ) : null}

      {approach === 'fenwick' ? (
        <>
          {compressed.length > 0 ? (
            <ValueRow
              label="Compressed ranks"
              values={compressed}
              activeIndex={currentIndex}
              found={found}
              emptyLabel="Not compressed yet"
            />
          ) : null}
          {sortedUnique.length > 0 ? (
            <ValueRow
              label="Sorted unique coordinates"
              values={sortedUnique}
              activeIndex={currentRank}
              emptyLabel="—"
            />
          ) : null}
          {snapshot.values.length > 0 ? (
            <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
              <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
                Fenwick frequency (0-based values / 1-based BIT)
              </p>
              <div className="mt-3 overflow-x-auto pb-1">
                <div className="flex w-max gap-1.5 sm:gap-2">
                  {snapshot.values.map((value, index) => {
                    const isQueryEnd =
                      queryPrefixIndex !== null && index === queryPrefixIndex
                    const inQuery =
                      queryPrefixIndex !== null && index <= queryPrefixIndex
                    const isUpdate =
                      currentRank !== null &&
                      phase === 'fenwick-update' &&
                      index === currentRank
                    return (
                      <div
                        key={`freq-${index}`}
                        className="flex flex-col items-center gap-1"
                      >
                        <div
                          className={cn(
                            'flex min-h-12 min-w-12 flex-col items-center justify-center rounded-lg border px-1.5 font-mono text-sm',
                            'transition-[background-color,border-color,box-shadow] duration-300 ease-out',
                            'motion-reduce:transition-none',
                            isUpdate
                              ? 'border-primary bg-primary/15 ring-2 ring-primary/30'
                              : isQueryEnd
                                ? 'border-emerald-500/60 bg-emerald-500/15'
                                : inQuery
                                  ? 'border-sky-500/45 bg-sky-500/10'
                                  : 'border-border bg-surface',
                          )}
                        >
                          {value}
                        </div>
                        <span className="font-mono text-[0.65rem] text-muted-foreground">
                          r{index}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {queryPrefixIndex !== null
                  ? `Prefix query 0…${queryPrefixIndex} → ${queryResult ?? 0}`
                  : 'No prefix query this step'}
                {currentRank !== null ? ` · current rank ${currentRank}` : ''}
              </p>
            </div>
          ) : null}
          {original.length > 0 && arrayValues !== original ? (
            <ValueRow
              label="Original input (immutable)"
              values={original}
              activeIndex={currentIndex}
              emptyLabel="—"
            />
          ) : null}
        </>
      ) : null}

      {bruteForce !== null &&
      mergeSortCount !== null &&
      fenwickCount !== null ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Approach comparison
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <StatChip label="Brute force" value={String(bruteForce)} />
            <StatChip label="Merge Sort" value={String(mergeSortCount)} />
            <StatChip label="Fenwick" value={String(fenwickCount)} />
          </div>
          <p className="mt-2 text-body-sm text-muted-foreground">
            {bruteForce === mergeSortCount && mergeSortCount === fenwickCount
              ? 'All three approaches agree.'
              : 'Mismatch detected — check input values.'}
          </p>
        </div>
      ) : null}
    </div>
  )
}
