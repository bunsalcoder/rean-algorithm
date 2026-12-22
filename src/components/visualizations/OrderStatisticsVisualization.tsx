import { useMemo, useState } from 'react'
import {
  compareOrderApproaches,
  ORDER_STATISTICS_ARRAY_PRESETS,
  ORDER_STATISTICS_DEFAULT,
  ORDER_STATISTICS_DEFAULT_K,
  trySelectByApproach,
  type OrderApproach,
  type OrderKind,
} from '../../algorithms/sorting/orderStatistics'
import { buildOrderStatisticsSteps } from '../../algorithms/sorting/orderStatisticsSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { OrderStatisticsPanels } from './OrderStatisticsPanels'

const MAX_VISUAL_LENGTH = 8

const APPROACHES: {
  id: OrderApproach
  label: string
  hint: string
}[] = [
  { id: 'sorting', label: 'Sorting', hint: 'O(n log n)' },
  { id: 'quickselect', label: 'Quickselect', hint: 'O(n) average' },
  { id: 'heap-extract', label: 'Full Heap', hint: 'O(n + k log n)' },
  { id: 'heap-bounded', label: 'Bounded Heap', hint: 'O(n log k)' },
  { id: 'frequency', label: 'Frequency', hint: 'O(n + u log u)' },
]

function parseIntegerList(raw: string): number[] | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return []
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean)
  const values: number[] = []
  for (const part of parts) {
    const value = Number(part)
    if (!Number.isInteger(value)) {
      return null
    }
    values.push(value)
  }
  return values
}

function parseK(raw: string): number | null {
  if (raw.trim() === '') {
    return null
  }
  const value = Number(raw)
  return Number.isInteger(value) ? value : null
}

/**
 * Interactive Order Statistics playground with five selection approaches.
 */
export function OrderStatisticsVisualization() {
  const [approach, setApproach] = useState<OrderApproach>('quickselect')
  const [kind, setKind] = useState<OrderKind>('smallest')
  const [arrayInput, setArrayInput] = useState(
    ORDER_STATISTICS_DEFAULT.join(', '),
  )
  const [kInput, setKInput] = useState(String(ORDER_STATISTICS_DEFAULT_K))
  const [runId, setRunId] = useState(0)

  const values = parseIntegerList(arrayInput)
  const k = parseK(kInput)
  const tooLong = values !== null && values.length > MAX_VISUAL_LENGTH
  const arrayError =
    values === null
      ? 'Use comma- or space-separated integers.'
      : tooLong
        ? `Use at most ${MAX_VISUAL_LENGTH} values so the step-by-step playback stays readable.`
        : values.length === 0
          ? 'Enter at least one integer.'
          : null
  const kError =
    k === null
      ? 'k must be an integer rank starting at 1.'
      : values !== null && (k < 1 || k > values.length)
        ? `k must be between 1 and ${values.length}.`
        : null

  const canRun = values !== null && !tooLong && k !== null && !arrayError && !kError

  const steps = useMemo(() => {
    if (!canRun || values === null || k === null) {
      return []
    }
    return buildOrderStatisticsSteps({
      approach,
      values,
      k,
      kind,
    })
  }, [approach, canRun, k, kind, values])

  const comparison = useMemo(() => {
    if (!canRun || values === null || k === null) {
      return null
    }
    try {
      return compareOrderApproaches(values, k, kind)
    } catch {
      return null
    }
  }, [canRun, k, kind, values])

  const activeResult =
    !canRun || values === null || k === null
      ? null
      : trySelectByApproach(values, k, kind, approach)

  function resetPlayground() {
    setApproach('quickselect')
    setKind('smallest')
    setArrayInput(ORDER_STATISTICS_DEFAULT.join(', '))
    setKInput(String(ORDER_STATISTICS_DEFAULT_K))
    setRunId((current) => current + 1)
  }

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        Select by sorted position, including duplicates. Lesson example:{' '}
        <span className="font-mono">[7, 10, 4, 3, 20, 15]</span>, k = 3 → 3rd
        smallest = 7, 3rd largest = 10.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">Approach</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {APPROACHES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={approach === item.id ? 'primary' : 'secondary'}
              onClick={() => setApproach(item.id)}
            >
              <span className="flex flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:gap-2">
                <span>{item.label}</span>
                <span className="text-[0.65rem] font-normal opacity-80">
                  {item.hint}
                </span>
              </span>
            </Button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={kind === 'smallest' ? 'primary' : 'secondary'}
            onClick={() => setKind('smallest')}
          >
            Kth smallest
          </Button>
          <Button
            type="button"
            size="sm"
            variant={kind === 'largest' ? 'primary' : 'secondary'}
            onClick={() => setKind('largest')}
          >
            Kth largest
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Custom integer array
            </span>
            <input
              type="text"
              value={arrayInput}
              onChange={(event) => setArrayInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              placeholder="7, 10, 4, 3, 20, 15"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              K
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={kInput}
              onChange={(event) => setKInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              placeholder="3"
            />
          </label>
        </div>
        {arrayError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {arrayError}
          </p>
        ) : null}
        {kError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {kError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {ORDER_STATISTICS_ARRAY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setArrayInput(preset.values.join(', '))
                setKInput(
                  String(Math.min(ORDER_STATISTICS_DEFAULT_K, preset.values.length)),
                )
              }}
            >
              {preset.label}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => setRunId((current) => current + 1)}
            disabled={!canRun}
          >
            Run
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={resetPlayground}
          >
            Reset
          </Button>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Active approach
            </p>
            <p
              className="mt-0.5 font-mono text-sm text-foreground"
              aria-live="polite"
            >
              {activeResult === null
                ? 'Fix the inputs to compute an answer'
                : activeResult.ok
                  ? `${kind === 'smallest' ? 'Kth smallest' : 'Kth largest'} = ${activeResult.value}`
                  : activeResult.error}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Compare all approaches
            </p>
            <p
              className="mt-0.5 font-mono text-sm text-foreground"
              aria-live="polite"
            >
              {comparison === null
                ? 'Enter a valid array and k'
                : `sort ${comparison.sorting} · qs ${comparison.quickselect} · heap ${comparison.heapExtract} · bound ${comparison.heapBounded} · freq ${comparison.frequency}${
                    comparison.agree ? ' · agree ✓' : ' · mismatch'
                  }`}
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Play, Pause, Previous, Next, Reset, and speed controls are in the
          visualizer below. Quickselect uses the last-element pivot so each
          partition step is reproducible.
        </p>
      </div>

      {!canRun ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the array and k values to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`order-${approach}-${kind}-${arrayInput}-${kInput}-${runId}`}
          title="Order statistics in action"
          category="Algorithms"
          array={values ?? []}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <OrderStatisticsPanels step={step} />}
        />
      )}
    </div>
  )
}
