import { useMemo, useState } from 'react'
import {
  PAINTERS_PARTITION_DEFAULT_BOARDS,
  PAINTERS_PARTITION_DEFAULT_PAINTERS,
  PAINTERS_PARTITION_PRESETS,
  tryInspectGreedyPainting,
  tryPaintersPartition,
} from '../../algorithms/searching/paintersPartition'
import {
  buildFeasibilityExplorerSteps,
  buildPaintersPartitionSteps,
  runFeasibilityExplorer,
} from '../../algorithms/searching/paintersPartitionSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { PaintersPartitionPanels } from './PaintersPartitionPanels'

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
 * Interactive Painter's Partition playground and greedy feasibility explorer.
 */
export function PaintersPartitionVisualization() {
  const [boardsInput, setBoardsInput] = useState(
    PAINTERS_PARTITION_DEFAULT_BOARDS.join(', '),
  )
  const [paintersInput, setPaintersInput] = useState(
    String(PAINTERS_PARTITION_DEFAULT_PAINTERS),
  )
  const [runId, setRunId] = useState(0)

  const [explorerLimitInput, setExplorerLimitInput] = useState('60')
  const [explorerIndex, setExplorerIndex] = useState(0)

  const boards = parseIntegerList(boardsInput)
  const painters = parseInteger(paintersInput)

  const inputError = (() => {
    if (boards === null) {
      return 'Use comma- or space-separated integers for the board lengths. Fractional lengths are not supported.'
    }
    if (painters === null) {
      return 'Painter count must be an integer.'
    }
    if (boards.length > MAX_VISUAL_LENGTH) {
      return `Use at most ${MAX_VISUAL_LENGTH} boards so playback stays readable. The algorithm itself accepts larger lists whose lengths and sum remain safe integers.`
    }
    const result = tryPaintersPartition(boards, painters)
    return result.ok ? null : result.error
  })()

  const canRun = inputError === null

  const steps = useMemo(() => {
    if (!canRun || !boards || painters === null) {
      return []
    }
    return buildPaintersPartitionSteps({ boards, painters })
  }, [canRun, boards, painters])

  const resultLabel = (() => {
    if (!canRun || !boards || painters === null) {
      return 'Fix the inputs to run the search.'
    }
    const result = tryPaintersPartition(boards, painters)
    return result.ok
      ? `Minimum maximum workload = ${result.result}`
      : result.error
  })()

  function resetPlayground() {
    setBoardsInput(PAINTERS_PARTITION_DEFAULT_BOARDS.join(', '))
    setPaintersInput(String(PAINTERS_PARTITION_DEFAULT_PAINTERS))
    setExplorerLimitInput('60')
    setExplorerIndex(0)
    setRunId((current) => current + 1)
  }

  const explorerLimit = parseInteger(explorerLimitInput)
  const explorerError = (() => {
    if (!canRun || !boards || painters === null) {
      return inputError
    }
    if (explorerLimit === null) {
      return 'Candidate workload limit must be an integer.'
    }
    const result = tryInspectGreedyPainting(boards, painters, explorerLimit)
    return result.ok ? null : result.error
  })()

  const explorer = useMemo(() => {
    if (explorerError || !boards || painters === null || explorerLimit === null) {
      return null
    }
    return runFeasibilityExplorer(boards, painters, explorerLimit)
  }, [explorerError, boards, painters, explorerLimit])

  const explorerSteps = useMemo(() => {
    if (explorerError || !boards || painters === null || explorerLimit === null) {
      return []
    }
    return buildFeasibilityExplorerSteps(boards, painters, explorerLimit)
  }, [explorerError, boards, painters, explorerLimit])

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
        Assign boards in original order so the busiest painter has as little
        work as possible. Lesson example: boards{' '}
        <span className="font-mono">[10, 20, 30, 40]</span> with{' '}
        <span className="font-mono">k = 2</span> →{' '}
        <span className="font-mono">60</span>.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Custom input
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Board lengths must be non-negative safe integers. Painter count must
          be an integer from 1 to the number of boards. The sum of lengths must
          also stay inside the safe integer range.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Board lengths
            </span>
            <input
              type="text"
              value={boardsInput}
              onChange={(event) => setBoardsInput(event.target.value)}
              className={inputClassName}
              placeholder="10, 20, 30, 40"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Painters
            </span>
            <input
              type="text"
              value={paintersInput}
              onChange={(event) => setPaintersInput(event.target.value)}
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
          {PAINTERS_PARTITION_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setBoardsInput(preset.boards.join(', '))
                setPaintersInput(String(preset.painters))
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
          key={`paint-${boardsInput}-${paintersInput}-${runId}`}
          title="Painter's partition in action"
          category="Searching"
          array={steps[0]?.array ? [...steps[0].array] : [1]}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <PaintersPartitionPanels step={step} />}
        />
      )}

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Feasibility explorer
        </p>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Choose a candidate maximum workload and run the greedy check on the
          current boards. The table shows that feasibility stays false until it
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
              Needs {explorer.allocation.paintersRequired}{' '}
              {explorer.allocation.paintersRequired === 1
                ? 'painter'
                : 'painters'}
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
              {explorer.allocation.groupTriggerLength !== null
                ? ` · new group starts at length ${explorer.allocation.groupTriggerLength}`
                : ''}
            </p>
            <p className="text-body-sm text-foreground">
              {explorer.allocation.reason}
            </p>
            {explorer.allocation.groups.length > 0 ? (
              <ul className="space-y-1 font-mono text-sm text-foreground">
                {explorer.allocation.groups.map((group) => (
                  <li key={`explore-group-${group.painter}`}>
                    Painter {group.painter}: [{group.boards.join(', ')}] ={' '}
                    {group.total}
                  </li>
                ))}
              </ul>
            ) : null}
            <PaintersPartitionPanels step={explorerStep} />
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
                  Monotonic feasibility for the current boards and painter count
                </caption>
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="px-2 py-1 font-medium">Limit</th>
                    <th className="px-2 py-1 font-medium">Painters</th>
                    <th className="px-2 py-1 font-medium">Feasible</th>
                    <th className="px-2 py-1 font-medium">Totals</th>
                  </tr>
                </thead>
                <tbody>
                  {explorer.table.map((sample) => (
                    <tr
                      key={sample.maxWorkload}
                      className={cn(
                        'border-b border-border/70',
                        sample.maxWorkload === explorerLimit
                          ? 'bg-primary/10'
                          : undefined,
                      )}
                    >
                      <td className="px-2 py-1 font-mono">
                        {sample.maxWorkload}
                      </td>
                      <td className="px-2 py-1 font-mono">
                        {sample.paintersRequired}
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
              . Once a workload limit becomes feasible, every larger limit
              remains feasible.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
