import { useMemo, useState } from 'react'
import {
  clear,
  createEmpty,
  deleteValue,
  formatTree,
  height,
  insert,
  isValidRedBlackTree,
  RB_ARRAY_PRESETS,
  RB_DEFAULT_VALUES,
  rootBlackHeight,
  search,
  size,
  snapshotFromArray,
  type RBTreeSnapshot,
} from '../../algorithms/data-structures/redBlackTree'
import {
  buildRBTreeSteps,
  type RBTreeOperation,
} from '../../algorithms/data-structures/redBlackTreeSteps'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { RedBlackTreePanels } from './RedBlackTreePanels'

const OPERATIONS: {
  id: RBTreeOperation
  label: string
  needsValue: boolean
}[] = [
  { id: 'insert', label: 'Insert', needsValue: true },
  { id: 'delete', label: 'Delete', needsValue: true },
  { id: 'search', label: 'Search', needsValue: true },
  { id: 'rotate-left', label: 'Left rot', needsValue: false },
  { id: 'rotate-right', label: 'Right rot', needsValue: false },
  { id: 'rotate-left-right', label: 'LR demo', needsValue: false },
  { id: 'rotate-right-left', label: 'RL demo', needsValue: false },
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

function valuesEqual(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) {
    return false
  }
  const a = [...left].sort((x, y) => x - y)
  const b = [...right].sort((x, y) => x - y)
  return a.every((value, index) => value === b[index])
}

function previewResult(
  snapshot: RBTreeSnapshot,
  operation: RBTreeOperation,
  value: number | null,
): string {
  if (operation === 'insert') {
    if (value === null) {
      return 'Enter a number to preview'
    }
    const result = insert(snapshot, value)
    return result.inserted
      ? `insert(${value}) → inserted + fix-up`
      : `insert(${value}) → duplicate ignored`
  }
  if (operation === 'search') {
    if (value === null) {
      return 'Enter a number to preview'
    }
    return search(snapshot, value).found
      ? `search(${value}) → found`
      : `search(${value}) → not found`
  }
  if (operation === 'delete') {
    if (value === null) {
      return 'Enter a number to preview'
    }
    const result = deleteValue(snapshot, value)
    return result.deleted
      ? `delete(${value}) → ${result.caseKind} + fix-up`
      : `delete(${value}) → not found`
  }
  if (operation === 'rotate-left') {
    return 'Demo sequence [10, 20, 30]'
  }
  if (operation === 'rotate-right') {
    return 'Demo sequence [30, 20, 10]'
  }
  if (operation === 'rotate-left-right') {
    return 'Demo sequence [30, 10, 20]'
  }
  return 'Demo sequence [10, 30, 20]'
}

/**
 * Interactive playground for Red-Black insert, delete, search, and rotations.
 */
export function RedBlackTreeVisualization() {
  const [snapshot, setSnapshot] = useState<RBTreeSnapshot>(() =>
    snapshotFromArray(RB_DEFAULT_VALUES),
  )
  const [operation, setOperation] = useState<RBTreeOperation>('insert')
  const [valueInput, setValueInput] = useState('25')

  const selected = OPERATIONS.find((item) => item.id === operation)!
  const value = selected.needsValue ? parseNumber(valueInput) : null
  const valueError =
    selected.needsValue && value === null
      ? 'Enter a finite number (0 and negatives are valid).'
      : null

  const steps = useMemo(
    () => buildRBTreeSteps(snapshot, operation, value),
    [snapshot, operation, value],
  )

  const indexArray = useMemo(
    () => snapshot.nodes.map((_, index) => index),
    [snapshot.nodes],
  )

  const mutating = operation === 'insert' || operation === 'delete'
  const rotationDemo = operation.startsWith('rotate-')

  const applyFinalTree = () => {
    if (operation === 'insert') {
      if (value === null) {
        return
      }
      setSnapshot(insert(snapshot, value).snapshot)
      return
    }
    if (operation === 'delete') {
      if (value === null) {
        return
      }
      const result = deleteValue(snapshot, value)
      if (result.deleted) {
        setSnapshot(result.snapshot)
      }
    }
  }

  const applyRotationDemoResult = () => {
    if (operation === 'rotate-left') {
      setSnapshot(snapshotFromArray([10, 20, 30]))
      return
    }
    if (operation === 'rotate-right') {
      setSnapshot(snapshotFromArray([30, 20, 10]))
      return
    }
    if (operation === 'rotate-left-right') {
      setSnapshot(snapshotFromArray([30, 10, 20]))
      return
    }
    if (operation === 'rotate-right-left') {
      setSnapshot(snapshotFromArray([10, 30, 20]))
    }
  }

  const resetTree = () => {
    setSnapshot(snapshotFromArray(RB_DEFAULT_VALUES))
    setOperation('insert')
    setValueInput('25')
  }

  const bh = rootBlackHeight(snapshot)

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2',
          'text-body-sm text-sky-950 dark:text-sky-100',
        )}
        role="note"
      >
        A Red-Black tree is a self-balancing BST. Nodes are red or black; NIL
        leaves are conceptual black sentinels. After insert (new node red) or
        delete, recoloring and rotations restore the five Red-Black properties
        so height stays O(log n). Default demo: 10 → 20 → 30. Duplicates are
        ignored.
      </p>

      <div className="rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <p className="text-body-sm text-muted-foreground" aria-live="polite">
          Inorder:{' '}
          <span className="font-mono text-foreground">
            {formatTree(snapshot)}
          </span>
          {' · '}
          size={size(snapshot)}
          {' · '}
          height={height(snapshot)}
          {' · '}
          bh={bh ?? '—'}
          {' · '}
          valid={isValidRedBlackTree(snapshot) ? 'yes' : 'no'}
          {' · '}
          Preview:{' '}
          <span className="font-mono text-foreground">
            {previewResult(snapshot, operation, value)}
          </span>
        </p>
      </div>

      <AlgorithmVisualizer
        key={`rb-${operation}-${serializeForKey(snapshot)}-${valueInput}`}
        title="Red-Black tree in action"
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
                    onClick={() => {
                      setOperation(item.id)
                      if (item.id.startsWith('rotate-')) {
                        setSnapshot(createEmpty())
                      }
                    }}
                    aria-pressed={operation === item.id}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {selected.needsValue ? (
              <label className="block min-w-0 max-w-xs">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Value
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={valueInput}
                  onChange={(event) => setValueInput(event.target.value)}
                  className={cn(
                    'mt-1.5 h-10 w-full rounded-md border border-border bg-surface px-3',
                    'font-mono text-sm text-foreground shadow-sm transition-theme',
                    'placeholder:text-muted-foreground',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    valueError && 'border-rose-500/60',
                  )}
                  placeholder="e.g. 25"
                  aria-label="Red-Black operation value"
                  aria-invalid={valueError ? true : undefined}
                />
                {valueError ? (
                  <p className="mt-1.5 text-body-sm text-rose-600 dark:text-rose-400">
                    {valueError}
                  </p>
                ) : null}
              </label>
            ) : (
              <p className="text-body-sm text-muted-foreground">
                Rotation demos start from an empty tree and insert a short
                sequence that triggers recoloring and/or rotations. Use
                previous / next / play to watch each fix-up step.
              </p>
            )}

            <div>
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Starting tree
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {RB_ARRAY_PRESETS.map((preset) => {
                  const selectedPreset = valuesEqual(
                    snapshotFromArray(preset.values).nodes.map((n) => n.value),
                    snapshot.nodes.map((n) => n.value),
                  )
                  return (
                    <Button
                      key={preset.id}
                      type="button"
                      variant={selectedPreset ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() =>
                        setSnapshot(snapshotFromArray(preset.values))
                      }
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
                  onClick={() => setSnapshot(clear(snapshot))}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetTree}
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
                  disabled={Boolean(valueError)}
                  onClick={applyFinalTree}
                >
                  Apply result to starting tree
                </Button>
                <p className="mt-1.5 text-body-sm text-muted-foreground">
                  Optional: commit a successful insert or delete as the new
                  starting tree. Playback never mutates historical steps.
                </p>
              </div>
            ) : null}

            {rotationDemo ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={applyRotationDemoResult}
                >
                  Apply demo result as starting tree
                </Button>
              </div>
            ) : null}
          </div>
        }
        canvasAddon={(step) => <RedBlackTreePanels step={step} />}
      />
    </div>
  )
}

function serializeForKey(snapshot: RBTreeSnapshot): string {
  return `${snapshot.rootId ?? 'null'}:${snapshot.nextIdCounter}:${snapshot.nodes
    .map(
      (node) =>
        `${node.id}=${node.value}:${node.color}>${node.leftId ?? ''}/${node.rightId ?? ''}^${node.parentId ?? ''}`,
    )
    .join('|')}`
}
