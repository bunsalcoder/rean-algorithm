import { useMemo, useState } from 'react'
import {
  LAZY_PROP_ARRAY_PRESETS,
  LAZY_PROP_DEFAULT_ARRAY,
  LAZY_PROP_DEFAULT_LEFT,
  LAZY_PROP_DEFAULT_RIGHT,
  build,
  clear,
  formatTreeSummary,
  getValues,
  isValidRange,
  kindLabel,
  pushPending,
  rangeAdd,
  rangeAssign,
  rangeMax,
  rangeMin,
  rangeSum,
  withKind,
  type LazyTreeSnapshot,
  type SegmentTreeKind,
} from '../../algorithms/data-structures/lazyPropagation'
import {
  buildLazyPropagationSteps,
  type LazyPropagationOperation,
} from '../../algorithms/data-structures/lazyPropagationSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { LazyPropagationPanels } from './LazyPropagationPanels'

const OPERATIONS: {
  id: LazyPropagationOperation
  label: string
  needsRange?: boolean
  needsValue?: boolean
  needsBuildArray?: boolean
}[] = [
  { id: 'build', label: 'Build tree', needsBuildArray: true },
  { id: 'range-add', label: 'Range add', needsRange: true, needsValue: true },
  {
    id: 'range-assign',
    label: 'Range assign',
    needsRange: true,
    needsValue: true,
  },
  { id: 'range-sum', label: 'Range sum', needsRange: true },
  { id: 'range-min', label: 'Range min', needsRange: true },
  { id: 'range-max', label: 'Range max', needsRange: true },
  { id: 'push', label: 'Push pending' },
  { id: 'clear', label: 'Clear' },
]

const KINDS: { id: SegmentTreeKind; label: string }[] = [
  { id: 'sum', label: 'Sum' },
  { id: 'min', label: 'Min' },
  { id: 'max', label: 'Max' },
]

const DEMO_PRESETS = [
  {
    id: 'full-add',
    label: 'Full-range add +1',
    apply: (snapshot: LazyTreeSnapshot) =>
      rangeAdd(snapshot, 0, snapshot.values.length - 1, 1).snapshot,
  },
  {
    id: 'partial-add',
    label: 'Partial add [2,5] +3',
    apply: (snapshot: LazyTreeSnapshot) => {
      if (snapshot.values.length < 6) {
        return snapshot
      }
      return rangeAdd(snapshot, 2, 5, 3).snapshot
    },
  },
  {
    id: 'full-assign',
    label: 'Full assign =0',
    apply: (snapshot: LazyTreeSnapshot) =>
      rangeAssign(snapshot, 0, snapshot.values.length - 1, 0).snapshot,
  },
  {
    id: 'overlap',
    label: 'Add then assign overlap',
    apply: (snapshot: LazyTreeSnapshot) => {
      if (snapshot.values.length < 8) {
        return snapshot
      }
      let next = rangeAdd(snapshot, 2, 5, 3).snapshot
      next = rangeAssign(next, 3, 6, 10).snapshot
      return rangeAdd(next, 4, 7, 2).snapshot
    },
  },
  {
    id: 'multi-before-query',
    label: 'Multi-update then query',
    apply: (snapshot: LazyTreeSnapshot) => {
      if (snapshot.values.length < 8) {
        return snapshot
      }
      let next = rangeAdd(snapshot, 0, 7, 1).snapshot
      next = rangeAssign(next, 2, 4, 5).snapshot
      return rangeAdd(next, 5, 7, -2).snapshot
    },
  },
] as const

function parseNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) {
    return null
  }
  return value
}

function parseInteger(raw: string): number | null {
  const value = parseNumber(raw)
  if (value === null || !Number.isInteger(value)) {
    return null
  }
  return value
}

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

function valuesEqual(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) {
    return false
  }
  return left.every((value, index) => value === right[index])
}

function previewResult(
  snapshot: LazyTreeSnapshot,
  operation: LazyPropagationOperation,
  buildValues: number[] | null,
  left: number | null,
  right: number | null,
  value: number | null,
): string {
  if (operation === 'build') {
    if (buildValues === null) {
      return 'Enter a comma-separated list (e.g. 1, 2, 3, 4, 5, 6, 7, 8)'
    }
    return `build([${buildValues.join(', ')}]) → ${formatTreeSummary(build(buildValues, snapshot.kind))}`
  }
  if (operation === 'range-add') {
    if (left === null || right === null || value === null) {
      return 'Enter left, right, and delta'
    }
    const result = rangeAdd(snapshot, left, right, value)
    if (!result.ok) {
      return result.error ?? 'Invalid add'
    }
    return `rangeAdd(${left}, ${right}, ${value}) → [${getValues(result.snapshot).join(', ')}]`
  }
  if (operation === 'range-assign') {
    if (left === null || right === null || value === null) {
      return 'Enter left, right, and value'
    }
    const result = rangeAssign(snapshot, left, right, value)
    if (!result.ok) {
      return result.error ?? 'Invalid assign'
    }
    return `rangeAssign(${left}, ${right}, ${value}) → [${getValues(result.snapshot).join(', ')}]`
  }
  if (operation === 'range-sum') {
    if (left === null || right === null) {
      return 'Enter integer left and right indices'
    }
    const result = rangeSum(snapshot, left, right)
    if (!result.ok) {
      return result.error ?? 'Invalid query'
    }
    return `rangeSum(${left}, ${right}) → ${result.value}`
  }
  if (operation === 'range-min') {
    if (left === null || right === null) {
      return 'Enter integer left and right indices'
    }
    const result = rangeMin(snapshot, left, right)
    if (!result.ok) {
      return result.error ?? 'Invalid query'
    }
    return `rangeMin(${left}, ${right}) → ${result.value}`
  }
  if (operation === 'range-max') {
    if (left === null || right === null) {
      return 'Enter integer left and right indices'
    }
    const result = rangeMax(snapshot, left, right)
    if (!result.ok) {
      return result.error ?? 'Invalid query'
    }
    return `rangeMax(${left}, ${right}) → ${result.value}`
  }
  if (operation === 'push') {
    return 'push() → propagate root lazy one level'
  }
  return 'clear() → empty tree'
}

/**
 * Interactive Lazy Propagation playground with synchronized tree + array views.
 */
export function LazyPropagationVisualization() {
  const [kind, setKind] = useState<SegmentTreeKind>('sum')
  const [snapshot, setSnapshot] = useState<LazyTreeSnapshot>(() =>
    build(LAZY_PROP_DEFAULT_ARRAY, 'sum'),
  )
  const [operation, setOperation] =
    useState<LazyPropagationOperation>('range-add')
  const [buildInput, setBuildInput] = useState(
    LAZY_PROP_DEFAULT_ARRAY.join(', '),
  )
  const [leftInput, setLeftInput] = useState(String(LAZY_PROP_DEFAULT_LEFT))
  const [rightInput, setRightInput] = useState(String(LAZY_PROP_DEFAULT_RIGHT))
  const [valueInput, setValueInput] = useState('3')
  const [history, setHistory] = useState<string[]>([])

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const buildValues = selected.needsBuildArray
    ? parseNumberList(buildInput)
    : null
  const left = selected.needsRange ? parseInteger(leftInput) : null
  const right = selected.needsRange ? parseInteger(rightInput) : null
  const updateValue = selected.needsValue ? parseNumber(valueInput) : null

  const buildError =
    selected.needsBuildArray && buildValues === null
      ? 'Use comma- or space-separated finite numbers.'
      : null

  const rangeError =
    selected.needsRange &&
    (left === null ||
      right === null ||
      !isValidRange(snapshot.values, left ?? -1, right ?? -1))
      ? snapshot.values.length === 0
        ? 'Build a non-empty tree before this operation.'
        : `Indices must satisfy 0 ≤ left ≤ right ≤ ${snapshot.values.length - 1}.`
      : null

  const valueError =
    selected.needsValue && updateValue === null
      ? 'Enter a finite number for the update amount.'
      : null

  const steps = useMemo(() => {
    if (operation === 'build') {
      if (buildValues === null) {
        return []
      }
      return buildLazyPropagationSteps({
        operation: 'build',
        values: buildValues,
        kind,
      })
    }
    if (operation === 'range-add' || operation === 'range-assign') {
      if (left === null || right === null || updateValue === null || rangeError) {
        return buildLazyPropagationSteps({
          operation,
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
          value: updateValue ?? 0,
        })
      }
      return buildLazyPropagationSteps({
        operation,
        snapshot,
        left,
        right,
        value: updateValue,
      })
    }
    if (
      operation === 'range-sum' ||
      operation === 'range-min' ||
      operation === 'range-max'
    ) {
      if (left === null || right === null || rangeError) {
        return buildLazyPropagationSteps({
          operation,
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      }
      return buildLazyPropagationSteps({
        operation,
        snapshot,
        left,
        right,
      })
    }
    if (operation === 'push') {
      return buildLazyPropagationSteps({ operation: 'push', snapshot })
    }
    return buildLazyPropagationSteps({ operation: 'clear', kind })
  }, [
    operation,
    buildValues,
    kind,
    snapshot,
    left,
    right,
    rangeError,
    updateValue,
  ])

  const indexArray = useMemo(
    () => snapshot.values.map((_, index) => index),
    [snapshot.values],
  )

  const mutating =
    operation === 'build' ||
    operation === 'range-add' ||
    operation === 'range-assign' ||
    operation === 'push' ||
    operation === 'clear'

  const switchKind = (next: SegmentTreeKind) => {
    setKind(next)
    setSnapshot((current) => withKind(current, next))
  }

  const recordHistory = (entry: string) => {
    setHistory((prev) => [entry, ...prev].slice(0, 8))
  }

  const applyFinal = () => {
    if (operation === 'build') {
      if (buildValues === null) {
        return
      }
      setSnapshot(build(buildValues, kind))
      recordHistory(`build([${buildValues.join(', ')}])`)
      return
    }
    if (operation === 'range-add') {
      if (left === null || right === null || updateValue === null) {
        return
      }
      const result = rangeAdd(snapshot, left, right, updateValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
        recordHistory(`rangeAdd(${left}, ${right}, ${updateValue})`)
      }
      return
    }
    if (operation === 'range-assign') {
      if (left === null || right === null || updateValue === null) {
        return
      }
      const result = rangeAssign(snapshot, left, right, updateValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
        recordHistory(`rangeAssign(${left}, ${right}, ${updateValue})`)
      }
      return
    }
    if (operation === 'push') {
      const result = pushPending(snapshot)
      if (result.ok) {
        setSnapshot(result.snapshot)
        recordHistory('push()')
      }
      return
    }
    if (operation === 'clear') {
      setSnapshot(clear(kind))
      recordHistory('clear()')
    }
  }

  const resetLesson = () => {
    setKind('sum')
    setSnapshot(build(LAZY_PROP_DEFAULT_ARRAY, 'sum'))
    setOperation('range-add')
    setBuildInput(LAZY_PROP_DEFAULT_ARRAY.join(', '))
    setLeftInput(String(LAZY_PROP_DEFAULT_LEFT))
    setRightInput(String(LAZY_PROP_DEFAULT_RIGHT))
    setValueInput('3')
    setHistory([])
  }

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2',
          'text-body-sm text-sky-950 dark:text-sky-100',
        )}
        role="note"
      >
        Lazy Propagation stores pending range updates on internal nodes. Fully
        covered intervals update their aggregate immediately and defer child
        work — range add / assign stay O(log n). Orange badges show pending
        tags; amber highlights show apply / push / pull.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            Aggregate
          </p>
          {KINDS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={kind === item.id ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => switchKind(item.id)}
              aria-pressed={kind === item.id}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <p className="mt-3 text-body-sm text-muted-foreground" aria-live="polite">
          {formatTreeSummary(snapshot)}
          {' · '}
          array=[{getValues(snapshot).join(', ')}]
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">
            {previewResult(
              snapshot,
              operation,
              buildValues,
              left,
              right,
              updateValue,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`lazy-prop-${kind}-${operation}-${snapshot.values.join(',')}-${buildInput}-${leftInput}-${rightInput}-${valueInput}-${history[0] ?? ''}`}
        title="Lazy Propagation in action"
        category="Data Structures"
        array={indexArray}
        steps={steps}
        hideArray
        showLegend={false}
        showFullscreen
        inputSlot={
          <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Operation
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {OPERATIONS.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={operation === item.id ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setOperation(item.id)}
                    aria-pressed={operation === item.id}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {selected.needsBuildArray ? (
              <label className="block min-w-0 max-w-xl">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Build from array
                </span>
                <input
                  type="text"
                  value={buildInput}
                  onChange={(event) => setBuildInput(event.target.value)}
                  className={cn(
                    'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                    'font-mono text-sm text-foreground shadow-sm transition-theme',
                    'placeholder:text-muted-foreground',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    buildError && 'border-rose-500/60',
                  )}
                  placeholder="e.g. 1, 2, 3, 4, 5, 6, 7, 8"
                  aria-label="Values to build into a lazy segment tree"
                  aria-invalid={buildError ? true : undefined}
                />
                {buildError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {buildError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-body-sm text-muted-foreground">
                    Leaves hold elements; parents merge with {kindLabel(kind)}.
                    Lazy tags start as none.
                  </p>
                )}
              </label>
            ) : null}

            {selected.needsRange ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Left index
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={leftInput}
                    onChange={(event) => setLeftInput(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      rangeError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 2"
                    aria-label="Range left index"
                  />
                </label>
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Right index
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={rightInput}
                    onChange={(event) => setRightInput(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      rangeError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 5"
                    aria-label="Range right index"
                  />
                </label>
                {selected.needsValue ? (
                  <label className="min-w-0 flex-1">
                    <span className="text-label text-[0.65rem] tracking-[0.08em]">
                      {operation === 'range-add' ? 'Delta' : 'Value'}
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={valueInput}
                      onChange={(event) => setValueInput(event.target.value)}
                      className={cn(
                        'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                        'font-mono text-sm text-foreground shadow-sm transition-theme',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        valueError && 'border-rose-500/60',
                      )}
                      placeholder={operation === 'range-add' ? 'e.g. 3' : 'e.g. 10'}
                      aria-label="Update amount"
                    />
                  </label>
                ) : null}
              </div>
            ) : null}

            {rangeError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {rangeError}
              </p>
            ) : null}
            {valueError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {valueError}
              </p>
            ) : null}

            {!selected.needsBuildArray &&
            !selected.needsRange &&
            operation === 'clear' ? (
              <p className="text-body-sm text-muted-foreground">
                Clear removes all nodes and pending tags. Build again to restore
                a tree.
              </p>
            ) : null}

            {operation === 'push' ? (
              <p className="text-body-sm text-muted-foreground">
                Push propagates the root’s pending lazy tag one level to its
                children, then clears the root tag.
              </p>
            ) : null}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting array
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {LAZY_PROP_ARRAY_PRESETS.map((preset) => {
                  const selectedPreset = valuesEqual(
                    preset.values,
                    snapshot.values,
                  )
                  return (
                    <Button
                      key={preset.id}
                      type="button"
                      variant={selectedPreset ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setSnapshot(build(preset.values, kind))
                        setBuildInput([...preset.values].join(', '))
                        if (preset.values.length > 0) {
                          setLeftInput('0')
                          setRightInput(String(preset.values.length - 1))
                        }
                        setHistory([])
                      }}
                      aria-pressed={selectedPreset}
                    >
                      {preset.label}
                    </Button>
                  )
                })}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetLesson}
                >
                  Reset lesson tree
                </Button>
              </div>
            </div>

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Demo presets
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {DEMO_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={snapshot.values.length === 0}
                    onClick={() => {
                      const next = preset.apply(snapshot)
                      setSnapshot(next)
                      recordHistory(preset.label)
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            {history.length > 0 ? (
              <div>
                <p className="text-label text-[0.65rem] tracking-[0.08em]">
                  Operation history
                </p>
                <ul className="mt-2 space-y-1 font-mono text-[0.75rem] text-muted-foreground">
                  {history.map((entry, index) => (
                    <li key={`${entry}-${index}`}>{entry}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {mutating ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(buildError || rangeError || valueError)}
                  onClick={applyFinal}
                >
                  Apply result to starting tree
                </Button>
                <p className="mt-1.5 text-body-sm text-muted-foreground">
                  Optional: commit a successful mutation as the new starting
                  tree. Playback never rewrites earlier steps.
                </p>
              </div>
            ) : null}
          </div>
        }
        canvasAddon={(step) => <LazyPropagationPanels step={step} />}
      />
    </div>
  )
}
