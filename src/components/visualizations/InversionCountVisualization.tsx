import { useMemo, useState } from 'react'
import {
  compareInversionCounts,
  countInversionsByApproach,
  formatInversionSummary,
  INVERSION_COUNT_ARRAY_PRESETS,
  INVERSION_COUNT_DEFAULT,
  type InversionCountApproach,
} from '../../algorithms/data-structures/inversionCount'
import { buildInversionCountSteps } from '../../algorithms/data-structures/inversionCountSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { InversionCountPanels } from './InversionCountPanels'

const APPROACHES: {
  id: InversionCountApproach
  label: string
  hint: string
}[] = [
  {
    id: 'brute-force',
    label: 'Brute Force',
    hint: 'O(n²) nested pairs',
  },
  {
    id: 'merge-sort',
    label: 'Merge Sort',
    hint: 'O(n log n) during merge',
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
 * Interactive Counting Inversions playground with three approaches.
 */
export function InversionCountVisualization() {
  const [approach, setApproach] =
    useState<InversionCountApproach>('merge-sort')
  const [arrayInput, setArrayInput] = useState(
    INVERSION_COUNT_DEFAULT.join(', '),
  )

  const values = parseNumberList(arrayInput)
  const arrayError =
    values === null
      ? 'Use comma- or space-separated finite numbers.'
      : null

  const steps = useMemo(() => {
    if (values === null) {
      return []
    }
    return buildInversionCountSteps({ approach, values })
  }, [approach, values])

  const comparison = useMemo(() => {
    if (values === null) {
      return null
    }
    return compareInversionCounts(values)
  }, [values])

  const activeCount =
    values === null ? null : countInversionsByApproach(values, approach)

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        An inversion is a pair (i, j) with i &lt; j and arr[i] &gt; arr[j]. Equals
        are not inversions. Lesson example [2, 4, 1, 3, 5] has three: (2,1),
        (4,1), (4,3).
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
            placeholder="2, 4, 1, 3, 5"
            spellCheck={false}
          />
        </label>
        {arrayError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {arrayError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {INVERSION_COUNT_ARRAY_PRESETS.map((preset) => (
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
            onClick={() => setArrayInput(INVERSION_COUNT_DEFAULT.join(', '))}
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
              {activeCount === null
                ? '—'
                : formatInversionSummary(values ?? [], activeCount)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2 sm:col-span-2">
            <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
              Compare all approaches
            </p>
            <p className="mt-0.5 font-mono text-sm text-foreground" aria-live="polite">
              {comparison === null
                ? 'Enter a valid array'
                : `brute ${comparison.bruteForce} · merge ${comparison.mergeSort} · fenwick ${comparison.fenwick}${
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

      {values === null ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the input array to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`inversion-count-${approach}-${arrayInput}`}
          title="Counting Inversions in action"
          category="Algorithms"
          array={values}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <InversionCountPanels step={step} />}
        />
      )}
    </div>
  )
}
