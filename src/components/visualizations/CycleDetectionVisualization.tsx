import { useMemo, useState } from 'react'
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
import {
  CYCLE_PRESETS,
  type CycleDetectionAlgorithm,
  type CyclePreset,
} from '../../algorithms/graphs/cycleDetectionShared'
import {
  buildDirectedCycleSteps,
  findDirectedCycle,
} from '../../algorithms/graphs/detectDirectedCycle'
import {
  buildUndirectedCycleBfsSteps,
  findUndirectedCycleBfs,
} from '../../algorithms/graphs/detectUndirectedCycleBfs'
import {
  buildUndirectedCycleDfsSteps,
  findUndirectedCycleDfs,
} from '../../algorithms/graphs/detectUndirectedCycleDfs'
import {
  buildUnionFindCycleSteps,
  findUndirectedCycleUnionFind,
} from '../../algorithms/graphs/unionFind'
import { cn } from '../../lib/cn'
import { Button } from '../ui'
import { AlgorithmVisualizer } from './AlgorithmVisualizer'
import { CycleDetectionPanels } from './CycleDetectionPanels'
import { autoLayoutPositions, type GraphPositions } from './graphLayout'

const inputClassName = cn(
  'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2',
  'text-sm text-foreground shadow-sm transition-theme',
  'placeholder:text-muted-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
)

const ALGORITHMS: readonly {
  id: CycleDetectionAlgorithm
  label: string
  needsDirected: boolean
}[] = [
  { id: 'directed-dfs', label: 'Directed DFS', needsDirected: true },
  { id: 'undirected-dfs', label: 'Undirected DFS', needsDirected: false },
  { id: 'undirected-bfs', label: 'Undirected BFS', needsDirected: false },
  { id: 'union-find', label: 'Union-Find', needsDirected: false },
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

function graphSignature(snapshot: GraphSnapshot): string {
  const edges = getEdges(snapshot)
    .map((edge) => `${edge.from}->${edge.to}`)
    .join(',')
  return `${snapshot.directed ? 'd' : 'u'}:${snapshot.vertices.join('|')}:${edges}`
}

function resultFor(
  algorithm: CycleDetectionAlgorithm,
  snapshot: GraphSnapshot,
) {
  switch (algorithm) {
    case 'directed-dfs':
      return findDirectedCycle(snapshot)
    case 'undirected-dfs':
      return findUndirectedCycleDfs(snapshot)
    case 'undirected-bfs':
      return findUndirectedCycleBfs(snapshot)
    case 'union-find':
      return findUndirectedCycleUnionFind(snapshot)
  }
}

function stepsFor(
  algorithm: CycleDetectionAlgorithm,
  snapshot: GraphSnapshot,
) {
  switch (algorithm) {
    case 'directed-dfs':
      return buildDirectedCycleSteps(snapshot)
    case 'undirected-dfs':
      return buildUndirectedCycleDfsSteps(snapshot)
    case 'undirected-bfs':
      return buildUndirectedCycleBfsSteps(snapshot)
    case 'union-find':
      return buildUnionFindCycleSteps(snapshot)
  }
}

/**
 * Interactive playground for directed DFS, undirected DFS/BFS, and Union-Find
 * cycle detection. Playback frames are immutable.
 */
export function CycleDetectionVisualization() {
  const initial = CYCLE_PRESETS[0]!
  const [algorithm, setAlgorithm] = useState<CycleDetectionAlgorithm>(
    initial.suggestedAlgorithm,
  )
  const [snapshot, setSnapshot] = useState<GraphSnapshot>(() =>
    snapshotFromSeed(initial.seed),
  )
  const [positions, setPositions] = useState<GraphPositions>(() => ({
    ...initial.layout,
  }))
  const [activePreset, setActivePreset] = useState(initial.id)
  const [vertexInput, setVertexInput] = useState('')
  const [selectedVertex, setSelectedVertex] = useState<VertexId | null>(
    initial.seed.vertices[0] ?? null,
  )
  const [fromInput, setFromInput] = useState(initial.seed.vertices[0] ?? '')
  const [toInput, setToInput] = useState(initial.seed.vertices[1] ?? '')
  const [message, setMessage] = useState<{
    kind: 'ok' | 'error' | 'info'
    text: string
  }>({
    kind: 'info',
    text: 'Directed and undirected graphs need different cycle rules. Pick an algorithm that matches the graph mode.',
  })

  const vertices = useMemo(() => getVertices(snapshot), [snapshot])
  const signature = graphSignature(snapshot)
  const steps = useMemo(
    () => stepsFor(algorithm, snapshot),
    [algorithm, snapshot],
  )
  const result = useMemo(
    () => resultFor(algorithm, snapshot),
    [algorithm, snapshot],
  )

  const applySnapshot = (next: GraphSnapshot, layout?: GraphPositions) => {
    const nextVertices = getVertices(next)
    setSnapshot(next)
    setPositions(autoLayoutPositions(nextVertices, layout ?? positions))
    if (selectedVertex && !nextVertices.includes(selectedVertex)) {
      setSelectedVertex(nextVertices[0] ?? null)
    }
    if (!nextVertices.includes(fromInput)) {
      setFromInput(nextVertices[0] ?? '')
    }
    if (!nextVertices.includes(toInput)) {
      setToInput(nextVertices[1] ?? nextVertices[0] ?? '')
    }
  }

  const loadPreset = (preset: CyclePreset) => {
    const next = snapshotFromSeed(preset.seed)
    const nextVertices = getVertices(next)
    setActivePreset(preset.id)
    setAlgorithm(preset.suggestedAlgorithm)
    setSnapshot(next)
    setPositions(autoLayoutPositions(nextVertices, { ...preset.layout }))
    setSelectedVertex(nextVertices[0] ?? null)
    setFromInput(nextVertices[0] ?? '')
    setToInput(nextVertices[1] ?? nextVertices[0] ?? '')
    setMessage({ kind: 'ok', text: preset.description })
  }

  const handleModeChange = (directed: boolean) => {
    const next = withMode(snapshot, { directed })
    applySnapshot(next)
    setActivePreset('custom')
    if (directed && algorithm !== 'directed-dfs') {
      setAlgorithm('directed-dfs')
    }
    if (!directed && algorithm === 'directed-dfs') {
      setAlgorithm('undirected-dfs')
    }
    setMessage({
      kind: 'info',
      text: directed
        ? 'Directed mode. Use Directed DFS — a back edge into the recursion stack is a cycle.'
        : 'Undirected mode. Use DFS, BFS, or Union-Find with parent / same-set rules.',
    })
  }

  const handleAlgorithmChange = (next: CycleDetectionAlgorithm) => {
    setAlgorithm(next)
    const needsDirected = next === 'directed-dfs'
    if (needsDirected !== snapshot.directed) {
      const converted = withMode(snapshot, { directed: needsDirected })
      applySnapshot(converted)
      setActivePreset('custom')
      setMessage({
        kind: 'info',
        text: needsDirected
          ? 'Switched to directed mode for Directed DFS.'
          : 'Switched to undirected mode for this algorithm.',
      })
      return
    }
    setMessage({
      kind: 'info',
      text: `Running ${ALGORITHMS.find((item) => item.id === next)?.label ?? next}.`,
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
    setSelectedVertex(null)
    setActivePreset('custom')
    setMessage({
      kind: 'ok',
      text: `Removed ${id} and every edge that touched it.`,
    })
  }

  const handleAddEdge = () => {
    const added = addEdge(snapshot, fromInput, toInput)
    if (!added.ok) {
      setMessage({
        kind: 'error',
        text: added.reason ?? 'Could not add that edge.',
      })
      return
    }
    applySnapshot(added.snapshot)
    setActivePreset('custom')
    const from = fromInput.trim()
    const to = toInput.trim()
    setMessage({
      kind: added.changed ? 'ok' : 'info',
      text: added.changed
        ? snapshot.directed
          ? `Added ${from} → ${to}.`
          : `Added ${from} — ${to}.`
        : 'That edge is already there.',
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
      text: `Removed ${fromInput.trim()} ${snapshot.directed ? '→' : '—'} ${toInput.trim()}.`,
    })
  }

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
          {CYCLE_PRESETS.map((preset) => (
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
        <fieldset className="space-y-2">
          <legend className="text-label text-[0.65rem] tracking-[0.08em]">
            Vertices
          </legend>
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
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-label text-[0.65rem] tracking-[0.08em]">
            Edges
          </legend>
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
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="button" size="sm" onClick={handleAddEdge}>
                  Add edge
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
        </fieldset>
      </div>

      <p
        className={cn(
          'rounded-lg border px-3 py-2 text-body-sm',
          result.hasCycle
            ? 'border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-100'
            : result.status === 'wrong-mode'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100',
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
        Cycle detection answers whether a walk can return to a vertex. Directed
        DFS watches the recursion stack. Undirected DFS and BFS track the
        parent so the walk-back is not a cycle. Union-Find unites undirected
        endpoints and flags an edge whose ends already share a set. A directed
        acyclic graph is exactly when{' '}
        <Link
          to="/learn/topological-sort"
          className="font-medium underline underline-offset-2"
        >
          topological sorting
        </Link>{' '}
        succeeds. Traversal basics live in{' '}
        <Link
          to="/learn/graph-traversal"
          className="font-medium underline underline-offset-2"
        >
          Graph Traversal
        </Link>
        . Kruskal reuses the same Union-Find test in{' '}
        <Link
          to="/learn/minimum-spanning-tree"
          className="font-medium underline underline-offset-2"
        >
          Minimum Spanning Tree
        </Link>
        . For path compression, union by rank/size, and a dedicated forest
        playground, see{' '}
        <Link
          to="/learn/union-find"
          className="font-medium underline underline-offset-2"
        >
          Disjoint Set Union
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
        key={`${algorithm}-${signature}`}
        title="Cycle detection"
        category="Graphs"
        array={[]}
        steps={steps}
        hideArray
        showLegend={false}
        showFullscreen
        showStepMeta={false}
        inputSlot={editor}
        canvasAddon={(step) => (
          <CycleDetectionPanels step={step} positions={positions} />
        )}
      />
    </div>
  )
}
