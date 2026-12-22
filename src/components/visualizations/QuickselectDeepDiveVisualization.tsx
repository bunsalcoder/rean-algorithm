import { useMemo, useState } from 'react'
import {
  DEFAULT_RANDOM_SEED,
  QUICKSELECT_ARRAY_PRESETS,
  QUICKSELECT_DEFAULT,
  QUICKSELECT_DEFAULT_K,
  comparePartitionSchemes,
  createSeededRng,
  defaultPivotStrategy,
  kthBySchemeWithStats,
  type OrderKind,
  type PartitionScheme,
  type PivotStrategy,
} from '../../algorithms/sorting/quickselectDeepDive'
import { buildQuickselectDeepDiveSteps } from '../../algorithms/sorting/quickselectDeepDiveSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { QuickselectDeepDivePanels } from './QuickselectDeepDivePanels'

const MAX_VISUAL_LENGTH = 8

const SCHEMES: { id: PartitionScheme; label: string; hint: string }[] = [
  { id: 'lomuto', label: 'Lomuto', hint: 'pivot final index' },
  { id: 'hoare', label: 'Hoare', hint: 'boundary, not pivot' },
  { id: 'three-way', label: 'Three-Way', hint: 'handles duplicates' },
]

const STRATEGIES: { id: PivotStrategy; label: string }[] = [
  { id: 'last', label: 'Last pivot' },
  { id: 'first', label: 'First pivot' },
  { id: 'random', label: 'Randomized' },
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
 * Interactive Quickselect partition-strategy playground.
 */
export function QuickselectDeepDiveVisualization() {
  const [scheme, setScheme] = useState<PartitionScheme>('lomuto')
  const [pivotStrategy, setPivotStrategy] = useState<PivotStrategy>('last')
  const [kind, setKind] = useState<OrderKind>('smallest')
  const [arrayInput, setArrayInput] = useState(QUICKSELECT_DEFAULT.join(', '))
  const [kInput, setKInput] = useState(String(QUICKSELECT_DEFAULT_K))
  const [seed, setSeed] = useState(DEFAULT_RANDOM_SEED)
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

  const canRun =
    values !== null && !tooLong && k !== null && !arrayError && !kError

  const steps = useMemo(() => {
    if (!canRun || values === null || k === null) {
      return []
    }
    return buildQuickselectDeepDiveSteps({
      values,
      k,
      kind,
      scheme,
      pivotStrategy,
      seed,
    })
  }, [canRun, k, kind, pivotStrategy, scheme, seed, values])

  const activeStats = useMemo(() => {
    if (!canRun || values === null || k === null) {
      return null
    }
    try {
      return kthBySchemeWithStats(values, k, kind, {
        scheme,
        pivotStrategy,
        rng: createSeededRng(seed),
      })
    } catch {
      return null
    }
  }, [canRun, k, kind, pivotStrategy, scheme, seed, values])

  const comparison = useMemo(() => {
    if (!canRun || values === null || k === null) {
      return null
    }
    try {
      return comparePartitionSchemes(values, k, kind, pivotStrategy, seed)
    } catch {
      return null
    }
  }, [canRun, k, kind, pivotStrategy, seed, values])

  function resetPlayground() {
    setScheme('lomuto')
    setPivotStrategy('last')
    setKind('smallest')
    setArrayInput(QUICKSELECT_DEFAULT.join(', '))
    setKInput(String(QUICKSELECT_DEFAULT_K))
    setSeed(DEFAULT_RANDOM_SEED)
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
        Compare partition contracts on the same rank question. Lesson example:{' '}
        <span className="font-mono">[7, 10, 4, 3, 20, 15]</span>, k = 3 → 3rd
        smallest = 7 at target index 2. Hoare’s returned boundary is not the
        pivot’s final index.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Partition scheme
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SCHEMES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={scheme === item.id ? 'primary' : 'secondary'}
              onClick={() => {
                setScheme(item.id)
                setPivotStrategy(defaultPivotStrategy(item.id))
              }}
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

        <p className="mt-4 text-label text-[0.65rem] tracking-[0.08em]">
          Pivot strategy
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {STRATEGIES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={pivotStrategy === item.id ? 'primary' : 'secondary'}
              onClick={() => setPivotStrategy(item.id)}
            >
              {item.label}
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
          {QUICKSELECT_ARRAY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setArrayInput(preset.values.join(', '))
                setKInput(
                  String(
                    Math.min(QUICKSELECT_DEFAULT_K, preset.values.length),
                  ),
                )
              }}
            >
              {preset.label}
            </Button>
          ))}
          {pivotStrategy === 'random' ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setSeed((current) => current + 1)}
            >
              Next seed ({seed})
            </Button>
          ) : null}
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
              Active strategy
            </p>
            <p
              className="mt-0.5 font-mono text-sm text-foreground"
              aria-live="polite"
            >
              {activeStats === null
                ? 'Fix the inputs to compute an answer'
                : `${kind === 'smallest' ? 'Kth smallest' : 'Kth largest'} = ${activeStats.value} · partitions ${activeStats.partitions} · comparisons ${activeStats.comparisons} · swaps ${activeStats.swaps}`}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Compare schemes on this input
            </p>
            <p
              className="mt-0.5 font-mono text-sm text-foreground"
              aria-live="polite"
            >
              {comparison === null
                ? 'Enter a valid array and k'
                : `Lomuto ${comparison.lomuto.value} (${comparison.lomuto.partitions}p/${comparison.lomuto.comparisons}c) · Hoare ${comparison.hoare.value} (${comparison.hoare.partitions}p/${comparison.hoare.comparisons}c) · 3-way ${comparison.threeWay.value} (${comparison.threeWay.partitions}p/${comparison.threeWay.comparisons}c)${
                    comparison.agree ? ' · agree ✓' : ' · mismatch'
                  }`}
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Play, Pause, Previous, Next, Reset, and speed controls are in the
          visualizer below. Randomized pivots use a seeded generator so replay
          stays deterministic. Counters come from the executed partitions, not
          from estimated costs.
        </p>
      </div>

      {!canRun ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the array and k values to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`qsdd-${scheme}-${pivotStrategy}-${kind}-${arrayInput}-${kInput}-${seed}-${runId}`}
          title="Quickselect partition strategies"
          category="Algorithms"
          array={values ?? []}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <QuickselectDeepDivePanels step={step} />}
        />
      )}
    </div>
  )
}
