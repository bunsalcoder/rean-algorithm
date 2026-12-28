import { parseNumberList } from '../../algorithms/searching/paintersPartitionSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type PaintersPartitionPanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

type GroupSnapshot = {
  painter: number
  boards: number[]
  total: number
  startIndex: number
  endIndex: number
}

const PAINTER_TONES = [
  'border-violet-500/70 bg-violet-500/20 text-foreground dark:border-violet-400/70 dark:bg-violet-400/20',
  'border-indigo-500/70 bg-indigo-500/20 text-foreground dark:border-indigo-400/70 dark:bg-indigo-400/20',
  'border-sky-500/70 bg-sky-500/20 text-foreground dark:border-sky-400/70 dark:bg-sky-400/20',
  'border-teal-500/70 bg-teal-500/20 text-foreground dark:border-teal-400/70 dark:bg-teal-400/20',
  'border-emerald-500/70 bg-emerald-500/20 text-foreground dark:border-emerald-400/70 dark:bg-emerald-400/20',
  'border-amber-500/70 bg-amber-500/20 text-foreground dark:border-amber-400/70 dark:bg-amber-400/20',
  'border-orange-500/70 bg-orange-500/20 text-foreground dark:border-orange-400/70 dark:bg-orange-400/20',
  'border-rose-500/70 bg-rose-500/20 text-foreground dark:border-rose-400/70 dark:bg-rose-400/20',
  'border-fuchsia-500/70 bg-fuchsia-500/20 text-foreground dark:border-fuchsia-400/70 dark:bg-fuchsia-400/20',
  'border-cyan-500/70 bg-cyan-500/20 text-foreground dark:border-cyan-400/70 dark:bg-cyan-400/20',
  'border-lime-500/70 bg-lime-500/20 text-foreground dark:border-lime-400/70 dark:bg-lime-400/20',
  'border-blue-500/70 bg-blue-500/20 text-foreground dark:border-blue-400/70 dark:bg-blue-400/20',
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
  return typeof value === 'number' ? value : null
}

function readBoolean(
  meta: VisualizationStep['meta'],
  key: string,
): boolean | null {
  const value = meta?.[key]
  return typeof value === 'boolean' ? value : null
}

function parseGroups(raw: string | null): GroupSnapshot[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.flatMap((item) => {
      if (!item || typeof item !== 'object') {
        return []
      }
      const record = item as Record<string, unknown>
      if (
        typeof record.painter !== 'number' ||
        !Array.isArray(record.boards) ||
        typeof record.total !== 'number' ||
        typeof record.startIndex !== 'number' ||
        typeof record.endIndex !== 'number'
      ) {
        return []
      }
      return [
        {
          painter: record.painter,
          boards: record.boards.filter(
            (value): value is number => typeof value === 'number',
          ),
          total: record.total,
          startIndex: record.startIndex,
          endIndex: record.endIndex,
        },
      ]
    })
  } catch {
    return []
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="text-label text-[0.6rem] tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-sm text-foreground">{value}</p>
    </div>
  )
}

function painterTone(painter: number): string {
  return PAINTER_TONES[(painter - 1) % PAINTER_TONES.length]!
}

function maxLength(boards: readonly number[]): number {
  let current = 1
  for (const value of boards) {
    if (value > current) {
      current = value
    }
  }
  return current
}

function boardHeight(length: number, longest: number): number {
  const ratio = longest === 0 ? 0 : length / longest
  return 36 + Math.round(ratio * 56)
}

function boardTone(options: {
  index: number
  currentIndex: number | null
  painter: number | null
  fits: boolean | null
  startedNewGroup: boolean | null
}): string {
  const { index, currentIndex, painter, fits, startedNewGroup } = options
  if (currentIndex === index) {
    if (fits === true) {
      return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-2 ring-emerald-500/30 motion-safe:scale-105'
    }
    if (startedNewGroup === true || fits === false) {
      return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-2 ring-amber-500/30 motion-safe:scale-105'
    }
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 motion-safe:scale-105'
  }
  if (painter !== null) {
    return painterTone(painter)
  }
  return 'border-border bg-surface text-foreground'
}

/**
 * Board array, painter allocation, and binary-search panels for Painter's Partition.
 */
export function PaintersPartitionPanels({
  step,
  className,
}: PaintersPartitionPanelsProps) {
  const meta = step?.meta
  const phase = readString(meta, 'phase')
  const error = readString(meta, 'error')
  const parsedBoards = parseNumberList(readString(meta, 'boards'))
  const boards =
    parsedBoards.length > 0 ? parsedBoards : step?.array ? [...step.array] : []
  const painters = readNumber(meta, 'painters')
  const candidate = readNumber(meta, 'candidate')
  const currentIndex =
    readNumber(meta, 'currentIndex') ?? step?.active?.[0] ?? null
  const currentLength = readNumber(meta, 'currentLength')
  const currentPainter = readNumber(meta, 'currentPainter')
  const runningTotal = readNumber(meta, 'runningTotal')
  const remainingCapacity = readNumber(meta, 'remainingCapacity')
  const startedNewGroup = readBoolean(meta, 'startedNewGroup')
  const fits = readBoolean(meta, 'fits')
  const paintersRequired = readNumber(meta, 'paintersRequired')
  const groupTriggerIndex = readNumber(meta, 'groupTriggerIndex')
  const groupTriggerLength = readNumber(meta, 'groupTriggerLength')
  const groups = parseGroups(readString(meta, 'groups'))
  const feasible = readBoolean(meta, 'feasible')
  const reason = readString(meta, 'reason')
  const low = readNumber(meta, 'low')
  const high = readNumber(meta, 'high')
  const mid = readNumber(meta, 'mid')
  const bestCandidate = readNumber(meta, 'bestCandidate')
  const answer = readNumber(meta, 'answer')
  const nextLow = readNumber(meta, 'nextLow')
  const nextHigh = readNumber(meta, 'nextHigh')
  const painterByIndex = new Map<number, number>()
  for (const group of groups) {
    for (let index = group.startIndex; index <= group.endIndex; index += 1) {
      painterByIndex.set(index, group.painter)
    }
  }
  const longest = maxLength(boards)

  return (
    <div className={cn('space-y-4', className)}>
      {error ? (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-body-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Boards
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Original order [{boards.join(', ') || '—'}]
          {painters !== null ? ` · k = ${painters}` : ''}
        </p>
        {boards.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            {boards.map((length, index) => (
              <div
                key={`${length}-${index}`}
                className={cn(
                  'flex min-w-14 flex-col items-center justify-end rounded-md border px-2 py-2 font-mono text-sm transition-theme motion-reduce:transition-none',
                  boardTone({
                    index,
                    currentIndex,
                    painter: painterByIndex.get(index) ?? null,
                    fits,
                    startedNewGroup,
                  }),
                )}
                style={{ minHeight: boardHeight(length, longest) }}
              >
                <span>{length}</span>
                <span className="mt-1 text-[0.65rem] text-muted-foreground">
                  Board {index + 1}
                  {painterByIndex.get(index)
                    ? ` · P${painterByIndex.get(index)}`
                    : ''}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-body-sm text-muted-foreground">
            Enter board lengths to draw the boards.
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Taller blocks represent longer boards. Each painter keeps a distinct
          color. The highlighted board is the one currently being assigned.
          Order never changes.
        </p>
      </div>

      {painters !== null ? (
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Available painters
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: painters }, (_, index) => {
              const painter = index + 1
              const used = groups.some((group) => group.painter === painter)
              const active = currentPainter === painter
              return (
                <div
                  key={`painter-slot-${painter}`}
                  className={cn(
                    'rounded-md border px-3 py-2 font-mono text-xs transition-theme motion-reduce:transition-none',
                    painterTone(painter),
                    active
                      ? 'ring-2 ring-primary/40'
                      : used
                        ? 'opacity-100'
                        : 'opacity-60',
                  )}
                >
                  Painter {painter}
                  {active ? ' · current' : used ? ' · assigned' : ' · waiting'}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Painter assignment
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat
              label="Maximum workload limit"
              value={candidate === null ? '—' : String(candidate)}
            />
            <Stat
              label="Painters used"
              value={paintersRequired === null ? '—' : String(paintersRequired)}
            />
            <Stat
              label="Current board"
              value={
                currentIndex === null
                  ? '—'
                  : `Board ${currentIndex + 1}${currentLength === null ? '' : ` · length ${currentLength}`}`
              }
            />
            <Stat
              label="Current painter"
              value={
                currentPainter === null ? '—' : `Painter ${currentPainter}`
              }
            />
            <Stat
              label="Current workload"
              value={runningTotal === null ? '—' : String(runningTotal)}
            />
            <Stat
              label="Remaining capacity"
              value={
                remainingCapacity === null ? '—' : String(remainingCapacity)
              }
            />
          </div>
          <div className="mt-3 space-y-2">
            {groups.length === 0 ? (
              <p className="text-body-sm text-muted-foreground">
                No boards have been assigned yet.
              </p>
            ) : (
              groups.map((group) => (
                <div
                  key={`painter-${group.painter}`}
                  className={cn(
                    'rounded-lg border px-3 py-2',
                    painterTone(group.painter),
                  )}
                >
                  <p className="font-mono text-xs text-primary">
                    Painter {group.painter}
                  </p>
                  <p className="mt-1 font-mono text-sm text-foreground">
                    [{group.boards.join(', ')}] → {group.total}
                  </p>
                  {candidate !== null ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Remaining capacity {candidate - group.total}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
          {groupTriggerIndex !== null ? (
            <p className="mt-3 text-xs text-muted-foreground">
              First board that opened a new painter group: Board{' '}
              {groupTriggerIndex + 1}
              {groupTriggerLength !== null
                ? ` (length ${groupTriggerLength})`
                : ''}
              .
            </p>
          ) : null}
          <p className="mt-3 text-body-sm text-foreground" aria-live="polite">
            {reason ??
              'Run an assignment step to see why a board fits or must move to the next painter.'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Binary Search
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat label="Low" value={low === null ? '—' : String(low)} />
            <Stat label="High" value={high === null ? '—' : String(high)} />
            <Stat
              label="Lower midpoint"
              value={mid === null ? '—' : String(mid)}
            />
            <Stat
              label="Feasible"
              value={feasible === null ? '—' : feasible ? 'true' : 'false'}
            />
            <Stat
              label="Updated interval"
              value={
                nextLow === null || nextHigh === null
                  ? '—'
                  : `[${nextLow}..${nextHigh}]`
              }
            />
            <Stat
              label="Current best"
              value={bestCandidate === null ? '—' : String(bestCandidate)}
            />
          </div>
          {phase === 'complete' && answer !== null ? (
            <div className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-foreground">
              <p className="font-mono">
                Minimum maximum workload = {answer}.
              </p>
              {groups.length > 0 ? (
                <ul className="mt-2 space-y-1 font-mono text-xs">
                  {groups.map((group) => (
                    <li key={`final-${group.painter}`}>
                      Painter {group.painter}: [{group.boards.join(', ')}] ={' '}
                      {group.total}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {step?.explanation ? (
        <p className="text-body-sm text-foreground">{step.explanation}</p>
      ) : null}
    </div>
  )
}
