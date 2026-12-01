import {
  blackHeight,
  type RBTreeSnapshot,
} from '../../algorithms/data-structures/redBlackTree'
import {
  decodeColorMap,
  decodeIdList,
  parseTreeSnapshot,
  type RBTreePhase,
} from '../../algorithms/data-structures/redBlackTreeSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type RedBlackTreePanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

type LayoutNode = {
  id: string
  value: number
  depth: number
  x: number
  leftId: string | null
  rightId: string | null
  color: 'red' | 'black'
  showNilLeft: boolean
  showNilRight: boolean
}

const NODE_SIZE = 44
const NIL_SIZE = 18
const LEVEL_GAP = 88
const H_PADDING = 28
const V_PADDING = 28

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

function readPhase(meta: VisualizationStep['meta']): RBTreePhase | null {
  const value = meta?.phase
  return typeof value === 'string' ? (value as RBTreePhase) : null
}

function layoutTree(snapshot: RBTreeSnapshot): LayoutNode[] {
  if (!snapshot.rootId || snapshot.nodes.length === 0) {
    return []
  }

  const byId = new Map(snapshot.nodes.map((node) => [node.id, node]))
  const inorderIds: string[] = []

  function walkInorder(id: string | null) {
    if (!id) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    walkInorder(node.leftId)
    inorderIds.push(id)
    walkInorder(node.rightId)
  }

  walkInorder(snapshot.rootId)

  const indexOf = new Map(inorderIds.map((id, index) => [id, index]))
  const count = Math.max(inorderIds.length, 1)
  const laid: LayoutNode[] = []

  function place(id: string | null, depth: number) {
    if (!id) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    const index = indexOf.get(id) ?? 0
    laid.push({
      id: node.id,
      value: node.value,
      depth,
      x: (index + 0.5) / count,
      leftId: node.leftId,
      rightId: node.rightId,
      color: node.color,
      showNilLeft: node.leftId === null,
      showNilRight: node.rightId === null,
    })
    place(node.leftId, depth + 1)
    place(node.rightId, depth + 1)
  }

  place(snapshot.rootId, 0)
  return laid
}

function nodeTone(options: {
  id: string
  color: 'red' | 'black'
  rootId: string | null
  activeId: string | null
  pathIds: readonly string[]
  insertId: string | null
  deleteId: string | null
  risingId: string | null
  focusId: string | null
  uncleId: string | null
  siblingId: string | null
  phase: RBTreePhase | null
}): string {
  const {
    id,
    color,
    rootId,
    activeId,
    pathIds,
    insertId,
    deleteId,
    risingId,
    focusId,
    uncleId,
    siblingId,
    phase,
  } = options

  if (risingId === id && phase === 'rotate') {
    return 'border-violet-500/70 bg-violet-500/25 text-foreground ring-2 ring-violet-500/40'
  }
  if (insertId === id || (phase === 'color-red' && activeId === id)) {
    return 'border-emerald-500/60 bg-emerald-500/20 text-foreground ring-2 ring-emerald-500/30'
  }
  if (
    deleteId === id &&
    (phase === 'unlink' ||
      phase === 'identify-case' ||
      phase === 'replace-with-child' ||
      phase === 'copy-successor' ||
      phase === 'remove-successor' ||
      phase === 'double-black')
  ) {
    return 'border-rose-500/60 bg-rose-500/20 text-foreground ring-2 ring-rose-500/30'
  }
  if (uncleId === id || siblingId === id) {
    return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-2 ring-amber-500/25'
  }
  if (phase === 'found' && (focusId === id || activeId === id)) {
    return 'border-emerald-500/60 bg-emerald-500/20 text-foreground ring-2 ring-emerald-500/30'
  }
  if (activeId === id || focusId === id) {
    return 'border-sky-500/60 bg-sky-500/20 text-foreground ring-2 ring-sky-500/30'
  }
  if (pathIds.includes(id)) {
    return color === 'red'
      ? 'border-red-500/50 bg-red-500/15 text-foreground'
      : 'border-zinc-600/50 bg-zinc-800/20 text-foreground dark:bg-zinc-200/10'
  }
  if (rootId === id) {
    return color === 'red'
      ? 'border-red-600 bg-red-600/90 text-white'
      : 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
  }

  // Default: show true Red-Black color
  return color === 'red'
    ? 'border-red-600 bg-red-600 text-white shadow-sm'
    : 'border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-zinc-200 dark:bg-zinc-200 dark:text-zinc-900'
}

function edgeClass(
  fromId: string,
  toId: string,
  pathIds: readonly string[],
  activeId: string | null,
): string {
  const onPath =
    pathIds.includes(fromId) &&
    (pathIds.includes(toId) || activeId === toId)
  return onPath ? 'stroke-sky-500/70' : 'stroke-border'
}

/**
 * Educational Red-Black panels: colored nodes, NIL hints, rotations,
 * recoloring, and black-height.
 */
export function RedBlackTreePanels({
  step,
  className,
}: RedBlackTreePanelsProps) {
  const meta = step?.meta
  const snapshot = parseTreeSnapshot(readString(meta, 'treeSnapshot') ?? '')
  const phase = readPhase(meta)
  const activeId = readString(meta, 'activeId')
  const rootId = readString(meta, 'rootId') ?? snapshot.rootId
  const pathIds = decodeIdList(meta?.pathIds)
  const insertId = readString(meta, 'insertId')
  const deleteId = readString(meta, 'deleteId')
  const risingId = readString(meta, 'risingId')
  const focusId = readString(meta, 'focusId')
  const uncleId = readString(meta, 'uncleId')
  const siblingId = readString(meta, 'siblingId')
  const caseKind = readString(meta, 'caseKind')
  const rotationType = readString(meta, 'rotationType')
  const result = readString(meta, 'result')
  const message = readString(meta, 'message')
  const treeHeight = readNumber(meta, 'treeHeight')
  const treeSize = readNumber(meta, 'treeSize')
  const operand = readNumber(meta, 'operand')
  const metaBlackHeight = readNumber(meta, 'blackHeight')
  const colorMap = decodeColorMap(meta?.nodeColors)

  const layout = layoutTree(snapshot)
  const byId = new Map(snapshot.nodes.map((node) => [node.id, node]))
  const maxDepth = layout.reduce((max, node) => Math.max(max, node.depth), 0)
  const width = Math.max(320, layout.length * 76 + H_PADDING * 2)
  const heightPx = Math.max(
    160,
    (maxDepth + 1) * LEVEL_GAP + V_PADDING * 2 + (layout.some((n) => n.showNilLeft || n.showNilRight) ? 28 : 0),
  )

  const positionOf = new Map(
    layout.map((node) => [
      node.id,
      {
        cx: H_PADDING + node.x * (width - H_PADDING * 2),
        cy: V_PADDING + node.depth * LEVEL_GAP + NODE_SIZE / 2,
      },
    ]),
  )

  const bh =
    metaBlackHeight ??
    blackHeight(snapshot, snapshot.rootId)

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label text-[0.65rem] tracking-[0.08em]">
          Red-Black tree
        </p>
        <p className="font-mono text-[0.7rem] text-muted-foreground">
          size={treeSize ?? snapshot.nodes.length}
          {' · '}
          height={treeHeight ?? '—'}
          {' · '}
          bh={bh ?? '—'}
          {operand !== null ? ` · value=${operand}` : ''}
          {rotationType ? ` · rot=${rotationType}` : ''}
          {caseKind && caseKind !== rotationType ? ` · case=${caseKind}` : ''}
        </p>
      </div>

      <div
        className={cn(
          'overflow-x-auto rounded-lg border border-border/70 bg-muted/30',
          'dark:bg-muted/15',
        )}
        role="img"
        aria-label="Red-Black tree diagram with node colors and NIL leaves"
      >
        {layout.length === 0 ? (
          <div className="flex min-h-[8rem] items-center justify-center px-4 py-8">
            <p className="font-mono text-sm text-muted-foreground">
              empty tree (height = -1, bh = 0)
            </p>
          </div>
        ) : (
          <div className="relative mx-auto" style={{ width, height: heightPx }}>
            <svg
              width={width}
              height={heightPx}
              className="absolute inset-0"
              aria-hidden="true"
            >
              {layout.map((node) => {
                const from = positionOf.get(node.id)
                if (!from) {
                  return null
                }
                return (
                  <g key={`edges-${node.id}`}>
                    {node.leftId
                      ? (() => {
                          const to = positionOf.get(node.leftId)
                          if (!to) {
                            return null
                          }
                          return (
                            <line
                              x1={from.cx}
                              y1={from.cy + NODE_SIZE / 2 - 4}
                              x2={to.cx}
                              y2={to.cy - NODE_SIZE / 2 + 4}
                              className={edgeClass(
                                node.id,
                                node.leftId,
                                pathIds,
                                activeId,
                              )}
                              strokeWidth={2}
                            />
                          )
                        })()
                      : (
                        <line
                          x1={from.cx}
                          y1={from.cy + NODE_SIZE / 2 - 4}
                          x2={from.cx - 18}
                          y2={from.cy + NODE_SIZE / 2 + 22}
                          className="stroke-border/70"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                        />
                      )}
                    {node.rightId
                      ? (() => {
                          const to = positionOf.get(node.rightId)
                          if (!to) {
                            return null
                          }
                          return (
                            <line
                              x1={from.cx}
                              y1={from.cy + NODE_SIZE / 2 - 4}
                              x2={to.cx}
                              y2={to.cy - NODE_SIZE / 2 + 4}
                              className={edgeClass(
                                node.id,
                                node.rightId,
                                pathIds,
                                activeId,
                              )}
                              strokeWidth={2}
                            />
                          )
                        })()
                      : (
                        <line
                          x1={from.cx}
                          y1={from.cy + NODE_SIZE / 2 - 4}
                          x2={from.cx + 18}
                          y2={from.cy + NODE_SIZE / 2 + 22}
                          className="stroke-border/70"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                        />
                      )}
                  </g>
                )
              })}
            </svg>

            {layout.map((node) => {
              const pos = positionOf.get(node.id)
              const source = byId.get(node.id)
              if (!pos || !source) {
                return null
              }
              const color = colorMap.get(node.id) ?? node.color
              const labels: string[] = []
              if (node.id === rootId) {
                labels.push('root')
              }
              if (risingId === node.id) {
                labels.push('rises')
              }
              if (insertId === node.id) {
                labels.push('inserted')
              }
              if (deleteId === node.id) {
                labels.push('delete')
              }
              if (uncleId === node.id) {
                labels.push('uncle')
              }
              if (siblingId === node.id) {
                labels.push('sibling')
              }
              if (activeId === node.id) {
                labels.push('current')
              }

              return (
                <div
                  key={node.id}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
                  style={{ left: pos.cx, top: pos.cy }}
                >
                  <span
                    className={cn(
                      'inline-flex size-11 flex-col items-center justify-center rounded-full border font-mono text-sm font-medium leading-none',
                      'transition-[border-color,background-color,box-shadow] duration-200',
                      'motion-reduce:transition-none',
                      nodeTone({
                        id: node.id,
                        color,
                        rootId,
                        activeId,
                        pathIds,
                        insertId,
                        deleteId,
                        risingId,
                        focusId,
                        uncleId,
                        siblingId,
                        phase,
                      }),
                    )}
                    title={`id ${node.id} · ${color}${labels.length ? ` · ${labels.join(', ')}` : ''}`}
                  >
                    <span>{node.value}</span>
                    <span className="mt-0.5 text-[0.55rem] font-normal opacity-80">
                      {color === 'red' ? 'R' : 'B'}
                    </span>
                  </span>
                  {labels.length > 0 ? (
                    <span className="max-w-[5.5rem] truncate text-center font-mono text-[0.55rem] text-muted-foreground">
                      {labels.join(' · ')}
                    </span>
                  ) : (
                    <span className="h-3" aria-hidden="true" />
                  )}
                  {(node.showNilLeft || node.showNilRight) && (
                    <div className="mt-0.5 flex gap-3">
                      {node.showNilLeft ? (
                        <span
                          className="inline-flex items-center justify-center rounded-sm border border-zinc-700/60 bg-zinc-900/80 font-mono text-[0.45rem] text-white dark:border-zinc-300/50 dark:bg-zinc-200/80 dark:text-zinc-900"
                          style={{ width: NIL_SIZE, height: NIL_SIZE }}
                          title="NIL (black sentinel)"
                        >
                          N
                        </span>
                      ) : (
                        <span style={{ width: NIL_SIZE }} />
                      )}
                      {node.showNilRight ? (
                        <span
                          className="inline-flex items-center justify-center rounded-sm border border-zinc-700/60 bg-zinc-900/80 font-mono text-[0.45rem] text-white dark:border-zinc-300/50 dark:bg-zinc-200/80 dark:text-zinc-900"
                          style={{ width: NIL_SIZE, height: NIL_SIZE }}
                          title="NIL (black sentinel)"
                        >
                          N
                        </span>
                      ) : (
                        <span style={{ width: NIL_SIZE }} />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3 text-[0.7rem] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-red-600 bg-red-600" />
          Red
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-zinc-900 bg-zinc-900 dark:border-zinc-200 dark:bg-zinc-200" />
          Black
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex size-2.5 items-center justify-center rounded-sm border border-zinc-700 bg-zinc-900 text-[0.35rem] text-white dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-900">
            N
          </span>
          NIL (black)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-sky-500/60 bg-sky-500/20" />
          Current
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-violet-500/60 bg-violet-500/20" />
          Rising in rotation
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-amber-500/60 bg-amber-500/15" />
          Uncle / sibling
        </span>
      </div>

      {(message || result) && (
        <p
          className="rounded-md border border-border/70 bg-surface px-3 py-2 text-body-sm text-muted-foreground"
          aria-live="polite"
        >
          {message}
          {result ? (
            <>
              {' '}
              <span className="font-mono text-foreground">→ {result}</span>
            </>
          ) : null}
        </p>
      )}
    </div>
  )
}
