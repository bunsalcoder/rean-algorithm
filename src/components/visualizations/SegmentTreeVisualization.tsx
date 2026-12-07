import { useMemo, useState } from 'react'
import {
  SEGMENT_TREE_ARRAY_PRESETS,
  SEGMENT_TREE_DEFAULT_ARRAY,
  SEGMENT_TREE_DEFAULT_LEFT,
  SEGMENT_TREE_DEFAULT_RIGHT,
  build,
  clear,
  formatTreeSummary,
  isValidRange,
  kindLabel,
  query,
  update,
  withKind,
  type SegmentTreeKind,
  type SegmentTreeSnapshot,
} from '../../algorithms/data-structures/segmentTree'
import {
  buildSegmentTreeSteps,
  type SegmentTreeOperation,
} from '../../algorithms/data-structures/segmentTreeSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { SegmentTreePanels } from './SegmentTreePanels'

const OPERATIONS: {
  id: SegmentTreeOperation
  label: string
  needsRange?: boolean
  needsUpdate?: boolean
  needsBuildArray?: boolean
}[] = [
  { id: 'build', label: 'Build tree', needsBuildArray: true },
  { id: 'query', label: 'Range query', needsRange: true },
  { id: 'update', label: 'Point update', needsUpdate: true },
  { id: 'clear', label: 'Clear' },
]

const KINDS: { id: SegmentTreeKind; label: string }[] = [
  { id: 'sum', label: 'Sum' },
  { id: 'min', label: 'Min' },
  { id: 'max', label: 'Max' },
]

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
  snapshot: SegmentTreeSnapshot,
  operation: SegmentTreeOperation,
  buildValues: number[] | null,
  left: number | null,
  right: number | null,
  index: number | null,
  value: number | null,
): string {
  if (operation === 'build') {
    if (buildValues === null) {
      return 'Enter a comma-separated list (e.g. 2, 4, 5, 7, 8, 9)'
    }
    return `build([${buildValues.join(', ')}]) → ${formatTreeSummary(build(buildValues, snapshot.kind))}`
  }
  if (operation === 'query') {
    if (left === null || right === null) {
      return 'Enter integer left and right indices'
    }
    const result = query(snapshot, left, right)
    if (!result.ok) {
      return result.error ?? 'Invalid query'
    }
    return `query(${left}, ${right}) → ${result.value}`
  }
  if (operation === 'update') {
    if (index === null || value === null) {
      return 'Enter an index and a finite value'
    }
    const result = update(snapshot, index, value)
    if (!result.ok) {
      return result.error ?? 'Invalid update'
    }
    return `update(${index}, ${value}) → [${result.snapshot.values.join(', ')}]`
  }
  return 'clear() → empty tree'
}

/**
 * Interactive Segment Tree playground with synchronized tree + array views.
 */
export function SegmentTreeVisualization() {
  const [kind, setKind] = useState<SegmentTreeKind>('sum')
  const [snapshot, setSnapshot] = useState<SegmentTreeSnapshot>(() =>
    build(SEGMENT_TREE_DEFAULT_ARRAY, 'sum'),
  )
  const [operation, setOperation] = useState<SegmentTreeOperation>('query')
  const [buildInput, setBuildInput] = useState(
    SEGMENT_TREE_DEFAULT_ARRAY.join(', '),
  )
  const [leftInput, setLeftInput] = useState(String(SEGMENT_TREE_DEFAULT_LEFT))
  const [rightInput, setRightInput] = useState(
    String(SEGMENT_TREE_DEFAULT_RIGHT),
  )
  const [indexInput, setIndexInput] = useState('2')
  const [valueInput, setValueInput] = useState('10')

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const buildValues = selected.needsBuildArray
    ? parseNumberList(buildInput)
    : null
  const left = selected.needsRange ? parseInteger(leftInput) : null
  const right = selected.needsRange ? parseInteger(rightInput) : null
  const updateIndex = selected.needsUpdate ? parseInteger(indexInput) : null
  const updateValue = selected.needsUpdate ? parseNumber(valueInput) : null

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
        ? 'Build a non-empty tree before querying.'
        : `Indices must satisfy 0 ≤ left ≤ right ≤ ${snapshot.values.length - 1}.`
      : null

  const updateError =
    selected.needsUpdate &&
    (updateIndex === null ||
      updateValue === null ||
      updateIndex < 0 ||
      updateIndex >= snapshot.values.length)
      ? snapshot.values.length === 0
        ? 'Build a non-empty tree before updating.'
        : `Index must be an integer in 0…${snapshot.values.length - 1}; value must be finite.`
      : null

  const steps = useMemo(() => {
    if (operation === 'build') {
      if (buildValues === null) {
        return []
      }
      return buildSegmentTreeSteps({
        operation: 'build',
        values: buildValues,
        kind,
      })
    }
    if (operation === 'query') {
      if (left === null || right === null || rangeError) {
        return buildSegmentTreeSteps({
          operation: 'query',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      }
      return buildSegmentTreeSteps({
        operation: 'query',
        snapshot,
        left,
        right,
      })
    }
    if (operation === 'update') {
      return buildSegmentTreeSteps({
        operation: 'update',
        snapshot,
        index: updateIndex ?? 0,
        value: updateValue ?? 0,
      })
    }
    return buildSegmentTreeSteps({ operation: 'clear', kind })
  }, [
    operation,
    buildValues,
    kind,
    snapshot,
    left,
    right,
    rangeError,
    updateIndex,
    updateValue,
  ])

  const indexArray = useMemo(
    () => snapshot.values.map((_, index) => index),
    [snapshot.values],
  )

  const mutating =
    operation === 'build' || operation === 'update' || operation === 'clear'

  const switchKind = (next: SegmentTreeKind) => {
    setKind(next)
    setSnapshot((current) => withKind(current, next))
  }

  const applyFinal = () => {
    if (operation === 'build') {
      if (buildValues === null) {
        return
      }
      setSnapshot(build(buildValues, kind))
      return
    }
    if (operation === 'update') {
      if (updateIndex === null || updateValue === null) {
        return
      }
      const result = update(snapshot, updateIndex, updateValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
      }
      return
    }
    if (operation === 'clear') {
      setSnapshot(clear(kind))
    }
  }

  const resetLesson = () => {
    setKind('sum')
    setSnapshot(build(SEGMENT_TREE_DEFAULT_ARRAY, 'sum'))
    setOperation('query')
    setBuildInput(SEGMENT_TREE_DEFAULT_ARRAY.join(', '))
    setLeftInput(String(SEGMENT_TREE_DEFAULT_LEFT))
    setRightInput(String(SEGMENT_TREE_DEFAULT_RIGHT))
    setIndexInput('2')
    setValueInput('10')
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
        A Segment Tree stores aggregates over array intervals. Build once, then
        answer range sum / min / max queries and point updates in O(log n). Tree
        and array views stay synchronized with immutable playback frames.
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
          array=[{snapshot.values.join(', ')}]
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">
            {previewResult(
              snapshot,
              operation,
              buildValues,
              left,
              right,
              updateIndex,
              updateValue,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`segment-tree-${kind}-${operation}-${snapshot.values.join(',')}-${buildInput}-${leftInput}-${rightInput}-${indexInput}-${valueInput}`}
        title="Segment Tree in action"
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
                  placeholder="e.g. 2, 4, 5, 7, 8, 9"
                  aria-label="Values to build into a segment tree"
                  aria-invalid={buildError ? true : undefined}
                />
                {buildError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {buildError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-body-sm text-muted-foreground">
                    Leaves hold single elements; parents merge with{' '}
                    {kindLabel(kind)}.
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
                    placeholder="e.g. 1"
                    aria-label="Query left index"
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
                    placeholder="e.g. 4"
                    aria-label="Query right index"
                  />
                </label>
              </div>
            ) : null}

            {selected.needsUpdate ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Index
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={indexInput}
                    onChange={(event) => setIndexInput(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      updateError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 2"
                    aria-label="Update index"
                  />
                </label>
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    New value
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
                      updateError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 10"
                    aria-label="Update value"
                  />
                </label>
              </div>
            ) : null}

            {rangeError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {rangeError}
              </p>
            ) : null}
            {updateError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {updateError}
              </p>
            ) : null}

            {!selected.needsBuildArray &&
            !selected.needsRange &&
            !selected.needsUpdate ? (
              <p className="text-body-sm text-muted-foreground">
                Clear removes all nodes. Build again to restore a tree.
              </p>
            ) : null}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting array
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {SEGMENT_TREE_ARRAY_PRESETS.map((preset) => {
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
                          setIndexInput('0')
                        }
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

            {mutating ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(buildError || updateError)}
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
        canvasAddon={(step) => <SegmentTreePanels step={step} />}
      />
    </div>
  )
}
