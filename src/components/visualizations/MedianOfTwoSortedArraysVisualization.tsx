import { useMemo, useState } from 'react'
import {
  compareMedianApproaches,
  formatMedian,
  MEDIAN_ARRAY_PRESETS,
  MEDIAN_DEFAULT_A,
  MEDIAN_DEFAULT_B,
  tryMedianByApproach,
  type MedianApproach,
} from '../../algorithms/searching/medianOfTwoSortedArrays'
import { buildMedianOfTwoSortedArraysSteps } from '../../algorithms/searching/medianOfTwoSortedArraysSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { MedianOfTwoSortedArraysPanels } from './MedianOfTwoSortedArraysPanels'

const MAX_VISUAL_LENGTH = 8

const APPROACHES: {
  id: MedianApproach
  label: string
  hint: string
}[] = [
  { id: 'brute-force', label: 'Brute Force', hint: 'O((m+n) log(m+n))' },
  { id: 'merge', label: 'Merge-Based', hint: 'O(m+n) partial merge' },
  {
    id: 'binary-search',
    label: 'Binary Search Partition',
    hint: 'O(log(min(m,n)))',
  },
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

function isSorted(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! < values[i - 1]!) {
      return false
    }
  }
  return true
}

/**
 * Interactive Median of Two Sorted Arrays playground.
 */
export function MedianOfTwoSortedArraysVisualization() {
  const [approach, setApproach] = useState<MedianApproach>('binary-search')
  const [arrayAInput, setArrayAInput] = useState(MEDIAN_DEFAULT_A.join(', '))
  const [arrayBInput, setArrayBInput] = useState(MEDIAN_DEFAULT_B.join(', '))
  const [runId, setRunId] = useState(0)

  const arrayA = parseIntegerList(arrayAInput)
  const arrayB = parseIntegerList(arrayBInput)
  const tooLong =
    (arrayA !== null && arrayA.length > MAX_VISUAL_LENGTH) ||
    (arrayB !== null && arrayB.length > MAX_VISUAL_LENGTH)

  const arrayError =
    arrayA === null || arrayB === null
      ? 'Use comma- or space-separated integers for both arrays.'
      : tooLong
        ? `Use at most ${MAX_VISUAL_LENGTH} values in each array so playback stays readable.`
        : arrayA.length === 0 && arrayB.length === 0
          ? 'Both arrays cannot be empty.'
          : !isSorted(arrayA)
            ? 'Array A must already be sorted in non-decreasing order.'
            : !isSorted(arrayB)
              ? 'Array B must already be sorted in non-decreasing order.'
              : null

  const canRun = arrayA !== null && arrayB !== null && !arrayError

  const steps = useMemo(() => {
    if (!canRun || arrayA === null || arrayB === null) {
      return []
    }
    return buildMedianOfTwoSortedArraysSteps({
      approach,
      a: arrayA,
      b: arrayB,
    })
  }, [approach, arrayA, arrayB, canRun])

  const comparison = useMemo(() => {
    if (!canRun || arrayA === null || arrayB === null) {
      return null
    }
    try {
      return compareMedianApproaches(arrayA, arrayB)
    } catch {
      return null
    }
  }, [arrayA, arrayB, canRun])

  const activeResult =
    !canRun || arrayA === null || arrayB === null
      ? null
      : tryMedianByApproach(arrayA, arrayB, approach)

  function resetPlayground() {
    setApproach('binary-search')
    setArrayAInput(MEDIAN_DEFAULT_A.join(', '))
    setArrayBInput(MEDIAN_DEFAULT_B.join(', '))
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
        Both arrays must already be sorted. Lesson example:{' '}
        <span className="font-mono">A = [1, 3]</span>,{' '}
        <span className="font-mono">B = [2]</span> → median = 2.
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Array A
            </span>
            <input
              type="text"
              value={arrayAInput}
              onChange={(event) => setArrayAInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              placeholder="1, 3"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Array B
            </span>
            <input
              type="text"
              value={arrayBInput}
              onChange={(event) => setArrayBInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              placeholder="2"
              spellCheck={false}
            />
          </label>
        </div>
        {arrayError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {arrayError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {MEDIAN_ARRAY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setArrayAInput(preset.a.join(', '))
                setArrayBInput(preset.b.join(', '))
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
                ? 'Fix the inputs to compute a median'
                : activeResult.ok
                  ? `Median = ${formatMedian(activeResult.result.median)} · ${activeResult.result.operations} operations`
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
                ? 'Enter two valid sorted arrays'
                : `brute ${formatMedian(comparison.bruteForce.median)} · merge ${formatMedian(comparison.merge.median)} · binary ${formatMedian(comparison.binarySearch.median)}${
                    comparison.agree ? ' · agree ✓' : ' · mismatch'
                  }`}
            </p>
          </div>
        </div>

        {comparison ? (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">
                Comparison of median approaches using actual operation counts
              </caption>
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Approach</th>
                  <th className="py-2 pr-3 font-medium">Median</th>
                  <th className="py-2 pr-3 font-medium">Operations</th>
                  <th className="py-2 pr-3 font-medium">Comparisons</th>
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 font-medium">Space</th>
                </tr>
              </thead>
              <tbody>
                {[
                  comparison.bruteForce,
                  comparison.merge,
                  comparison.binarySearch,
                ].map((row) => (
                  <tr key={row.approach} className="border-b border-border/70">
                    <td className="py-2 pr-3 text-foreground">
                      {row.approach === 'brute-force'
                        ? 'Brute Force'
                        : row.approach === 'merge'
                          ? 'Merge-Based'
                          : 'Binary Search Partition'}
                    </td>
                    <td className="py-2 pr-3 font-mono">
                      {formatMedian(row.median)}
                    </td>
                    <td className="py-2 pr-3 font-mono">{row.operations}</td>
                    <td className="py-2 pr-3 font-mono">{row.comparisons}</td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {row.timeComplexity}
                    </td>
                    <td className="py-2 font-mono text-xs">
                      {row.spaceComplexity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">
              Operation counts come from the current inputs. They are not
              estimated performance statistics.
            </p>
          </div>
        ) : null}

        <p className="mt-3 text-xs text-muted-foreground">
          Play, Pause, Previous, Next, Reset, and speed controls are in the
          visualizer below.
        </p>
      </div>

      {!canRun ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the two sorted arrays to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`median-${approach}-${arrayAInput}-${arrayBInput}-${runId}`}
          title="Median of two sorted arrays in action"
          category="Searching"
          array={[...(arrayA ?? []), ...(arrayB ?? [])]}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => (
            <MedianOfTwoSortedArraysPanels step={step} />
          )}
        />
      )}
    </div>
  )
}
