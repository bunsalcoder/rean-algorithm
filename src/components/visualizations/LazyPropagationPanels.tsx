import {
  decodeIdList,
  parseTreeSnapshot,
  type LazyPropagationPhase,
} from '../../algorithms/data-structures/lazyPropagationSteps'
import {
  formatLazyTag,
  kindLabel,
  type LazyNodeSnapshot,
  type LazyTreeSnapshot,
  type SegmentTreeKind,
} from '../../algorithms/data-structures/lazyPropagation'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type LazyPropagationPanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

type LayoutNode = {
  id: string
  value: number
  lazyLabel: string
  hasLazy: boolean
  rangeLeft: number
  rangeRight: number
  depth: number
  x: number
  leftId: string | null
  rightId: string | null
}

const NODE_W = 64
const NODE_H = 52
const LEVEL_GAP = 84
const H_PADDING = 24
const V_PADDING = 20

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

function readPhase(
  meta: VisualizationStep['meta'],
): LazyPropagationPhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as LazyPropagationPhase) : null
}

function readKind(meta: VisualizationStep['meta']): SegmentTreeKind {
  const value = meta?.kind
  if (value === 'min' || value === 'max' || value === 'sum') {
    return value
  }
  return 'sum'
}

function layoutTree(snapshot: LazyTreeSnapshot): LayoutNode[] {
  if (!snapshot.rootId || snapshot.nodes.length === 0) {
    return []
  }

  const byId = new Map(snapshot.nodes.map((node) => [node.id, node]))

  const leafOrder: string[] = []
  function collectLeaves(id: string | null) {
    if (!id) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    if (!node.leftId && !node.rightId) {
      leafOrder.push(id)
      return
    }
    collectLeaves(node.leftId)
    collectLeaves(node.rightId)
  }
  collectLeaves(snapshot.rootId)

  const leafIndex = new Map(leafOrder.map((id, index) => [id, index]))
  const leafCount = Math.max(leafOrder.length, 1)
  const laid: LayoutNode[] = []

  function place(id: string | null, depth: number): number | null {
    if (!id) {
      return null
    }
    const node = byId.get(id)
    if (!node) {
      return null
    }

    let x: number
    if (!node.leftId && !node.rightId) {
      x = ((leafIndex.get(id) ?? 0) + 0.5) / leafCount
    } else {
      const leftX = place(node.leftId, depth + 1)
      const rightX = place(node.rightId, depth + 1)
      const xs = [leftX, rightX].filter(
        (value): value is number => value !== null,
      )
      x = xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : 0.5
    }

    laid.push({
      id: node.id,
      value: node.value,
      lazyLabel: formatLazyTag(node.lazy),
      hasLazy: node.lazy.type !== 'none',
      rangeLeft: node.rangeLeft,
      rangeRight: node.rangeRight,
      depth,
      x,
      leftId: node.leftId,
      rightId: node.rightId,
    })
    return x
  }

  place(snapshot.rootId, 0)
  return laid
}

function nodeTone(options: {
  id: string
  activeId: string | null
  visitedIds: readonly string[]
  contributingIds: readonly string[]
  updatedIds: readonly string[]
  pushedIds: readonly string[]
  phase: LazyPropagationPhase | null
  hasLazy: boolean
  leaf: boolean
}): string {
  const {
    id,
    activeId,
    visitedIds,
    contributingIds,
    updatedIds,
    pushedIds,
    phase,
    hasLazy,
    leaf,
  } = options

  if (
    contributingIds.includes(id) ||
    (phase === 'complete-overlap' && activeId === id)
  ) {
    return 'border-emerald-500/60 bg-emerald-500/20 text-foreground ring-2 ring-emerald-500/30'
  }
  if (
    (updatedIds.includes(id) || pushedIds.includes(id)) &&
    (phase === 'apply' ||
      phase === 'push' ||
      phase === 'pull' ||
      phase === 'create-leaf' ||
      phase === 'merge-children')
  ) {
    return 'border-amber-500/60 bg-amber-500/20 text-foreground ring-2 ring-amber-500/30'
  }
  if (activeId === id) {
    return 'border-sky-500/60 bg-sky-500/20 text-foreground ring-2 ring-sky-500/30'
  }
  if (visitedIds.includes(id)) {
    return 'border-violet-500/50 bg-violet-500/15 text-foreground'
  }
  if (phase === 'no-overlap' && activeId === id) {
    return 'border-rose-500/50 bg-rose-500/15 text-foreground'
  }
  if (hasLazy) {
    return 'border-orange-500/50 bg-orange-500/10 text-foreground'
  }
  if (leaf) {
    return 'border-border bg-surface text-foreground'
  }
  return 'border-border/80 bg-muted/40 text-foreground dark:bg-muted/25'
}

function isLeaf(node: LazyNodeSnapshot | LayoutNode): boolean {
  return node.leftId === null && node.rightId === null
}

/**
 * Synchronized lazy Segment Tree + array views.
 * Distinguishes applied aggregates from pending lazy tags.
 */
export function LazyPropagationPanels({
  step,
  className,
}: LazyPropagationPanelsProps) {
  const meta = step?.meta
  const snapshot = parseTreeSnapshot(
    typeof meta?.treeSnapshot === 'string'
      ? meta.treeSnapshot
      : '{"values":[],"kind":"sum","nodes":[],"rootId":null}',
  )
  const kind = readKind(meta)
  const phase = readPhase(meta)
  const activeNodeId = readString(meta, 'activeNodeId')
  const visitedIds = decodeIdList(readString(meta, 'visitedIds'))
  const contributingIds = decodeIdList(readString(meta, 'contributingIds'))
  const updatedIds = decodeIdList(readString(meta, 'updatedIds'))
  const pushedIds = decodeIdList(readString(meta, 'pushedIds'))
  const queryLeft = readNumber(meta, 'queryLeft')
  const queryRight = readNumber(meta, 'queryRight')
  const message = readString(meta, 'message')
  const result = readString(meta, 'result')
  const partialSum = readString(meta, 'partialSum')
  const lazySummary = readString(meta, 'lazySummary')

  const layout = layoutTree(snapshot)
  const byId = new Map(layout.map((node) => [node.id, node]))
  const maxDepth = layout.reduce((max, node) => Math.max(max, node.depth), 0)
  const width = Math.max(
    320,
    leafCountWidth(snapshot) * (NODE_W + 16) + H_PADDING * 2,
  )
  const height = V_PADDING * 2 + (maxDepth + 1) * LEVEL_GAP

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          {kindLabel(kind)} · lazy segment tree
        </p>
        <p className="font-mono text-[0.7rem] text-muted-foreground">
          n={snapshot.values.length}
          {phase ? ` · ${phase}` : ''}
          {queryLeft !== null && queryRight !== null
            ? ` · range[${queryLeft},${queryRight}]`
            : ''}
        </p>
      </div>

      <div
        className={cn(
          'overflow-x-auto rounded-lg border border-border/70 bg-muted/30 px-2 py-3',
          'dark:bg-muted/15',
        )}
        role="img"
        aria-label={`Lazy ${kindLabel(kind)} segment tree with ${snapshot.nodes.length} nodes`}
      >
        {snapshot.nodes.length === 0 ? (
          <p className="py-6 text-center text-body-sm text-muted-foreground">
            Empty tree — build an array to start lazy propagation.
          </p>
        ) : (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="mx-auto block max-w-none"
          >
            {layout.map((node) => {
              if (!node.leftId && !node.rightId) {
                return null
              }
              const x1 = H_PADDING + node.x * (width - H_PADDING * 2)
              const y1 = V_PADDING + node.depth * LEVEL_GAP + NODE_H / 2
              return [node.leftId, node.rightId].map((childId) => {
                if (!childId) {
                  return null
                }
                const child = byId.get(childId)
                if (!child) {
                  return null
                }
                const x2 = H_PADDING + child.x * (width - H_PADDING * 2)
                const y2 = V_PADDING + child.depth * LEVEL_GAP + NODE_H / 2
                return (
                  <line
                    key={`${node.id}-${childId}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    className="stroke-border"
                    strokeWidth={1.5}
                  />
                )
              })
            })}

            {layout.map((node) => {
              const cx = H_PADDING + node.x * (width - H_PADDING * 2)
              const cy = V_PADDING + node.depth * LEVEL_GAP + NODE_H / 2
              const tone = nodeTone({
                id: node.id,
                activeId: activeNodeId,
                visitedIds,
                contributingIds,
                updatedIds,
                pushedIds,
                phase,
                hasLazy: node.hasLazy,
                leaf: isLeaf(node),
              })

              return (
                <g key={node.id} transform={`translate(${cx}, ${cy})`}>
                  <foreignObject
                    x={-NODE_W / 2}
                    y={-NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                  >
                    <div
                      className={cn(
                        'flex h-full w-full flex-col items-center justify-center rounded-md border px-1 text-center shadow-sm transition-theme',
                        tone,
                      )}
                    >
                      <span className="font-mono text-[0.7rem] font-semibold leading-none sm:text-xs">
                        {node.value}
                      </span>
                      <span className="mt-0.5 font-mono text-[0.55rem] leading-none text-muted-foreground">
                        [{node.rangeLeft},{node.rangeRight}]
                      </span>
                      <span
                        className={cn(
                          'mt-0.5 font-mono text-[0.5rem] leading-none',
                          node.hasLazy
                            ? 'text-orange-700 dark:text-orange-300'
                            : 'text-muted-foreground/70',
                        )}
                      >
                        lazy {node.lazyLabel}
                      </span>
                    </div>
                  </foreignObject>
                </g>
              )
            })}
          </svg>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Logical array
        </p>
        <div className="flex flex-wrap gap-2">
          {snapshot.values.length === 0 ? (
            <span className="text-body-sm text-muted-foreground">[]</span>
          ) : (
            snapshot.values.map((value, index) => {
              const inRange =
                queryLeft !== null &&
                queryRight !== null &&
                index >= queryLeft &&
                index <= queryRight
              const isActive = step?.active?.includes(index)
              const isFound = step?.found?.includes(index)
              return (
                <div
                  key={`arr-${index}`}
                  className={cn(
                    'flex min-w-12 flex-col items-center rounded-md border px-2 py-1.5 font-mono text-xs transition-theme',
                    isFound
                      ? 'border-emerald-500/60 bg-emerald-500/15'
                      : isActive
                        ? 'border-sky-500/60 bg-sky-500/15'
                        : inRange
                          ? 'border-violet-500/50 bg-violet-500/10'
                          : 'border-border bg-surface',
                  )}
                >
                  <span className="text-[0.55rem] text-muted-foreground">
                    {index}
                  </span>
                  <span className="font-medium">{value}</span>
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-[0.7rem] text-muted-foreground">
        <LegendSwatch className="border-sky-500/60 bg-sky-500/20" label="Active" />
        <LegendSwatch
          className="border-violet-500/50 bg-violet-500/15"
          label="Visited"
        />
        <LegendSwatch
          className="border-emerald-500/60 bg-emerald-500/20"
          label="Contributes"
        />
        <LegendSwatch
          className="border-amber-500/60 bg-amber-500/20"
          label="Applied / pushed"
        />
        <LegendSwatch
          className="border-orange-500/50 bg-orange-500/10"
          label="Pending lazy"
        />
      </div>

      {(message || result || partialSum || lazySummary) && (
        <div className="rounded-lg border border-border/70 bg-surface px-3 py-2 text-body-sm">
          {message ? <p className="text-foreground">{message}</p> : null}
          {lazySummary ? (
            <p className="mt-1 font-mono text-[0.7rem] text-orange-700 dark:text-orange-300">
              pending: {lazySummary}
            </p>
          ) : null}
          <p className="mt-1 font-mono text-[0.75rem] text-muted-foreground">
            {partialSum !== null ? `partial: ${partialSum}` : null}
            {partialSum !== null && result !== null ? ' · ' : null}
            {result !== null ? `result: ${result}` : null}
          </p>
        </div>
      )}
    </div>
  )
}

function leafCountWidth(snapshot: LazyTreeSnapshot): number {
  return Math.max(
    1,
    snapshot.nodes.filter((node) => !node.leftId && !node.rightId).length,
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
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn('inline-block size-3 rounded-sm border', className)}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
