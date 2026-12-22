import { useMemo, useState } from 'react'
import {
  compareCountSmaller,
  countSmallerByApproach,
  COUNT_SMALLER_ARRAY_PRESETS,
  COUNT_SMALLER_DEFAULT,
  formatCountSmallerSummary,
  type CountSmallerApproach,
} from '../../algorithms/data-structures/countSmallerElements'
import { buildCountSmallerSteps } from '../../algorithms/data-structures/countSmallerElementsSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { CountSmallerElementsPanels } from './CountSmallerElementsPanels'

const MAX_VISUAL_LENGTH = 8

const APPROACHES: {
  id: CountSmallerApproach
  label: string
  hint: string
}[] = [
  {
    id: 'brute-force',
    label: 'Brute Force',
    hint: 'O(n²) nested scan',
  },
  {
    id: 'merge-sort',
    label: 'Merge Sort',
    hint: 'O(n log n) indexed merge',
  },
  {
    id: 'fenwick',
    label: 'Fenwick Tree',
    hint: 'O(n log n) + compression',
  },
]

function parseNumberList(raw: string): number[] | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return []
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean)
  const values: number[] = []
  for (const part of parts) {
    const value = Number(part)
    if (!Number.isFinite(value)) {
      return null
    }
    values.push(value)
  }
  return values
}

/**
 * Interactive Counting Smaller Elements playground with three approaches.
 */
export function CountSmallerElementsVisualization() {
  const [approach, setApproach] =
    useState<CountSmallerApproach>('merge-sort')
  const [arrayInput, setArrayInput] = useState(
    COUNT_SMALLER_DEFAULT.join(', '),
  )

  const values = parseNumberList(arrayInput)
  const tooLong = values !== null && values.length > MAX_VISUAL_LENGTH
  const arrayError =
    values === null
      ? 'Use comma- or space-separated finite numbers.'
      : tooLong
        ? `Use at most ${MAX_VISUAL_LENGTH} values so the step-by-step playback stays readable.`
        : null

  const steps = useMemo(() => {
    if (values === null || tooLong) {
      return []
    }
    return buildCountSmallerSteps({ approach, values })
  }, [approach, tooLong, values])

  const comparison = useMemo(() => {
    if (values === null || tooLong) {
      return null
    }
    return compareCountSmaller(values)
  }, [tooLong, values])

  const activeResult =
    values === null || tooLong
      ? null
      : countSmallerByApproach(values, approach)

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        For each index, count strictly smaller values to the right. Equals do
        not count. Lesson example [5, 2, 6, 1] → [2, 1, 1, 0].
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

        <label className="mt-4 block">
          <span className="text-label text-[0.65rem] tracking-[0.08em]">
            Custom input array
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
            placeholder="5, 2, 6, 1"
            spellCheck={false}
          />
        </label>
        {arrayError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {arrayError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {COUNT_SMALLER_ARRAY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setArrayInput(preset.values.join(', '))}
            >
              {preset.label}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setArrayInput(COUNT_SMALLER_DEFAULT.join(', '))}
          >
            Reset input
          </Button>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Active approach
            </p>
            <p className="mt-0.5 font-mono text-sm text-foreground" aria-live="polite">
              {activeResult === null
                ? '—'
                : formatCountSmallerSummary(values ?? [], activeResult)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2 sm:col-span-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Compare all approaches
            </p>
            <p className="mt-0.5 font-mono text-sm text-foreground" aria-live="polite">
              {comparison === null
                ? 'Enter a valid array'
                : `brute [${comparison.bruteForce.join(', ')}] · merge [${comparison.mergeSort.join(', ')}] · fenwick [${comparison.fenwick.join(', ')}]${
                    comparison.agree ? ' · agree ✓' : ' · mismatch'
                  }`}
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Fenwick ranking assumes safe integers (
          <span className="font-mono">Number.isSafeInteger</span>). Play, Pause,
          Previous, Next, Reset, and speed controls are in the visualizer below.
        </p>
      </div>

      {values === null || tooLong ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the input array to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`count-smaller-${approach}-${arrayInput}`}
          title="Counting Smaller Elements in action"
          category="Algorithms"
          array={values}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <CountSmallerElementsPanels step={step} />}
        />
      )}
    </div>
  )
}
