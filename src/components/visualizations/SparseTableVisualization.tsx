import { useMemo, useState } from 'react'
import {
  SPARSE_TABLE_ARRAY_PRESETS,
  SPARSE_TABLE_DEFAULT_ARRAY,
  SPARSE_TABLE_DEFAULT_LEFT,
  SPARSE_TABLE_DEFAULT_RIGHT,
  build,
  clear,
  formatTableSummary,
  getLevels,
  isValidRange,
  kindLabel,
  query,
  withKind,
  type SparseTableKind,
  type SparseTableSnapshot,
} from '../../algorithms/data-structures/sparseTable'
import {
  buildSparseTableSteps,
  type SparseTableOperation,
} from '../../algorithms/data-structures/sparseTableSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { SparseTablePanels } from './SparseTablePanels'

const OPERATIONS: {
  id: SparseTableOperation
  label: string
  needsRange?: boolean
  needsBuildArray?: boolean
  needsInspectLevel?: boolean
}[] = [
  { id: 'build', label: 'Build table', needsBuildArray: true },
  { id: 'query', label: 'Range query', needsRange: true },
  { id: 'inspect', label: 'Inspect levels', needsInspectLevel: true },
  { id: 'clear', label: 'Clear' },
]

const KINDS: { id: SparseTableKind; label: string }[] = [
  { id: 'min', label: 'Min' },
  { id: 'max', label: 'Max' },
  { id: 'gcd', label: 'GCD' },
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
  snapshot: SparseTableSnapshot,
  operation: SparseTableOperation,
  buildValues: number[] | null,
  left: number | null,
  right: number | null,
  inspectLevel: number | null,
): string {
  if (operation === 'build') {
    if (buildValues === null) {
      return 'Enter a comma-separated list (e.g. 4, 6, 1, 5, 7, 3, 2, 8)'
    }
    return `build([${buildValues.join(', ')}]) → ${formatTableSummary(build(buildValues, snapshot.kind))}`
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
  if (operation === 'inspect') {
    const levels = getLevels(snapshot)
    if (levels === 0) {
      return 'Build a non-empty table before inspecting levels'
    }
    const level = inspectLevel ?? 0
    return `inspect level ${Math.max(0, Math.min(level, levels - 1))} of ${levels}`
  }
  return 'clear() → empty Sparse Table'
}

/**
 * Interactive Sparse Table playground with synchronized array + level views.
 */
export function SparseTableVisualization() {
  const [kind, setKind] = useState<SparseTableKind>('min')
  const [snapshot, setSnapshot] = useState<SparseTableSnapshot>(() =>
    build(SPARSE_TABLE_DEFAULT_ARRAY, 'min'),
  )
  const [operation, setOperation] = useState<SparseTableOperation>('query')
  const [buildInput, setBuildInput] = useState(
    SPARSE_TABLE_DEFAULT_ARRAY.join(', '),
  )
  const [leftInput, setLeftInput] = useState(String(SPARSE_TABLE_DEFAULT_LEFT))
  const [rightInput, setRightInput] = useState(
    String(SPARSE_TABLE_DEFAULT_RIGHT),
  )
  const [inspectLevelInput, setInspectLevelInput] = useState('0')

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const buildValues = selected.needsBuildArray
    ? parseNumberList(buildInput)
    : null
  const left = selected.needsRange ? parseInteger(leftInput) : null
  const right = selected.needsRange ? parseInteger(rightInput) : null
  const inspectLevel = selected.needsInspectLevel
    ? parseInteger(inspectLevelInput)
    : null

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
        ? 'Build a non-empty table before querying.'
        : `Indices must satisfy 0 ≤ left ≤ right ≤ ${snapshot.values.length - 1}.`
      : null

  const inspectError =
    selected.needsInspectLevel &&
    (inspectLevel === null ||
      inspectLevel < 0 ||
      (getLevels(snapshot) > 0 && inspectLevel >= getLevels(snapshot)))
      ? getLevels(snapshot) === 0
        ? 'Build a non-empty table before inspecting.'
        : `Level must be an integer in 0…${getLevels(snapshot) - 1}.`
      : null

  const steps = useMemo(() => {
    switch (operation) {
      case 'build':
        if (buildValues === null) {
          return []
        }
        return buildSparseTableSteps({
          operation: 'build',
          values: buildValues,
          kind,
        })
      case 'query':
        return buildSparseTableSteps({
          operation: 'query',
          snapshot,
          left: left ?? 0,
          right: right ?? 0,
        })
      case 'inspect':
        return buildSparseTableSteps({
          operation: 'inspect',
          snapshot,
          level: inspectLevel ?? 0,
        })
      case 'clear':
        return buildSparseTableSteps({ operation: 'clear', kind })
      default: {
        const _exhaustive: never = operation
        return _exhaustive
      }
    }
  }, [operation, buildValues, snapshot, left, right, inspectLevel, kind])

  const indexArray = useMemo(
    () => snapshot.values.map((_, index) => index),
    [snapshot.values],
  )

  const mutating = operation === 'build' || operation === 'clear'

  const applyFinal = () => {
    if (operation === 'build') {
      if (buildValues === null) {
        return
      }
      setSnapshot(build(buildValues, kind))
      return
    }
    if (operation === 'clear') {
      setSnapshot(clear(kind))
    }
  }

  const resetLesson = () => {
    setKind('min')
    setSnapshot(build(SPARSE_TABLE_DEFAULT_ARRAY, 'min'))
    setOperation('query')
    setBuildInput(SPARSE_TABLE_DEFAULT_ARRAY.join(', '))
    setLeftInput(String(SPARSE_TABLE_DEFAULT_LEFT))
    setRightInput(String(SPARSE_TABLE_DEFAULT_RIGHT))
    setInspectLevelInput('0')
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
        A Sparse Table precomputes power-of-two intervals for static idempotent
        aggregates (min, max, gcd). After O(n log n) preprocessing, inclusive
        queries use two overlapping intervals in O(1). The structure does not
        support updates — rebuild after any change.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          {formatTableSummary(snapshot)}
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
              inspectLevel,
            )}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`sparse-table-${operation}-${kind}-${snapshot.values.join(',')}-${buildInput}-${leftInput}-${rightInput}-${inspectLevelInput}`}
        title="Sparse Table in action"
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
                Aggregate
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {KINDS.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={kind === item.id ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setKind(item.id)
                      setSnapshot((current) => withKind(current, item.id))
                    }}
                    aria-pressed={kind === item.id}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
              <p className="mt-1.5 text-body-sm text-muted-foreground">
                Current merge: {kindLabel(kind)}. Sum is not supported — it is
                not idempotent under overlapping intervals.
              </p>
            </div>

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
                  placeholder="e.g. 4, 6, 1, 5, 7, 3, 2, 8"
                  aria-label="Values to build into a Sparse Table"
                  aria-invalid={buildError ? true : undefined}
                />
                {buildError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {buildError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-body-sm text-muted-foreground">
                    O(n log n) preprocessing fills each power-of-two level from
                    the previous one.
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
              </div>
            ) : null}

            {selected.needsInspectLevel ? (
              <label className="block max-w-xs">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Focus level (playback still walks all levels)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inspectLevelInput}
                  onChange={(event) => setInspectLevelInput(event.target.value)}
                  className={cn(
                    'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                    'font-mono text-sm text-foreground shadow-sm transition-theme',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    inspectError && 'border-rose-500/60',
                  )}
                  placeholder="e.g. 0"
                  aria-label="Inspect level"
                />
              </label>
            ) : null}

            {rangeError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {rangeError}
              </p>
            ) : null}
            {inspectError ? (
              <p className="text-body-sm text-rose-600 dark:text-rose-400">
                {inspectError}
              </p>
            ) : null}

            {!selected.needsBuildArray &&
            !selected.needsRange &&
            !selected.needsInspectLevel ? (
              <p className="text-body-sm text-muted-foreground">
                Clear removes all levels. Build again to restore the table.
              </p>
            ) : null}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting array
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {SPARSE_TABLE_ARRAY_PRESETS.map((preset) => {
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
                          setInspectLevelInput('0')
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
                    const random = Array.from({ length: 8 }, () =>
                      Math.floor(Math.random() * 21) - 5,
                    )
                    setSnapshot(build(random, kind))
                    setBuildInput(random.join(', '))
                    setLeftInput('0')
                    setRightInput('7')
                    setInspectLevelInput('0')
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
                  Reset lesson table
                </Button>
              </div>
            </div>

            {mutating ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(buildError)}
                  onClick={applyFinal}
                >
                  Apply result to starting table
                </Button>
                <p className="mt-1.5 text-body-sm text-muted-foreground">
                  Optional: commit a successful build/clear as the new starting
                  table. Playback never rewrites earlier steps.
                </p>
              </div>
            ) : null}
          </div>
        }
        canvasAddon={(step) => <SparseTablePanels step={step} />}
      />
    </div>
  )
}
