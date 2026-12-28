import { parseNumberList } from '../../algorithms/searching/bookAllocationSteps'
import { cn } from '../../lib/cn'
import type { VisualizationStep } from './types'

type BookAllocationPanelsProps = {
  step: VisualizationStep | undefined
  className?: string
}

type GroupSnapshot = {
  student: number
  books: number[]
  total: number
  startIndex: number
  endIndex: number
}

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
        typeof record.student !== 'number' ||
        !Array.isArray(record.books) ||
        typeof record.total !== 'number' ||
        typeof record.startIndex !== 'number' ||
        typeof record.endIndex !== 'number'
      ) {
        return []
      }
      return [
        {
          student: record.student,
          books: record.books.filter(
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

function bookTone(options: {
  index: number
  currentIndex: number | null
  assigned: boolean
  fits: boolean | null
  startedNewGroup: boolean | null
}): string {
  const { index, currentIndex, assigned, fits, startedNewGroup } = options
  if (currentIndex === index) {
    if (fits === true) {
      return 'border-emerald-500/60 bg-emerald-500/15 text-foreground ring-2 ring-emerald-500/30 scale-105 motion-reduce:scale-100'
    }
    if (startedNewGroup === true || fits === false) {
      return 'border-amber-500/60 bg-amber-500/15 text-foreground ring-2 ring-amber-500/30 scale-105 motion-reduce:scale-100'
    }
    return 'border-primary bg-primary/15 text-foreground shadow-sm ring-2 ring-primary/30 scale-105 motion-reduce:scale-100'
  }
  if (assigned) {
    return 'border-violet-500/60 bg-violet-500/15 text-foreground dark:border-violet-400/60 dark:bg-violet-400/15'
  }
  return 'border-border bg-surface text-foreground'
}

/**
 * Book array, student allocation, and binary-search panels for Book Allocation.
 */
export function BookAllocationPanels({
  step,
  className,
}: BookAllocationPanelsProps) {
  const meta = step?.meta
  const phase = readString(meta, 'phase')
  const error = readString(meta, 'error')
  const pages = parseNumberList(readString(meta, 'pages'))
  const books = pages.length > 0 ? pages : step?.array ? [...step.array] : []
  const students = readNumber(meta, 'students')
  const candidate = readNumber(meta, 'candidate')
  const currentIndex =
    readNumber(meta, 'currentIndex') ?? step?.active?.[0] ?? null
  const currentPages = readNumber(meta, 'currentPages')
  const currentStudent = readNumber(meta, 'currentStudent')
  const runningTotal = readNumber(meta, 'runningTotal')
  const remainingCapacity = readNumber(meta, 'remainingCapacity')
  const startedNewGroup = readBoolean(meta, 'startedNewGroup')
  const fits = readBoolean(meta, 'fits')
  const studentsRequired = readNumber(meta, 'studentsRequired')
  const groupTriggerIndex = readNumber(meta, 'groupTriggerIndex')
  const groupTriggerPages = readNumber(meta, 'groupTriggerPages')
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
  const assigned = new Set<number>()
  for (const group of groups) {
    for (let index = group.startIndex; index <= group.endIndex; index += 1) {
      assigned.add(index)
    }
  }
  if (assigned.size === 0 && step?.found) {
    for (const index of step.found) {
      assigned.add(index)
    }
  }

  return (
    <div className={cn('space-y-4', className)}>
      {error ? (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-body-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
        <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
          Book Array
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Original order [{books.join(', ') || '—'}]
          {students !== null ? ` · k = ${students}` : ''}
        </p>
        {books.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {books.map((pagesValue, index) => (
              <div
                key={`${pagesValue}-${index}`}
                className={cn(
                  'flex min-w-14 flex-col items-center rounded-md border px-2 py-2 font-mono text-sm transition-theme',
                  bookTone({
                    index,
                    currentIndex,
                    assigned: assigned.has(index),
                    fits,
                    startedNewGroup,
                  }),
                )}
              >
                <span>{pagesValue}</span>
                <span className="mt-1 text-[0.65rem] text-muted-foreground">
                  Book {index + 1}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-body-sm text-muted-foreground">
            Enter page counts to draw the books.
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Purple books are already assigned. The highlighted book is the one
          currently being allocated. Order never changes.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-muted/40 p-3 dark:bg-muted/20 sm:p-4">
          <p className="text-label text-[0.65rem] tracking-[0.08em] text-primary">
            Student Allocation
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Stat
              label="Maximum allowed"
              value={candidate === null ? '—' : String(candidate)}
            />
            <Stat
              label="Students used"
              value={studentsRequired === null ? '—' : String(studentsRequired)}
            />
            <Stat
              label="Current book"
              value={
                currentIndex === null
                  ? '—'
                  : `Book ${currentIndex + 1}${currentPages === null ? '' : ` · ${currentPages} pages`}`
              }
            />
            <Stat
              label="Current student"
              value={currentStudent === null ? '—' : `Student ${currentStudent}`}
            />
            <Stat
              label="Running total"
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
                No books have been assigned yet.
              </p>
            ) : (
              groups.map((group) => (
                <div
                  key={`student-${group.student}`}
                  className="rounded-lg border border-border bg-surface px-3 py-2"
                >
                  <p className="font-mono text-xs text-primary">
                    Student {group.student}
                  </p>
                  <p className="mt-1 font-mono text-sm text-foreground">
                    [{group.books.join(', ')}] → {group.total} pages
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
              First book that opened a new student group: Book{' '}
              {groupTriggerIndex + 1}
              {groupTriggerPages !== null ? ` (${groupTriggerPages} pages)` : ''}
              .
            </p>
          ) : null}
          <p className="mt-3 text-body-sm text-foreground" aria-live="polite">
            {reason ??
              'Run an allocation step to see why a book fits or must move to the next student.'}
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
            <p className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-sm text-foreground">
              Minimum maximum pages = {answer}.
            </p>
          ) : null}
        </div>
      </div>

      {step?.explanation ? (
        <p className="text-body-sm text-foreground">{step.explanation}</p>
      ) : null}
    </div>
  )
}
