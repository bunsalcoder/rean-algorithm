/**
 * Educational step generators for the Union-Find / DSU lesson playground.
 *
 * Each step embeds an immutable DSU snapshot so previous/next scrubbing never
 * mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  UnionFind,
  type UnionFindOptions,
  type UnionFindSnapshot,
  type UnionStrategy,
} from './unionFind'

export type DsuOperation = 'find' | 'union' | 'connected' | 'reset' | 'inspect'

export type DsuPhase =
  | 'initialize'
  | 'find-start'
  | 'find-climb'
  | 'find-root'
  | 'path-compress'
  | 'union-start'
  | 'union-same'
  | 'union-attach'
  | 'connected-check'
  | 'connected-result'
  | 'reset'
  | 'inspect'
  | 'invalid'
  | 'complete'

export type DsuOptimizationMode =
  | 'naive'
  | 'path-compression'
  | 'union-by-rank'
  | 'union-by-size'
  | 'full' // path compression + union by rank (production default)

export type DsuPresetId =
  | 'isolated'
  | 'two-groups'
  | 'merge-groups'
  | 'tall-naive'
  | 'path-compression'
  | 'union-by-size'
  | 'union-by-rank'

export type DsuPreset = {
  readonly id: DsuPresetId
  readonly label: string
  readonly description: string
  readonly elements: readonly string[]
  readonly mode: DsuOptimizationMode
  /** Unions applied after init to build the starting forest. */
  readonly seedUnions: readonly (readonly [string, string])[]
  /** Optional follow-up operation highlighted in the UI. */
  readonly suggestedOperation?: DsuOperation
  readonly suggestedA?: string
  readonly suggestedB?: string
}

export const DSU_DEFAULT_ELEMENTS = ['0', '1', '2', '3', '4', '5'] as const

export const DSU_OPTIMIZATION_MODES: {
  readonly id: DsuOptimizationMode
  readonly label: string
  readonly description: string
}[] = [
  {
    id: 'naive',
    label: 'Naive',
    description: 'No path compression; always attach the second root under the first.',
  },
  {
    id: 'path-compression',
    label: 'Path compression',
    description: 'Find flattens paths; unions stay naive (no rank/size balancing).',
  },
  {
    id: 'union-by-rank',
    label: 'Union by rank',
    description: 'Attach by rank only — no path compression.',
  },
  {
    id: 'union-by-size',
    label: 'Union by size',
    description: 'Attach the smaller component under the larger — no path compression.',
  },
  {
    id: 'full',
    label: 'Compression + rank',
    description: 'Production default used by Cycle Detection and Kruskal.',
  },
]

export const DSU_PRESETS: readonly DsuPreset[] = [
  {
    id: 'isolated',
    label: 'Isolated nodes',
    description: 'Six elements, each its own component.',
    elements: DSU_DEFAULT_ELEMENTS,
    mode: 'full',
    seedUnions: [],
    suggestedOperation: 'union',
    suggestedA: '0',
    suggestedB: '1',
  },
  {
    id: 'two-groups',
    label: 'Two groups',
    description: 'Components {0,1,2} and {3,4,5}.',
    elements: DSU_DEFAULT_ELEMENTS,
    mode: 'full',
    seedUnions: [
      ['0', '1'],
      ['1', '2'],
      ['3', '4'],
      ['4', '5'],
    ],
    suggestedOperation: 'connected',
    suggestedA: '0',
    suggestedB: '5',
  },
  {
    id: 'merge-groups',
    label: 'Merge groups',
    description: 'Two groups ready to merge with union(2, 3).',
    elements: DSU_DEFAULT_ELEMENTS,
    mode: 'full',
    seedUnions: [
      ['0', '1'],
      ['1', '2'],
      ['3', '4'],
      ['4', '5'],
    ],
    suggestedOperation: 'union',
    suggestedA: '2',
    suggestedB: '3',
  },
  {
    id: 'tall-naive',
    label: 'Tall naive tree',
    description: 'Chain 0→1→2→3→4→5 built without balancing (find walks the spine).',
    elements: DSU_DEFAULT_ELEMENTS,
    mode: 'naive',
    seedUnions: [],
    suggestedOperation: 'find',
    suggestedA: '0',
  },
  {
    id: 'path-compression',
    label: 'Path compression',
    description: 'Tall chain; find(0) with compression flattens the spine onto the root.',
    elements: DSU_DEFAULT_ELEMENTS,
    mode: 'path-compression',
    seedUnions: [],
    suggestedOperation: 'find',
    suggestedA: '0',
  },
  {
    id: 'union-by-size',
    label: 'Union by size',
    description: 'Sizes 3 and 2 about to merge — watch the smaller attach.',
    elements: ['0', '1', '2', '3', '4'],
    mode: 'union-by-size',
    seedUnions: [
      ['0', '1'],
      ['1', '2'],
      ['3', '4'],
    ],
    suggestedOperation: 'union',
    suggestedA: '0',
    suggestedB: '3',
  },
  {
    id: 'union-by-rank',
    label: 'Union by rank',
    description: 'Equal-rank roots merge and bump rank.',
    elements: ['0', '1', '2', '3'],
    mode: 'union-by-rank',
    seedUnions: [
      ['0', '1'],
      ['2', '3'],
    ],
    suggestedOperation: 'union',
    suggestedA: '0',
    suggestedB: '2',
  },
]

export function modeToOptions(mode: DsuOptimizationMode): UnionFindOptions {
  switch (mode) {
    case 'naive':
      return { pathCompression: false, unionStrategy: 'naive' }
    case 'path-compression':
      return { pathCompression: true, unionStrategy: 'naive' }
    case 'union-by-rank':
      return { pathCompression: false, unionStrategy: 'rank' }
    case 'union-by-size':
      return { pathCompression: false, unionStrategy: 'size' }
    case 'full':
    default:
      return { pathCompression: true, unionStrategy: 'rank' }
  }
}

export function createDsuSnapshot(
  elements: readonly string[],
  mode: DsuOptimizationMode = 'full',
  seedUnions: readonly (readonly [string, string])[] = [],
): UnionFindSnapshot {
  const dsu = new UnionFind(elements, modeToOptions(mode))
  for (const [a, b] of seedUnions) {
    dsu.union(a, b)
  }
  return dsu.snapshot()
}

/**
 * Build a linked chain 0→1→2→…→n-1 using naive attach without compression,
 * then optionally enable path compression on the returned snapshot for demos.
 */
export function createTallChainSnapshot(
  count = 6,
  pathCompression = false,
): UnionFindSnapshot {
  const elements = Array.from({ length: count }, (_, index) => String(index))
  const dsu = new UnionFind(elements, {
    pathCompression: false,
    unionStrategy: 'naive',
  })
  // union(i, i-1) attaches root(i-1) under i → grows a single spine.
  for (let index = 1; index < count; index += 1) {
    dsu.union(String(index), String(index - 1))
  }
  const snapshot = dsu.snapshot()
  return { ...snapshot, pathCompression }
}

export function snapshotFromPreset(preset: DsuPreset): UnionFindSnapshot {
  if (preset.id === 'tall-naive') {
    return createTallChainSnapshot(preset.elements.length, false)
  }
  if (preset.id === 'path-compression') {
    return createTallChainSnapshot(preset.elements.length, true)
  }
  return createDsuSnapshot(preset.elements, preset.mode, preset.seedUnions)
}

export function serializeDsuSnapshot(snapshot: UnionFindSnapshot): string {
  return JSON.stringify(snapshot)
}

export function parseDsuSnapshot(raw: string | null | undefined): UnionFindSnapshot | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as UnionFindSnapshot
    if (!parsed || !Array.isArray(parsed.elements) || typeof parsed.parents !== 'object') {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function strategyLabel(strategy: UnionStrategy): string {
  if (strategy === 'size') return 'union by size'
  if (strategy === 'naive') return 'naive attach'
  return 'union by rank'
}

type StepFields = {
  id: string
  title: string
  explanation: string
  detail?: string
  phase: DsuPhase
  operation: DsuOperation
  snapshot: UnionFindSnapshot
  activeElements?: readonly string[]
  path?: readonly string[]
  roots?: readonly string[]
  highlightRoot?: string | null
  attachChild?: string | null
  attachParent?: string | null
  operandA?: string | null
  operandB?: string | null
  result?: string | null
  success?: boolean | null
  message: string
  complete?: boolean
}

function pushDsuStep(steps: VisualizationStep[], fields: StepFields): void {
  const roots =
    fields.roots ??
    fields.snapshot.elements.filter(
      (element) => fields.snapshot.parents[element] === element,
    )

  steps.push({
    id: fields.id,
    title: fields.title,
    explanation: fields.explanation,
    detail: fields.detail,
    active: fields.activeElements?.map((element) =>
      fields.snapshot.elements.indexOf(element),
    ).filter((index) => index >= 0),
    highlighted: fields.path?.map((element) =>
      fields.snapshot.elements.indexOf(element),
    ).filter((index) => index >= 0),
    found: fields.highlightRoot
      ? [fields.snapshot.elements.indexOf(fields.highlightRoot)].filter(
          (index) => index >= 0,
        )
      : undefined,
    meta: {
      phase: fields.phase,
      operation: fields.operation,
      dsuSnapshot: serializeDsuSnapshot(fields.snapshot),
      pathCompression: fields.snapshot.pathCompression,
      unionStrategy: fields.snapshot.unionStrategy,
      componentsCount: fields.snapshot.components,
      activeElements: (fields.activeElements ?? []).join(','),
      path: (fields.path ?? []).join(' → '),
      roots: roots.join(','),
      highlightRoot: fields.highlightRoot ?? null,
      attachChild: fields.attachChild ?? null,
      attachParent: fields.attachParent ?? null,
      operandA: fields.operandA ?? null,
      operandB: fields.operandB ?? null,
      result: fields.result ?? null,
      success: fields.success ?? null,
      message: fields.message,
      complete: fields.complete ?? false,
      parentsJson: JSON.stringify(fields.snapshot.parents),
      ranksJson: JSON.stringify(fields.snapshot.ranks),
      sizesJson: JSON.stringify(fields.snapshot.sizes),
      elementsJson: JSON.stringify(fields.snapshot.elements),
    },
  })
}

function unknownElementMessage(element: string): string {
  return `Unknown element "${element}". Choose an element that exists in the structure.`
}

export type BuildDsuStepsArgs = {
  readonly snapshot: UnionFindSnapshot
  readonly operation: DsuOperation
  readonly a?: string | null
  readonly b?: string | null
}

/**
 * Build an immutable step sequence for one playground operation.
 */
export function buildDsuSteps(args: BuildDsuStepsArgs): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const { snapshot, operation } = args
  const a = args.a?.trim() ?? ''
  const b = args.b?.trim() ?? ''
  let counter = 0
  const nextId = (phase: string) => {
    counter += 1
    return `dsu-${operation}-${phase}-${counter}`
  }

  const live = UnionFind.fromSnapshot(snapshot)

  pushDsuStep(steps, {
    id: nextId('initialize'),
    title: 'Current forest',
    explanation:
      snapshot.elements.length === 0
        ? 'No elements yet. Initialize the structure with a positive count.'
        : `${snapshot.components} component${snapshot.components === 1 ? '' : 's'}. Parents point toward each set’s representative (root). Mode: ${strategyLabel(snapshot.unionStrategy)}${snapshot.pathCompression ? ' with path compression' : ' without path compression'}.`,
    detail: `Elements: [${snapshot.elements.join(', ')}]`,
    phase: 'initialize',
    operation,
    snapshot,
    roots: live.getRoots(),
    message: `${snapshot.components} component(s)`,
    complete: false,
  })

  if (snapshot.elements.length === 0 && operation !== 'reset') {
    pushDsuStep(steps, {
      id: nextId('invalid'),
      title: 'Empty structure',
      explanation: 'Add elements before running find, union, or connected.',
      phase: 'invalid',
      operation,
      snapshot,
      message: 'Empty DSU',
      success: false,
      complete: true,
    })
    return steps
  }

  if (operation === 'inspect') {
    pushDsuStep(steps, {
      id: nextId('inspect'),
      title: 'Inspect components',
      explanation: `Roots (representatives): ${live.getRoots().join(', ') || '—'}. Each root stands for one disjoint set.`,
      detail: live
        .getRoots()
        .map((root) => `{${live.getComponentMembers(root).join(', ')}}`)
        .join(' · '),
      phase: 'inspect',
      operation,
      snapshot,
      roots: live.getRoots(),
      message: `${snapshot.components} component(s)`,
      complete: true,
    })
    return steps
  }

  if (operation === 'reset') {
    const resetDsu = new UnionFind(snapshot.elements, {
      pathCompression: snapshot.pathCompression,
      unionStrategy: snapshot.unionStrategy,
    })
    const after = resetDsu.snapshot()
    pushDsuStep(steps, {
      id: nextId('reset'),
      title: 'Reset',
      explanation:
        'Every element becomes its own set again: parent[x] = x, rank[x] = 0, size[x] = 1.',
      phase: 'reset',
      operation,
      snapshot: after,
      roots: resetDsu.getRoots(),
      message: `Reset to ${after.components} components`,
      success: true,
      complete: true,
    })
    return steps
  }

  if (operation === 'find') {
    if (!snapshot.elements.includes(a)) {
      pushDsuStep(steps, {
        id: nextId('invalid'),
        title: 'Invalid find',
        explanation: unknownElementMessage(a || '?'),
        phase: 'invalid',
        operation,
        snapshot,
        operandA: a || null,
        message: 'Invalid element',
        success: false,
        complete: true,
      })
      return steps
    }

    const before = live.findWithoutCompression(a)
    pushDsuStep(steps, {
      id: nextId('find-start'),
      title: `Find(${a})`,
      explanation: `Start at ${a} and climb parent pointers until a root is reached.`,
      phase: 'find-start',
      operation,
      snapshot: live.snapshot(),
      activeElements: [a],
      path: [a],
      operandA: a,
      message: `Climb from ${a}`,
    })

    if (before.path.length > 1) {
      pushDsuStep(steps, {
        id: nextId('find-climb'),
        title: 'Climb parents',
        explanation: `Path so far: ${before.path.join(' → ')}.`,
        phase: 'find-climb',
        operation,
        snapshot: live.snapshot(),
        activeElements: [a],
        path: before.path,
        operandA: a,
        message: before.path.join(' → '),
      })
    }

    pushDsuStep(steps, {
      id: nextId('find-root'),
      title: `Root is ${before.root}`,
      explanation: `${a} belongs to the set represented by ${before.root}. Roots are their own parents.`,
      phase: 'find-root',
      operation,
      snapshot: live.snapshot(),
      activeElements: [a, before.root],
      path: before.path,
      highlightRoot: before.root,
      operandA: a,
      result: before.root,
      message: `find(${a}) = ${before.root}`,
    })

    const root = live.find(a)
    const after = live.snapshot()
    if (snapshot.pathCompression && before.path.length > 1) {
      pushDsuStep(steps, {
        id: nextId('path-compress'),
        title: 'Path compression',
        explanation: `Point every node on the path directly at root ${root}. The next find(${a}) is nearly O(1).`,
        detail: `Before: ${before.path.map((node) => `${node}→${snapshot.parents[node]}`).join(', ')}`,
        phase: 'path-compress',
        operation,
        snapshot: after,
        activeElements: before.path,
        path: before.path,
        highlightRoot: root,
        operandA: a,
        result: root,
        message: `Compressed → ${root}`,
        success: true,
        complete: true,
      })
    } else {
      pushDsuStep(steps, {
        id: nextId('complete'),
        title: 'Find complete',
        explanation: snapshot.pathCompression
          ? `${a} was already a root or a direct child — nothing to compress.`
          : 'Path compression is off in this mode, so parent pointers stay unchanged.',
        phase: 'complete',
        operation,
        snapshot: after,
        activeElements: [a],
        highlightRoot: root,
        operandA: a,
        result: root,
        message: `find(${a}) = ${root}`,
        success: true,
        complete: true,
      })
    }
    return steps
  }

  if (operation === 'connected') {
    if (!snapshot.elements.includes(a) || !snapshot.elements.includes(b)) {
      pushDsuStep(steps, {
        id: nextId('invalid'),
        title: 'Invalid connected',
        explanation: !snapshot.elements.includes(a)
          ? unknownElementMessage(a || '?')
          : unknownElementMessage(b || '?'),
        phase: 'invalid',
        operation,
        snapshot,
        operandA: a || null,
        operandB: b || null,
        message: 'Invalid element',
        success: false,
        complete: true,
      })
      return steps
    }

    const pathA = live.findWithoutCompression(a)
    pushDsuStep(steps, {
      id: nextId('find-a'),
      title: `Find(${a})`,
      explanation: `Climb from ${a}: ${pathA.path.join(' → ')}. Root ${pathA.root}.`,
      phase: 'find-climb',
      operation,
      snapshot: live.snapshot(),
      activeElements: [a],
      path: pathA.path,
      highlightRoot: pathA.root,
      operandA: a,
      operandB: b,
      message: `find(${a}) = ${pathA.root}`,
    })
    const rootA = live.find(a)

    const pathB = live.findWithoutCompression(b)
    pushDsuStep(steps, {
      id: nextId('find-b'),
      title: `Find(${b})`,
      explanation: `Climb from ${b}: ${pathB.path.join(' → ')}. Root ${pathB.root}.`,
      phase: 'find-climb',
      operation,
      snapshot: live.snapshot(),
      activeElements: [b],
      path: pathB.path,
      highlightRoot: pathB.root,
      operandA: a,
      operandB: b,
      message: `find(${b}) = ${pathB.root}`,
    })
    const rootB = live.find(b)
    const afterFinds = live.snapshot()
    const same = rootA === rootB

    pushDsuStep(steps, {
      id: nextId('connected-result'),
      title: same ? 'Same component' : 'Different components',
      explanation: same
        ? `${a} and ${b} share representative ${rootA} — they are connected.`
        : `${a}’s root is ${rootA}; ${b}’s root is ${rootB}. Different roots mean different sets.`,
      phase: 'connected-result',
      operation,
      snapshot: afterFinds,
      activeElements: [a, b],
      highlightRoot: same ? rootA : null,
      operandA: a,
      operandB: b,
      result: same ? 'true' : 'false',
      success: same,
      message: `connected(${a}, ${b}) = ${same}`,
      complete: true,
    })
    return steps
  }

  // union
  if (!snapshot.elements.includes(a) || !snapshot.elements.includes(b)) {
    pushDsuStep(steps, {
      id: nextId('invalid'),
      title: 'Invalid union',
      explanation: !snapshot.elements.includes(a)
        ? unknownElementMessage(a || '?')
        : unknownElementMessage(b || '?'),
      phase: 'invalid',
      operation,
      snapshot,
      operandA: a || null,
      operandB: b || null,
      message: 'Invalid element',
      success: false,
      complete: true,
    })
    return steps
  }

  pushDsuStep(steps, {
    id: nextId('union-start'),
    title: `Union(${a}, ${b})`,
    explanation: `Find both roots, then merge if they differ using ${strategyLabel(snapshot.unionStrategy)}.`,
    phase: 'union-start',
    operation,
    snapshot: live.snapshot(),
    activeElements: [a, b],
    operandA: a,
    operandB: b,
    message: `union(${a}, ${b})`,
  })

  const beforeA = live.findWithoutCompression(a)
  pushDsuStep(steps, {
    id: nextId('find-a'),
    title: `Find(${a})`,
    explanation: `Path: ${beforeA.path.join(' → ')}. Root ${beforeA.root}.`,
    phase: 'find-climb',
    operation,
    snapshot: live.snapshot(),
    activeElements: [a],
    path: beforeA.path,
    highlightRoot: beforeA.root,
    operandA: a,
    operandB: b,
    message: `find(${a}) = ${beforeA.root}`,
  })
  const rootA = live.find(a)

  const beforeB = live.findWithoutCompression(b)
  pushDsuStep(steps, {
    id: nextId('find-b'),
    title: `Find(${b})`,
    explanation: `Path: ${beforeB.path.join(' → ')}. Root ${beforeB.root}.`,
    phase: 'find-climb',
    operation,
    snapshot: live.snapshot(),
    activeElements: [b],
    path: beforeB.path,
    highlightRoot: beforeB.root,
    operandA: a,
    operandB: b,
    message: `find(${b}) = ${beforeB.root}`,
  })
  const rootB = live.find(b)
  const mid = live.snapshot()

  if (rootA === rootB) {
    pushDsuStep(steps, {
      id: nextId('union-same'),
      title: 'Already united',
      explanation: `${a} and ${b} already share root ${rootA}. Union does nothing; component count stays ${mid.components}.`,
      phase: 'union-same',
      operation,
      snapshot: mid,
      activeElements: [a, b],
      highlightRoot: rootA,
      operandA: a,
      operandB: b,
      result: 'false',
      success: false,
      message: `union(${a}, ${b}) → no-op`,
      complete: true,
    })
    return steps
  }

  const rankA = mid.ranks[rootA] ?? 0
  const rankB = mid.ranks[rootB] ?? 0
  const sizeA = mid.sizes[rootA] ?? 1
  const sizeB = mid.sizes[rootB] ?? 1

  live.union(a, b)
  const after = live.snapshot()
  const newParentA = after.parents[rootA]
  const attachedChild = newParentA === rootB ? rootA : rootB
  const keeper = attachedChild === rootA ? rootB : rootA

  let explanation: string
  if (snapshot.unionStrategy === 'naive') {
    explanation = `Naive attach: parent[${rootB}] = ${rootA}. Keeper root ${rootA}.`
  } else if (snapshot.unionStrategy === 'size') {
    explanation =
      sizeA < sizeB
        ? `Size(${rootA})=${sizeA} < size(${rootB})=${sizeB}. Attach ${rootA} under ${rootB}. New size(${rootB})=${sizeA + sizeB}.`
        : `Size(${rootA})=${sizeA} ≥ size(${rootB})=${sizeB}. Attach ${rootB} under ${rootA}. New size(${rootA})=${sizeA + sizeB}.`
  } else if (rankA === rankB) {
    explanation = `Equal rank ${rankA}. Attach ${rootB} under ${rootA} and bump rank(${rootA}) to ${rankA + 1}.`
  } else if (rankA < rankB) {
    explanation = `Rank(${rootA})=${rankA} < rank(${rootB})=${rankB}. Attach ${rootA} under ${rootB}.`
  } else {
    explanation = `Rank(${rootA})=${rankA} > rank(${rootB})=${rankB}. Attach ${rootB} under ${rootA}.`
  }

  pushDsuStep(steps, {
    id: nextId('union-attach'),
    title: `Merged under ${keeper}`,
    explanation,
    detail: `Components: ${after.components}. Child root ${attachedChild} now points at ${keeper}.`,
    phase: 'union-attach',
    operation,
    snapshot: after,
    activeElements: [a, b, attachedChild, keeper],
    highlightRoot: keeper,
    attachChild: attachedChild,
    attachParent: keeper,
    operandA: a,
    operandB: b,
    result: 'true',
    success: true,
    message: `United → root ${keeper}`,
    complete: true,
  })

  return steps
}

/** Apply the final state of a mutating operation to produce the next playground snapshot. */
export function applyDsuOperation(
  snapshot: UnionFindSnapshot,
  operation: DsuOperation,
  a?: string | null,
  b?: string | null,
): { snapshot: UnionFindSnapshot; ok: boolean; message: string } {
  if (operation === 'inspect') {
    return { snapshot, ok: true, message: 'Inspect only' }
  }

  const dsu = UnionFind.fromSnapshot(snapshot)

  if (operation === 'reset') {
    dsu.reset()
    return { snapshot: dsu.snapshot(), ok: true, message: 'Reset' }
  }

  const left = a?.trim() ?? ''
  const right = b?.trim() ?? ''

  try {
    if (operation === 'find') {
      const root = dsu.find(left)
      return {
        snapshot: dsu.snapshot(),
        ok: true,
        message: `find(${left}) = ${root}`,
      }
    }
    if (operation === 'connected') {
      const same = dsu.connected(left, right)
      return {
        snapshot: dsu.snapshot(),
        ok: true,
        message: `connected(${left}, ${right}) = ${same}`,
      }
    }
    const merged = dsu.union(left, right)
    return {
      snapshot: dsu.snapshot(),
      ok: true,
      message: merged
        ? `union(${left}, ${right}) merged`
        : `union(${left}, ${right}) no-op`,
    }
  } catch (error) {
    return {
      snapshot,
      ok: false,
      message: error instanceof Error ? error.message : 'Operation failed',
    }
  }
}
