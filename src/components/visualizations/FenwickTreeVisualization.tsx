import { useMemo, useState } from 'react'
import {
  FENWICK_TREE_ARRAY_PRESETS,
  FENWICK_TREE_DEFAULT_ARRAY,
  FENWICK_TREE_DEFAULT_LEFT,
  FENWICK_TREE_DEFAULT_PREFIX_INDEX,
  FENWICK_TREE_DEFAULT_RIGHT,
  build,
  clear,
  formatTreeSummary,
  isValidRange,
  prefixSum,
  rangeSum,
  set,
  update,
  type FenwickTreeSnapshot,
} from '../../algorithms/data-structures/fenwickTree'
import {
  buildFenwickTreeSteps,
  type FenwickTreeOperation,
} from '../../algorithms/data-structures/fenwickTreeSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { FenwickTreePanels } from './FenwickTreePanels'

const OPERATIONS: {
  id: FenwickTreeOperation
  label: string
  needsBuildArray?: boolean
  needsPrefix?: boolean
  needsRange?: boolean
  needsUpdate?: boolean
  needsSet?: boolean
}[] = [
  { id: 'build', label: 'Build tree', needsBuildArray: true },
  { id: 'prefix', label: 'Prefix sum', needsPrefix: true },
  { id: 'range', label: 'Range sum', needsRange: true },
  { id: 'update', label: 'Point add', needsUpdate: true },
  { id: 'set', label: 'Set value', needsSet: true },
  { id: 'clear', label: 'Clear' },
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
  snapshot: FenwickTreeSnapshot,
  operation: FenwickTreeOperation,
  buildValues: number[] | null,
  prefixIndex: number | null,
  left: number | null,
  right: number | null,
  index: number | null,
  value: number | null,
): string {
  if (operation === 'build') {
    if (buildValues === null) {
      return 'Enter a comma-separated list (e.g. 2, 1, 3, 4, 5, 2, 1, 6)'
    }
    return `build([${buildValues.join(', ')}]) → ${formatTreeSummary(build(buildValues))}`
  }
  if (operation === 'prefix') {
    if (prefixIndex === null) {
      return 'Enter a zero-based prefix index'
    }
    const result = prefixSum(snapshot, prefixIndex)
    if (!result.ok) {
      return result.error ?? 'Invalid prefix query'
    }
    return `prefixSum(${prefixIndex}) → ${result.value}`
  }
  if (operation === 'range') {
    if (left === null || right === null) {
      return 'Enter integer left and right indices'
    }
    const result = rangeSum(snapshot, left, right)
    if (!result.ok) {
      return result.error ?? 'Invalid range query'
    }
    return `rangeSum(${left}, ${right}) → ${result.value}`
  }
  if (operation === 'update') {
    if (index === null || value === null) {
      return 'Enter an index and a finite delta'
    }
    const result = update(snapshot, index, value)
    if (!result.ok) {
      return result.error ?? 'Invalid update'
    }
    return `update(${index}, ${value}) → [${result.snapshot.values.join(', ')}]`
  }
  if (operation === 'set') {
    if (index === null || value === null) {
      return 'Enter an index and a finite value'
    }
    const result = set(snapshot, index, value)
    if (!result.ok) {
      return result.error ?? 'Invalid set'
    }
    return `set(${index}, ${value}) → [${result.snapshot.values.join(', ')}]`
  }
  return 'clear() → empty tree'
}

/**
 * Interactive Fenwick Tree playground with synchronized array + BIT views.
 */
export function FenwickTreeVisualization() {
  const [snapshot, setSnapshot] = useState<FenwickTreeSnapshot>(() =>
    build(FENWICK_TREE_DEFAULT_ARRAY),
  )
  const [operation, setOperation] = useState<FenwickTreeOperation>('prefix')
  const [buildInput, setBuildInput] = useState(
    FENWICK_TREE_DEFAULT_ARRAY.join(', '),
  )
  const [prefixInput, setPrefixInput] = useState(
    String(FENWICK_TREE_DEFAULT_PREFIX_INDEX),
  )
  const [leftInput, setLeftInput] = useState(String(FENWICK_TREE_DEFAULT_LEFT))
  const [rightInput, setRightInput] = useState(
    String(FENWICK_TREE_DEFAULT_RIGHT),
  )
  const [indexInput, setIndexInput] = useState('2')
  const [valueInput, setValueInput] = useState('3')

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const buildValues = selected.needsBuildArray
    ? parseNumberList(buildInput)
    : null
  const prefixIndex = selected.needsPrefix ? parseInteger(prefixInput) : null
  const left = selected.needsRange ? parseInteger(leftInput) : null
  const right = selected.needsRange ? parseInteger(rightInput) : null
  const mutationIndex =
    selected.needsUpdate || selected.needsSet
      ? parseInteger(indexInput)
      : null
  const mutationValue =
    selected.needsUpdate || selected.needsSet ? parseNumber(valueInput) : null

  const buildError =
    selected.needsBuildArray && buildValues === null
      ? 'Use comma- or space-separated finite numbers.'
      : null

  const prefixError =
    selected.needsPrefix &&
    (prefixIndex === null ||
      prefixIndex < 0 ||
      prefixIndex >= snapshot.values.length)
      ? snapshot.values.length === 0
        ? 'Build a non-empty tree before querying.'
        : `Index must be an integer in 0…${snapshot.values.length - 1}.`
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

  const mutationError =
    (selected.needsUpdate || selected.needsSet) &&
    (mutationIndex === null ||
      mutationValue === null ||
      mutationIndex < 0 ||
      mutationIndex >= snapshot.values.length)
      ? snapshot.values.length === 0
        ? 'Build a non-empty tree before updating.'
        : `Index must be an integer in 0…${snapshot.values.length - 1}; value must be finite.`
      : null

  const steps = useMemo(() => {
    switch (operation) {
      case 'build':
        if (buildValues === null) {
          return []
        }
        return buildFenwickTreeSteps({
          operation: 'build',
          values: buildValues,
        })
      case 'prefix':
        return buildFenwickTreeSteps({
          operation: 'prefix',
          snapshot,
          index: prefixIndex ?? 0,
        })
      case 'range':
        return buildFenwickTreeSteps({
          operation: 'range',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      case 'update':
        return buildFenwickTreeSteps({
          operation: 'update',
          snapshot,
          index: mutationIndex ?? 0,
          delta: mutationValue ?? 0,
        })
      case 'set':
        return buildFenwickTreeSteps({
          operation: 'set',
          snapshot,
          index: mutationIndex ?? 0,
          value: mutationValue ?? 0,
        })
      case 'clear':
        return buildFenwickTreeSteps({ operation: 'clear' })
      default: {
        const _exhaustive: never = operation
        return _exhaustive
      }
    }
  }, [
    operation,
    buildValues,
    snapshot,
    prefixIndex,
    left,
    right,
    mutationIndex,
    mutationValue,
  ])

  const indexArray = useMemo(
    () => snapshot.values.map((_, index) => index),
    [snapshot.values],
  )

  const mutating =
    operation === 'build' ||
    operation === 'update' ||
    operation === 'set' ||
    operation === 'clear'

  const applyFinal = () => {
    if (operation === 'build') {
      if (buildValues === null) {
        return
      }
      setSnapshot(build(buildValues))
      return
    }
    if (operation === 'update') {
      if (mutationIndex === null || mutationValue === null) {
        return
      }
      const result = update(snapshot, mutationIndex, mutationValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
      }
      return
    }
    if (operation === 'set') {
      if (mutationIndex === null || mutationValue === null) {
        return
      }
      const result = set(snapshot, mutationIndex, mutationValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
      }
      return
    }
    if (operation === 'clear') {
      setSnapshot(clear())
    }
  }

  const resetLesson = () => {
    setSnapshot(build(FENWICK_TREE_DEFAULT_ARRAY))
    setOperation('prefix')
    setBuildInput(FENWICK_TREE_DEFAULT_ARRAY.join(', '))
    setPrefixInput(String(FENWICK_TREE_DEFAULT_PREFIX_INDEX))
    setLeftInput(String(FENWICK_TREE_DEFAULT_LEFT))
    setRightInput(String(FENWICK_TREE_DEFAULT_RIGHT))
    setIndexInput('2')
    setValueInput('3')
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
        A Fenwick Tree (Binary Indexed Tree) stores partial sums addressed by
        lowbit(i) = i &amp; −i. Public APIs use zero-based indices; the internal
        BIT is one-based. Step through build, prefix, range, and point updates
        with synchronized array views.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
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
              prefixIndex,
              left,
              right,
              mutationIndex,
              mutationValue,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`fenwick-tree-${operation}-${snapshot.values.join(',')}-${buildInput}-${prefixInput}-${leftInput}-${rightInput}-${indexInput}-${valueInput}`}
        title="Fenwick Tree in action"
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
                  placeholder="e.g. 2, 1, 3, 4, 5, 2, 1, 6"
                  aria-label="Values to build into a Fenwick tree"
                  aria-invalid={buildError ? true : undefined}
                />
                {buildError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {buildError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-body-sm text-muted-foreground">
                    Linear O(n) construction seeds then propagates with lowbit.
                  </p>
                )}
              </label>
            ) : null}

            {selected.needsPrefix ? (
              <label className="block max-w-xs">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Prefix index (0-based inclusive)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prefixInput}
                  onChange={(event) => setPrefixInput(event.target.value)}
                  className={cn(
                    'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                    'font-mono text-sm text-foreground shadow-sm transition-theme',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    prefixError && 'border-rose-500/60',
                  )}
                  placeholder="e.g. 4"
                  aria-label="Prefix sum index"
                />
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
                    placeholder="e.g. 4"
                    aria-label="Range right index"
                  />
                </label>
              </div>
            ) : null}

            {selected.needsUpdate || selected.needsSet ? (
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
                      mutationError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 2"
                    aria-label="Mutation index"
                  />
                </label>
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    {selected.needsSet ? 'New value' : 'Delta'}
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
                      mutationError && 'border-rose-500/60',
                    )}
                    placeholder={selected.needsSet ? 'e.g. 6' : 'e.g. 3'}
                    aria-label={
                      selected.needsSet ? 'New element value' : 'Update delta'
                    }
                  />
                </label>
              </div>
            ) : null}

            {prefixError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {prefixError}
              </p>
            ) : null}
            {rangeError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {rangeError}
              </p>
            ) : null}
            {mutationError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {mutationError}
              </p>
            ) : null}

            {!selected.needsBuildArray &&
            !selected.needsPrefix &&
            !selected.needsRange &&
            !selected.needsUpdate &&
            !selected.needsSet ? (
              <p className="text-body-sm text-muted-foreground">
                Clear removes all values. Build again to restore a tree.
              </p>
            ) : null}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting array
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {FENWICK_TREE_ARRAY_PRESETS.map((preset) => {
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
                        setSnapshot(build(preset.values))
                        setBuildInput([...preset.values].join(', '))
                        if (preset.values.length > 0) {
                          setPrefixInput(
                            String(Math.min(4, preset.values.length - 1)),
                          )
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
                  disabled={Boolean(buildError || mutationError)}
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
        canvasAddon={(step) => <FenwickTreePanels step={step} />}
      />
    </div>
  )
}
