import { useId, type ReactNode } from 'react'
import {
  getEdges,
  getVertices,
  isEmpty,
  type GraphSnapshot,
  type VertexId,
} from '../../algorithms/data-structures/graph'
import {
  parseActiveEdge,
  parseParents,
  parseRankMap,
  parseStateMap,
  type CycleDetectionAlgorithm,
  type CycleDetectionStatus,
  type VertexVisitState,
} from '../../algorithms/graphs/cycleDetectionShared'
import {
  parseEdges,
  parseGraphSnapshot,
  parseStringList,
  type TraversalEdge,
} from '../../algorithms/graphs/traversalShared'
import { cn } from '../../lib/cn'
import type { GraphPosition, GraphPositions } from './graphLayout'
import type { VisualizationStep } from './types'

type CycleDetectionPanelsProps = {
  step: VisualizationStep | undefined
  positions: GraphPositions
  className?: string
}

const VIEW_W = 640
const VIEW_H = 360
const NODE_R = 22
const PAD = 40

function readString(
  meta: VisualizationStep['meta'],
  key: string,
): string | null {
  const value = meta?.[key]
  return typeof value === 'string' ? value : null
}

function readBool(meta: VisualizationStep['meta'], key: string): boolean {
  return meta?.[key] === true
}

function readNumber(
  meta: VisualizationStep['meta'],
  key: string,
): number | null {
  const value = meta?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function toSvg(position: GraphPosition): { cx: number; cy: number } {
  return {
    cx: PAD + position.x * (VIEW_W - PAD * 2),
    cy: PAD + position.y * (VIEW_H - PAD * 2),
  }
}

function arrowPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const len = 9
  const spread = Math.PI / 7
  const ax = x2 - len * Math.cos(angle - spread)
  const ay = y2 - len * Math.sin(angle - spread)
  const bx = x2 - len * Math.cos(angle + spread)
  const by = y2 - len * Math.sin(angle + spread)
  return `${x2},${y2} ${ax},${ay} ${bx},${by}`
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

type VertexRole =
  | 'current'
  | 'cycle'
  | 'visiting'
  | 'queue'
  | 'visited'
  | 'default'

function vertexClasses(role: VertexRole): string {
  switch (role) {
    case 'current':
      return 'fill-amber-500/25 stroke-amber-600 dark:stroke-amber-400'
    case 'cycle':
      return 'fill-rose-500/20 stroke-rose-600 dark:stroke-rose-400'
    case 'visiting':
      return 'fill-violet-500/20 stroke-violet-600 dark:stroke-violet-400'
    case 'queue':
      return 'fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400'
    case 'visited':
      return 'fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400'
    default:
      return 'fill-surface stroke-border'
  }
}

function edgePaint(state: 'active' | 'examined' | 'cycle' | 'default'): {
  stroke: string
  fill: string
  width: number
} {
  if (state === 'active') {
    return {
      stroke: 'stroke-amber-600 dark:stroke-amber-400',
      fill: 'fill-amber-600 dark:fill-amber-400',
      width: 2.75,
    }
  }
  if (state === 'cycle') {
    return {
      stroke: 'stroke-rose-600 dark:stroke-rose-400',
      fill: 'fill-rose-600 dark:fill-rose-400',
      width: 2.75,
    }
  }
  if (state === 'examined') {
    return {
      stroke: 'stroke-emerald-600/70 dark:stroke-emerald-400/70',
      fill: 'fill-emerald-600 dark:fill-emerald-400',
      width: 2.1,
    }
  }
  return {
    stroke: 'stroke-border',
    fill: 'fill-border',
    width: 1.75,
  }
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
                'motion-safe:transition-transform motion-reduce:transition-none',
              )}
            >
              {accent === 'queue' && index === 0 ? (
                <span className="mr-1 text-[0.6rem] text-sky-700 dark:text-sky-300">
                  FRONT
                </span>
              ) : null}
              {accent === 'path' && index === values.length - 1 ? (
                <span className="mr-1 text-[0.6rem] text-violet-700 dark:text-violet-300">
                  TOP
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

function sameUndirectedEdge(
  a: TraversalEdge,
  b: TraversalEdge,
  directed: boolean,
): boolean {
  if (directed) return a.from === b.from && a.to === b.to
  return (
    (a.from === b.from && a.to === b.to) ||
    (a.from === b.to && a.to === b.from)
  )
}

function GraphCanvas({
  snapshot,
  positions,
  algorithm,
  current,
  queue,
  visiting,
  visited,
  cycleVertices,
  activeEdge,
  examined,
  hasCycle,
}: {
  snapshot: GraphSnapshot
  positions: GraphPositions
  algorithm: CycleDetectionAlgorithm
  current: string | null
  queue: ReadonlySet<string>
  visiting: ReadonlySet<string>
  visited: ReadonlySet<string>
  cycleVertices: ReadonlySet<string>
  activeEdge: TraversalEdge | null
  examined: readonly TraversalEdge[]
  hasCycle: boolean
}) {
  const patternId = `cycle-grid-${useId().replace(/:/g, '')}`
  const vertices = getVertices(snapshot)
  const edges = getEdges(snapshot)

  if (isEmpty(snapshot)) {
    return (
      <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 px-4 py-8 text-center">
        <p className="text-sm font-medium text-foreground">Empty graph</p>
        <p className="max-w-sm text-body-sm text-muted-foreground">
          Add vertices and edges, or load a sample. An empty graph is acyclic.
        </p>
      </div>
    )
  }

  const roleOf = (vertex: VertexId): VertexRole => {
    if (current === vertex) return 'current'
    if (cycleVertices.has(vertex)) return 'cycle'
    if (visiting.has(vertex)) return 'visiting'
    if (algorithm === 'undirected-bfs' && queue.has(vertex)) return 'queue'
    if (visited.has(vertex)) return 'visited'
    return 'default'
  }

  const edgeState = (from: VertexId, to: VertexId) => {
    const edge = { from, to }
    if (
      activeEdge &&
      sameUndirectedEdge(activeEdge, edge, snapshot.directed)
    ) {
      return hasCycle ? 'cycle' : 'active'
    }
    if (
      examined.some((item) =>
        sameUndirectedEdge(item, edge, snapshot.directed),
      )
    ) {
      return 'examined'
    }
    return 'default'
  }

  const point = (vertex: VertexId) =>
    toSvg(positions[vertex] ?? { x: 0.5, y: 0.5 })

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Cycle detection graph visualization"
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
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${patternId})`} className="opacity-70" />

      {edges.map((edge) => {
        const state = edgeState(edge.from, edge.to)
        const paint = edgePaint(state)
        const motion = 'motion-safe:transition-colors motion-reduce:transition-none'
        if (edge.from === edge.to) {
          const { cx, cy } = point(edge.from)
          const d = `M ${cx - 8} ${cy - NODE_R + 2} C ${cx - 36} ${cy - NODE_R - 30}, ${cx + 36} ${cy - NODE_R - 30}, ${cx + 8} ${cy - NODE_R + 2}`
          return (
            <g key={`${edge.from}->${edge.to}-loop`}>
              <path
                d={d}
                fill="none"
                className={cn(paint.stroke, motion)}
                strokeWidth={paint.width}
              />
              {snapshot.directed ? (
                <polygon
                  points={arrowPoints(cx + 22, cy - NODE_R - 6, cx + 8, cy - NODE_R + 2)}
                  className={cn(paint.fill, motion)}
                />
              ) : null}
            </g>
          )
        }

        const a = point(edge.from)
        const b = point(edge.to)
        const reverse = edges.some(
          (other) => other.from === edge.to && other.to === edge.from,
        )
        if (!reverse) {
          const seg = shorten(a.cx, a.cy, b.cx, b.cy, NODE_R, NODE_R + 2)
          return (
            <g key={`${edge.from}->${edge.to}`}>
              <line
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                className={cn(paint.stroke, motion)}
                strokeWidth={paint.width}
              />
              {snapshot.directed ? (
                <polygon
                  points={arrowPoints(seg.x1, seg.y1, seg.x2, seg.y2)}
                  className={cn(paint.fill, motion)}
                />
              ) : null}
            </g>
          )
        }

        const dx = b.cx - a.cx
        const dy = b.cy - a.cy
        const len = Math.hypot(dx, dy) || 1
        const control = {
          x: (a.cx + b.cx) / 2 + (-dy / len) * 36,
          y: (a.cy + b.cy) / 2 + (dx / len) * 36,
        }
        const start = shorten(a.cx, a.cy, control.x, control.y, NODE_R, 0)
        const end = shorten(control.x, control.y, b.cx, b.cy, 0, NODE_R + 2)
        const d = `M ${start.x1} ${start.y1} Q ${control.x} ${control.y} ${end.x2} ${end.y2}`
        return (
          <g key={`${edge.from}->${edge.to}-curve`}>
            <path
              d={d}
              fill="none"
              className={cn(paint.stroke, motion)}
              strokeWidth={paint.width}
            />
            {snapshot.directed ? (
              <polygon
                points={arrowPoints(end.x1, end.y1, end.x2, end.y2)}
                className={cn(paint.fill, motion)}
              />
            ) : null}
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

function ParentRankTable({
  vertices,
  parents,
  ranks,
  showRanks,
}: {
  vertices: readonly string[]
  parents: Readonly<Record<string, string | null>>
  ranks: Readonly<Record<string, number>>
  showRanks: boolean
}) {
  if (vertices.length === 0) {
    return (
      <p className="font-mono text-body-sm text-muted-foreground">[]</p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="min-w-full text-left text-body-sm">
        <caption className="sr-only">
          {showRanks ? 'Union-Find parent and rank arrays' : 'Parent map'}
        </caption>
        <thead className="bg-muted/50 text-label text-[0.65rem] tracking-[0.08em] text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Vertex</th>
            <th className="px-3 py-2 font-medium">Parent</th>
            {showRanks ? (
              <th className="px-3 py-2 font-medium">Rank</th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {vertices.map((vertex) => (
            <tr key={vertex}>
              <td className="px-3 py-1.5 font-mono text-foreground">{vertex}</td>
              <td className="px-3 py-1.5 font-mono text-foreground">
                {parents[vertex] ?? '—'}
              </td>
              {showRanks ? (
                <td className="px-3 py-1.5 font-mono text-foreground">
                  {ranks[vertex] ?? 0}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function StateChips({
  states,
  vertices,
}: {
  states: Readonly<Record<string, VertexVisitState>>
  vertices: readonly string[]
}) {
  if (vertices.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Vertex visit states">
      {vertices.map((vertex) => {
        const state = states[vertex] ?? 'unvisited'
        return (
          <li
            key={vertex}
            className={cn(
              'rounded-md border px-2 py-1 font-mono text-[0.7rem]',
              state === 'visiting'
                ? 'border-violet-500/40 bg-violet-500/10'
                : state === 'visited'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-border bg-surface',
            )}
          >
            {vertex}{' '}
            <span className="text-muted-foreground">{state}</span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Graph canvas plus recursion stack / queue / parent / DSU panels for
 * cycle-detection playback frames.
 */
export function CycleDetectionPanels({
  step,
  positions,
  className,
}: CycleDetectionPanelsProps) {
  const meta = step?.meta
  const algorithm = (readString(meta, 'algorithm') ??
    'directed-dfs') as CycleDetectionAlgorithm
  const status = (readString(meta, 'status') ?? 'running') as
    | 'running'
    | CycleDetectionStatus
  const snapshot = parseGraphSnapshot(readString(meta, 'graphSnapshot') ?? '')
  const current = readString(meta, 'currentVertex')
  const parentVertex = readString(meta, 'parentVertex')
  const queue = parseStringList(readString(meta, 'queue'))
  const recursionStack = parseStringList(readString(meta, 'recursionStack'))
  const visited = parseStringList(readString(meta, 'visited'))
  const cycle = parseStringList(readString(meta, 'cycle'))
  const states = parseStateMap(readString(meta, 'states'))
  const parents = parseParents(readString(meta, 'parents'))
  const ranks = parseRankMap(readString(meta, 'ranks'))
  const activeEdge = parseActiveEdge(readString(meta, 'activeEdge'))
  const examined = parseEdges(readString(meta, 'examinedEdges'))
  const message = readString(meta, 'message')
  const hasCycle = readBool(meta, 'hasCycle')
  const componentsCount = readNumber(meta, 'componentsCount')
  const vertices = getVertices(snapshot)

  const visiting = new Set<string>()
  for (const [vertex, state] of Object.entries(states)) {
    if (state === 'visiting') visiting.add(vertex)
  }
  for (const vertex of recursionStack) visiting.add(vertex)

  const bannerClass =
    status === 'cycle' || hasCycle
      ? 'border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-100'
      : status === 'acyclic' || status === 'empty'
        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
        : status === 'wrong-mode'
          ? 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100'
          : 'border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-100'

  let structures: ReactNode = null
  if (algorithm === 'union-find') {
    structures = (
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-label text-[0.65rem] tracking-[0.08em]">
            Disjoint sets
          </p>
          <p className="text-[0.65rem] text-muted-foreground">
            {componentsCount === null
              ? 'Parent and rank arrays'
              : `${componentsCount} component${componentsCount === 1 ? '' : 's'}`}
          </p>
        </div>
        <ParentRankTable
          vertices={vertices}
          parents={parents}
          ranks={ranks}
          showRanks
        />
        {recursionStack.length > 0 ? (
          <ChipStrip
            label="Find path"
            hint="Climb before compression"
            values={recursionStack}
            emptyLabel="[]"
            accent="path"
          />
        ) : null}
      </div>
    )
  } else if (algorithm === 'undirected-bfs') {
    structures = (
      <div className="grid gap-2">
        <ChipStrip
          label="Queue"
          hint="FIFO frontier"
          values={queue}
          emptyLabel="[]"
          accent="queue"
        />
        <div>
          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-label text-[0.65rem] tracking-[0.08em]">
              Parent map
            </p>
            <p className="text-[0.65rem] text-muted-foreground">
              {parentVertex
                ? `Current parent focus: ${parentVertex}`
                : 'Arrival edge is not a cycle'}
            </p>
          </div>
          <ParentRankTable
            vertices={vertices}
            parents={parents}
            ranks={{}}
            showRanks={false}
          />
        </div>
      </div>
    )
  } else {
    structures = (
      <div className="grid gap-2">
        <ChipStrip
          label={
            algorithm === 'directed-dfs' ? 'Recursion stack' : 'DFS path'
          }
          hint={
            algorithm === 'directed-dfs'
              ? 'Visiting vertices'
              : 'Active walk with parents'
          }
          values={recursionStack}
          emptyLabel="[]"
          accent="path"
        />
        {algorithm !== 'directed-dfs' || Object.keys(parents).length > 0 ? (
          <div>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-label text-[0.65rem] tracking-[0.08em]">
                Parent map
              </p>
              <p className="text-[0.65rem] text-muted-foreground">
                {algorithm === 'directed-dfs'
                  ? 'Derived from the stack'
                  : 'Skip the parent edge'}
              </p>
            </div>
            <ParentRankTable
              vertices={vertices}
              parents={parents}
              ranks={{}}
              showRanks={false}
            />
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className={cn('space-y-3', className)}>
      {message ? (
        <p
          className={cn('rounded-lg border px-3 py-2 text-body-sm', bannerClass)}
          role="status"
        >
          {message}
        </p>
      ) : null}

      <GraphCanvas
        snapshot={snapshot}
        positions={positions}
        algorithm={algorithm}
        current={current}
        queue={new Set(queue)}
        visiting={visiting}
        visited={new Set(visited)}
        cycleVertices={new Set(hasCycle || status === 'cycle' ? cycle : [])}
        activeEdge={activeEdge}
        examined={examined}
        hasCycle={hasCycle || status === 'cycle'}
      />

      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {(
          [
            ['bg-amber-500/40', 'Current'],
            algorithm === 'undirected-bfs'
              ? ['bg-sky-500/40', 'In queue']
              : ['bg-violet-500/40', 'Visiting / path'],
            ['bg-emerald-500/40', 'Visited'],
            ['bg-rose-500/40', 'On cycle'],
          ] as const
        ).map(([swatch, label]) => (
          <li
            key={label}
            className="flex items-center gap-1.5 text-[0.7rem] text-muted-foreground"
          >
            <span
              aria-hidden="true"
              className={cn('size-2.5 rounded-full', swatch)}
            />
            {label}
          </li>
        ))}
      </ul>

      {algorithm !== 'union-find' && Object.keys(states).length > 0 ? (
        <div>
          <p className="mb-1.5 text-label text-[0.65rem] tracking-[0.08em]">
            Visit states
          </p>
          <StateChips states={states} vertices={vertices} />
        </div>
      ) : null}

      {structures}

      <ChipStrip
        label="Visited"
        hint="Fully processed"
        values={visited}
        emptyLabel="[]"
        accent="visited"
      />

      <ChipStrip
        label="Detected cycle"
        hint={
          hasCycle || status === 'cycle'
            ? 'Closed walk'
            : status === 'wrong-mode'
              ? 'Wrong graph mode'
              : 'None yet'
        }
        values={cycle}
        emptyLabel={
          status === 'acyclic' || status === 'empty'
            ? 'No cycle'
            : status === 'wrong-mode'
              ? '—'
              : '[]'
        }
        accent={hasCycle || status === 'cycle' ? 'cycle' : 'neutral'}
      />
    </div>
  )
}
