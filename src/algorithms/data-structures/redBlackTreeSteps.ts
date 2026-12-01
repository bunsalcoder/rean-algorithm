/**
 * Step generator for Red-Black Tree visualization.
 *
 * Each step embeds an immutable `treeSnapshot` so previous/next scrubbing
 * never mutates historical frames. Pure data — no React.
 */

import type { VisualizationStep } from '../../components/visualizations/types'
import {
  blackHeight,
  bstInsertRed,
  cloneSnapshot,
  createEmpty,
  deleteValueWithEvents,
  formatTree,
  height,
  insert as treeInsert,
  insertFixupWithEvents,
  isEmpty,
  isValidRedBlackTree,
  nodeColor,
  pathToNode,
  search as treeSearch,
  size,
  type RBNodeSnapshot,
  type RBTreeSnapshot,
} from './redBlackTree'

export type RBTreeOperation =
  | 'insert'
  | 'search'
  | 'delete'
  | 'rotate-left'
  | 'rotate-right'
  | 'rotate-left-right'
  | 'rotate-right-left'

export type RBTreePhase =
  | 'initialize'
  | 'compare'
  | 'go-left'
  | 'go-right'
  | 'insert'
  | 'color-red'
  | 'duplicate'
  | 'found'
  | 'not-found'
  | 'check-properties'
  | 'recolor'
  | 'rotate'
  | 'root-black'
  | 'identify-case'
  | 'unlink'
  | 'replace-with-child'
  | 'find-successor'
  | 'copy-successor'
  | 'remove-successor'
  | 'double-black'
  | 'fixup'
  | 'valid'
  | 'invalid'
  | 'complete'

type StepMetaFields = {
  phase: RBTreePhase
  operation: RBTreeOperation
  treeSnapshot: string
  rootId: string | null
  activeId: string | null
  pathIds: string
  visitedIds: string
  focusId: string | null
  insertId: string | null
  deleteId: string | null
  uncleId: string | null
  siblingId: string | null
  risingId: string | null
  pivotId: string | null
  rotationType: string | null
  caseKind: string | null
  operand: number | null
  result: string | null
  success: boolean | null
  message: string
  treeHeight: number
  treeSize: number
  blackHeight: number | null
  nodeColors: string
}

/** Serialize a snapshot for VisualizationStep.meta. */
export function serializeTreeSnapshot(snapshot: RBTreeSnapshot): string {
  return JSON.stringify({
    rootId: snapshot.rootId,
    nextIdCounter: snapshot.nextIdCounter,
    nodes: snapshot.nodes,
  })
}

/** Parse a tree snapshot produced by serializeTreeSnapshot. */
export function parseTreeSnapshot(raw: string): RBTreeSnapshot {
  if (!raw) {
    return createEmpty()
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return createEmpty()
    }

    const record = parsed as Record<string, unknown>
    const rootId =
      typeof record.rootId === 'string' || record.rootId === null
        ? (record.rootId as string | null)
        : null
    const nextIdCounter =
      typeof record.nextIdCounter === 'number' &&
      Number.isFinite(record.nextIdCounter)
        ? Math.max(0, Math.floor(record.nextIdCounter))
        : 0

    const nodesRaw = record.nodes
    if (!Array.isArray(nodesRaw)) {
      return { rootId, nodes: [], nextIdCounter }
    }

    const nodes: RBNodeSnapshot[] = []
    for (const item of nodesRaw) {
      if (!item || typeof item !== 'object') {
        continue
      }
      const node = item as Record<string, unknown>
      if (
        typeof node.id !== 'string' ||
        typeof node.value !== 'number' ||
        !Number.isFinite(node.value) ||
        (node.color !== 'red' && node.color !== 'black') ||
        !(typeof node.leftId === 'string' || node.leftId === null) ||
        !(typeof node.rightId === 'string' || node.rightId === null) ||
        !(typeof node.parentId === 'string' || node.parentId === null)
      ) {
        continue
      }
      nodes.push({
        id: node.id,
        value: node.value,
        color: node.color,
        leftId: node.leftId as string | null,
        rightId: node.rightId as string | null,
        parentId: node.parentId as string | null,
      })
    }

    return { rootId, nodes, nextIdCounter }
  } catch {
    return createEmpty()
  }
}

function encodeIdList(ids: readonly string[]): string {
  return ids.join(',')
}

function encodeColors(snapshot: RBTreeSnapshot): string {
  return snapshot.nodes.map((node) => `${node.id}:${node.color}`).join(',')
}

function meta(fields: StepMetaFields): NonNullable<VisualizationStep['meta']> {
  return {
    phase: fields.phase,
    operation: fields.operation,
    treeSnapshot: fields.treeSnapshot,
    rootId: fields.rootId,
    activeId: fields.activeId,
    pathIds: fields.pathIds,
    visitedIds: fields.visitedIds,
    focusId: fields.focusId,
    insertId: fields.insertId,
    deleteId: fields.deleteId,
    uncleId: fields.uncleId,
    siblingId: fields.siblingId,
    risingId: fields.risingId,
    pivotId: fields.pivotId,
    rotationType: fields.rotationType,
    caseKind: fields.caseKind,
    operand: fields.operand,
    result: fields.result,
    success: fields.success,
    message: fields.message,
    treeHeight: fields.treeHeight,
    treeSize: fields.treeSize,
    blackHeight: fields.blackHeight,
    nodeColors: fields.nodeColors,
  }
}

function pushStep(
  steps: VisualizationStep[],
  options: {
    id: string
    title: string
    explanation: string
    detail?: string
    snapshot: RBTreeSnapshot
    phase: RBTreePhase
    operation: RBTreeOperation
    activeId?: string | null
    pathIds?: readonly string[]
    visitedIds?: readonly string[]
    focusId?: string | null
    insertId?: string | null
    deleteId?: string | null
    uncleId?: string | null
    siblingId?: string | null
    risingId?: string | null
    pivotId?: string | null
    rotationType?: string | null
    caseKind?: string | null
    operand?: number | null
    result?: string | null
    success?: boolean | null
    message?: string
    complete?: boolean
  },
): void {
  const snapshot = cloneSnapshot(options.snapshot)
  const bh = blackHeight(snapshot, snapshot.rootId)

  steps.push({
    id: options.id,
    title: options.title,
    explanation: options.explanation,
    detail: options.detail,
    array: snapshot.nodes.map((node) => node.value),
    operation: options.complete ? 'complete' : undefined,
    meta: meta({
      phase: options.phase,
      operation: options.operation,
      treeSnapshot: serializeTreeSnapshot(snapshot),
      rootId: snapshot.rootId,
      activeId: options.activeId ?? null,
      pathIds: encodeIdList(options.pathIds ?? []),
      visitedIds: encodeIdList(options.visitedIds ?? []),
      focusId: options.focusId ?? null,
      insertId: options.insertId ?? null,
      deleteId: options.deleteId ?? null,
      uncleId: options.uncleId ?? null,
      siblingId: options.siblingId ?? null,
      risingId: options.risingId ?? null,
      pivotId: options.pivotId ?? null,
      rotationType: options.rotationType ?? null,
      caseKind: options.caseKind ?? null,
      operand: options.operand ?? null,
      result: options.result ?? null,
      success: options.success ?? null,
      message: options.message ?? options.explanation,
      treeHeight: height(snapshot),
      treeSize: size(snapshot),
      blackHeight: bh,
      nodeColors: encodeColors(snapshot),
    }),
  })
}

function buildInvalidSteps(
  initial: RBTreeSnapshot,
  operation: RBTreeOperation,
  message: string,
  operand: number | null = null,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  pushStep(steps, {
    id: `${operation}-invalid`,
    title: 'Invalid input',
    explanation: message,
    snapshot: initial,
    phase: 'invalid',
    operation,
    operand,
    success: false,
    result: 'invalid',
    complete: true,
  })
  return steps
}

function nodeValue(snapshot: RBTreeSnapshot, id: string | null): string {
  if (!id) {
    return 'NIL'
  }
  const node = snapshot.nodes.find((n) => n.id === id)
  return node ? String(node.value) : '?'
}

function buildInsertSteps(
  initial: RBTreeSnapshot,
  value: number,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const operation = 'insert' as const

  pushStep(steps, {
    id: 'insert-init',
    title: 'Insert with Red-Black fix-up',
    explanation: `Insert ${value} with ordinary BST placement, color it red, then repair red-red violations with recoloring and rotations. Finish by ensuring the root is black.`,
    detail: `Current inorder: ${formatTree(initial)}. Duplicates are ignored. NIL leaves are conceptual black sentinels.`,
    snapshot: initial,
    phase: 'initialize',
    operation,
    operand: value,
    activeId: initial.rootId,
  })

  if (isEmpty(initial)) {
    const result = treeInsert(initial, value)
    pushStep(steps, {
      id: 'insert-empty-root',
      title: 'Empty tree → black root',
      explanation: `The tree is empty, so ${value} becomes the black root (properties 1–2).`,
      snapshot: result.snapshot,
      phase: 'insert',
      operation,
      operand: value,
      insertId: result.nodeId,
      activeId: result.nodeId,
      success: true,
      result: 'inserted',
    })
    pushStep(steps, {
      id: 'insert-complete-empty',
      title: 'Valid Red-Black Tree',
      explanation: `Insert complete. Black-height = ${blackHeight(result.snapshot, result.snapshot.rootId)}.`,
      snapshot: result.snapshot,
      phase: 'complete',
      operation,
      operand: value,
      insertId: result.nodeId,
      success: true,
      result: 'valid',
      complete: true,
    })
    return steps
  }

  // Walk like BST for teaching frames
  let currentId = initial.rootId
  const path: string[] = []
  while (currentId) {
    path.push(currentId)
    const node = initial.nodes.find((n) => n.id === currentId)
    if (!node) {
      break
    }
    pushStep(steps, {
      id: `insert-compare-${currentId}-${steps.length}`,
      title: `Compare with ${node.value}`,
      explanation:
        value === node.value
          ? `${value} already exists — duplicate ignored.`
          : value < node.value
            ? `${value} < ${node.value} → go left.`
            : `${value} > ${node.value} → go right.`,
      snapshot: initial,
      phase: value === node.value ? 'duplicate' : 'compare',
      operation,
      operand: value,
      activeId: currentId,
      pathIds: path,
    })
    if (value === node.value) {
      pushStep(steps, {
        id: 'insert-dup-done',
        title: 'No change',
        explanation: 'Duplicates are ignored, matching the BST lesson policy.',
        snapshot: initial,
        phase: 'complete',
        operation,
        operand: value,
        activeId: currentId,
        pathIds: path,
        success: false,
        result: 'duplicate',
        complete: true,
      })
      return steps
    }
    currentId = value < node.value ? node.leftId : node.rightId
    if (currentId) {
      pushStep(steps, {
        id: `insert-go-${currentId}-${steps.length}`,
        title: value < node.value ? 'Go left' : 'Go right',
        explanation: `Descend toward the insertion point.`,
        snapshot: initial,
        phase: value < node.value ? 'go-left' : 'go-right',
        operation,
        operand: value,
        activeId: currentId,
        pathIds: [...path, currentId],
      })
    }
  }

  const placed = bstInsertRed(initial, value)
  if (!placed.inserted || !placed.nodeId) {
    pushStep(steps, {
      id: 'insert-failed',
      title: 'Insert failed',
      explanation: 'Could not place the new node.',
      snapshot: initial,
      phase: 'invalid',
      operation,
      operand: value,
      success: false,
      complete: true,
    })
    return steps
  }

  pushStep(steps, {
    id: 'insert-place',
    title: `Place ${value} as a red leaf`,
    explanation: `BST insertion places ${value}. New nodes start red so black-height is unchanged (property 5). Check for a red parent next.`,
    snapshot: placed.snapshot,
    phase: 'color-red',
    operation,
    operand: value,
    insertId: placed.nodeId,
    activeId: placed.nodeId,
    pathIds: pathToNode(placed.snapshot, placed.nodeId),
  })

  const parentId = placed.snapshot.nodes.find((n) => n.id === placed.nodeId)
    ?.parentId
  if (parentId && nodeColor(placed.snapshot, parentId) === 'black') {
    pushStep(steps, {
      id: 'insert-parent-black',
      title: 'Parent is black — done',
      explanation:
        'No red-red violation. The tree already satisfies Red-Black properties after ensuring the root is black.',
      snapshot: placed.snapshot,
      phase: 'check-properties',
      operation,
      operand: value,
      insertId: placed.nodeId,
      activeId: placed.nodeId,
      pathIds: pathToNode(placed.snapshot, placed.nodeId),
      caseKind: 'parent-black',
    })
  }

  const fixed = insertFixupWithEvents(placed.snapshot, placed.nodeId)
  for (let i = 0; i < fixed.events.length; i += 1) {
    const event = fixed.events[i]!
    if (event.kind === 'recolor') {
      pushStep(steps, {
        id: `insert-recolor-${i}`,
        title: 'Recolor (uncle red)',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'recolor',
        operation,
        operand: value,
        insertId: placed.nodeId,
        activeId: event.nodeId,
        uncleId: event.uncleId,
        focusId: event.grandparentId,
        caseKind: event.caseKind,
        pathIds: pathToNode(event.snapshot, event.nodeId),
      })
    } else if (event.kind === 'rotate') {
      pushStep(steps, {
        id: `insert-rotate-${i}`,
        title:
          event.rotation.rotation === 'L'
            ? 'Left rotation'
            : 'Right rotation',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'rotate',
        operation,
        operand: value,
        insertId: placed.nodeId,
        activeId: event.rotation.newRootId,
        risingId: event.rotation.risingId,
        pivotId: event.rotation.pivotId,
        rotationType: event.rotation.rotation,
        caseKind: event.caseKind,
      })
    } else {
      pushStep(steps, {
        id: `insert-root-black-${i}`,
        title: 'Root must be black',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'root-black',
        operation,
        operand: value,
        insertId: placed.nodeId,
        activeId: event.snapshot.rootId,
      })
    }
  }

  pushStep(steps, {
    id: 'insert-complete',
    title: 'Valid Red-Black Tree',
    explanation: `Insert of ${value} complete. Inorder ${formatTree(fixed.snapshot)}. Valid=${isValidRedBlackTree(fixed.snapshot)}.`,
    snapshot: fixed.snapshot,
    phase: 'complete',
    operation,
    operand: value,
    insertId: placed.nodeId,
    success: true,
    result: 'valid',
    complete: true,
  })

  return steps
}

function buildSearchSteps(
  initial: RBTreeSnapshot,
  value: number,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const operation = 'search' as const

  pushStep(steps, {
    id: 'search-init',
    title: `Search for ${value}`,
    explanation:
      'Search is ordinary BST search — colors do not change the compare-and-descend walk.',
    snapshot: initial,
    phase: 'initialize',
    operation,
    operand: value,
    activeId: initial.rootId,
  })

  const result = treeSearch(initial, value)
  let pathSoFar: string[] = []
  for (const id of result.pathIds) {
    pathSoFar = [...pathSoFar, id]
    const node = initial.nodes.find((n) => n.id === id)
    if (!node) {
      continue
    }
    pushStep(steps, {
      id: `search-${id}-${steps.length}`,
      title: `Visit ${node.value} (${node.color})`,
      explanation:
        value === node.value
          ? `Found ${value}.`
          : value < node.value
            ? `${value} < ${node.value} → left.`
            : `${value} > ${node.value} → right.`,
      snapshot: initial,
      phase:
        value === node.value
          ? 'found'
          : value < node.value
            ? 'go-left'
            : 'go-right',
      operation,
      operand: value,
      activeId: id,
      focusId: value === node.value ? id : null,
      pathIds: pathSoFar,
    })
  }

  pushStep(steps, {
    id: 'search-complete',
    title: result.found ? 'Found' : 'Not found',
    explanation: result.found
      ? `${value} is in the tree.`
      : `${value} is not in the tree.`,
    snapshot: initial,
    phase: result.found ? 'found' : 'not-found',
    operation,
    operand: value,
    activeId: result.nodeId,
    focusId: result.nodeId,
    pathIds: result.pathIds,
    success: result.found,
    result: result.found ? 'found' : 'not-found',
    complete: true,
  })

  return steps
}

function buildDeleteSteps(
  initial: RBTreeSnapshot,
  value: number,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  const operation = 'delete' as const

  pushStep(steps, {
    id: 'delete-init',
    title: `Delete ${value}`,
    explanation:
      'Delete like a BST (leaf / one child / two children via successor). If a black node is removed, repair the double-black with sibling cases.',
    detail: `Current inorder: ${formatTree(initial)}.`,
    snapshot: initial,
    phase: 'initialize',
    operation,
    operand: value,
    activeId: initial.rootId,
  })

  const found = treeSearch(initial, value)
  if (!found.found || !found.nodeId) {
    pushStep(steps, {
      id: 'delete-missing',
      title: 'Value not found',
      explanation: `${value} is not in the tree — nothing to delete.`,
      snapshot: initial,
      phase: 'not-found',
      operation,
      operand: value,
      pathIds: found.pathIds,
      success: false,
      result: 'not-found',
      complete: true,
    })
    return steps
  }

  const target = initial.nodes.find((n) => n.id === found.nodeId)!
  pushStep(steps, {
    id: 'delete-found',
    title: `Located ${value} (${target.color})`,
    explanation: `Identify the BST deletion case, then apply Red-Black fix-up if a black node disappears.`,
    snapshot: initial,
    phase: 'identify-case',
    operation,
    operand: value,
    deleteId: target.id,
    activeId: target.id,
    pathIds: found.pathIds,
    caseKind:
      target.leftId === null && target.rightId === null
        ? 'leaf'
        : target.leftId === null || target.rightId === null
          ? 'one-child'
          : 'two-children',
  })

  // Show high-level case framing before applying the authoritative delete.
  if (target.leftId !== null && target.rightId !== null) {
    pushStep(steps, {
      id: 'delete-successor',
      title: 'Two children → inorder successor',
      explanation:
        'Copy the successor’s value into this node, then delete the successor node (which has at most one child).',
      snapshot: initial,
      phase: 'find-successor',
      operation,
      operand: value,
      deleteId: target.id,
      activeId: target.id,
      caseKind: 'two-children',
    })
  } else if (target.leftId === null && target.rightId === null) {
    pushStep(steps, {
      id: 'delete-leaf',
      title: 'Deleting a leaf',
      explanation:
        target.color === 'red'
          ? 'Removing a red leaf cannot break black-height — no fix-up needed.'
          : 'Removing a black leaf creates a double-black NIL that fix-up must repair.',
      snapshot: initial,
      phase: 'unlink',
      operation,
      operand: value,
      deleteId: target.id,
      activeId: target.id,
      caseKind: 'leaf',
    })
  } else {
    pushStep(steps, {
      id: 'delete-one-child',
      title: 'Deleting a node with one child',
      explanation:
        'Replace the node with its only child. If the removed node was black, fix-up may be required.',
      snapshot: initial,
      phase: 'replace-with-child',
      operation,
      operand: value,
      deleteId: target.id,
      activeId: target.id,
      caseKind: 'one-child',
    })
  }

  const result = deleteValueWithEvents(initial, value)
  if (!result.deleted) {
    pushStep(steps, {
      id: 'delete-failed',
      title: 'Delete failed',
      explanation: 'Unexpected failure during deletion.',
      snapshot: initial,
      phase: 'invalid',
      operation,
      operand: value,
      success: false,
      complete: true,
    })
    return steps
  }

  pushStep(steps, {
    id: 'delete-structural',
    title: 'Structural BST delete applied',
    explanation: result.removedBlack
      ? `Removed a black node (${result.caseKind}). A double-black position may remain — sibling fix-up comes next.`
      : `Removed a red node (${result.caseKind}). Black-height is unchanged, so no double-black fix-up is required.`,
    snapshot: result.afterStructural,
    phase: result.removedBlack ? 'double-black' : 'unlink',
    operation,
    operand: value,
    deleteId: result.nodeId,
    caseKind: result.caseKind,
  })

  for (let i = 0; i < result.events.length; i += 1) {
    const event = result.events[i]!
    if (event.kind === 'case') {
      pushStep(steps, {
        id: `delete-case-${i}`,
        title: `Fix-up: ${event.caseKind} (${event.side})`,
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'fixup',
        operation,
        operand: value,
        deleteId: result.nodeId,
        siblingId: event.siblingId,
        activeId: event.xId,
        focusId: event.parentId,
        caseKind: event.caseKind,
      })
    } else if (event.kind === 'rotate') {
      pushStep(steps, {
        id: `delete-rotate-${i}`,
        title:
          event.rotation.rotation === 'L'
            ? 'Left rotation (delete fix-up)'
            : 'Right rotation (delete fix-up)',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'rotate',
        operation,
        operand: value,
        risingId: event.rotation.risingId,
        pivotId: event.rotation.pivotId,
        rotationType: event.rotation.rotation,
        activeId: event.rotation.newRootId,
      })
    } else if (event.kind === 'recolor') {
      pushStep(steps, {
        id: `delete-recolor-${i}`,
        title: 'Recolor after delete',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'recolor',
        operation,
        operand: value,
      })
    } else {
      pushStep(steps, {
        id: `delete-fixup-done-${i}`,
        title: 'Fix-up finished',
        explanation: event.message,
        snapshot: event.snapshot,
        phase: 'valid',
        operation,
        operand: value,
      })
    }
  }

  pushStep(steps, {
    id: 'delete-complete',
    title: 'Valid Red-Black Tree',
    explanation: `Deleted ${value} (${result.caseKind ?? 'unknown'}). Inorder ${formatTree(result.snapshot)}. Valid=${isValidRedBlackTree(result.snapshot)}.`,
    snapshot: result.snapshot,
    phase: 'complete',
    operation,
    operand: value,
    deleteId: result.nodeId,
    success: true,
    result: 'valid',
    caseKind: result.caseKind,
    complete: true,
  })

  return steps
}

function buildRotationDemoSteps(
  operation: RBTreeOperation,
  values: readonly number[],
  label: string,
  intro: string,
): VisualizationStep[] {
  const steps: VisualizationStep[] = []
  let snapshot = createEmpty()

  pushStep(steps, {
    id: `${operation}-init`,
    title: `${label} rotation demo`,
    explanation: intro,
    snapshot,
    phase: 'initialize',
    operation,
  })

  for (const value of values) {
    const before = snapshot
    const placed = bstInsertRed(before, value)
    if (placed.inserted && placed.nodeId) {
      pushStep(steps, {
        id: `${operation}-place-${value}`,
        title: `Insert ${value}`,
        explanation: `BST-place ${value} (red, or black if root).`,
        snapshot: placed.snapshot,
        phase: 'color-red',
        operation,
        operand: value,
        insertId: placed.nodeId,
        activeId: placed.nodeId,
      })
      const fixed = insertFixupWithEvents(placed.snapshot, placed.nodeId)
      for (let i = 0; i < fixed.events.length; i += 1) {
        const event = fixed.events[i]!
        if (event.kind === 'rotate') {
          pushStep(steps, {
            id: `${operation}-rot-${value}-${i}`,
            title:
              event.rotation.rotation === 'L'
                ? `Left rotation at ${nodeValue(event.snapshot, event.rotation.pivotId)}`
                : `Right rotation at ${nodeValue(event.snapshot, event.rotation.pivotId)}`,
            explanation: event.message,
            snapshot: event.snapshot,
            phase: 'rotate',
            operation,
            operand: value,
            risingId: event.rotation.risingId,
            pivotId: event.rotation.pivotId,
            rotationType: event.rotation.rotation,
            caseKind: event.caseKind,
            activeId: event.rotation.newRootId,
          })
        } else if (event.kind === 'recolor') {
          pushStep(steps, {
            id: `${operation}-recolor-${value}-${i}`,
            title: 'Recolor',
            explanation: event.message,
            snapshot: event.snapshot,
            phase: 'recolor',
            operation,
            operand: value,
            uncleId: event.uncleId,
            activeId: event.nodeId,
            caseKind: event.caseKind,
          })
        } else {
          pushStep(steps, {
            id: `${operation}-root-${value}-${i}`,
            title: 'Blacken root',
            explanation: event.message,
            snapshot: event.snapshot,
            phase: 'root-black',
            operation,
            operand: value,
            activeId: event.snapshot.rootId,
          })
        }
      }
      snapshot = fixed.snapshot
    }
  }

  pushStep(steps, {
    id: `${operation}-done`,
    title: 'Demo complete',
    explanation: `Final inorder ${formatTree(snapshot)}. Pivot/promoted links preserve BST order.`,
    snapshot,
    phase: 'complete',
    operation,
    success: true,
    result: 'valid',
    complete: true,
  })

  return steps
}

/**
 * Build visualization steps for a Red-Black operation on an immutable tree.
 */
export function buildRBTreeSteps(
  initial: RBTreeSnapshot,
  operation: RBTreeOperation,
  value: number | null,
): VisualizationStep[] {
  const needsValue =
    operation === 'insert' ||
    operation === 'search' ||
    operation === 'delete'

  if (needsValue && (value === null || !Number.isFinite(value))) {
    return buildInvalidSteps(
      initial,
      operation,
      'Enter a finite number. Zero and negatives are valid.',
      value,
    )
  }

  switch (operation) {
    case 'insert':
      return buildInsertSteps(initial, value!)
    case 'search':
      return buildSearchSteps(initial, value!)
    case 'delete':
      return buildDeleteSteps(initial, value!)
    case 'rotate-left':
      return buildRotationDemoSteps(
        'rotate-left',
        [10, 20, 30],
        'Left',
        'Right-Right inserts: the right child rises under a left rotation while BST order is preserved.',
      )
    case 'rotate-right':
      return buildRotationDemoSteps(
        'rotate-right',
        [30, 20, 10],
        'Right',
        'Left-Left inserts: the left child rises under a right rotation while BST order is preserved.',
      )
    case 'rotate-left-right':
      return buildRotationDemoSteps(
        'rotate-left-right',
        [30, 10, 20],
        'Left-Right',
        'Zig-zag Left-Right: left-rotate the parent, then right-rotate the grandparent.',
      )
    case 'rotate-right-left':
      return buildRotationDemoSteps(
        'rotate-right-left',
        [10, 30, 20],
        'Right-Left',
        'Zig-zag Right-Left: right-rotate the parent, then left-rotate the grandparent.',
      )
    default:
      return buildInvalidSteps(initial, operation, 'Unknown operation.')
  }
}

/** Recover the final snapshot from a completed step sequence. */
export function snapshotFromFinalStep(
  steps: readonly VisualizationStep[],
): RBTreeSnapshot {
  const last = steps[steps.length - 1]
  const raw = last?.meta?.treeSnapshot
  if (typeof raw !== 'string') {
    return createEmpty()
  }
  return parseTreeSnapshot(raw)
}

/** Decode a comma-separated id list from step meta. */
export function decodeIdList(raw: unknown): string[] {
  if (typeof raw !== 'string' || raw.length === 0) {
    return []
  }
  return raw.split(',').filter(Boolean)
}

/** Decode `id:color` pairs from node color meta strings. */
export function decodeColorMap(raw: unknown): Map<string, 'red' | 'black'> {
  const map = new Map<string, 'red' | 'black'>()
  if (typeof raw !== 'string' || raw.length === 0) {
    return map
  }
  for (const part of raw.split(',')) {
    const [id, color] = part.split(':')
    if (!id) {
      continue
    }
    if (color === 'red' || color === 'black') {
      map.set(id, color)
    }
  }
  return map
}

