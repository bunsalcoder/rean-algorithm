import { useMemo } from 'react'
import {
  parseDsuSnapshot,
  type DsuPhase,
} from '../../algorithms/graphs/unionFindSteps'
import type { UnionFindSnapshot } from '../../algorithms/graphs/unionFind'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type UnionFindPanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

const VIEW_W = 640
const VIEW_H = 320
const NODE_R = 20
const PAD_X = 36
const PAD_Y = 28

const COMPONENT_COLORS = [
  {
    fill: 'fill-sky-500/20 dark:fill-sky-400/20',
    stroke: 'stroke-sky-600 dark:stroke-sky-400',
    text: 'text-sky-950 dark:text-sky-50',
  },
  {
    fill: 'fill-emerald-500/20 dark:fill-emerald-400/20',
    stroke: 'stroke-emerald-600 dark:stroke-emerald-400',
    text: 'text-emerald-950 dark:text-emerald-50',
  },
  {
    fill: 'fill-amber-500/25 dark:fill-amber-400/20',
    stroke: 'stroke-amber-600 dark:stroke-amber-400',
    text: 'text-amber-950 dark:text-amber-50',
  },
  {
    fill: 'fill-rose-500/20 dark:fill-rose-400/20',
    stroke: 'stroke-rose-600 dark:stroke-rose-400',
    text: 'text-rose-950 dark:text-rose-50',
  },
  {
    fill: 'fill-violet-500/20 dark:fill-violet-400/20',
    stroke: 'stroke-violet-600 dark:stroke-violet-400',
    text: 'text-violet-950 dark:text-violet-50',
  },
  {
    fill: 'fill-teal-500/20 dark:fill-teal-400/20',
    stroke: 'stroke-teal-600 dark:stroke-teal-400',
    text: 'text-teal-950 dark:text-teal-50',
  },
] as const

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

function readPhase(meta: VisualizationStep['meta']): DsuPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as DsuPhase) : null
}

function rootOf(
  snapshot: UnionFindSnapshot,
  element: string,
): string {
  let cursor = element
  const seen = new Set<string>()
  while (true) {
    if (seen.has(cursor)) return cursor
    seen.add(cursor)
    const parent = snapshot.parents[cursor]
    if (parent === undefined || parent === cursor) return cursor
    cursor = parent
  }
}

type LaidOutNode = {
  id: string
  x: number
  y: number
  depth: number
  root: string
  isRoot: boolean
}

function layoutForest(snapshot: UnionFindSnapshot): LaidOutNode[] {
  const children = new Map<string, string[]>()
  for (const element of snapshot.elements) {
    children.set(element, [])
  }
  for (const element of snapshot.elements) {
    const parent = snapshot.parents[element]
    if (parent !== undefined && parent !== element) {
      children.get(parent)?.push(element)
    }
  }
  for (const list of children.values()) {
    list.sort((left, right) =>
      left.localeCompare(right, undefined, { numeric: true }),
    )
  }

  const roots = snapshot.elements
    .filter((element) => snapshot.parents[element] === element)
    .sort((left, right) =>
      left.localeCompare(right, undefined, { numeric: true }),
    )

  const positions = new Map<string, { x: number; y: number; depth: number }>()
  let leafCursor = 0

  const place = (node: string, depth: number): number => {
    const kids = children.get(node) ?? []
    if (kids.length === 0) {
      const x = leafCursor
      leafCursor += 1
      positions.set(node, { x, y: depth, depth })
      return x
    }
    const childXs = kids.map((child) => place(child, depth + 1))
    const x = (Math.min(...childXs) + Math.max(...childXs)) / 2
    positions.set(node, { x, y: depth, depth })
    return x
  }

  // Place each tree in its own horizontal band of leaves.
  for (const root of roots) {
    place(root, 0)
    leafCursor += 0.6
  }

  const maxX = Math.max(1, ...[...positions.values()].map((p) => p.x))
  const maxDepth = Math.max(0, ...[...positions.values()].map((p) => p.depth))

  return snapshot.elements.map((id) => {
    const pos = positions.get(id) ?? { x: 0, y: 0, depth: 0 }
    const x =
      PAD_X + (maxX <= 0 ? 0.5 : pos.x / maxX) * (VIEW_W - PAD_X * 2)
    const y =
      PAD_Y +
      (maxDepth <= 0 ? 0.5 : pos.depth / Math.max(maxDepth, 1)) *
        (VIEW_H - PAD_Y * 2)
    const root = rootOf(snapshot, id)
    return {
      id,
      x,
      y,
      depth: pos.depth,
      root,
      isRoot: id === root,
    }
  })
}

function colorIndexForRoot(root: string, roots: readonly string[]): number {
  const index = roots.indexOf(root)
  return index < 0 ? 0 : index % COMPONENT_COLORS.length
}

export function UnionFindPanels({ step, className }: UnionFindPanelsProps) {
  const meta = step?.meta
  const snapshot =
    parseDsuSnapshot(readString(meta, 'dsuSnapshot')) ??
    ({
      parents: {},
      ranks: {},
      sizes: {},
      components: 0,
      pathCompression: true,
      unionStrategy: 'rank',
      elements: [],
    } satisfies UnionFindSnapshot)

  const phase = readPhase(meta)
  const pathRaw = readString(meta, 'path') ?? ''
  const path = pathRaw
    ? pathRaw.split(' → ').map((part) => part.trim()).filter(Boolean)
    : []
  const activeRaw = readString(meta, 'activeElements') ?? ''
  const active = activeRaw
    ? activeRaw.split(',').map((part) => part.trim()).filter(Boolean)
    : []
  const highlightRoot = readString(meta, 'highlightRoot')
  const attachChild = readString(meta, 'attachChild')
  const attachParent = readString(meta, 'attachParent')
  const componentsCount = readNumber(meta, 'componentsCount') ?? snapshot.components
  const message = readString(meta, 'message') ?? ''
  const showRanks = snapshot.unionStrategy === 'rank'
  const showSizes = snapshot.unionStrategy === 'size'

  const roots = useMemo(
    () =>
      snapshot.elements
        .filter((element) => snapshot.parents[element] === element)
        .sort((left, right) =>
          left.localeCompare(right, undefined, { numeric: true }),
        ),
    [snapshot],
  )

  const nodes = useMemo(() => layoutForest(snapshot), [snapshot])
  const byId = useMemo(() => {
    const map = new Map<string, LaidOutNode>()
    for (const node of nodes) map.set(node.id, node)
    return map
  }, [nodes])

  const edges = snapshot.elements
    .map((element) => {
      const parent = snapshot.parents[element]
      if (!parent || parent === element) return null
      return { from: element, to: parent }
    })
    .filter((edge): edge is { from: string; to: string } => edge !== null)

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
        <span>
          Components:{' '}
          <span className="font-mono text-foreground">{componentsCount}</span>
        </span>
        <span>
          Mode:{' '}
          <span className="font-mono text-foreground">
            {snapshot.unionStrategy}
            {snapshot.pathCompression ? ' + compress' : ''}
          </span>
        </span>
        {message ? (
          <span className="font-mono text-foreground">{message}</span>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-muted/30 p-2 dark:bg-muted/15">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="mx-auto h-auto w-full max-w-3xl"
          role="img"
          aria-label="Disjoint-set forest. Roots sit at the top; arrows point to parents."
        >
          <title>Union-Find forest</title>
          {edges.map((edge) => {
            const from = byId.get(edge.from)
            const to = byId.get(edge.to)
            if (!from || !to) return null
            const onPath =
              path.includes(edge.from) && path.includes(edge.to)
            const isAttach =
              attachChild === edge.from && attachParent === edge.to
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <line
                  x1={from.x}
                  y1={from.y - NODE_R + 2}
                  x2={to.x}
                  y2={to.y + NODE_R - 2}
                  className={cn(
                    'stroke-border motion-safe:transition-colors motion-reduce:transition-none',
                    onPath && 'stroke-sky-500 dark:stroke-sky-400',
                    isAttach && 'stroke-emerald-500 dark:stroke-emerald-400',
                    phase === 'path-compress' &&
                      onPath &&
                      'stroke-violet-500 dark:stroke-violet-400',
                  )}
                  strokeWidth={onPath || isAttach ? 2.5 : 1.75}
                />
              </g>
            )
          })}

          {nodes.map((node) => {
            const palette =
              COMPONENT_COLORS[colorIndexForRoot(node.root, roots)]!
            const isActive = active.includes(node.id)
            const onPath = path.includes(node.id)
            const isHighlightRoot = highlightRoot === node.id
            return (
              <g
                key={node.id}
                className="motion-safe:transition-transform motion-reduce:transition-none"
                transform={`translate(${node.x}, ${node.y})`}
              >
                <circle
                  r={NODE_R}
                  className={cn(
                    palette.fill,
                    palette.stroke,
                    'stroke-2 motion-safe:transition-colors motion-reduce:transition-none',
                    node.isRoot && 'stroke-[2.75]',
                    isActive && 'stroke-foreground',
                    onPath && 'stroke-sky-600 dark:stroke-sky-300',
                    isHighlightRoot &&
                      'stroke-emerald-600 dark:stroke-emerald-300',
                  )}
                />
                {node.isRoot ? (
                  <circle
                    r={NODE_R + 5}
                    className="fill-none stroke-foreground/25 stroke-[1.25]"
                    strokeDasharray="4 3"
                  />
                ) : null}
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={cn(
                    'fill-current text-[13px] font-semibold',
                    palette.text,
                  )}
                >
                  {node.id}
                </text>
                {(showRanks || showSizes) && node.isRoot ? (
                  <text
                    y={NODE_R + 14}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10px]"
                  >
                    {showRanks
                      ? `r=${snapshot.ranks[node.id] ?? 0}`
                      : `s=${snapshot.sizes[node.id] ?? 1}`}
                  </text>
                ) : null}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <ParentTable
          snapshot={snapshot}
          roots={roots}
          showRanks={showRanks}
          showSizes={showSizes}
          path={path}
          active={active}
        />
        <ComponentLegend roots={roots} snapshot={snapshot} />
      </div>

      <ul className="flex flex-wrap gap-3 text-body-sm text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border-2 border-dashed border-foreground/40" />
          Root / representative
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border-2 border-sky-500" />
          Find path
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border-2 border-emerald-500" />
          Highlighted root / attach
        </li>
      </ul>
    </div>
  )
}

function ParentTable({
  snapshot,
  roots,
  showRanks,
  showSizes,
  path,
  active,
}: {
  snapshot: UnionFindSnapshot
  roots: readonly string[]
  showRanks: boolean
  showSizes: boolean
  path: readonly string[]
  active: readonly string[]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="min-w-full text-left text-body-sm">
        <caption className="sr-only">Parent array and metadata</caption>
        <thead className="bg-muted/50 text-label text-[0.65rem] tracking-[0.08em]">
          <tr>
            <th className="px-3 py-2 font-medium">Element</th>
            <th className="px-3 py-2 font-medium">Parent</th>
            {showRanks ? (
              <th className="px-3 py-2 font-medium">Rank</th>
            ) : null}
            {showSizes ? (
              <th className="px-3 py-2 font-medium">Size</th>
            ) : null}
            <th className="px-3 py-2 font-medium">Root</th>
          </tr>
        </thead>
        <tbody>
          {snapshot.elements.map((element) => {
            const parent = snapshot.parents[element] ?? element
            const root = rootOf(snapshot, element)
            const emphasized =
              path.includes(element) || active.includes(element)
            return (
              <tr
                key={element}
                className={cn(
                  'border-t border-border/70',
                  emphasized && 'bg-sky-500/10 dark:bg-sky-400/10',
                  roots.includes(element) && 'font-medium',
                )}
              >
                <td className="px-3 py-1.5 font-mono">{element}</td>
                <td className="px-3 py-1.5 font-mono">{parent}</td>
                {showRanks ? (
                  <td className="px-3 py-1.5 font-mono">
                    {snapshot.ranks[element] ?? 0}
                  </td>
                ) : null}
                {showSizes ? (
                  <td className="px-3 py-1.5 font-mono">
                    {element === root
                      ? (snapshot.sizes[element] ?? 1)
                      : '—'}
                  </td>
                ) : null}
                <td className="px-3 py-1.5 font-mono">{root}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ComponentLegend({
  roots,
  snapshot,
}: {
  roots: readonly string[]
  snapshot: UnionFindSnapshot
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-label text-[0.65rem] tracking-[0.08em]">
        Components
      </p>
      <ul className="mt-2 space-y-1.5 text-body-sm">
        {roots.length === 0 ? (
          <li className="text-muted-foreground">No elements</li>
        ) : (
          roots.map((root) => {
            const members = snapshot.elements.filter(
              (element) => rootOf(snapshot, element) === root,
            )
            const palette =
              COMPONENT_COLORS[colorIndexForRoot(root, roots)]!
            return (
              <li key={root} className="flex items-start gap-2">
                <span
                  className={cn(
                    'mt-1 inline-block size-2.5 rounded-full border',
                    palette.fill,
                    palette.stroke,
                  )}
                />
                <span>
                  <span className="font-mono">root {root}</span>
                  <span className="text-muted-foreground">
                    {' '}
                    → {'{' + members.join(', ') + '}'}
                    {snapshot.unionStrategy === 'size'
                      ? ` (size ${snapshot.sizes[root] ?? members.length})`
                      : ''}
                  </span>
                </span>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}
