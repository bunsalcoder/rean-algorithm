import { useMemo, useState } from 'react'
import {
  EATING_DEFAULT_HOURS,
  EATING_DEFAULT_PILES,
  EATING_PRESETS,
  GENERIC_DEFAULT_HIGH,
  GENERIC_DEFAULT_LOW,
  GENERIC_DEFAULT_THRESHOLD,
  GENERIC_PRESETS,
  SHIPPING_DEFAULT_DAYS,
  SHIPPING_DEFAULT_WEIGHTS,
  SHIPPING_PRESETS,
  SPLIT_DEFAULT_GROUPS,
  SPLIT_DEFAULT_VALUES,
  SPLIT_PRESETS,
  tryMinEatingSpeed,
  tryMinShippingCapacity,
  trySplitArrayLargestSum,
  type BinarySearchOnAnswerDemo,
  type MonotonicPattern,
} from '../../algorithms/searching/binarySearchOnAnswer'
import {
  buildBinarySearchOnAnswerSteps,
  buildMonotonicExplorerSteps,
  runMonotonicExplorer,
} from '../../algorithms/searching/binarySearchOnAnswerSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { BinarySearchOnAnswerPanels } from './BinarySearchOnAnswerPanels'

const MAX_VISUAL_LENGTH = 12
const MAX_GENERIC_SPAN = 32

const DEMOS: {
  id: BinarySearchOnAnswerDemo
  label: string
  hint: string
}[] = [
  { id: 'min-eating-speed', label: 'Minimum Eating Speed', hint: 'min feasible' },
  { id: 'shipping-capacity', label: 'Shipping Capacity', hint: 'min feasible' },
  { id: 'split-array', label: 'Split Array Largest Sum', hint: 'min feasible' },
  {
    id: 'generic-monotonic',
    label: 'Generic monotonic function',
    hint: 'min or max feasible',
  },
]

const EXPLORER_PATTERNS: {
  id: MonotonicPattern
  label: string
}[] = [
  { id: 'false-to-true', label: 'False → true' },
  { id: 'true-to-false', label: 'True → false' },
  { id: 'non-monotonic', label: 'Non-monotonic' },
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
 * Interactive Binary Search on Answer playground and monotonicity explorer.
 */
export function BinarySearchOnAnswerVisualization() {
  const [demo, setDemo] = useState<BinarySearchOnAnswerDemo>('min-eating-speed')
  const [pilesInput, setPilesInput] = useState(EATING_DEFAULT_PILES.join(', '))
  const [hoursInput, setHoursInput] = useState(String(EATING_DEFAULT_HOURS))
  const [weightsInput, setWeightsInput] = useState(
    SHIPPING_DEFAULT_WEIGHTS.join(', '),
  )
  const [daysInput, setDaysInput] = useState(String(SHIPPING_DEFAULT_DAYS))
  const [valuesInput, setValuesInput] = useState(SPLIT_DEFAULT_VALUES.join(', '))
  const [groupsInput, setGroupsInput] = useState(String(SPLIT_DEFAULT_GROUPS))
  const [genericLowInput, setGenericLowInput] = useState(
    String(GENERIC_DEFAULT_LOW),
  )
  const [genericHighInput, setGenericHighInput] = useState(
    String(GENERIC_DEFAULT_HIGH),
  )
  const [genericThresholdInput, setGenericThresholdInput] = useState(
    String(GENERIC_DEFAULT_THRESHOLD),
  )
  const [genericPattern, setGenericPattern] =
    useState<MonotonicPattern>('false-to-true')
  const [runId, setRunId] = useState(0)

  const [explorerPattern, setExplorerPattern] =
    useState<MonotonicPattern>('false-to-true')
  const [explorerLowInput, setExplorerLowInput] = useState('1')
  const [explorerHighInput, setExplorerHighInput] = useState('16')
  const [explorerThresholdInput, setExplorerThresholdInput] = useState('10')
  const [explorerIndex, setExplorerIndex] = useState(0)

  const piles = parseIntegerList(pilesInput)
  const hours = parseInteger(hoursInput)
  const weights = parseIntegerList(weightsInput)
  const days = parseInteger(daysInput)
  const values = parseIntegerList(valuesInput)
  const groups = parseInteger(groupsInput)
  const genericLow = parseInteger(genericLowInput)
  const genericHigh = parseInteger(genericHighInput)
  const genericThreshold = parseInteger(genericThresholdInput)

  const inputError = (() => {
    if (demo === 'min-eating-speed') {
      if (piles === null) {
        return 'Use comma- or space-separated integers for the piles.'
      }
      if (hours === null) {
        return 'Available hours must be an integer.'
      }
      if (piles.length > MAX_VISUAL_LENGTH) {
        return `Use at most ${MAX_VISUAL_LENGTH} piles so playback stays readable.`
      }
      const result = tryMinEatingSpeed(piles, hours)
      return result.ok ? null : result.error
    }
    if (demo === 'shipping-capacity') {
      if (weights === null) {
        return 'Use comma- or space-separated integers for the weights.'
      }
      if (days === null) {
        return 'Available days must be an integer.'
      }
      if (weights.length > MAX_VISUAL_LENGTH) {
        return `Use at most ${MAX_VISUAL_LENGTH} packages so playback stays readable.`
      }
      const result = tryMinShippingCapacity(weights, days)
      return result.ok ? null : result.error
    }
    if (demo === 'split-array') {
      if (values === null) {
        return 'Use comma- or space-separated integers for the array.'
      }
      if (groups === null) {
        return 'k must be an integer.'
      }
      if (values.length > MAX_VISUAL_LENGTH) {
        return `Use at most ${MAX_VISUAL_LENGTH} values so playback stays readable.`
      }
      const result = trySplitArrayLargestSum(values, groups)
      return result.ok ? null : result.error
    }
    if (genericLow === null || genericHigh === null || genericThreshold === null) {
      return 'Low, high, and threshold must be integers.'
    }
    if (genericLow > genericHigh) {
      return 'Generic low must be less than or equal to high.'
    }
    if (genericHigh - genericLow + 1 > MAX_GENERIC_SPAN) {
      return `Keep the generic range to at most ${MAX_GENERIC_SPAN} candidates.`
    }
    return null
  })()

  const canRun = inputError === null

  const steps = useMemo(() => {
    if (!canRun) {
      return []
    }
    if (demo === 'min-eating-speed' && piles && hours !== null) {
      return buildBinarySearchOnAnswerSteps({
        demo,
        piles,
        hours,
      })
    }
    if (demo === 'shipping-capacity' && weights && days !== null) {
      return buildBinarySearchOnAnswerSteps({
        demo,
        weights,
        days,
      })
    }
    if (demo === 'split-array' && values && groups !== null) {
      return buildBinarySearchOnAnswerSteps({
        demo,
        values,
        groups,
      })
    }
    if (
      demo === 'generic-monotonic' &&
      genericLow !== null &&
      genericHigh !== null &&
      genericThreshold !== null
    ) {
      return buildBinarySearchOnAnswerSteps({
        demo,
        low: genericLow,
        high: genericHigh,
        threshold: genericThreshold,
        pattern: genericPattern,
      })
    }
    return []
  }, [
    canRun,
    demo,
    piles,
    hours,
    weights,
    days,
    values,
    groups,
    genericLow,
    genericHigh,
    genericThreshold,
    genericPattern,
  ])

  const resultLabel = (() => {
    if (!canRun) {
      return 'Fix the inputs to run the search.'
    }
    if (demo === 'min-eating-speed' && piles && hours !== null) {
      const result = tryMinEatingSpeed(piles, hours)
      return result.ok
        ? `Minimum eating speed = ${result.result}`
        : result.error
    }
    if (demo === 'shipping-capacity' && weights && days !== null) {
      const result = tryMinShippingCapacity(weights, days)
      return result.ok
        ? `Minimum shipping capacity = ${result.result}`
        : result.error
    }
    if (demo === 'split-array' && values && groups !== null) {
      const result = trySplitArrayLargestSum(values, groups)
      return result.ok
        ? `Minimum largest sum = ${result.result}`
        : result.error
    }
    if (steps.length > 0) {
      const last = steps[steps.length - 1]
      const answer = last?.meta?.answer
      return typeof answer === 'number'
        ? `Generic search stopped at ${answer}`
        : 'Generic search did not find a feasible answer.'
    }
    return 'Enter a generic range.'
  })()

  function resetPlayground() {
    setDemo('min-eating-speed')
    setPilesInput(EATING_DEFAULT_PILES.join(', '))
    setHoursInput(String(EATING_DEFAULT_HOURS))
    setWeightsInput(SHIPPING_DEFAULT_WEIGHTS.join(', '))
    setDaysInput(String(SHIPPING_DEFAULT_DAYS))
    setValuesInput(SPLIT_DEFAULT_VALUES.join(', '))
    setGroupsInput(String(SPLIT_DEFAULT_GROUPS))
    setGenericLowInput(String(GENERIC_DEFAULT_LOW))
    setGenericHighInput(String(GENERIC_DEFAULT_HIGH))
    setGenericThresholdInput(String(GENERIC_DEFAULT_THRESHOLD))
    setGenericPattern('false-to-true')
    setRunId((current) => current + 1)
  }

  const explorerLow = parseInteger(explorerLowInput)
  const explorerHigh = parseInteger(explorerHighInput)
  const explorerThreshold = parseInteger(explorerThresholdInput)
  const explorerError =
    explorerLow === null || explorerHigh === null || explorerThreshold === null
      ? 'Explorer bounds and threshold must be integers.'
      : explorerLow > explorerHigh
        ? 'Explorer low must be less than or equal to high.'
        : explorerHigh - explorerLow + 1 > MAX_GENERIC_SPAN
          ? `Keep the explorer range to at most ${MAX_GENERIC_SPAN} candidates.`
          : null

  const explorer = useMemo(() => {
    if (
      explorerError ||
      explorerLow === null ||
      explorerHigh === null ||
      explorerThreshold === null
    ) {
      return null
    }
    return runMonotonicExplorer({
      low: explorerLow,
      high: explorerHigh,
      threshold: explorerThreshold,
      pattern: explorerPattern,
    })
  }, [
    explorerError,
    explorerLow,
    explorerHigh,
    explorerThreshold,
    explorerPattern,
  ])

  const explorerSteps = useMemo(() => {
    if (
      explorerError ||
      explorerLow === null ||
      explorerHigh === null ||
      explorerThreshold === null
    ) {
      return []
    }
    return buildMonotonicExplorerSteps({
      low: explorerLow,
      high: explorerHigh,
      threshold: explorerThreshold,
      pattern: explorerPattern,
    })
  }, [
    explorerError,
    explorerLow,
    explorerHigh,
    explorerThreshold,
    explorerPattern,
  ])

  const explorerStep =
    explorerSteps[Math.min(explorerIndex, Math.max(explorerSteps.length - 1, 0))]

  function applyExplorerPreset(pattern: MonotonicPattern) {
    setExplorerPattern(pattern)
    if (pattern === 'false-to-true') {
      setExplorerLowInput('1')
      setExplorerHighInput('16')
      setExplorerThresholdInput('10')
    } else if (pattern === 'true-to-false') {
      setExplorerLowInput('1')
      setExplorerHighInput('16')
      setExplorerThresholdInput('7')
    } else {
      setExplorerLowInput('1')
      setExplorerHighInput('12')
      setExplorerThresholdInput('8')
    }
    setExplorerIndex(0)
  }

  return (
    <div className="space-y-6">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        Ordinary binary search looks up a value in a sorted collection. This
        playground searches a range of answers and asks whether each midpoint is
        feasible. Lesson example: piles{' '}
        <span className="font-mono">[3, 6, 7, 11]</span> in{' '}
        <span className="font-mono">8</span> hours → speed{' '}
        <span className="font-mono">4</span>.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">Demonstration</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMOS.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={demo === item.id ? 'primary' : 'secondary'}
              onClick={() => setDemo(item.id)}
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

        {demo === 'min-eating-speed' ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                Piles
              </span>
              <input
                type="text"
                value={pilesInput}
                onChange={(event) => setPilesInput(event.target.value)}
                className={inputClassName}
                placeholder="3, 6, 7, 11"
                spellCheck={false}
              />
            </label>
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                Hours
              </span>
              <input
                type="text"
                value={hoursInput}
                onChange={(event) => setHoursInput(event.target.value)}
                className={inputClassName}
                spellCheck={false}
              />
            </label>
          </div>
        ) : null}

        {demo === 'shipping-capacity' ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                Weights
              </span>
              <input
                type="text"
                value={weightsInput}
                onChange={(event) => setWeightsInput(event.target.value)}
                className={inputClassName}
                placeholder="1, 2, 3, 4, 5, 6, 7, 8, 9, 10"
                spellCheck={false}
              />
            </label>
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                Days
              </span>
              <input
                type="text"
                value={daysInput}
                onChange={(event) => setDaysInput(event.target.value)}
                className={inputClassName}
                spellCheck={false}
              />
            </label>
          </div>
        ) : null}

        {demo === 'split-array' ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem]">
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                Array
              </span>
              <input
                type="text"
                value={valuesInput}
                onChange={(event) => setValuesInput(event.target.value)}
                className={inputClassName}
                placeholder="7, 2, 5, 10, 8"
                spellCheck={false}
              />
            </label>
            <label className="block">
              <span className="text-label text-[0.65rem] tracking-[0.08em]">
                k
              </span>
              <input
                type="text"
                value={groupsInput}
                onChange={(event) => setGroupsInput(event.target.value)}
                className={inputClassName}
                spellCheck={false}
              />
            </label>
          </div>
        ) : null}

        {demo === 'generic-monotonic' ? (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {EXPLORER_PATTERNS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={genericPattern === item.id ? 'primary' : 'secondary'}
                  onClick={() => setGenericPattern(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Low
                </span>
                <input
                  type="text"
                  value={genericLowInput}
                  onChange={(event) => setGenericLowInput(event.target.value)}
                  className={inputClassName}
                  spellCheck={false}
                />
              </label>
              <label className="block">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  High
                </span>
                <input
                  type="text"
                  value={genericHighInput}
                  onChange={(event) => setGenericHighInput(event.target.value)}
                  className={inputClassName}
                  spellCheck={false}
                />
              </label>
              <label className="block">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Threshold
                </span>
                <input
                  type="text"
                  value={genericThresholdInput}
                  onChange={(event) =>
                    setGenericThresholdInput(event.target.value)
                  }
                  className={inputClassName}
                  spellCheck={false}
                />
              </label>
            </div>
          </div>
        ) : null}

        {inputError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {inputError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {demo === 'min-eating-speed'
            ? EATING_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setPilesInput(preset.piles.join(', '))
                    setHoursInput(String(preset.hours))
                  }}
                >
                  {preset.label}
                </Button>
              ))
            : null}
          {demo === 'shipping-capacity'
            ? SHIPPING_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setWeightsInput(preset.weights.join(', '))
                    setDaysInput(String(preset.days))
                  }}
                >
                  {preset.label}
                </Button>
              ))
            : null}
          {demo === 'split-array'
            ? SPLIT_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setValuesInput(preset.values.join(', '))
                    setGroupsInput(String(preset.groups))
                  }}
                >
                  {preset.label}
                </Button>
              ))
            : null}
          {demo === 'generic-monotonic'
            ? GENERIC_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setGenericLowInput(String(preset.low))
                    setGenericHighInput(String(preset.high))
                    setGenericThresholdInput(String(preset.threshold))
                    setGenericPattern(preset.pattern)
                  }}
                >
                  {preset.label}
                </Button>
              ))
            : null}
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
          key={`bsa-${demo}-${pilesInput}-${hoursInput}-${weightsInput}-${daysInput}-${valuesInput}-${groupsInput}-${genericLowInput}-${genericHighInput}-${genericThresholdInput}-${genericPattern}-${runId}`}
          title="Binary search on answer in action"
          category="Searching"
          array={steps[0]?.array ? [...steps[0].array] : [1]}
          steps={steps}
          hideArray
          showFullscreen
          showStepMeta={false}
          canvasAddon={(step) => <BinarySearchOnAnswerPanels step={step} />}
        />
      )}

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Monotonicity explorer
        </p>
        <p className="mt-2 text-body-sm text-muted-foreground">
          Inspect false-to-true, true-to-false, and a non-monotonic example.
          Binary search is valid only when feasibility changes once.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXPLORER_PATTERNS.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={explorerPattern === item.id ? 'primary' : 'secondary'}
              onClick={() => applyExplorerPreset(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Low
            </span>
            <input
              type="text"
              value={explorerLowInput}
              onChange={(event) => {
                setExplorerLowInput(event.target.value)
                setExplorerIndex(0)
              }}
              className={inputClassName}
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              High
            </span>
            <input
              type="text"
              value={explorerHighInput}
              onChange={(event) => {
                setExplorerHighInput(event.target.value)
                setExplorerIndex(0)
              }}
              className={inputClassName}
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Threshold
            </span>
            <input
              type="text"
              value={explorerThresholdInput}
              onChange={(event) => {
                setExplorerThresholdInput(event.target.value)
                setExplorerIndex(0)
              }}
              className={inputClassName}
              spellCheck={false}
            />
          </label>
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
                explorer.valid
                  ? 'border border-primary/40 bg-primary/10 text-foreground'
                  : 'border border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100',
              )}
              role="note"
            >
              Pattern:{' '}
              <span className="font-mono">{explorer.patternLabels}</span>
              {' · '}
              {explorer.note}
            </p>
            <BinarySearchOnAnswerPanels step={explorerStep} />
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
          </div>
        ) : null}
      </div>
    </div>
  )
}
