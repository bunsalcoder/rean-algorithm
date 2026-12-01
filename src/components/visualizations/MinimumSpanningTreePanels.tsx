import { useId } from 'react'
import {
  getEdges,
  getVertices,
  isEmpty,
  type GraphEdge,
  type GraphSnapshot,
  type VertexId,
} from '../../algorithms/data-structures/graph'
import {
  parseActiveEdge,
  parseParents,
  parseRankMap,
} from '../../algorithms/graphs/cycleDetectionShared'
import {
  edgeUndirectedKey,
  formatWeight,
  parseMstQueue,
  parseWeightedEdges,
  type MstAlgorithm,
  type MstPhase,
  type MstQueueEntry,
  type MstStatus,
} from '../../algorithms/graphs/mstShared'
import {
  parseGraphSnapshot,
  parseStringList,
  type TraversalEdge,
} from '../../algorithms/graphs/traversalShared'
import { cn } from '../../lib/cn'
import type { GraphPosition, GraphPositions } from './graphLayout'
import type { VisualizationStep } from './types'

type MinimumSpanningTreePanelsProps = {
  step: VisualizationStep | undefined
  positions: GraphPositions
  className?: string
}

const VIEW_W = 640
const VIEW_H = 360
const NODE_R = 22
const PAD = 40

type EdgeVisual = 'active' | 'selected' | 'rejected' | 'candidate' | 'default'
type VertexRole = 'current' | 'start' | 'visited' | 'default'

function readString(
  meta: VisualizationStep['meta'],
  key: string,
): string | null {
  const value = meta?.[key]
  return typeof value === 'string' ? value : null
}

function readNumber(
  meta: VisualizationStep['meta'],
  key: string,
): number | null {
  const value = meta?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readBool(meta: VisualizationStep['meta'], key: string): boolean {
  return meta?.[key] === true
}

function toSvg(position: GraphPosition): { cx: number; cy: number } {
  return {
    cx: PAD + position.x * (VIEW_W - PAD * 2),
    cy: PAD + position.y * (VIEW_H - PAD * 2),
  }
}

function shorten(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  startGap: number,
  endGap: number,
) {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy) || 1
  return {
    x1: x1 + (dx / dist) * startGap,
    y1: y1 + (dy / dist) * startGap,
    x2: x2 - (dx / dist) * endGap,
    y2: y2 - (dy / dist) * endGap,
  }
}

function sameUndirected(
  a: { from: string; to: string },
  b: { from: string; to: string },
): boolean {
  return (
    (a.from === b.from && a.to === b.to) ||
    (a.from === b.to && a.to === b.from)
  )
}

function vertexClasses(role: VertexRole): string {
  switch (role) {
    case 'current':
      return 'fill-amber-500/25 stroke-amber-600 dark:stroke-amber-400'
    case 'start':
      return 'fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400'
    case 'visited':
      return 'fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400'
    default:
      return 'fill-surface stroke-border'
  }
}

function edgeStroke(state: EdgeVisual): string {
  switch (state) {
    case 'active':
      return 'stroke-amber-600 dark:stroke-amber-400'
    case 'selected':
      return 'stroke-emerald-600 dark:stroke-emerald-400'
    case 'rejected':
      return 'stroke-rose-600/80 dark:stroke-rose-400/80'
    case 'candidate':
      return 'stroke-sky-600 dark:stroke-sky-400'
    default:
      return 'stroke-border'
  }
}

function edgeFill(state: EdgeVisual): string {
  switch (state) {
    case 'active':
      return 'fill-amber-700 dark:fill-amber-300'
    case 'selected':
      return 'fill-emerald-700 dark:fill-emerald-300'
    case 'rejected':
      return 'fill-rose-700 dark:fill-rose-300'
    case 'candidate':
      return 'fill-sky-700 dark:fill-sky-300'
    default:
      return 'fill-foreground'
  }
}

function WeightLabel({
  x,
  y,
  text,
  state,
}: {
  x: number
  y: number
  text: string
  state: EdgeVisual
}) {
  const width = Math.max(26, text.length * 7 + 12)
  return (
    <g className="pointer-events-none">
      <rect
        x={x - width / 2}
        y={y - 9}
        width={width}
        height={16}
        rx={4}
        className="fill-surface stroke-border"
      />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        className={cn(
          'font-mono text-[10px] font-medium',
          state === 'default' ? 'fill-foreground' : edgeFill(state),
        )}
      >
        {text}
      </text>
    </g>
  )
}

function ChipStrip({
  label,
  hint,
  values,
  emptyLabel,
  accent,
}: {
  label: string
  hint: string
  values: readonly string[]
  emptyLabel: string
  accent: 'queue' | 'path' | 'visited' | 'cycle' | 'neutral'
}) {
  const accentClass =
    accent === 'queue'
      ? 'border-sky-500/40 bg-sky-500/10'
      : accent === 'path'
        ? 'border-violet-500/40 bg-violet-500/10'
        : accent === 'visited'
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : accent === 'cycle'
            ? 'border-rose-500/40 bg-rose-500/10'
            : 'border-border bg-muted/30'

  return (
    <div className={cn('rounded-lg border px-3 py-2 transition-theme', accentClass)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-foreground">
          {label}
        </p>
        <p className="text-[0.65rem] text-muted-foreground">{hint}</p>
      </div>
      {values.length === 0 ? (
        <p className="mt-2 font-mono text-body-sm text-muted-foreground">
          {emptyLabel}
        </p>
      ) : (
        <ol className="mt-2 flex flex-wrap gap-1.5" aria-label={label}>
          {values.map((value, index) => (
            <li
              key={`${label}-${index}-${value}`}
              className={cn(
                'rounded-md border border-border bg-surface px-2 py-1',
                'font-mono text-[0.7rem] text-foreground shadow-sm',
              )}
            >
              {accent === 'queue' && index === 0 ? (
                <span className="mr-1 text-[0.6rem] text-sky-700 dark:text-sky-300">
                  MIN
                </span>
              ) : null}
              {value}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

function ParentRankTable({
  vertices,
  parents,
  ranks,
}: {
  vertices: readonly string[]
  parents: Readonly<Record<string, string | null>>
  ranks: Readonly<Record<string, number>>
}) {
  if (vertices.length === 0) {
    return <p className="font-mono text-body-sm text-muted-foreground">[]</p>
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="min-w-full text-left text-body-sm">
        <caption className="sr-only">Union-Find parent and rank arrays</caption>
        <thead className="bg-muted/50 text-label text-[0.65rem] tracking-[0.08em] text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Vertex</th>
            <th className="px-3 py-2 font-medium">Parent</th>
            <th className="px-3 py-2 font-medium">Rank</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {vertices.map((vertex) => (
            <tr key={vertex}>
              <td className="px-3 py-1.5 font-mono text-foreground">{vertex}</td>
              <td className="px-3 py-1.5 font-mono text-foreground">
                {parents[vertex] ?? '—'}
              </td>
              <td className="px-3 py-1.5 font-mono text-foreground">
                {ranks[vertex] ?? 0}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function formatQueueEntry(entry: MstQueueEntry): string {
  const stale = entry.stale ? ' stale' : ''
  return `${entry.from}—${entry.to}@${formatWeight(entry.weight)}${stale}`
}

function formatEdgeChip(edge: GraphEdge): string {
  return `${edge.from}—${edge.to} (${formatWeight(edge.weight)})`
}

function GraphCanvas({
  snapshot,
  positions,
  algorithm,
  start,
  current,
  visited,
  activeEdge,
  selected,
  rejected,
  candidates,
}: {
  snapshot: GraphSnapshot
  positions: GraphPositions
  algorithm: MstAlgorithm
  start: string | null
  current: string | null
  visited: ReadonlySet<string>
  activeEdge: TraversalEdge | null
  selected: readonly GraphEdge[]
  rejected: readonly GraphEdge[]
  candidates: readonly GraphEdge[]
}) {
  const patternId = `mst-grid-${useId().replace(/:/g, '')}`
  const vertices = getVertices(snapshot)
  const edges = getEdges(snapshot)

  if (isEmpty(snapshot)) {
    return (
      <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 px-4 py-8 text-center">
        <p className="text-sm font-medium text-foreground">Empty graph</p>
        <p className="max-w-sm text-body-sm text-muted-foreground">
          Add vertices and weighted undirected edges, or load a sample graph.
        </p>
      </div>
    )
  }

  const selectedKeys = new Set(
    selected.map((edge) => edgeUndirectedKey(edge.from, edge.to)),
  )
  const rejectedKeys = new Set(
    rejected.map((edge) => edgeUndirectedKey(edge.from, edge.to)),
  )
  const candidateKeys = new Set(
    candidates.map((edge) => edgeUndirectedKey(edge.from, edge.to)),
  )

  const roleOf = (vertex: VertexId): VertexRole => {
    if (current === vertex) return 'current'
    if (visited.has(vertex)) return 'visited'
    if (algorithm === 'prim' && start === vertex) return 'start'
    return 'default'
  }

  const edgeState = (from: VertexId, to: VertexId): EdgeVisual => {
    const edge = { from, to }
    if (activeEdge && sameUndirected(activeEdge, edge)) return 'active'
    const key = edgeUndirectedKey(from, to)
    if (selectedKeys.has(key)) return 'selected'
    if (rejectedKeys.has(key)) return 'rejected'
    if (candidateKeys.has(key)) return 'candidate'
    return 'default'
  }

  const point = (vertex: VertexId) =>
    toSvg(positions[vertex] ?? { x: 0.5, y: 0.5 })

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Minimum spanning tree graph visualization"
    >
      <defs>
        <pattern
          id={patternId}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="1" className="fill-border/70 dark:fill-border" />
        </pattern>
      </defs>
      <rect
        width={VIEW_W}
        height={VIEW_H}
        fill={`url(#${patternId})`}
        className="opacity-70"
      />

      {edges.map((edge) => {
        const state = edgeState(edge.from, edge.to)
        const motion =
          'motion-safe:transition-colors motion-reduce:transition-none'
        const weight = formatWeight(edge.weight)
        if (edge.from === edge.to) {
          const { cx, cy } = point(edge.from)
          const d = `M ${cx - 8} ${cy - NODE_R + 2} C ${cx - 36} ${cy - NODE_R - 30}, ${cx + 36} ${cy - NODE_R - 30}, ${cx + 8} ${cy - NODE_R + 2}`
          return (
            <g key={`${edge.from}->${edge.to}-loop`}>
              <path
                d={d}
                fill="none"
                className={cn(edgeStroke(state), motion)}
                strokeWidth={state === 'default' ? 1.75 : 2.75}
              />
              <WeightLabel x={cx} y={cy - NODE_R - 36} text={weight} state={state} />
            </g>
          )
        }

        const a = point(edge.from)
        const b = point(edge.to)
        const seg = shorten(a.cx, a.cy, b.cx, b.cy, NODE_R, NODE_R + 2)
        const labelX = (seg.x1 + seg.x2) / 2
        const labelY = (seg.y1 + seg.y2) / 2
        return (
          <g key={`${edge.from}->${edge.to}`}>
            <line
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              className={cn(edgeStroke(state), motion)}
              strokeWidth={state === 'default' ? 1.75 : 2.75}
              strokeDasharray={state === 'rejected' ? '5 4' : undefined}
            />
            <WeightLabel x={labelX} y={labelY - 10} text={weight} state={state} />
          </g>
        )
      })}

      {vertices.map((vertex) => {
        const { cx, cy } = point(vertex)
        const role = roleOf(vertex)
        const label = vertex.length > 6 ? `${vertex.slice(0, 5)}…` : vertex
        return (
          <g key={vertex}>
            <title>{vertex}</title>
            <circle
              cx={cx}
              cy={cy}
              r={NODE_R}
              className={cn(
                'stroke-2 motion-safe:transition-colors motion-reduce:transition-none',
                vertexClasses(role),
              )}
            />
            <text
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              className={cn(
                'pointer-events-none font-mono font-medium',
                vertex.length > 5 ? 'text-[9px]' : 'text-[11px]',
                role === 'current'
                  ? 'fill-amber-800 dark:fill-amber-200'
                  : 'fill-foreground',
              )}
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function LegendSwatch({
  className,
  label,
}: {
  className: string
  label: string
}) {
  return (
    <li className="flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn('size-3 rounded-full border-2', className)}
      />
      {label}
    </li>
  )
}

/**
 * Graph canvas plus MST panels: selected/rejected edges, Union-Find (Kruskal),
 * or priority-queue frontier (Prim).
 */
export function MinimumSpanningTreePanels({
  step,
  positions,
  className,
}: MinimumSpanningTreePanelsProps) {
  const meta = step?.meta
  const algorithm = (readString(meta, 'algorithm') ?? 'kruskal') as MstAlgorithm
  const phase = (readString(meta, 'phase') ?? 'initialize') as MstPhase
  const status = (readString(meta, 'status') ?? 'running') as
    | 'running'
    | MstStatus
  const snapshot = parseGraphSnapshot(readString(meta, 'graphSnapshot') ?? '')
  const start = readString(meta, 'startVertex')
  const current = readString(meta, 'currentVertex')
  const activeEdge = parseActiveEdge(readString(meta, 'activeEdge'))
  const sortedEdges = parseWeightedEdges(readString(meta, 'sortedEdges'))
  const selected = parseWeightedEdges(readString(meta, 'selectedEdges'))
  const rejected = parseWeightedEdges(readString(meta, 'rejectedEdges'))
  const candidates = parseWeightedEdges(readString(meta, 'candidateEdges'))
  const visited = parseStringList(readString(meta, 'visited'))
  const parents = parseParents(readString(meta, 'parents'))
  const ranks = parseRankMap(readString(meta, 'ranks'))
  const queue = parseMstQueue(readString(meta, 'priorityQueue'))
  const totalWeight = readNumber(meta, 'totalWeight') ?? 0
  const components = readNumber(meta, 'componentsCount')
  const isTree = readBool(meta, 'isSpanningTree')
  const message = readString(meta, 'message') ?? ''
  const vertices = getVertices(snapshot)
  const visitedSet = new Set(visited)

  const statusTone =
    status === 'wrong-mode' || status === 'invalid-start'
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100'
      : status === 'forest'
        ? 'border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-100'
        : status === 'tree' || isTree
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
          : 'border-border bg-muted/40 text-muted-foreground'

  return (
    <div className={cn('space-y-4', className)}>
      <GraphCanvas
        snapshot={snapshot}
        positions={positions}
        algorithm={algorithm}
        start={start}
        current={current}
        visited={visitedSet}
        activeEdge={activeEdge}
        selected={selected}
        rejected={rejected}
        candidates={candidates}
      />

      <ul className="flex flex-wrap gap-3" aria-label="Legend">
        <LegendSwatch
          className="border-amber-600 bg-amber-500/25 dark:border-amber-400"
          label="Current edge"
        />
        <LegendSwatch
          className="border-emerald-600 bg-emerald-500/20 dark:border-emerald-400"
          label="MST edge"
        />
        <LegendSwatch
          className="border-rose-600 bg-rose-500/20 dark:border-rose-400"
          label="Rejected"
        />
        {algorithm === 'prim' ? (
          <LegendSwatch
            className="border-sky-600 bg-sky-500/20 dark:border-sky-400"
            label="Frontier candidate"
          />
        ) : null}
      </ul>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface px-3 py-2">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            Total weight
          </p>
          <p className="mt-1 font-mono text-lg text-foreground">
            {formatWeight(totalWeight)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface px-3 py-2">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            MST edges
          </p>
          <p className="mt-1 font-mono text-lg text-foreground">
            {selected.length}
            {vertices.length > 0 ? ` / ${Math.max(0, vertices.length - 1)}` : ''}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface px-3 py-2">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            Components
          </p>
          <p className="mt-1 font-mono text-lg text-foreground">
            {components ?? '—'}
          </p>
        </div>
      </div>

      <p className={cn('rounded-lg border px-3 py-2 text-body-sm', statusTone)} role="status">
        {message || `${algorithm} · ${phase}`}
      </p>

      <div className="grid gap-3 lg:grid-cols-2">
        <ChipStrip
          label="Selected MST edges"
          hint="accepted"
          values={selected.map(formatEdgeChip)}
          emptyLabel="No edges selected yet"
          accent="visited"
        />
        <ChipStrip
          label="Rejected edges"
          hint="would cycle / stale"
          values={rejected.map(formatEdgeChip)}
          emptyLabel="No rejected edges yet"
          accent="cycle"
        />
      </div>

      {algorithm === 'kruskal' ? (
        <div className="space-y-3">
          <ChipStrip
            label="Edges sorted by weight"
            hint="Kruskal order"
            values={sortedEdges.map(formatEdgeChip)}
            emptyLabel="No edges to sort"
            accent="neutral"
          />
          <div>
            <p className="mb-2 text-label text-[0.65rem] tracking-[0.08em]">
              Union-Find components
            </p>
            <ParentRankTable
              vertices={vertices}
              parents={parents}
              ranks={ranks}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <ChipStrip
            label="Priority queue candidates"
            hint="min weight first"
            values={queue.map(formatQueueEntry)}
            emptyLabel="Frontier empty"
            accent="queue"
          />
          <ChipStrip
            label="Visited / tree vertices"
            hint={start ? `start ${start}` : 'Prim growth'}
            values={visited}
            emptyLabel="No vertices in the tree yet"
            accent="visited"
          />
        </div>
      )}
    </div>
  )
}
