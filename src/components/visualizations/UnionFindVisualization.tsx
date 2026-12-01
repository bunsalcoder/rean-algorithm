import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  applyDsuOperation,
  buildDsuSteps,
  createDsuSnapshot,
  DSU_DEFAULT_ELEMENTS,
  DSU_OPTIMIZATION_MODES,
  DSU_PRESETS,
  modeToOptions,
  snapshotFromPreset,
  type DsuOperation,
  type DsuOptimizationMode,
  type DsuPresetId,
} from '../../algorithms/graphs/unionFindSteps'
import type { UnionFindSnapshot } from '../../algorithms/graphs/unionFind'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { UnionFindPanels } from './UnionFindPanels'

const OPERATIONS: {
  id: DsuOperation
  label: string
  needsA: boolean
  needsB: boolean
}[] = [
  { id: 'find', label: 'Find', needsA: true, needsB: false },
  { id: 'union', label: 'Union', needsA: true, needsB: true },
  { id: 'connected', label: 'Connected', needsA: true, needsB: true },
  { id: 'inspect', label: 'Inspect', needsA: false, needsB: false },
  { id: 'reset', label: 'Reset', needsA: false, needsB: false },
]

const DEMO_SEQUENCE: readonly (readonly [string, string])[] = [
  ['0', '1'],
  ['2', '3'],
  ['1', '2'],
  ['4', '5'],
]

function serializeForKey(snapshot: UnionFindSnapshot): string {
  return `${snapshot.elements.join('.')}|${JSON.stringify(snapshot.parents)}|${snapshot.pathCompression}|${snapshot.unionStrategy}|${snapshot.components}`
}

function modeFromSnapshot(snapshot: UnionFindSnapshot): DsuOptimizationMode {
  if (!snapshot.pathCompression && snapshot.unionStrategy === 'naive') {
    return 'naive'
  }
  if (snapshot.pathCompression && snapshot.unionStrategy === 'naive') {
    return 'path-compression'
  }
  if (!snapshot.pathCompression && snapshot.unionStrategy === 'rank') {
    return 'union-by-rank'
  }
  if (!snapshot.pathCompression && snapshot.unionStrategy === 'size') {
    return 'union-by-size'
  }
  return 'full'
}

/**
 * Interactive playground for Disjoint Set Union (Union-Find).
 */
export function UnionFindVisualization() {
  const [snapshot, setSnapshot] = useState<UnionFindSnapshot>(() =>
    createDsuSnapshot(DSU_DEFAULT_ELEMENTS, 'full'),
  )
  const [operation, setOperation] = useState<DsuOperation>('union')
  const [elementA, setElementA] = useState('0')
  const [elementB, setElementB] = useState('1')
  const [elementCount, setElementCount] = useState<number>(
    DSU_DEFAULT_ELEMENTS.length,
  )
  const [activePreset, setActivePreset] = useState<DsuPresetId | null>(
    'isolated',
  )
  const [sequenceIndex, setSequenceIndex] = useState(0)

  const mode = modeFromSnapshot(snapshot)
  const selected = OPERATIONS.find((item) => item.id === operation)!

  const steps = useMemo(
    () =>
      buildDsuSteps({
        snapshot,
        operation,
        a: selected.needsA ? elementA : null,
        b: selected.needsB ? elementB : null,
      }),
    [snapshot, operation, elementA, elementB, selected.needsA, selected.needsB],
  )

  const indexArray = useMemo(
    () => snapshot.elements.map((_, index) => index),
    [snapshot.elements],
  )

  const preview = useMemo(() => {
    const result = applyDsuOperation(
      snapshot,
      operation,
      selected.needsA ? elementA : null,
      selected.needsB ? elementB : null,
    )
    return result.message
  }, [snapshot, operation, elementA, elementB, selected.needsA, selected.needsB])

  const changeMode = (next: DsuOptimizationMode) => {
    const options = modeToOptions(next)
    setSnapshot((current) => ({
      ...current,
      pathCompression: options.pathCompression ?? true,
      unionStrategy: options.unionStrategy ?? 'rank',
    }))
    setActivePreset(null)
  }

  const initializeElements = (count: number) => {
    const safe = Math.min(12, Math.max(2, Math.floor(count)))
    const elements = Array.from({ length: safe }, (_, index) => String(index))
    setElementCount(safe)
    setSnapshot(createDsuSnapshot(elements, mode))
    setElementA('0')
    setElementB(safe > 1 ? '1' : '0')
    setActivePreset(null)
    setSequenceIndex(0)
  }

  const loadPreset = (presetId: DsuPresetId) => {
    const preset = DSU_PRESETS.find((item) => item.id === presetId)
    if (!preset) return
    const next = snapshotFromPreset(preset)
    setSnapshot(next)
    setElementCount(next.elements.length)
    setActivePreset(preset.id)
    setSequenceIndex(0)
    if (preset.suggestedOperation) {
      setOperation(preset.suggestedOperation)
    }
    if (preset.suggestedA) setElementA(preset.suggestedA)
    if (preset.suggestedB) setElementB(preset.suggestedB)
  }

  const applyOperation = () => {
    const result = applyDsuOperation(
      snapshot,
      operation,
      selected.needsA ? elementA : null,
      selected.needsB ? elementB : null,
    )
    if (result.ok) {
      setSnapshot(result.snapshot)
      setActivePreset(null)
    }
  }

  const runDemoStep = () => {
    if (sequenceIndex >= DEMO_SEQUENCE.length) {
      setSequenceIndex(0)
      setSnapshot(createDsuSnapshot(DSU_DEFAULT_ELEMENTS, mode))
      setActivePreset('isolated')
      return
    }
    const [a, b] = DEMO_SEQUENCE[sequenceIndex]!
    setOperation('union')
    setElementA(a)
    setElementB(b)
    const result = applyDsuOperation(snapshot, 'union', a, b)
    if (result.ok) {
      setSnapshot(result.snapshot)
      setSequenceIndex(sequenceIndex + 1)
      setActivePreset(null)
    }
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
        Disjoint Set Union keeps elements in non-overlapping groups. Each
        element points to a parent; roots represent their set.{' '}
        <span className="font-mono">find</span> climbs to the root,{' '}
        <span className="font-mono">union</span> merges two sets, and{' '}
        <span className="font-mono">connected</span> compares roots. This is the
        same structure used in{' '}
        <Link className="underline underline-offset-2" to="/learn/cycle-detection">
          Cycle Detection
        </Link>{' '}
        and{' '}
        <Link
          className="underline underline-offset-2"
          to="/learn/minimum-spanning-tree"
        >
          Kruskal’s MST
        </Link>
        .
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          Elements:{' '}
          <span className="font-mono text-foreground">
            [{snapshot.elements.join(', ')}]
          </span>
          {' · '}
          Components:{' '}
          <span className="font-mono text-foreground">
            {snapshot.components}
          </span>
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">{preview}</span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`dsu-${operation}-${serializeForKey(snapshot)}-${elementA}-${elementB}`}
        title="Union-Find in action"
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

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {selected.needsA ? (
                <label className="block min-w-[6rem]">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Element A
                  </span>
                  <select
                    value={elementA}
                    onChange={(event) => setElementA(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    )}
                    aria-label="First element"
                  >
                    {snapshot.elements.map((element) => (
                      <option key={element} value={element}>
                        {element}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {selected.needsB ? (
                <label className="block min-w-[6rem]">
                  <span className="text-label text-[0.65rem] tracking-[0.08em]">
                    Element B
                  </span>
                  <select
                    value={elementB}
                    onChange={(event) => setElementB(event.target.value)}
                    className={cn(
                      'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                      'font-mono text-sm text-foreground shadow-sm',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    )}
                    aria-label="Second element"
                  >
                    {snapshot.elements.map((element) => (
                      <option key={element} value={element}>
                        {element}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Optimization mode
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {DSU_OPTIMIZATION_MODES.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={mode === item.id ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => changeMode(item.id)}
                    aria-pressed={mode === item.id}
                    title={item.description}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
              <p className="mt-1.5 text-body-sm text-muted-foreground">
                {DSU_OPTIMIZATION_MODES.find((item) => item.id === mode)
                  ?.description}
              </p>
            </div>

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Presets
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {DSU_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    variant={activePreset === preset.id ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => loadPreset(preset.id)}
                    aria-pressed={activePreset === preset.id}
                    title={preset.description}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:flex-wrap">
              <label className="block min-w-[8rem]">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Element count
                </span>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={elementCount}
                  onChange={(event) =>
                    setElementCount(Number(event.target.value) || 2)
                  }
                  className={cn(
                    'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                    'font-mono text-sm text-foreground shadow-sm',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  )}
                  aria-label="Number of elements"
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => initializeElements(elementCount)}
              >
                Initialize / reset structure
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={applyOperation}
              >
                Apply to structure
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={runDemoStep}
              >
                {sequenceIndex >= DEMO_SEQUENCE.length
                  ? 'Restart demo sequence'
                  : `Demo union ${sequenceIndex + 1}/${DEMO_SEQUENCE.length}`}
              </Button>
            </div>

            <p className="text-body-sm text-muted-foreground">
              Playback scrubs immutable snapshots — historical frames never
              mutate. Use <strong className="font-medium">Apply</strong> to
              commit find compression or a successful union into the starting
              forest. The demo sequence runs{' '}
              <span className="font-mono">
                union(0,1) → union(2,3) → union(1,2) → union(4,5)
              </span>
              .
            </p>
          </div>
        }
        canvasAddon={(step) => <UnionFindPanels step={step} />}
      />
    </div>
  )
}
