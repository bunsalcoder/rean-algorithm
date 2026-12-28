import { useMemo, useState } from 'react'
import {
  AGGRESSIVE_COWS_DEFAULT_K,
  AGGRESSIVE_COWS_DEFAULT_POSITIONS,
  AGGRESSIVE_COWS_PRESETS,
  tryAggressiveCows,
  tryInspectGreedyPlacement,
} from '../../algorithms/searching/aggressiveCows'
import {
  buildAggressiveCowsSteps,
  buildFeasibilityExplorerSteps,
  runFeasibilityExplorer,
} from '../../algorithms/searching/aggressiveCowsSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { AggressiveCowsPanels } from './AggressiveCowsPanels'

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
 * Interactive Aggressive Cows playground and greedy feasibility explorer.
 */
export function AggressiveCowsVisualization() {
  const [positionsInput, setPositionsInput] = useState(
    AGGRESSIVE_COWS_DEFAULT_POSITIONS.join(', '),
  )
  const [kInput, setKInput] = useState(String(AGGRESSIVE_COWS_DEFAULT_K))
  const [runId, setRunId] = useState(0)

  const [explorerDistanceInput, setExplorerDistanceInput] = useState('3')
  const [explorerIndex, setExplorerIndex] = useState(0)

  const positions = parseIntegerList(positionsInput)
  const k = parseInteger(kInput)

  const inputError = (() => {
    if (positions === null) {
      return 'Use comma- or space-separated integers for the stall positions.'
    }
    if (k === null) {
      return 'k must be an integer.'
    }
    if (positions.length > MAX_VISUAL_LENGTH) {
      return `Use at most ${MAX_VISUAL_LENGTH} stalls so playback stays readable.`
    }
    const result = tryAggressiveCows(positions, k)
    return result.ok ? null : result.error
  })()

  const canRun = inputError === null

  const steps = useMemo(() => {
    if (!canRun || !positions || k === null) {
      return []
    }
    return buildAggressiveCowsSteps({ positions, k })
  }, [canRun, positions, k])

  const resultLabel = (() => {
    if (!canRun || !positions || k === null) {
      return 'Fix the inputs to run the search.'
    }
    const result = tryAggressiveCows(positions, k)
    return result.ok
      ? `Maximum minimum distance = ${result.result}`
      : result.error
  })()

  function resetPlayground() {
    setPositionsInput(AGGRESSIVE_COWS_DEFAULT_POSITIONS.join(', '))
    setKInput(String(AGGRESSIVE_COWS_DEFAULT_K))
    setExplorerDistanceInput('3')
    setExplorerIndex(0)
    setRunId((current) => current + 1)
  }

  const explorerDistance = parseInteger(explorerDistanceInput)
  const explorerError = (() => {
    if (!canRun || !positions || k === null) {
      return inputError
    }
    if (explorerDistance === null) {
      return 'Candidate distance must be an integer.'
    }
    const result = tryInspectGreedyPlacement(positions, k, explorerDistance)
    return result.ok ? null : result.error
  })()

  const explorer = useMemo(() => {
    if (explorerError || !positions || k === null || explorerDistance === null) {
      return null
    }
    return runFeasibilityExplorer(positions, k, explorerDistance)
  }, [explorerError, positions, k, explorerDistance])

  const explorerSteps = useMemo(() => {
    if (explorerError || !positions || k === null || explorerDistance === null) {
      return []
    }
    return buildFeasibilityExplorerSteps(positions, k, explorerDistance)
  }, [explorerError, positions, k, explorerDistance])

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
        Place k objects in distinct stalls so the smallest gap is as large as
        possible. Lesson example: stalls{' '}
        <span className="font-mono">[1, 2, 4, 8, 9]</span> with{' '}
        <span className="font-mono">k = 3</span> → distance{' '}
        <span className="font-mono">3</span>.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Custom input
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Stall positions
            </span>
            <input
              type="text"
              value={positionsInput}
              onChange={(event) => setPositionsInput(event.target.value)}
              className={inputClassName}
              placeholder="1, 2, 4, 8, 9"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              k
            </span>
            <input
              type="text"
              value={kInput}
              onChange={(event) => setKInput(event.target.value)}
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
          {AGGRESSIVE_COWS_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setPositionsInput(preset.positions.join(', '))
                setKInput(String(preset.k))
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
          key={`cows-${positionsInput}-${kInput}-${runId}`}
          title="Aggressive cows placement in action"
          category="Searching"
          array={steps[0]?.array ? [...steps[0].array] : [1]}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <AggressiveCowsPanels step={step} />}
        />
      )}

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Feasibility explorer
        </p>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Choose a candidate minimum distance and run the greedy check on the
          current stalls. The table shows that feasibility stays true until it
          switches to false.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_auto] sm:items-end">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Candidate distance
            </span>
            <input
              type="text"
              value={explorerDistanceInput}
              onChange={(event) => {
                setExplorerDistanceInput(event.target.value)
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
                explorer.placement.feasible
                  ? 'border border-primary/40 bg-primary/10 text-foreground'
                  : 'border border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100',
              )}
              role="note"
            >
              Placed {explorer.placement.placedCount}{' '}
              {explorer.placement.placedCount === 1 ? 'object' : 'objects'} at{' '}
              <span className="font-mono">
                [{explorer.placement.placedPositions.join(', ')}]
              </span>
              {' · '}
              {explorer.placement.feasible ? 'feasible' : 'infeasible'}
            </p>
            <AggressiveCowsPanels step={explorerStep} />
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
                  Monotonic feasibility for the current stalls and k
                </caption>
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="px-2 py-1 font-medium">Distance</th>
                    <th className="px-2 py-1 font-medium">Placed</th>
                    <th className="px-2 py-1 font-medium">Feasible</th>
                    <th className="px-2 py-1 font-medium">Positions</th>
                  </tr>
                </thead>
                <tbody>
                  {explorer.table.map((sample) => (
                    <tr
                      key={sample.distance}
                      className={cn(
                        'border-b border-border/70',
                        sample.distance === explorerDistance
                          ? 'bg-primary/10'
                          : undefined,
                      )}
                    >
                      <td className="px-2 py-1 font-mono">{sample.distance}</td>
                      <td className="px-2 py-1 font-mono">{sample.placedCount}</td>
                      <td className="px-2 py-1 font-mono">
                        {sample.feasible ? 'true' : 'false'}
                      </td>
                      <td className="px-2 py-1 font-mono">
                        [{sample.placedPositions.join(', ')}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
