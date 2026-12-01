import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  addEdge,
  addVertex,
  getEdges,
  getVertices,
  removeEdge,
  removeVertex,
  snapshotFromSeed,
  withMode,
  type GraphSnapshot,
  type VertexId,
} from '../../algorithms/data-structures/graph'
import { buildKruskalSteps, kruskal } from '../../algorithms/graphs/kruskal'
import {
  MST_PRESETS,
  type MstAlgorithm,
  type MstPreset,
} from '../../algorithms/graphs/mstShared'
import { buildPrimSteps, prim } from '../../algorithms/graphs/prim'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { autoLayoutPositions, type GraphPositions } from './graphLayout'
import { MinimumSpanningTreePanels } from './MinimumSpanningTreePanels'

const inputClassName = cn(
  'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2',
  'text-sm text-foreground shadow-sm transition-theme',
  'placeholder:text-muted-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
)

const ALGORITHMS: readonly { id: MstAlgorithm; label: string }[] = [
  { id: 'kruskal', label: "Kruskal's" },
  { id: 'prim', label: "Prim's" },
]

function feedbackClass(kind: 'ok' | 'error' | 'info'): string {
  if (kind === 'error') {
    return 'border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-100'
  }
  if (kind === 'ok') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
  }
  return 'border-border bg-muted/40 text-muted-foreground'
}

function Fieldset({
  legend,
  children,
}: {
  legend: string
  children: ReactNode
}) {
  return (
    <fieldset>
      <legend className="text-label text-[0.65rem] tracking-[0.08em]">
        {legend}
      </legend>
      <div className="mt-2 space-y-2">{children}</div>
    </fieldset>
  )
}

function graphSignature(
  snapshot: GraphSnapshot,
  algorithm: MstAlgorithm,
  start: string,
): string {
  const edges = getEdges(snapshot)
    .map((edge) => `${edge.from}->${edge.to}:${edge.weight}`)
    .join(',')
  return `${algorithm}:${start}:${snapshot.directed ? 'd' : 'u'}:${snapshot.vertices.join('|')}:${edges}`
}

function retainVertex(
  vertices: readonly string[],
  current: string,
  fallbackIndex: number,
): string {
  if (vertices.includes(current)) return current
  return vertices[fallbackIndex] ?? vertices[0] ?? ''
}

/**
 * Interactive MST playground: edit a weighted undirected graph, compare
 * Kruskal and Prim, and scrub immutable algorithm snapshots.
 */
export function MinimumSpanningTreeVisualization() {
  const initial = MST_PRESETS[0]!
  const [algorithm, setAlgorithm] = useState<MstAlgorithm>(
    initial.suggestedAlgorithm,
  )
  const [snapshot, setSnapshot] = useState<GraphSnapshot>(() =>
    snapshotFromSeed(initial.seed),
  )
  const [positions, setPositions] = useState<GraphPositions>(() => ({
    ...initial.layout,
  }))
  const [startVertex, setStartVertex] = useState(initial.startVertex)
  const [activePreset, setActivePreset] = useState(initial.id)
  const [vertexInput, setVertexInput] = useState('')
  const [selectedVertex, setSelectedVertex] = useState<VertexId | null>(
    initial.seed.vertices[0] ?? null,
  )
  const [fromInput, setFromInput] = useState(initial.seed.vertices[0] ?? '')
  const [toInput, setToInput] = useState(initial.seed.vertices[1] ?? '')
  const [weightInput, setWeightInput] = useState('1')
  const [message, setMessage] = useState<{
    kind: 'ok' | 'error' | 'info'
    text: string
  }>({
    kind: 'info',
    text: 'Compare Kruskal (global edge sort + Union-Find) with Prim (grow a tree from a start vertex + priority queue) on the same graph.',
  })

  const vertices = useMemo(() => getVertices(snapshot), [snapshot])
  const signature = graphSignature(snapshot, algorithm, startVertex)
  const steps = useMemo(() => {
    if (algorithm === 'kruskal') return buildKruskalSteps(snapshot)
    return buildPrimSteps(snapshot, startVertex)
  }, [algorithm, snapshot, startVertex])
  const result = useMemo(() => {
    if (algorithm === 'kruskal') return kruskal(snapshot)
    return prim(snapshot, { start: startVertex })
  }, [algorithm, snapshot, startVertex])

  const applySnapshot = (next: GraphSnapshot, layout?: GraphPositions) => {
    const nextVertices = getVertices(next)
    setSnapshot(next)
    setPositions(autoLayoutPositions(nextVertices, layout ?? positions))
    setStartVertex((current) => retainVertex(nextVertices, current, 0))
    setSelectedVertex((current) =>
      current && nextVertices.includes(current)
        ? current
        : (nextVertices[0] ?? null),
    )
    setFromInput((current) => retainVertex(nextVertices, current, 0))
    setToInput((current) =>
      retainVertex(nextVertices, current, Math.min(1, nextVertices.length - 1)),
    )
  }

  const loadPreset = (preset: MstPreset) => {
    const next = snapshotFromSeed(preset.seed)
    const nextVertices = getVertices(next)
    setActivePreset(preset.id)
    setAlgorithm(preset.suggestedAlgorithm)
    setSnapshot(next)
    setPositions(autoLayoutPositions(nextVertices, { ...preset.layout }))
    setStartVertex(preset.startVertex)
    setSelectedVertex(nextVertices[0] ?? null)
    setFromInput(nextVertices[0] ?? '')
    setToInput(nextVertices[1] ?? nextVertices[0] ?? '')
    setWeightInput('1')
    setMessage({ kind: 'ok', text: preset.description })
  }

  const handleAlgorithmChange = (next: MstAlgorithm) => {
    setAlgorithm(next)
    setMessage({
      kind: 'info',
      text:
        next === 'kruskal'
          ? "Kruskal sorts every edge by weight and uses Union-Find to reject cycle-forming edges."
          : "Prim grows one tree from the start vertex using a min priority queue of candidate edges.",
    })
  }

  const handleModeChange = (directed: boolean) => {
    const next = withMode(snapshot, { directed, weighted: true })
    applySnapshot(next)
    setActivePreset('custom')
    setMessage({
      kind: directed ? 'error' : 'info',
      text: directed
        ? 'MST algorithms require an undirected graph. Directed mode will be rejected until you switch back.'
        : 'Undirected weighted mode. Kruskal and Prim can both run.',
    })
  }

  const handleAddVertex = () => {
    const add = addVertex(snapshot, vertexInput)
    if (!add.ok) {
      setMessage({
        kind: 'error',
        text: add.reason ?? 'Could not add that vertex.',
      })
      return
    }
    if (!add.changed) {
      setMessage({
        kind: 'info',
        text: `"${vertexInput.trim()}" is already in the graph.`,
      })
      return
    }
    const id = vertexInput.trim()
    applySnapshot(add.snapshot)
    setSelectedVertex(id)
    setVertexInput('')
    setActivePreset('custom')
    setMessage({ kind: 'ok', text: `Added vertex ${id}.` })
  }

  const handleRemoveVertex = () => {
    if (!selectedVertex) {
      setMessage({ kind: 'error', text: 'Choose a vertex to remove.' })
      return
    }
    const removed = removeVertex(snapshot, selectedVertex)
    if (!removed.ok) {
      setMessage({
        kind: 'error',
        text: removed.reason ?? 'Could not remove that vertex.',
      })
      return
    }
    const id = selectedVertex
    applySnapshot(removed.snapshot)
    setActivePreset('custom')
    setMessage({
      kind: 'ok',
      text: `Removed ${id} and every edge that touched it.`,
    })
  }

  const parseWeight = (): number | null => {
    const trimmed = weightInput.trim()
    if (!trimmed) return null
    const value = Number(trimmed)
    if (!Number.isFinite(value)) return null
    return value
  }

  const handleAddEdge = () => {
    const weight = parseWeight()
    if (weight === null) {
      setMessage({
        kind: 'error',
        text: 'Enter a finite edge weight (negative values are allowed).',
      })
      return
    }
    const added = addEdge(snapshot, fromInput, toInput, weight)
    if (!added.ok) {
      setMessage({
        kind: 'error',
        text: added.reason ?? 'Could not add that edge.',
      })
      return
    }
    applySnapshot(withMode(added.snapshot, { weighted: true }))
    setActivePreset('custom')
    setMessage({
      kind: added.changed ? 'ok' : 'info',
      text: added.changed
        ? `Added ${fromInput.trim()} — ${toInput.trim()} with weight ${weight}.`
        : 'That edge is already there (weight updated if the graph allows).',
    })
  }

  const handleRemoveEdge = () => {
    const removed = removeEdge(snapshot, fromInput, toInput)
    if (!removed.ok) {
      setMessage({
        kind: 'error',
        text: removed.reason ?? 'That edge is not in the graph.',
      })
      return
    }
    applySnapshot(removed.snapshot)
    setActivePreset('custom')
    setMessage({
      kind: 'ok',
      text: `Removed ${fromInput.trim()} — ${toInput.trim()}.`,
    })
  }

  const comparison = useMemo(() => {
    if (snapshot.directed) return null
    const k = kruskal(snapshot)
    const p = prim(snapshot, { start: startVertex })
    return { k, p }
  }, [snapshot, startVertex])

  const editor = (
    <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
      <div>
        <p className="text-label text-[0.65rem] tracking-[0.08em]">Algorithm</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {ALGORITHMS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={algorithm === item.id ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => handleAlgorithmChange(item.id)}
              aria-pressed={algorithm === item.id}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {algorithm === 'prim' ? (
        <label className="block min-w-0">
          <span className="text-label text-[0.65rem] tracking-[0.08em]">
            Prim start vertex
          </span>
          <select
            value={startVertex}
            onChange={(event) => {
              setStartVertex(event.target.value)
              setActivePreset('custom')
            }}
            className={inputClassName}
          >
            {vertices.length === 0 ? (
              <option value="">No vertices</option>
            ) : (
              vertices.map((vertex) => (
                <option key={`start-${vertex}`} value={vertex}>
                  {vertex}
                </option>
              ))
            )}
          </select>
        </label>
      ) : null}

      <div>
        <p className="text-label text-[0.65rem] tracking-[0.08em]">Graph mode</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            size="sm"
            variant={!snapshot.directed ? 'secondary' : 'outline'}
            aria-pressed={!snapshot.directed}
            onClick={() => handleModeChange(false)}
          >
            Undirected
          </Button>
          <Button
            type="button"
            size="sm"
            variant={snapshot.directed ? 'secondary' : 'outline'}
            aria-pressed={snapshot.directed}
            onClick={() => handleModeChange(true)}
          >
            Directed
          </Button>
        </div>
      </div>

      <div>
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Sample graphs
        </p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {MST_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant={activePreset === preset.id ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => loadPreset(preset)}
              aria-pressed={activePreset === preset.id}
              title={preset.description}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Fieldset legend="Vertices">
          <label className="block min-w-0">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              New vertex
            </span>
            <input
              value={vertexInput}
              onChange={(event) => setVertexInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleAddVertex()
              }}
              placeholder="e.g. E"
              className={inputClassName}
            />
          </label>
          <Button type="button" size="sm" onClick={handleAddVertex}>
            Add vertex
          </Button>
          <label className="block min-w-0">
            <span className="text-label text-[0.65rem] tracking-[0.08em]">
              Remove
            </span>
            <select
              value={selectedVertex ?? ''}
              onChange={(event) =>
                setSelectedVertex(event.target.value || null)
              }
              className={inputClassName}
            >
              <option value="">None</option>
              {vertices.map((vertex) => (
                <option key={vertex} value={vertex}>
                  {vertex}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRemoveVertex}
          >
            Remove vertex
          </Button>
        </Fieldset>

        <Fieldset legend="Weighted edges">
          {vertices.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Add a vertex before adding an edge.
            </p>
          ) : (
            <>
              <label className="block min-w-0">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  From
                </span>
                <select
                  value={fromInput}
                  onChange={(event) => setFromInput(event.target.value)}
                  className={inputClassName}
                >
                  {vertices.map((vertex) => (
                    <option key={`from-${vertex}`} value={vertex}>
                      {vertex}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  To
                </span>
                <select
                  value={toInput}
                  onChange={(event) => setToInput(event.target.value)}
                  className={inputClassName}
                >
                  {vertices.map((vertex) => (
                    <option key={`to-${vertex}`} value={vertex}>
                      {vertex}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block min-w-0">
                <span className="text-label text-[0.65rem] tracking-[0.08em]">
                  Weight
                </span>
                <input
                  value={weightInput}
                  onChange={(event) => setWeightInput(event.target.value)}
                  inputMode="decimal"
                  placeholder="e.g. 4 or -2"
                  className={inputClassName}
                />
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="button" size="sm" onClick={handleAddEdge}>
                  Add / set edge
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRemoveEdge}
                >
                  Remove edge
                </Button>
              </div>
            </>
          )}
        </Fieldset>
      </div>

      {comparison ? (
        <div className="rounded-lg border border-border bg-surface px-3 py-3">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            Kruskal vs Prim on this graph
          </p>
          <dl className="mt-2 grid gap-2 text-body-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Kruskal total</dt>
              <dd className="font-mono text-foreground">
                {comparison.k.ok ? comparison.k.totalWeight : comparison.k.message}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Prim total</dt>
              <dd className="font-mono text-foreground">
                {comparison.p.ok ? comparison.p.totalWeight : comparison.p.message}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Result kind</dt>
              <dd className="text-foreground">
                {comparison.k.isSpanningTree
                  ? 'Both can form a minimum spanning tree (same optimal weight when successful).'
                  : 'Disconnected graph → minimum spanning forest (no single spanning tree).'}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <p
        className={cn(
          'rounded-lg border px-3 py-2 text-body-sm',
          result.ok
            ? result.isSpanningTree
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
              : 'border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-100'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100',
        )}
        role="status"
      >
        {result.message}
      </p>
    </div>
  )

  return (
    <div className="space-y-4">
      <p
        className={cn(
          'rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2',
          'text-body-sm text-sky-950 dark:text-sky-100',
        )}
        role="note"
      >
        A spanning tree connects every vertex with exactly V − 1 edges and no
        cycles. An MST is one with minimum total weight. Kruskal uses{' '}
        <Link
          to="/learn/cycle-detection"
          className="font-medium underline underline-offset-2"
        >
          Union-Find cycle prevention
        </Link>{' '}
        (deep dive:{' '}
        <Link
          to="/learn/union-find"
          className="font-medium underline underline-offset-2"
        >
          Disjoint Set Union
        </Link>
        ); Prim uses a{' '}
        <Link
          to="/learn/priority-queue"
          className="font-medium underline underline-offset-2"
        >
          min priority queue
        </Link>{' '}
        to grow the tree. Both need undirected weighted graphs from{' '}
        <Link
          to="/learn/graph"
          className="font-medium underline underline-offset-2"
        >
          Graph
        </Link>
        .
      </p>

      <div
        className={cn(
          'rounded-lg border px-3 py-2 text-body-sm',
          feedbackClass(message.kind),
        )}
        role="status"
      >
        {message.text}
      </div>

      <AlgorithmVisualizer
        key={signature}
        title="Minimum spanning tree"
        category="Graphs"
        array={[]}
        steps={steps}
        hideArray
        showLegend={false}
        showFullscreen
        showStepMeta={false}
        inputSlot={editor}
        canvasAddon={(step) => (
          <MinimumSpanningTreePanels step={step} positions={positions} />
        )}
      />
    </div>
  )
}
