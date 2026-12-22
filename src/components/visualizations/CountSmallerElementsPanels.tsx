import { parseFenwickSnapshot } from '../../algorithms/data-structures/fenwickTreeSteps'
import type { CountSmallerApproach } from '../../algorithms/data-structures/countSmallerElements'
import {
  parseIndexedValues,
  parseNullableNumberList,
  parseNumberList,
  type CountSmallerPhase,
} from '../../algorithms/data-structures/countSmallerElementsSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type CountSmallerElementsPanelsProps = {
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
): CountSmallerApproach | null {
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
): CountSmallerPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as CountSmallerPhase) : null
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
  captions,
}: {
  label: string
  values: readonly (number | string)[]
  activeIndex: number | null
  compared?: ReadonlySet<number>
  found?: ReadonlySet<number>
  left?: ReadonlySet<number>
  right?: ReadonlySet<number>
  emptyLabel: string
  captions?: readonly string[]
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
                  {captions?.[index] ?? index}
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
 * Synchronized panels for Counting Smaller Elements playback.
 */
export function CountSmallerElementsPanels({
  step,
  className,
}: CountSmallerElementsPanelsProps) {
  const meta = step?.meta
  const approach = readApproach(meta)
  const phase = readPhase(meta)
  const message = readString(meta, 'message')
  const original = parseNumberList(readString(meta, 'originalJson'))
  const result = parseNullableNumberList(readString(meta, 'resultJson'))
  const rightSide = parseNumberList(readString(meta, 'rightSideJson'))
  const compressed = parseNumberList(readString(meta, 'compressedJson'))
  const sortedUnique = parseNumberList(readString(meta, 'sortedUniqueJson'))
  const indexed = parseIndexedValues(readString(meta, 'indexedJson'))
  const leftHalf = parseIndexedValues(readString(meta, 'leftHalfJson'))
  const rightHalf = parseIndexedValues(readString(meta, 'rightHalfJson'))
  const currentCount = readNumber(meta, 'currentCount')
  const contribution = readNumber(meta, 'contribution')
  const rightMoved = readNumber(meta, 'rightMoved')
  const comparison = readString(meta, 'comparison')
  const mergeRange = readString(meta, 'mergeRange')
  const currentIndex = readNumber(meta, 'currentIndex')
  const currentRank = readNumber(meta, 'currentRank')
  const queryPrefixIndex = readNumber(meta, 'queryPrefixIndex')
  const queryResult = readNumber(meta, 'queryResult')
  const bruteForce = parseNumberList(readString(meta, 'bruteForceJson'))
  const mergeSort = parseNumberList(readString(meta, 'mergeSortJson'))
  const fenwick = parseNumberList(readString(meta, 'fenwickJson'))

  const snapshot = parseFenwickSnapshot(readString(meta, 'treeSnapshot') ?? '')
  const compared = new Set(step?.compared ?? [])
  const found = new Set(step?.found ?? [])
  const left = new Set(step?.left ?? [])
  const right = new Set(step?.right ?? [])
  const comparedOriginal = new Set<number>()
  if (approach === 'brute-force' && currentIndex !== null) {
    for (const index of compared) {
      comparedOriginal.add(index)
    }
  } else if (approach !== 'merge-sort') {
    for (const index of compared) {
      comparedOriginal.add(index)
    }
  }

  const rightSideValues =
    rightSide.length > 0
      ? rightSide
      : currentIndex !== null
        ? original.slice(currentIndex + 1)
        : []
  const rightSideCaptions =
    currentIndex !== null
      ? original.slice(currentIndex + 1).map((_, offset) => String(currentIndex + 1 + offset))
      : rightSideValues.map((_, index) => String(index))

  const smallerRight = new Set<number>()
  if (approach === 'brute-force' && currentIndex !== null) {
    const currentValue = original[currentIndex]
    if (currentValue !== undefined) {
      original.forEach((value, index) => {
        if (index > currentIndex && value < currentValue && found.has(index)) {
          smallerRight.add(index - currentIndex - 1)
        }
      })
    }
  }

  const resultDisplay = result.map((value) => (value === null ? '—' : value))
  const resultFound = new Set<number>()
  result.forEach((value, index) => {
    if (value !== null) {
      resultFound.add(index)
    }
  })

  const approachesAgree =
    bruteForce.length > 0 &&
    bruteForce.length === mergeSort.length &&
    mergeSort.length === fenwick.length &&
    bruteForce.every((value, index) => value === mergeSort[index] && value === fenwick[index])

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip label="Approach" value={approach ?? '—'} />
        <StatChip label="Phase" value={phase ?? '—'} />
        <StatChip
          label="Current count"
          value={currentCount === null ? '—' : String(currentCount)}
        />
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
        label="Original array"
        values={original}
        activeIndex={currentIndex}
        compared={comparedOriginal}
        found={approach === 'brute-force' ? found : undefined}
        emptyLabel="Empty array"
        captions={original.map((_, index) => `i=${index}`)}
      />

      <ValueRow
        label="Elements to the right"
        values={rightSideValues}
        activeIndex={null}
        found={smallerRight}
        right={new Set(rightSideValues.map((_, index) => index))}
        emptyLabel={
          currentIndex === null
            ? 'Select a current element to inspect values to its right.'
            : 'No elements to the right.'
        }
        captions={rightSideCaptions}
      />

      <ValueRow
        label="Result array"
        values={resultDisplay}
        activeIndex={currentIndex}
        found={resultFound}
        emptyLabel="Empty result"
        captions={resultDisplay.map((_, index) => `i=${index}`)}
      />

      {approach === 'merge-sort' ? (
        <>
          {indexed.length > 0 ? (
            <ValueRow
              label="Indexed elements (value@originalIndex)"
              values={indexed.map((item) => `${item.value}@${item.index}`)}
              activeIndex={step?.active?.[0] ?? null}
              compared={compared}
              left={left}
              right={right}
              emptyLabel="—"
              captions={indexed.map((item) => `orig ${item.index}`)}
            />
          ) : null}
          {(leftHalf.length > 0 || rightHalf.length > 0) ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <ValueRow
                label="Left half (sorted, indexed)"
                values={leftHalf.map((item) => `${item.value}@${item.index}`)}
                activeIndex={null}
                emptyLabel="—"
                captions={leftHalf.map((item) => `orig ${item.index}`)}
              />
              <ValueRow
                label="Right half (sorted, indexed)"
                values={rightHalf.map((item) => `${item.value}@${item.index}`)}
                activeIndex={null}
                emptyLabel="—"
                captions={rightHalf.map((item) => `orig ${item.index}`)}
              />
            </div>
          ) : null}
          {rightMoved !== null ? (
            <StatChip
              label="Right-half elements already moved"
              value={String(rightMoved)}
            />
          ) : null}
        </>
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
              captions={sortedUnique.map((_, index) => `r${index}`)}
            />
          ) : null}
          {currentRank !== null ? (
            <StatChip label="Current compressed index" value={String(currentRank)} />
          ) : null}
          {snapshot.values.length > 0 ? (
            <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
              <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
                Fenwick frequency (0-based ranks / 1-based BIT)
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
              {snapshot.tree.length > 1 ? (
                <div className="mt-3 overflow-x-auto pb-1">
                  <p className="text-xs text-muted-foreground">BIT tree[1..n]</p>
                  <div className="mt-2 flex w-max gap-1.5 sm:gap-2">
                    {snapshot.tree.slice(1).map((value, offset) => (
                      <div
                        key={`bit-${offset}`}
                        className="flex flex-col items-center gap-1"
                      >
                        <div className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-surface px-1.5 font-mono text-sm">
                          {value}
                        </div>
                        <span className="font-mono text-[0.65rem] text-muted-foreground">
                          {offset + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              <p className="mt-2 text-xs text-muted-foreground">
                {queryPrefixIndex !== null
                  ? `Prefix query 0…${queryPrefixIndex} → ${queryResult ?? 0}`
                  : queryResult !== null
                    ? `Prefix query → ${queryResult}`
                    : 'No prefix query this step'}
                {currentRank !== null ? ` · current rank ${currentRank}` : ''}
              </p>
            </div>
          ) : null}
        </>
      ) : null}

      {bruteForce.length > 0 ||
      mergeSort.length > 0 ||
      fenwick.length > 0 ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Approach comparison
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <StatChip
              label="Brute force"
              value={bruteForce.length ? `[${bruteForce.join(', ')}]` : '—'}
            />
            <StatChip
              label="Merge Sort"
              value={mergeSort.length ? `[${mergeSort.join(', ')}]` : '—'}
            />
            <StatChip
              label="Fenwick"
              value={fenwick.length ? `[${fenwick.join(', ')}]` : '—'}
            />
          </div>
          <p className="mt-2 text-body-sm text-muted-foreground">
            {approachesAgree
              ? 'All three approaches agree.'
              : 'Final comparison appears when playback completes.'}
          </p>
        </div>
      ) : null}
    </div>
  )
}
