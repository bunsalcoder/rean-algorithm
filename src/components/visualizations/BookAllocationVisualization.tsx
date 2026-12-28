import { useMemo, useState } from 'react'
import {
  BOOK_ALLOCATION_DEFAULT_PAGES,
  BOOK_ALLOCATION_DEFAULT_STUDENTS,
  BOOK_ALLOCATION_PRESETS,
  tryAllocateBooks,
  tryInspectGreedyAllocation,
} from '../../algorithms/searching/bookAllocation'
import {
  buildBookAllocationSteps,
  buildFeasibilityExplorerSteps,
  runFeasibilityExplorer,
} from '../../algorithms/searching/bookAllocationSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { BookAllocationPanels } from './BookAllocationPanels'

const MAX_VISUAL_LENGTH = 12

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

function parseInteger(raw: string): number | null {
  const value = Number(raw.trim())
  return Number.isInteger(value) ? value : null
}

const inputClassName = cn(
  'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
  'text-foreground shadow-sm transition-theme',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
)

/**
 * Interactive Book Allocation playground and greedy feasibility explorer.
 */
export function BookAllocationVisualization() {
  const [pagesInput, setPagesInput] = useState(
    BOOK_ALLOCATION_DEFAULT_PAGES.join(', '),
  )
  const [studentsInput, setStudentsInput] = useState(
    String(BOOK_ALLOCATION_DEFAULT_STUDENTS),
  )
  const [runId, setRunId] = useState(0)

  const [explorerLimitInput, setExplorerLimitInput] = useState('113')
  const [explorerIndex, setExplorerIndex] = useState(0)

  const pages = parseIntegerList(pagesInput)
  const students = parseInteger(studentsInput)

  const inputError = (() => {
    if (pages === null) {
      return 'Use comma- or space-separated integers for the page counts.'
    }
    if (students === null) {
      return 'Student count must be an integer.'
    }
    if (pages.length > MAX_VISUAL_LENGTH) {
      return `Use at most ${MAX_VISUAL_LENGTH} books so playback stays readable.`
    }
    const result = tryAllocateBooks(pages, students)
    return result.ok ? null : result.error
  })()

  const canRun = inputError === null

  const steps = useMemo(() => {
    if (!canRun || !pages || students === null) {
      return []
    }
    return buildBookAllocationSteps({ pages, students })
  }, [canRun, pages, students])

  const resultLabel = (() => {
    if (!canRun || !pages || students === null) {
      return 'Fix the inputs to run the search.'
    }
    const result = tryAllocateBooks(pages, students)
    return result.ok
      ? `Minimum maximum pages = ${result.result}`
      : result.error
  })()

  function resetPlayground() {
    setPagesInput(BOOK_ALLOCATION_DEFAULT_PAGES.join(', '))
    setStudentsInput(String(BOOK_ALLOCATION_DEFAULT_STUDENTS))
    setExplorerLimitInput('113')
    setExplorerIndex(0)
    setRunId((current) => current + 1)
  }

  const explorerLimit = parseInteger(explorerLimitInput)
  const explorerError = (() => {
    if (!canRun || !pages || students === null) {
      return inputError
    }
    if (explorerLimit === null) {
      return 'Candidate page limit must be an integer.'
    }
    const result = tryInspectGreedyAllocation(pages, students, explorerLimit)
    return result.ok ? null : result.error
  })()

  const explorer = useMemo(() => {
    if (explorerError || !pages || students === null || explorerLimit === null) {
      return null
    }
    return runFeasibilityExplorer(pages, students, explorerLimit)
  }, [explorerError, pages, students, explorerLimit])

  const explorerSteps = useMemo(() => {
    if (explorerError || !pages || students === null || explorerLimit === null) {
      return []
    }
    return buildFeasibilityExplorerSteps(pages, students, explorerLimit)
  }, [explorerError, pages, students, explorerLimit])

  const explorerStep =
    explorerSteps[Math.min(explorerIndex, Math.max(explorerSteps.length - 1, 0))]

  return (
    <div className="space-y-6">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        Allocate books in original order so the busiest student has as few
        pages as possible. Lesson example: pages{' '}
        <span className="font-mono">[12, 34, 67, 90]</span> with{' '}
        <span className="font-mono">k = 2</span> →{' '}
        <span className="font-mono">113</span>.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Custom input
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Page counts
            </span>
            <input
              type="text"
              value={pagesInput}
              onChange={(event) => setPagesInput(event.target.value)}
              className={inputClassName}
              placeholder="12, 34, 67, 90"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Students
            </span>
            <input
              type="text"
              value={studentsInput}
              onChange={(event) => setStudentsInput(event.target.value)}
              className={inputClassName}
              spellCheck={false}
            />
          </label>
        </div>

        {inputError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {inputError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {BOOK_ALLOCATION_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setPagesInput(preset.pages.join(', '))
                setStudentsInput(String(preset.students))
                setExplorerIndex(0)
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

        <p
          className="mt-3 font-mono text-sm text-foreground"
          aria-live="polite"
        >
          {resultLabel}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Play, Pause, Previous, Next, Reset, and speed controls are in the
          visualizer below. Steps come from the actual search, not a separately
          written script.
        </p>
      </div>

      {!canRun ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-6 text-body-sm text-rose-700 dark:text-rose-300">
          Fix the inputs to run the visualization.
        </div>
      ) : (
        <AlgorithmVisualizer
          key={`books-${pagesInput}-${studentsInput}-${runId}`}
          title="Book allocation in action"
          category="Searching"
          array={steps[0]?.array ? [...steps[0].array] : [1]}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <BookAllocationPanels step={step} />}
        />
      )}

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Feasibility explorer
        </p>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Choose a candidate maximum page limit and run the greedy check on the
          current books. The table shows that feasibility stays false until it
          switches to true, then remains true.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_auto] sm:items-end">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Candidate limit
            </span>
            <input
              type="text"
              value={explorerLimitInput}
              onChange={(event) => {
                setExplorerLimitInput(event.target.value)
                setExplorerIndex(0)
              }}
              className={inputClassName}
              spellCheck={false}
            />
          </label>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setExplorerIndex(0)}
          >
            Restart check
          </Button>
        </div>
        {explorerError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {explorerError}
          </p>
        ) : null}
        {explorer ? (
          <div className="mt-3 space-y-3">
            <p
              className={cn(
                'rounded-lg px-3 py-2 text-body-sm',
                explorer.allocation.feasible
                  ? 'border border-primary/40 bg-primary/10 text-foreground'
                  : 'border border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100',
              )}
              role="note"
            >
              Needs {explorer.allocation.studentsRequired}{' '}
              {explorer.allocation.studentsRequired === 1
                ? 'student'
                : 'students'}
              {' · '}
              totals{' '}
              <span className="font-mono">
                [
                {explorer.allocation.groups
                  .map((group) => group.total)
                  .join(', ')}
                ]
              </span>
              {' · '}
              {explorer.allocation.feasible ? 'feasible' : 'infeasible'}
              {explorer.allocation.groupTriggerPages !== null
                ? ` · new group starts at ${explorer.allocation.groupTriggerPages} pages`
                : ''}
            </p>
            <BookAllocationPanels step={explorerStep} />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setExplorerIndex((current) => Math.max(0, current - 1))
                }
                disabled={explorerIndex <= 0}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setExplorerIndex((current) =>
                    Math.min(explorerSteps.length - 1, current + 1),
                  )
                }
                disabled={explorerIndex >= explorerSteps.length - 1}
              >
                Next
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setExplorerIndex(0)}
              >
                Reset
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Step {explorerSteps.length === 0 ? 0 : explorerIndex + 1} of{' '}
              {explorerSteps.length}
            </p>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm">
                <caption className="mb-2 text-left text-xs text-muted-foreground">
                  Monotonic feasibility for the current books and student count
                </caption>
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="px-2 py-1 font-medium">Limit</th>
                    <th className="px-2 py-1 font-medium">Students</th>
                    <th className="px-2 py-1 font-medium">Feasible</th>
                    <th className="px-2 py-1 font-medium">Totals</th>
                  </tr>
                </thead>
                <tbody>
                  {explorer.table.map((sample) => (
                    <tr
                      key={sample.maxPages}
                      className={cn(
                        'border-b border-border/70',
                        sample.maxPages === explorerLimit
                          ? 'bg-primary/10'
                          : undefined,
                      )}
                    >
                      <td className="px-2 py-1 font-mono">{sample.maxPages}</td>
                      <td className="px-2 py-1 font-mono">
                        {sample.studentsRequired}
                      </td>
                      <td className="px-2 py-1 font-mono">
                        {sample.feasible ? 'true' : 'false'}
                      </td>
                      <td className="px-2 py-1 font-mono">
                        [{sample.groupTotals.join(', ')}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              Pattern:{' '}
              <span className="font-mono">
                {explorer.table
                  .map((sample) => (sample.feasible ? 'true' : 'false'))
                  .join(' ')}
              </span>
              . Once a page limit becomes feasible, every larger limit remains
              feasible.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
