import {
  parseMappingPairs,
  parseNumberList,
  type CoordinateCompressionPhase,
} from '../../algorithms/data-structures/coordinateCompressionSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type CoordinateCompressionPanelsProps = {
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
): CoordinateCompressionPhase | null {
  const value = meta?.phase
  return typeof value === 'string'
    ? (value as CoordinateCompressionPhase)
    : null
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

function cellTone(options: {
  active: boolean
  highlighted: boolean
  found: boolean
  duplicate: boolean
}): string {
  if (options.active) {
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (options.found) {
    return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-1 ring-emerald-500/25 dark:border-emerald-400/60 dark:bg-emerald-400/15'
  }
  if (options.duplicate) {
    return 'border-amber-500/50 bg-amber-500/10 text-foreground dark:border-amber-400/50 dark:bg-amber-400/10'
  }
  if (options.highlighted) {
    return 'border-violet-500/45 bg-violet-500/10 text-foreground dark:border-violet-400/45 dark:bg-violet-400/10'
  }
  return 'border-border bg-surface text-foreground'
}

function ValueRow({
  label,
  values,
  activeIndex,
  highlighted,
  found,
  duplicateIndices,
  emptyLabel,
  formatValue,
}: {
  label: string
  values: readonly number[]
  activeIndex: number | null
  highlighted: ReadonlySet<number>
  found: ReadonlySet<number>
  duplicateIndices?: ReadonlySet<number>
  emptyLabel: string
  formatValue?: (value: number, index: number) => string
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
            {values.map((value, index) => {
              const isActive = activeIndex === index
              const isHighlighted = highlighted.has(index)
              const isFound = found.has(index)
              const isDuplicate = duplicateIndices?.has(index) ?? false
              return (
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
                        active: isActive,
                        highlighted: isHighlighted,
                        found: isFound,
                        duplicate: isDuplicate && !isActive,
                      }),
                    )}
                  >
                    <span>
                      {formatValue ? formatValue(value, index) : value}
                    </span>
                  </div>
                  <span className="font-mono text-[0.65rem] text-muted-foreground">
                    {index}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Four synchronized panels for Coordinate Compression playback.
 */
export function CoordinateCompressionPanels({
  step,
  className,
}: CoordinateCompressionPanelsProps) {
  const meta = step?.meta
  const phase = readPhase(meta)
  const message = readString(meta, 'message')
  const original = parseNumberList(readString(meta, 'originalJson'))
  const sortedUnique = parseNumberList(readString(meta, 'sortedUniqueJson'))
  const compressedRaw = parseNumberList(readString(meta, 'compressedJson'))
  const pairs = parseMappingPairs(readString(meta, 'mappingPairsJson'))

  const currentOriginalIndex = readNumber(meta, 'currentOriginalIndex')
  const currentUniqueIndex = readNumber(meta, 'currentUniqueIndex')
  const currentCompressedIndex = readNumber(meta, 'currentCompressedIndex')
  const currentValue = readNumber(meta, 'currentValue')
  const boundTarget = readNumber(meta, 'boundTarget')
  const boundResult = readNumber(meta, 'boundResult')
  const reverseIndex = readNumber(meta, 'reverseIndex')
  const reverseValue = readNumber(meta, 'reverseValue')

  const highlightOriginal = new Set(
    parseIndexList(readString(meta, 'highlightOriginalIndices')),
  )
  const highlightUnique = new Set(
    parseIndexList(readString(meta, 'highlightUniqueIndices')),
  )

  const duplicateIndices = new Set<number>()
  if (
    currentOriginalIndex !== null &&
    currentValue !== null &&
    original.length > 0
  ) {
    for (let i = 0; i < original.length; i += 1) {
      if (i !== currentOriginalIndex && original[i] === currentValue) {
        duplicateIndices.add(i)
      }
    }
  }

  const showCompressed =
    compressedRaw.length > 0 &&
    (phase === 'map-value' ||
      phase === 'complete' ||
      phase === 'reverse-map' ||
      phase === 'inspect' ||
      phase === 'bound-search' ||
      phase === 'invalid')

  const compressedValues = showCompressed
    ? compressedRaw.map((value) => (value < 0 ? Number.NaN : value))
    : []

  const mappingActive =
    currentUniqueIndex !== null
      ? currentUniqueIndex
      : reverseIndex !== null
        ? reverseIndex
        : null

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid gap-3 lg:grid-cols-2">
        <ValueRow
          label="A. Original values"
          values={original}
          activeIndex={currentOriginalIndex}
          highlighted={highlightOriginal}
          found={new Set()}
          duplicateIndices={duplicateIndices}
          emptyLabel="No original values yet."
        />

        <ValueRow
          label="B. Sorted unique coordinates"
          values={sortedUnique}
          activeIndex={currentUniqueIndex}
          highlighted={highlightUnique}
          found={
            boundResult !== null && boundResult < sortedUnique.length
              ? new Set([boundResult])
              : reverseIndex !== null
                ? new Set([reverseIndex])
                : new Set()
          }
          emptyLabel="Unique coordinates appear after sorting and deduplication."
        />

        <ValueRow
          label="C. Compressed indices"
          values={compressedValues}
          activeIndex={
            phase === 'map-value' ? currentOriginalIndex : currentCompressedIndex
          }
          highlighted={
            phase === 'map-value'
              ? highlightOriginal
              : currentCompressedIndex !== null
                ? new Set([currentCompressedIndex])
                : new Set()
          }
          found={new Set()}
          emptyLabel="Compressed array fills in as each original value is mapped."
          formatValue={(value) => (Number.isNaN(value) ? '·' : String(value))}
        />

        <div
          className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4"
          aria-label="Value to index mapping"
        >
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            D. Mapping (value ↔ index)
          </p>
          {pairs.length === 0 ? (
            <p className="mt-2 text-body-sm text-muted-foreground">
              Mapping pairs appear once unique coordinates receive ranks.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {pairs.map((pair) => {
                const isActive = mappingActive === pair.index
                const arrowFromOriginal =
                  currentValue === pair.value && currentOriginalIndex !== null
                return (
                  <div
                    key={`map-${pair.index}-${pair.value}`}
                    className={cn(
                      'flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 font-mono text-sm',
                      'transition-[background-color,border-color,box-shadow] duration-300 ease-out',
                      'motion-reduce:transition-none',
                      isActive
                        ? 'border-primary bg-primary/15 ring-2 ring-primary/25'
                        : 'border-border bg-surface',
                    )}
                  >
                    <span className="text-foreground">{pair.value}</span>
                    <span
                      className={cn(
                        'text-muted-foreground',
                        arrowFromOriginal && 'text-primary',
                      )}
                      aria-hidden
                    >
                      {arrowFromOriginal || reverseIndex === pair.index
                        ? '⟷'
                        : '→'}
                    </span>
                    <span className="text-foreground">{pair.index}</span>
                    {reverseIndex === pair.index && reverseValue !== null ? (
                      <span className="text-xs text-emerald-700 dark:text-emerald-300">
                        restore → {reverseValue}
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div
        className="rounded-xl border border-border bg-muted/30 px-3 py-2 dark:bg-muted/15"
        aria-live="polite"
      >
        <p className="text-body-sm text-muted-foreground">
          {phase ? (
            <>
              Phase:{' '}
              <span className="font-mono text-foreground">{phase}</span>
              {message ? (
                <>
                  {' · '}
                  <span className="font-mono text-foreground">{message}</span>
                </>
              ) : null}
              {boundTarget !== null ? (
                <>
                  {' · '}
                  target{' '}
                  <span className="font-mono text-foreground">{boundTarget}</span>
                  {boundResult !== null ? (
                    <>
                      {' → '}
                      <span className="font-mono text-foreground">
                        {boundResult}
                      </span>
                    </>
                  ) : null}
                </>
              ) : null}
              {currentOriginalIndex !== null && currentValue !== null ? (
                <>
                  {' · '}
                  original[
                  <span className="font-mono text-foreground">
                    {currentOriginalIndex}
                  </span>
                  ] ={' '}
                  <span className="font-mono text-foreground">{currentValue}</span>
                </>
              ) : null}
            </>
          ) : (
            'Play the steps to watch sorting, deduplication, ranking, and reverse mapping.'
          )}
        </p>
      </div>
    </div>
  )
}
