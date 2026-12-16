import { useMemo, useState } from 'react'
import {
  SQRT_DECOMPOSITION_ARRAY_PRESETS,
  SQRT_DECOMPOSITION_DEFAULT_ARRAY,
  SQRT_DECOMPOSITION_DEFAULT_LEFT,
  SQRT_DECOMPOSITION_DEFAULT_RIGHT,
  SQRT_DECOMPOSITION_DEFAULT_UPDATE_INDEX,
  SQRT_DECOMPOSITION_DEFAULT_UPDATE_VALUE,
  build,
  clear,
  defaultBlockSize,
  formatDecompositionSummary,
  isValidIndex,
  isValidRange,
  rangeMin,
  rangeSum,
  update,
  type SqrtDecompositionSnapshot,
} from '../../algorithms/data-structures/sqrtDecomposition'
import {
  buildSqrtDecompositionSteps,
  type SqrtDecompositionOperation,
} from '../../algorithms/data-structures/sqrtDecompositionSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { SqrtDecompositionPanels } from './SqrtDecompositionPanels'

const OPERATIONS: {
  id: SqrtDecompositionOperation
  label: string
  needsBuildArray?: boolean
  needsRange?: boolean
  needsUpdate?: boolean
  needsBlockSize?: boolean
}[] = [
  { id: 'build', label: 'Build', needsBuildArray: true, needsBlockSize: true },
  { id: 'range-sum', label: 'Range sum', needsRange: true },
  { id: 'range-min', label: 'Range min', needsRange: true },
  { id: 'update', label: 'Point update', needsUpdate: true },
  { id: 'compare-blocks', label: 'Compare block sizes', needsRange: true },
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
  snapshot: SqrtDecompositionSnapshot,
  operation: SqrtDecompositionOperation,
  buildValues: number[] | null,
  blockSize: number | null,
  autoBlockSize: boolean,
  left: number | null,
  right: number | null,
  updateIndex: number | null,
  updateValue: number | null,
): string {
  if (operation === 'build') {
    if (buildValues === null) {
      return 'Enter a comma-separated list (e.g. 2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1)'
    }
    const B = autoBlockSize
      ? defaultBlockSize(buildValues.length)
      : (blockSize ?? defaultBlockSize(buildValues.length))
    return `build([${buildValues.join(', ')}], B=${B}) → ${formatDecompositionSummary(build(buildValues, B))}`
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
  if (operation === 'update') {
    if (updateIndex === null || updateValue === null) {
      return 'Enter an index and a finite new value'
    }
    const result = update(snapshot, updateIndex, updateValue)
    if (!result.ok) {
      return result.error ?? 'Invalid update'
    }
    return `update(${updateIndex}, ${updateValue}) → block ${result.block}`
  }
  if (operation === 'compare-blocks') {
    if (left === null || right === null) {
      return 'Enter a query range to compare block sizes'
    }
    return `compare work for [${left}, ${right}] under several B values (analytical)`
  }
  return 'clear() → empty Square Root Decomposition'
}

/**
 * Interactive Square Root Decomposition playground.
 */
export function SqrtDecompositionVisualization() {
  const [snapshot, setSnapshot] = useState<SqrtDecompositionSnapshot>(() =>
    build(SQRT_DECOMPOSITION_DEFAULT_ARRAY),
  )
  const [operation, setOperation] =
    useState<SqrtDecompositionOperation>('range-sum')
  const [buildInput, setBuildInput] = useState(
    SQRT_DECOMPOSITION_DEFAULT_ARRAY.join(', '),
  )
  const [autoBlockSize, setAutoBlockSize] = useState(true)
  const [blockSizeInput, setBlockSizeInput] = useState(
    String(defaultBlockSize(SQRT_DECOMPOSITION_DEFAULT_ARRAY.length)),
  )
  const [leftInput, setLeftInput] = useState(
    String(SQRT_DECOMPOSITION_DEFAULT_LEFT),
  )
  const [rightInput, setRightInput] = useState(
    String(SQRT_DECOMPOSITION_DEFAULT_RIGHT),
  )
  const [updateIndexInput, setUpdateIndexInput] = useState(
    String(SQRT_DECOMPOSITION_DEFAULT_UPDATE_INDEX),
  )
  const [updateValueInput, setUpdateValueInput] = useState(
    String(SQRT_DECOMPOSITION_DEFAULT_UPDATE_VALUE),
  )

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const buildValues = selected.needsBuildArray
    ? parseNumberList(buildInput)
    : null
  const blockSize = selected.needsBlockSize
    ? parseInteger(blockSizeInput)
    : null
  const left = selected.needsRange ? parseInteger(leftInput) : null
  const right = selected.needsRange ? parseInteger(rightInput) : null
  const updateIndex = selected.needsUpdate
    ? parseInteger(updateIndexInput)
    : null
  const updateValue = selected.needsUpdate
    ? parseNumber(updateValueInput)
    : null

  const buildError =
    selected.needsBuildArray && buildValues === null
      ? 'Use comma- or space-separated finite numbers.'
      : null

  const blockSizeError =
    selected.needsBlockSize &&
    !autoBlockSize &&
    (blockSize === null || blockSize <= 0)
      ? 'Block size must be a positive integer (or use automatic √n).'
      : null

  const rangeError =
    selected.needsRange &&
    (left === null ||
      right === null ||
      !isValidRange(snapshot.values, left ?? -1, right ?? -1))
      ? snapshot.values.length === 0
        ? 'Build a non-empty structure before querying.'
        : `Indices must satisfy 0 ≤ left ≤ right ≤ ${snapshot.values.length - 1}.`
      : null

  const updateError =
    selected.needsUpdate &&
    (updateIndex === null ||
      updateValue === null ||
      !isValidIndex(snapshot.values, updateIndex ?? -1))
      ? snapshot.values.length === 0
        ? 'Build a non-empty structure before updating.'
        : `Index must be an integer in 0…${snapshot.values.length - 1}, and the value must be finite.`
      : null

  const resolvedBuildBlockSize = autoBlockSize
    ? null
    : (blockSize ?? defaultBlockSize(buildValues?.length ?? 0))

  const steps = useMemo(() => {
    switch (operation) {
      case 'build':
        if (buildValues === null) {
          return []
        }
        return buildSqrtDecompositionSteps({
          operation: 'build',
          values: buildValues,
          blockSize: resolvedBuildBlockSize,
        })
      case 'range-sum':
        return buildSqrtDecompositionSteps({
          operation: 'range-sum',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      case 'range-min':
        return buildSqrtDecompositionSteps({
          operation: 'range-min',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      case 'update':
        return buildSqrtDecompositionSteps({
          operation: 'update',
          snapshot,
          index: updateIndex ?? 0,
          value: updateValue ?? 0,
        })
      case 'compare-blocks':
        return buildSqrtDecompositionSteps({
          operation: 'compare-blocks',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      case 'clear':
        return buildSqrtDecompositionSteps({ operation: 'clear' })
      default: {
        const _exhaustive: never = operation
        return _exhaustive
      }
    }
  }, [
    operation,
    buildValues,
    resolvedBuildBlockSize,
    snapshot,
    left,
    right,
    updateIndex,
    updateValue,
  ])

  const indexArray = useMemo(
    () => snapshot.values.map((_, index) => index),
    [snapshot.values],
  )

  const mutating =
    operation === 'build' || operation === 'clear' || operation === 'update'

  const applyFinal = () => {
    if (operation === 'build') {
      if (buildValues === null || blockSizeError) {
        return
      }
      setSnapshot(build(buildValues, resolvedBuildBlockSize))
      return
    }
    if (operation === 'clear') {
      setSnapshot(clear())
      return
    }
    if (operation === 'update') {
      if (updateIndex === null || updateValue === null || updateError) {
        return
      }
      const result = update(snapshot, updateIndex, updateValue)
      if (result.ok) {
        setSnapshot(result.snapshot)
      }
    }
  }

  const resetLesson = () => {
    setSnapshot(build(SQRT_DECOMPOSITION_DEFAULT_ARRAY))
    setOperation('range-sum')
    setBuildInput(SQRT_DECOMPOSITION_DEFAULT_ARRAY.join(', '))
    setAutoBlockSize(true)
    setBlockSizeInput(
      String(defaultBlockSize(SQRT_DECOMPOSITION_DEFAULT_ARRAY.length)),
    )
    setLeftInput(String(SQRT_DECOMPOSITION_DEFAULT_LEFT))
    setRightInput(String(SQRT_DECOMPOSITION_DEFAULT_RIGHT))
    setUpdateIndexInput(String(SQRT_DECOMPOSITION_DEFAULT_UPDATE_INDEX))
    setUpdateValueInput(String(SQRT_DECOMPOSITION_DEFAULT_UPDATE_VALUE))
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
        Square Root Decomposition splits an array into blocks of size ≈ √n,
        stores per-block sum and minimum, and answers inclusive range queries by
        scanning leftover elements plus full-block aggregates. Point updates
        refresh only the affected block.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          {formatDecompositionSummary(snapshot)}
          {' · '}
          array=[{snapshot.values.join(', ')}]
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">
            {previewResult(
              snapshot,
              operation,
              buildValues,
              blockSize,
              autoBlockSize,
              left,
              right,
              updateIndex,
              updateValue,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`sqrt-decomp-${operation}-${snapshot.values.join(',')}-${snapshot.blockSize}-${buildInput}-${blockSizeInput}-${autoBlockSize}-${leftInput}-${rightInput}-${updateIndexInput}-${updateValueInput}`}
        title="Square Root Decomposition in action"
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
                  placeholder="e.g. 2, 4, 1, 7, 3, 6, 8, 5, 9, 2, 4, 1"
                  aria-label="Values to build into a Square Root Decomposition"
                  aria-invalid={buildError ? true : undefined}
                />
                {buildError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {buildError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-body-sm text-muted-foreground">
                    Preprocessing fills each block&apos;s sum and minimum in
                    O(n).
                  </p>
                )}
              </label>
            ) : null}

            {selected.needsBlockSize ? (
              <div className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Button
                    type="button"
                    variant={autoBlockSize ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setAutoBlockSize(true)}
                    aria-pressed={autoBlockSize}
                  >
                    Automatic √n
                  </Button>
                  <Button
                    type="button"
                    variant={!autoBlockSize ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setAutoBlockSize(false)}
                    aria-pressed={!autoBlockSize}
                  >
                    Custom block size
                  </Button>
                </div>
                {!autoBlockSize ? (
                  <label className="block max-w-xs">
                    <span className="text-label text-[0.65rem] tracking-[0.08em]">
                      Block size B
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={blockSizeInput}
                      onChange={(event) => setBlockSizeInput(event.target.value)}
                      className={cn(
                        'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                        'font-mono text-sm text-foreground shadow-sm transition-theme',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        blockSizeError && 'border-rose-500/60',
                      )}
                      placeholder="e.g. 3"
                      aria-label="Custom block size"
                    />
                  </label>
                ) : (
                  <p className="text-body-sm text-muted-foreground">
                    Using B = floor(√n)
                    {buildValues
                      ? ` = ${defaultBlockSize(buildValues.length)}`
                      : ''}
                    .
                  </p>
                )}
                {blockSizeError ? (
                  <p className="text-body-sm text-rose-600 dark:text-rose-400">
                    {blockSizeError}
                  </p>
                ) : null}
              </div>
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
                    placeholder="e.g. 9"
                    aria-label="Range right index"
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
                    value={updateIndexInput}
                    onChange={(event) =>
                      setUpdateIndexInput(event.target.value)
                    }
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      updateError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 4"
                    aria-label="Update index"
                  />
                </label>
                <label className="min-w-0 flex-1">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    New value
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={updateValueInput}
                    onChange={(event) =>
                      setUpdateValueInput(event.target.value)
                    }
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm transition-theme',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      updateError && 'border-rose-500/60',
                    )}
                    placeholder="e.g. 10"
                    aria-label="New value"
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
                Clear removes all values and aggregates. Build again to restore
                the structure.
              </p>
            ) : null}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting array
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {SQRT_DECOMPOSITION_ARRAY_PRESETS.map((preset) => {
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
                        const next = build(preset.values)
                        setSnapshot(next)
                        setBuildInput([...preset.values].join(', '))
                        setBlockSizeInput(String(next.blockSize))
                        setAutoBlockSize(true)
                        if (preset.values.length > 0) {
                          setLeftInput('0')
                          setRightInput(String(preset.values.length - 1))
                          setUpdateIndexInput('0')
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
                  onClick={() => {
                    const random = Array.from({ length: 12 }, () =>
                      Math.floor(Math.random() * 21) - 5,
                    )
                    const next = build(random)
                    setSnapshot(next)
                    setBuildInput(random.join(', '))
                    setBlockSizeInput(String(next.blockSize))
                    setAutoBlockSize(true)
                    setLeftInput('0')
                    setRightInput(String(random.length - 1))
                    setUpdateIndexInput('0')
                  }}
                >
                  Random values
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetLesson}
                >
                  Reset lesson array
                </Button>
              </div>
            </div>

            {mutating ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(
                    buildError || blockSizeError || updateError,
                  )}
                  onClick={applyFinal}
                >
                  Apply result to starting structure
                </Button>
                <p className="mt-1.5 text-body-sm text-muted-foreground">
                  Optional: commit a successful build, update, or clear as the
                  new starting state. Playback never rewrites earlier steps.
                </p>
              </div>
            ) : null}
          </div>
        }
        canvasAddon={(step) => <SqrtDecompositionPanels step={step} />}
      />
    </div>
  )
}
