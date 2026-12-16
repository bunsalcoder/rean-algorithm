import { useMemo, useState } from 'react'
import {
  COORDINATE_COMPRESSION_ARRAY_PRESETS,
  COORDINATE_COMPRESSION_DEFAULT,
  compressWithMapping,
  formatCompressionSummary,
  lowerBound,
  restoreValue,
  upperBound,
} from '../../algorithms/data-structures/coordinateCompression'
import {
  buildCoordinateCompressionSteps,
  type CoordinateCompressionOperation,
} from '../../algorithms/data-structures/coordinateCompressionSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { CoordinateCompressionPanels } from './CoordinateCompressionPanels'

const OPERATIONS: {
  id: CoordinateCompressionOperation
  label: string
}[] = [
  { id: 'compress', label: 'Compress' },
  { id: 'lower-bound', label: 'Lower bound' },
  { id: 'upper-bound', label: 'Upper bound' },
  { id: 'restore', label: 'Restore' },
  { id: 'clear', label: 'Clear' },
]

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

function parseInteger(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return null
  }
  return value
}

function previewResult(
  operation: CoordinateCompressionOperation,
  values: number[] | null,
  target: number | null,
  restoreIndex: number | null,
): string {
  if (operation === 'clear') {
    return 'clear() → empty playground'
  }
  if (values === null) {
    return 'Enter a comma-separated array'
  }
  if (operation === 'compress') {
    return formatCompressionSummary(compressWithMapping(values))
  }
  const mapping = compressWithMapping(values)
  if (operation === 'lower-bound') {
    if (target === null) {
      return 'Enter a target for lowerBound'
    }
    return `lowerBound(${target}) → ${lowerBound(mapping.sortedUnique, target)}`
  }
  if (operation === 'upper-bound') {
    if (target === null) {
      return 'Enter a target for upperBound'
    }
    return `upperBound(${target}) → ${upperBound(mapping.sortedUnique, target)}`
  }
  if (restoreIndex === null) {
    return 'Enter a compressed index to restore'
  }
  const restored = restoreValue(mapping, restoreIndex)
  return restored === null
    ? `restoreValue(${restoreIndex}) → null (out of range)`
    : `restoreValue(${restoreIndex}) → ${restored}`
}

/**
 * Interactive Coordinate Compression playground.
 */
export function CoordinateCompressionVisualization() {
  const [operation, setOperation] =
    useState<CoordinateCompressionOperation>('compress')
  const [arrayInput, setArrayInput] = useState(
    COORDINATE_COMPRESSION_DEFAULT.join(', '),
  )
  const [targetInput, setTargetInput] = useState('8')
  const [restoreIndexInput, setRestoreIndexInput] = useState('3')

  const values = parseNumberList(arrayInput)
  const target = parseInteger(targetInput)
  const restoreIndex = parseInteger(restoreIndexInput)

  const arrayError =
    values === null ? 'Use comma- or space-separated finite numbers.' : null
  const targetError =
    (operation === 'lower-bound' || operation === 'upper-bound') &&
    target === null
      ? 'Target must be an integer.'
      : null
  const restoreError =
    operation === 'restore' && restoreIndex === null
      ? 'Restore index must be an integer.'
      : null

  const steps = useMemo(() => {
    if (operation === 'clear') {
      return buildCoordinateCompressionSteps({ operation: 'clear' })
    }
    if (values === null) {
      return []
    }
    if (operation === 'compress') {
      return buildCoordinateCompressionSteps({
        operation: 'compress',
        values,
      })
    }
    if (operation === 'lower-bound' || operation === 'upper-bound') {
      if (target === null) {
        return []
      }
      return buildCoordinateCompressionSteps({
        operation,
        values,
        target,
      })
    }
    if (restoreIndex === null) {
      return []
    }
    return buildCoordinateCompressionSteps({
      operation: 'restore',
      values,
      index: restoreIndex,
    })
  }, [operation, values, target, restoreIndex])

  const preview = previewResult(operation, values, target, restoreIndex)

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2',
          'text-body-sm text-violet-950 dark:text-violet-100',
        )}
        role="note"
      >
        Coordinate compression rewrites large or sparse values as compact ranks.
        Ordering and duplicates are preserved; numerical distances are not. The
        lesson example maps [1000000000, −50, 500, 1000000000, 7] → [3, 0, 2, 3,
        1].
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">Operation</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {OPERATIONS.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={operation === item.id ? 'primary' : 'secondary'}
              onClick={() => setOperation(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="text-label text-[0.65rem] tracking-[0.08em]">
            Custom input array
          </span>
          <input
            type="text"
            value={arrayInput}
            onChange={(event) => setArrayInput(event.target.value)}
            className={cn(
              'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
              'text-foreground shadow-sm transition-theme',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            )}
            placeholder="1000000000, -50, 500, 1000000000, 7"
            spellCheck={false}
          />
        </label>
        {arrayError ? (
          <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
            {arrayError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {COORDINATE_COMPRESSION_ARRAY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setArrayInput(preset.values.join(', '))}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        {(operation === 'lower-bound' || operation === 'upper-bound') && (
          <label className="mt-4 block max-w-xs">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Bound target
            </span>
            <input
              type="text"
              value={targetInput}
              onChange={(event) => setTargetInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              spellCheck={false}
            />
            {targetError ? (
              <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                {targetError}
              </p>
            ) : null}
          </label>
        )}

        {operation === 'restore' && (
          <label className="mt-4 block max-w-xs">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Compressed index to restore
            </span>
            <input
              type="text"
              value={restoreIndexInput}
              onChange={(event) => setRestoreIndexInput(event.target.value)}
              className={cn(
                'mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm',
                'text-foreground shadow-sm transition-theme',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
              spellCheck={false}
            />
            {restoreError ? (
              <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                {restoreError}
              </p>
            ) : null}
          </label>
        )}

        <p className="mt-3 text-body-sm text-muted-foreground" aria-live="polite">
          Preview:{' '}
          <span className="font-mono text-foreground">{preview}</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Exact integer ranks assume safe integers (
          <span className="font-mono">Number.isSafeInteger</span>). Values
          outside that range can lose precision in JavaScript{' '}
          <span className="font-mono">number</span>.
        </p>
      </div>

      <AlgorithmVisualizer
        key={`coordinate-compression-${operation}-${arrayInput}-${targetInput}-${restoreIndexInput}`}
        title="Coordinate Compression in action"
        category="Data Structures"
        array={values ?? []}
        steps={steps}
        hideArray
        showFullscreen
        showStepMeta={false}
        canvasAddon={(step) => <CoordinateCompressionPanels step={step} />}
      />
    </div>
  )
}
