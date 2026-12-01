/**
 * Red-Black Tree — self-balancing binary search tree.
 *
 * Ordering: left < node < right. Duplicate insertions are ignored.
 * Colors: every node is red or black. NIL children are conceptual black
 * sentinels (represented as null). Parent pointers are maintained.
 *
 * Mutating helpers return new immutable snapshots so visualization history
 * stays scrub-safe. Independent of React.
 */

/** Node color in a Red-Black Tree. */
export type RBColor = 'red' | 'black'

/** Flat, JSON-friendly Red-Black node for visualization frames. */
export type RBNodeSnapshot = {
  readonly id: string
  readonly value: number
  readonly color: RBColor
  readonly leftId: string | null
  readonly rightId: string | null
  readonly parentId: string | null
}

/**
 * Immutable Red-Black snapshot.
 * Each historical step owns its own node array so scrubbing prev/next
 * cannot rewrite earlier frames.
 */
export type RBTreeSnapshot = {
  readonly rootId: string | null
  readonly nodes: readonly RBNodeSnapshot[]
  /** Monotonic counter used when allocating new node ids. */
  readonly nextIdCounter: number
}

export type RBRotationKind = 'L' | 'R'

export type RotationResult = {
  readonly snapshot: RBTreeSnapshot
  /** New root of the rotated subtree. */
  readonly newRootId: string
  readonly rotation: RBRotationKind
  /** Pivot that was rotated. */
  readonly pivotId: string
  /** Child that moved into the pivot’s place. */
  readonly risingId: string
}

/** Default lesson sequence — insert 10 under red parents triggers fix-up. */
export const RB_DEFAULT_VALUES = [10, 20, 30] as const

/** After default inserts (RR / uncle cases), tree is valid RB. */
export const RB_PLAYGROUND_VALUES = [20, 10, 30, 5, 15, 25, 35] as const

/** Recolor demo: insert into a tree where parent+uncle are red. */
export const RB_RECOLOR_SEQUENCE = [10, 5, 15, 1] as const

/** Left-rotation teaching sequence (right-right inserts). */
export const RB_LEFT_ROTATION_SEQUENCE = [10, 20, 30] as const

/** Right-rotation teaching sequence (left-left inserts). */
export const RB_RIGHT_ROTATION_SEQUENCE = [30, 20, 10] as const

/** Left-right zig-zag insert sequence. */
export const RB_LEFT_RIGHT_SEQUENCE = [30, 10, 20] as const

/** Right-left zig-zag insert sequence. */
export const RB_RIGHT_LEFT_SEQUENCE = [10, 30, 20] as const

export const RB_SINGLE_VALUE = [42] as const

export const RB_ARRAY_PRESETS = [
  {
    id: 'lesson-default',
    label: 'Lesson: 10 → 20 → 30',
    values: RB_DEFAULT_VALUES,
  },
  {
    id: 'recolor',
    label: 'Recolor: 10 → 5 → 15 → 1',
    values: RB_RECOLOR_SEQUENCE,
  },
  {
    id: 'right-rot',
    label: 'Right rot: 30 → 20 → 10',
    values: RB_RIGHT_ROTATION_SEQUENCE,
  },
  {
    id: 'left-right',
    label: 'LR: 30 → 10 → 20',
    values: RB_LEFT_RIGHT_SEQUENCE,
  },
  {
    id: 'right-left',
    label: 'RL: 10 → 30 → 20',
    values: RB_RIGHT_LEFT_SEQUENCE,
  },
  {
    id: 'balanced',
    label: 'Playground seven',
    values: RB_PLAYGROUND_VALUES,
  },
  {
    id: 'single',
    label: 'Single node',
    values: RB_SINGLE_VALUE,
  },
  {
    id: 'empty',
    label: 'Empty tree',
    values: [] as const,
  },
] as const

/** Empty tree snapshot. */
export function createEmpty(): RBTreeSnapshot {
  return { rootId: null, nodes: [], nextIdCounter: 0 }
}

/** Deep-clone so later frames cannot rewrite history. */
export function cloneSnapshot(snapshot: RBTreeSnapshot): RBTreeSnapshot {
  return {
    rootId: snapshot.rootId,
    nextIdCounter: snapshot.nextIdCounter,
    nodes: snapshot.nodes.map((node) => ({
      id: node.id,
      value: node.value,
      color: node.color,
      leftId: node.leftId,
      rightId: node.rightId,
      parentId: node.parentId,
    })),
  }
}

/** Allocate the next stable node id (`n0`, `n1`, …). */
export function allocateNodeId(
  snapshot: RBTreeSnapshot,
): { id: string; nextIdCounter: number } {
  return {
    id: `n${snapshot.nextIdCounter}`,
    nextIdCounter: snapshot.nextIdCounter + 1,
  }
}

function nodeMap(snapshot: RBTreeSnapshot): Map<string, RBNodeSnapshot> {
  return new Map(snapshot.nodes.map((node) => [node.id, node]))
}

function getNode(
  snapshot: RBTreeSnapshot,
  id: string | null,
): RBNodeSnapshot | null {
  if (id === null) {
    return null
  }
  return nodeMap(snapshot).get(id) ?? null
}

function replaceNode(
  snapshot: RBTreeSnapshot,
  updated: RBNodeSnapshot,
): RBTreeSnapshot {
  return {
    ...snapshot,
    nodes: snapshot.nodes.map((node) =>
      node.id === updated.id ? updated : node,
    ),
  }
}

function setColor(
  snapshot: RBTreeSnapshot,
  nodeId: string,
  color: RBColor,
): RBTreeSnapshot {
  const node = getNode(snapshot, nodeId)
  if (!node || node.color === color) {
    return snapshot
  }
  return replaceNode(snapshot, { ...node, color })
}

function setParent(
  snapshot: RBTreeSnapshot,
  nodeId: string | null,
  parentId: string | null,
): RBTreeSnapshot {
  if (nodeId === null) {
    return snapshot
  }
  const node = getNode(snapshot, nodeId)
  if (!node || node.parentId === parentId) {
    return snapshot
  }
  return replaceNode(snapshot, { ...node, parentId })
}

function setChild(
  snapshot: RBTreeSnapshot,
  parentId: string,
  side: 'left' | 'right',
  childId: string | null,
): RBTreeSnapshot {
  const parent = getNode(snapshot, parentId)
  if (!parent) {
    return snapshot
  }
  const updated: RBNodeSnapshot =
    side === 'left'
      ? { ...parent, leftId: childId }
      : { ...parent, rightId: childId }
  let next = replaceNode(snapshot, updated)
  if (childId !== null) {
    next = setParent(next, childId, parentId)
  }
  return next
}

/** Color of a node id; null (NIL) is black. */
export function nodeColor(
  snapshot: RBTreeSnapshot,
  id: string | null,
): RBColor {
  if (id === null) {
    return 'black'
  }
  return getNode(snapshot, id)?.color ?? 'black'
}

/** True when the id is null or a black node. */
export function isBlack(
  snapshot: RBTreeSnapshot,
  id: string | null,
): boolean {
  return nodeColor(snapshot, id) === 'black'
}

/** True when the id is a red node. */
export function isRed(snapshot: RBTreeSnapshot, id: string | null): boolean {
  return id !== null && nodeColor(snapshot, id) === 'red'
}

/**
 * Right rotation around `y`.
 *
 * ```
 *      y              x
 *     / \            / \
 *    x   C   =>     A   y
 *   / \                / \
 *  A   B              B   C
 * ```
 */
export function rotateRight(
  snapshot: RBTreeSnapshot,
  yId: string,
): RotationResult | null {
  const y = getNode(snapshot, yId)
  if (!y || y.leftId === null) {
    return null
  }
  const x = getNode(snapshot, y.leftId)
  if (!x) {
    return null
  }

  const bId = x.rightId
  const yParentId = y.parentId

  let next = setChild(snapshot, x.id, 'right', yId)
  next = setChild(next, yId, 'left', bId)
  next = setParent(next, x.id, yParentId)

  if (yParentId === null) {
    next = { ...next, rootId: x.id }
  } else {
    const parent = getNode(next, yParentId)
    if (parent) {
      if (parent.leftId === yId) {
        next = setChild(next, yParentId, 'left', x.id)
      } else if (parent.rightId === yId) {
        next = setChild(next, yParentId, 'right', x.id)
      }
    }
  }

  return {
    snapshot: next,
    newRootId: x.id,
    rotation: 'R',
    pivotId: yId,
    risingId: x.id,
  }
}

/**
 * Left rotation around `x`.
 *
 * ```
 *    x                  y
 *   / \                / \
 *  A   y      =>      x   C
 *     / \            / \
 *    B   C          A   B
 * ```
 */
export function rotateLeft(
  snapshot: RBTreeSnapshot,
  xId: string,
): RotationResult | null {
  const x = getNode(snapshot, xId)
  if (!x || x.rightId === null) {
    return null
  }
  const y = getNode(snapshot, x.rightId)
  if (!y) {
    return null
  }

  const bId = y.leftId
  const xParentId = x.parentId

  let next = setChild(snapshot, y.id, 'left', xId)
  next = setChild(next, xId, 'right', bId)
  next = setParent(next, y.id, xParentId)

  if (xParentId === null) {
    next = { ...next, rootId: y.id }
  } else {
    const parent = getNode(next, xParentId)
    if (parent) {
      if (parent.leftId === xId) {
        next = setChild(next, xParentId, 'left', y.id)
      } else if (parent.rightId === xId) {
        next = setChild(next, xParentId, 'right', y.id)
      }
    }
  }

  return {
    snapshot: next,
    newRootId: y.id,
    rotation: 'L',
    pivotId: xId,
    risingId: y.id,
  }
}

/** Path of node ids from the root to `targetId` (inclusive). Empty if missing. */
export function pathToNode(
  snapshot: RBTreeSnapshot,
  targetId: string,
): string[] {
  const byId = nodeMap(snapshot)
  const path: string[] = []
  let current = byId.get(targetId) ?? null
  while (current) {
    path.push(current.id)
    current = current.parentId ? (byId.get(current.parentId) ?? null) : null
  }
  path.reverse()
  return path
}

/** Build a snapshot by inserting values left-to-right with stable ids. */
export function snapshotFromArray(
  values: readonly number[],
): RBTreeSnapshot {
  let snapshot = createEmpty()
  for (const value of values) {
    snapshot = insert(snapshot, value).snapshot
  }
  return snapshot
}

/** Inorder values (sorted ascending for a valid RB BST). Empty → []. */
export function toArray(snapshot: RBTreeSnapshot): number[] {
  return inorderTraversal(snapshot)
}

export function isEmpty(snapshot: RBTreeSnapshot): boolean {
  return snapshot.rootId === null || snapshot.nodes.length === 0
}

export function clear(_snapshot: RBTreeSnapshot): RBTreeSnapshot {
  return createEmpty()
}

export type InsertResult = {
  readonly snapshot: RBTreeSnapshot
  /** False when the value already existed (duplicate ignored). */
  readonly inserted: boolean
  readonly nodeId: string | null
}

export type SearchResult = {
  readonly found: boolean
  readonly nodeId: string | null
  readonly pathIds: readonly string[]
}

export type DeleteCaseKind = 'leaf' | 'one-child' | 'two-children'

export type DeleteResult = {
  readonly snapshot: RBTreeSnapshot
  readonly deleted: boolean
  readonly caseKind: DeleteCaseKind | null
  readonly nodeId: string | null
}

/**
 * Insert as an ordinary BST leaf colored red — may violate RB properties.
 * Used by visualization before fix-up frames.
 */
export function bstInsertRed(
  snapshot: RBTreeSnapshot,
  value: number,
): InsertResult {
  if (snapshot.rootId === null) {
    const { id, nextIdCounter } = allocateNodeId(snapshot)
    const node: RBNodeSnapshot = {
      id,
      value,
      color: 'black',
      leftId: null,
      rightId: null,
      parentId: null,
    }
    return {
      snapshot: {
        rootId: id,
        nextIdCounter,
        nodes: [node],
      },
      inserted: true,
      nodeId: id,
    }
  }

  const byId = nodeMap(snapshot)
  let parent = byId.get(snapshot.rootId) ?? null
  if (!parent) {
    return { snapshot, inserted: false, nodeId: null }
  }

  while (parent) {
    if (value === parent.value) {
      return { snapshot, inserted: false, nodeId: parent.id }
    }
    const nextId: string | null =
      value < parent.value ? parent.leftId : parent.rightId
    if (nextId === null) {
      break
    }
    parent = byId.get(nextId) ?? null
  }

  if (!parent) {
    return { snapshot, inserted: false, nodeId: null }
  }

  const { id, nextIdCounter } = allocateNodeId(snapshot)
  const node: RBNodeSnapshot = {
    id,
    value,
    color: 'red',
    leftId: null,
    rightId: null,
    parentId: parent.id,
  }

  let next: RBTreeSnapshot = {
    rootId: snapshot.rootId,
    nextIdCounter,
    nodes: [...snapshot.nodes, node],
  }
  next =
    value < parent.value
      ? setChild(next, parent.id, 'left', id)
      : setChild(next, parent.id, 'right', id)

  return { snapshot: next, inserted: true, nodeId: id }
}

export type FixupEvent =
  | {
      kind: 'recolor'
      snapshot: RBTreeSnapshot
      nodeId: string
      uncleId: string | null
      parentId: string
      grandparentId: string
      caseKind: 'uncle-red'
      message: string
    }
  | {
      kind: 'rotate'
      snapshot: RBTreeSnapshot
      rotation: RotationResult
      caseKind:
        | 'left-left'
        | 'left-right'
        | 'right-right'
        | 'right-left'
        | 'prepare-left-right'
        | 'prepare-right-left'
      message: string
    }
  | {
      kind: 'root-black'
      snapshot: RBTreeSnapshot
      message: string
    }

/**
 * Run insertion fix-up from an already-inserted red node (or black root).
 * Returns the final snapshot plus teaching events for visualization.
 */
export function insertFixupWithEvents(
  snapshot: RBTreeSnapshot,
  insertedId: string,
): { snapshot: RBTreeSnapshot; events: readonly FixupEvent[] } {
  const events: FixupEvent[] = []
  let current = snapshot
  let zId: string | null = insertedId

  while (zId) {
    const z = getNode(current, zId)
    if (!z || z.parentId === null) {
      break
    }
    const parent = getNode(current, z.parentId)
    if (!parent || parent.color === 'black') {
      break
    }
    const grandparentId = parent.parentId
    if (!grandparentId) {
      break
    }
    const grandparent = getNode(current, grandparentId)
    if (!grandparent) {
      break
    }

    const parentIsLeft = grandparent.leftId === parent.id
    const uncleId = parentIsLeft ? grandparent.rightId : grandparent.leftId

    if (isRed(current, uncleId)) {
      current = setColor(current, parent.id, 'black')
      if (uncleId) {
        current = setColor(current, uncleId, 'black')
      }
      current = setColor(current, grandparentId, 'red')
      events.push({
        kind: 'recolor',
        snapshot: cloneSnapshot(current),
        nodeId: zId,
        uncleId,
        parentId: parent.id,
        grandparentId,
        caseKind: 'uncle-red',
        message: `Parent and uncle are red → recolor parent and uncle black, grandparent red. Continue fix-up at the grandparent.`,
      })
      zId = grandparentId
      continue
    }

    // Uncle black — rotations
    if (parentIsLeft) {
      if (parent.rightId === zId) {
        // Left-Right: rotate left at parent first
        const prep = rotateLeft(current, parent.id)
        if (!prep) {
          break
        }
        current = prep.snapshot
        zId = parent.id
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: prep,
          caseKind: 'prepare-left-right',
          message: `Left-Right: left-rotate at parent so the zig-zag becomes Left-Left.`,
        })
        continue
      }
      // Left-Left: right-rotate grandparent, recolor
      const rotated = rotateRight(current, grandparentId)
      if (!rotated) {
        break
      }
      current = rotated.snapshot
      const newParent = getNode(current, parent.id)
      if (newParent) {
        current = setColor(current, parent.id, 'black')
      }
      current = setColor(current, grandparentId, 'red')
      events.push({
        kind: 'rotate',
        snapshot: cloneSnapshot(current),
        rotation: rotated,
        caseKind: 'left-left',
        message: `Left-Left: right-rotate grandparent, color former parent black and grandparent red.`,
      })
      break
    }

    // Parent is right child of grandparent
    if (parent.leftId === zId) {
      const prep = rotateRight(current, parent.id)
      if (!prep) {
        break
      }
      current = prep.snapshot
      zId = parent.id
      events.push({
        kind: 'rotate',
        snapshot: cloneSnapshot(current),
        rotation: prep,
        caseKind: 'prepare-right-left',
        message: `Right-Left: right-rotate at parent so the zig-zag becomes Right-Right.`,
      })
      continue
    }

    const rotated = rotateLeft(current, grandparentId)
    if (!rotated) {
      break
    }
    current = rotated.snapshot
    current = setColor(current, parent.id, 'black')
    current = setColor(current, grandparentId, 'red')
    events.push({
      kind: 'rotate',
      snapshot: cloneSnapshot(current),
      rotation: rotated,
      caseKind: 'right-right',
      message: `Right-Right: left-rotate grandparent, color former parent black and grandparent red.`,
    })
    break
  }

  if (current.rootId) {
    const root = getNode(current, current.rootId)
    if (root && root.color !== 'black') {
      current = setColor(current, current.rootId, 'black')
      events.push({
        kind: 'root-black',
        snapshot: cloneSnapshot(current),
        message: 'Ensure the root is black (property 2).',
      })
    }
  }

  return { snapshot: current, events }
}

/** Insert value with full Red-Black fix-up. Duplicates ignored. */
export function insert(
  snapshot: RBTreeSnapshot,
  value: number,
): InsertResult {
  const placed = bstInsertRed(snapshot, value)
  if (!placed.inserted || !placed.nodeId) {
    return placed
  }
  // Empty-tree insert already black root — still run fix-up (no-op).
  const fixed = insertFixupWithEvents(placed.snapshot, placed.nodeId)
  return {
    snapshot: fixed.snapshot,
    inserted: true,
    nodeId: placed.nodeId,
  }
}

/** Search for a value; returns path of visited node ids. */
export function search(
  snapshot: RBTreeSnapshot,
  value: number,
): SearchResult {
  const pathIds: string[] = []
  let currentId = snapshot.rootId
  const byId = nodeMap(snapshot)

  while (currentId) {
    pathIds.push(currentId)
    const node = byId.get(currentId)
    if (!node) {
      break
    }
    if (value === node.value) {
      return { found: true, nodeId: node.id, pathIds }
    }
    currentId = value < node.value ? node.leftId : node.rightId
  }

  return { found: false, nodeId: null, pathIds }
}

export function contains(snapshot: RBTreeSnapshot, value: number): boolean {
  return search(snapshot, value).found
}

function findMinNode(
  snapshot: RBTreeSnapshot,
  startId: string,
): RBNodeSnapshot | null {
  const byId = nodeMap(snapshot)
  let current = byId.get(startId) ?? null
  while (current?.leftId) {
    current = byId.get(current.leftId) ?? null
  }
  return current
}

function removeNodeById(
  nodes: readonly RBNodeSnapshot[],
  id: string,
): RBNodeSnapshot[] {
  return nodes.filter((node) => node.id !== id).map((node) => ({ ...node }))
}

/**
 * Transplant: replace subtree rooted at `uId` with subtree `vId`
 * (vId may be null). Updates parent links and root.
 */
function transplant(
  snapshot: RBTreeSnapshot,
  uId: string,
  vId: string | null,
): RBTreeSnapshot {
  const u = getNode(snapshot, uId)
  if (!u) {
    return snapshot
  }
  let next = snapshot
  if (u.parentId === null) {
    next = { ...next, rootId: vId }
  } else {
    const parent = getNode(next, u.parentId)
    if (parent) {
      if (parent.leftId === uId) {
        next = setChild(next, u.parentId, 'left', vId)
      } else {
        next = setChild(next, u.parentId, 'right', vId)
      }
    }
  }
  if (vId !== null) {
    next = setParent(next, vId, u.parentId)
  }
  return next
}

export type DeleteFixupEvent =
  | {
      kind: 'case'
      snapshot: RBTreeSnapshot
      caseKind:
        | 'sibling-red'
        | 'sibling-black-children-black'
        | 'sibling-black-near-red'
        | 'sibling-black-far-red'
      side: 'left' | 'right'
      xId: string | null
      parentId: string | null
      siblingId: string | null
      message: string
    }
  | {
      kind: 'rotate'
      snapshot: RBTreeSnapshot
      rotation: RotationResult
      message: string
    }
  | {
      kind: 'recolor'
      snapshot: RBTreeSnapshot
      message: string
    }
  | {
      kind: 'done'
      snapshot: RBTreeSnapshot
      message: string
    }

/**
 * Deletion fix-up for a double-black position.
 * `xId` may be null (NIL double-black); then `xParentId` + `xIsLeftChild`
 * locate the double-black slot under the parent.
 */
export function deleteFixupWithEvents(
  snapshot: RBTreeSnapshot,
  xId: string | null,
  xParentId: string | null,
  xIsLeftChild = true,
): { snapshot: RBTreeSnapshot; events: readonly DeleteFixupEvent[] } {
  const events: DeleteFixupEvent[] = []
  let current = snapshot
  let x = xId
  let xParent = xParentId
  let onLeftSide = xIsLeftChild

  while (
    (x === null || (x !== current.rootId && isBlack(current, x))) &&
    xParent !== null
  ) {
    const parent = getNode(current, xParent)
    if (!parent) {
      break
    }

    let onLeft: boolean
    if (x !== null) {
      onLeft = parent.leftId === x
      onLeftSide = onLeft
    } else {
      onLeft = onLeftSide
    }

    if (onLeft) {
      let wId = parent.rightId
      let w = getNode(current, wId)

      // Case 1: sibling red
      if (w && w.color === 'red') {
        current = setColor(current, w.id, 'black')
        current = setColor(current, parent.id, 'red')
        const rot = rotateLeft(current, parent.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-red',
          side: 'left',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling is red → recolor sibling black, parent red, left-rotate parent. Continue with new sibling.',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Left rotation after red sibling case.',
        })
        const refreshedParent = getNode(current, xParent)
        wId = refreshedParent?.rightId ?? null
        w = getNode(current, wId)
      }

      const wLeftBlack = isBlack(current, w?.leftId ?? null)
      const wRightBlack = isBlack(current, w?.rightId ?? null)

      // Case 2: sibling black with two black children
      if (w && wLeftBlack && wRightBlack) {
        current = setColor(current, w.id, 'red')
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-children-black',
          side: 'left',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with two black children → color sibling red and move double-black up to the parent.',
        })
        x = xParent
        const moved = getNode(current, x)
        xParent = moved?.parentId ?? null
        if (xParent !== null && moved) {
          const gp = getNode(current, xParent)
          onLeftSide = gp?.leftId === x
        }
        continue
      }

      // Case 3: sibling black, near (left) child red, far (right) child black
      if (w && !wLeftBlack && wRightBlack) {
        if (w.leftId) {
          current = setColor(current, w.leftId, 'black')
        }
        current = setColor(current, w.id, 'red')
        const rot = rotateRight(current, w.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-near-red',
          side: 'left',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with red near child → recolor and right-rotate sibling (reduces to case 4).',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Right rotation on sibling (near-red case).',
        })
        const refreshedParent = getNode(current, xParent)
        wId = refreshedParent?.rightId ?? null
        w = getNode(current, wId)
      }

      // Case 4: sibling black with red far (right) child
      if (w) {
        const parentColor = parent.color
        current = setColor(current, w.id, parentColor)
        current = setColor(current, parent.id, 'black')
        if (w.rightId) {
          current = setColor(current, w.rightId, 'black')
        }
        const rot = rotateLeft(current, parent.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-far-red',
          side: 'left',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with red far child → copy parent color to sibling, blacken parent and far child, left-rotate parent. Done.',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Left rotation finishing deletion fix-up.',
        })
        x = current.rootId
        xParent = null
        break
      }
      break
    }

    // Mirror: x is right child
    {
      let wId = parent.leftId
      let w = getNode(current, wId)

      if (w && w.color === 'red') {
        current = setColor(current, w.id, 'black')
        current = setColor(current, parent.id, 'red')
        const rot = rotateRight(current, parent.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-red',
          side: 'right',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling is red (mirror) → recolor and right-rotate parent. Continue with new sibling.',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Right rotation after red sibling case (mirror).',
        })
        const refreshedParent = getNode(current, xParent)
        wId = refreshedParent?.leftId ?? null
        w = getNode(current, wId)
      }

      const wLeftBlack = isBlack(current, w?.leftId ?? null)
      const wRightBlack = isBlack(current, w?.rightId ?? null)

      if (w && wLeftBlack && wRightBlack) {
        current = setColor(current, w.id, 'red')
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-children-black',
          side: 'right',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with two black children (mirror) → color sibling red; move double-black up.',
        })
        x = xParent
        const moved = getNode(current, x)
        xParent = moved?.parentId ?? null
        if (xParent !== null && moved) {
          const gp = getNode(current, xParent)
          onLeftSide = gp?.leftId === x
        }
        continue
      }

      if (w && !wRightBlack && wLeftBlack) {
        if (w.rightId) {
          current = setColor(current, w.rightId, 'black')
        }
        current = setColor(current, w.id, 'red')
        const rot = rotateLeft(current, w.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-near-red',
          side: 'right',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with red near child (mirror) → recolor and left-rotate sibling.',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Left rotation on sibling (near-red mirror case).',
        })
        const refreshedParent = getNode(current, xParent)
        wId = refreshedParent?.leftId ?? null
        w = getNode(current, wId)
      }

      if (w) {
        const parentColor = parent.color
        current = setColor(current, w.id, parentColor)
        current = setColor(current, parent.id, 'black')
        if (w.leftId) {
          current = setColor(current, w.leftId, 'black')
        }
        const rot = rotateRight(current, parent.id)
        if (!rot) {
          break
        }
        current = rot.snapshot
        events.push({
          kind: 'case',
          snapshot: cloneSnapshot(current),
          caseKind: 'sibling-black-far-red',
          side: 'right',
          xId: x,
          parentId: xParent,
          siblingId: w.id,
          message:
            'Sibling black with red far child (mirror) → recolor and right-rotate parent. Done.',
        })
        events.push({
          kind: 'rotate',
          snapshot: cloneSnapshot(current),
          rotation: rot,
          message: 'Right rotation finishing deletion fix-up (mirror).',
        })
        x = current.rootId
        xParent = null
        break
      }
      break
    }
  }

  if (x !== null) {
    current = setColor(current, x, 'black')
    events.push({
      kind: 'recolor',
      snapshot: cloneSnapshot(current),
      message: 'Color the remaining double-black (or red) node black.',
    })
  }

  if (current.rootId) {
    current = setColor(current, current.rootId, 'black')
  }

  events.push({
    kind: 'done',
    snapshot: cloneSnapshot(current),
    message: 'Deletion fix-up complete; Red-Black properties restored.',
  })

  return { snapshot: current, events }
}

export type DeleteWithEventsResult = DeleteResult & {
  readonly events: readonly DeleteFixupEvent[]
  readonly removedBlack: boolean
  readonly afterStructural: RBTreeSnapshot
}

/**
 * Delete a value with full Red-Black fix-up, returning teaching events.
 * Two-child case copies the successor value, then deletes the successor.
 */
export function deleteValueWithEvents(
  snapshot: RBTreeSnapshot,
  value: number,
): DeleteWithEventsResult {
  const found = search(snapshot, value)
  if (!found.found || !found.nodeId) {
    return {
      snapshot,
      deleted: false,
      caseKind: null,
      nodeId: null,
      events: [],
      removedBlack: false,
      afterStructural: snapshot,
    }
  }

  let current = snapshot
  let z = getNode(current, found.nodeId)
  if (!z) {
    return {
      snapshot,
      deleted: false,
      caseKind: null,
      nodeId: null,
      events: [],
      removedBlack: false,
      afterStructural: snapshot,
    }
  }

  let caseKind: DeleteCaseKind
  let yOriginalColor: RBColor
  let xId: string | null
  let xParentId: string | null
  let xIsLeftChild = true
  const deletedNodeId = z.id

  if (z.leftId === null || z.rightId === null) {
    caseKind = z.leftId === null && z.rightId === null ? 'leaf' : 'one-child'
    yOriginalColor = z.color
    xId = z.leftId !== null ? z.leftId : z.rightId
    xParentId = z.parentId
    xIsLeftChild =
      z.parentId !== null
        ? getNode(current, z.parentId)?.leftId === z.id
        : true
    current = transplant(current, z.id, xId)
    current = {
      ...current,
      nodes: removeNodeById(current.nodes, z.id),
    }
    if (xId !== null) {
      xParentId = getNode(current, xId)?.parentId ?? null
      if (xParentId !== null) {
        xIsLeftChild = getNode(current, xParentId)?.leftId === xId
      }
    }
  } else {
    caseKind = 'two-children'
    const successor = findMinNode(current, z.rightId!)
    if (!successor) {
      return {
        snapshot,
        deleted: false,
        caseKind: null,
        nodeId: null,
        events: [],
        removedBlack: false,
        afterStructural: snapshot,
      }
    }
    yOriginalColor = successor.color
    xId = successor.rightId
    const succWasLeft =
      successor.parentId !== null
        ? getNode(current, successor.parentId)?.leftId === successor.id
        : true
    xParentId = successor.parentId === z.id ? z.id : successor.parentId
    xIsLeftChild = successor.parentId === z.id ? false : succWasLeft

    // Copy successor value into z (keep z’s color and id for teaching stability)
    current = replaceNode(current, {
      ...z,
      value: successor.value,
    })

    // Delete successor node
    if (successor.parentId === z.id) {
      // Successor is direct right child of z
      current = setChild(current, z.id, 'right', successor.rightId)
      if (successor.rightId) {
        current = setParent(current, successor.rightId, z.id)
      }
      xParentId = z.id
      xIsLeftChild = false
    } else {
      const succParentId = successor.parentId
      current = transplant(current, successor.id, successor.rightId)
      xParentId = succParentId
      xIsLeftChild = succWasLeft
    }

    current = {
      ...current,
      nodes: removeNodeById(current.nodes, successor.id),
    }

    if (xId !== null) {
      xParentId = getNode(current, xId)?.parentId ?? null
      if (xParentId !== null) {
        xIsLeftChild = getNode(current, xParentId)?.leftId === xId
      }
    }
  }

  const afterStructural = cloneSnapshot(current)
  let events: readonly DeleteFixupEvent[] = []

  if (yOriginalColor === 'black') {
    const fixed = deleteFixupWithEvents(current, xId, xParentId, xIsLeftChild)
    current = fixed.snapshot
    events = fixed.events
  }

  if (current.rootId) {
    current = setColor(current, current.rootId, 'black')
  }

  return {
    snapshot: current,
    deleted: true,
    caseKind,
    nodeId: deletedNodeId,
    events,
    removedBlack: yOriginalColor === 'black',
    afterStructural,
  }
}

/**
 * Delete a value with full Red-Black fix-up.
 * Two-child case copies the successor value, then deletes the successor.
 */
export function deleteValue(
  snapshot: RBTreeSnapshot,
  value: number,
): DeleteResult {
  const result = deleteValueWithEvents(snapshot, value)
  return {
    snapshot: result.snapshot,
    deleted: result.deleted,
    caseKind: result.caseKind,
    nodeId: result.nodeId,
  }
}

/** Inorder: Left → Root → Right. */
export function inorderTraversal(snapshot: RBTreeSnapshot): number[] {
  const byId = nodeMap(snapshot)
  const values: number[] = []

  function visit(id: string | null) {
    if (id === null) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    visit(node.leftId)
    values.push(node.value)
    visit(node.rightId)
  }

  visit(snapshot.rootId)
  return values
}

/** Preorder: Root → Left → Right. */
export function preorderTraversal(snapshot: RBTreeSnapshot): number[] {
  const byId = nodeMap(snapshot)
  const values: number[] = []

  function visit(id: string | null) {
    if (id === null) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    values.push(node.value)
    visit(node.leftId)
    visit(node.rightId)
  }

  visit(snapshot.rootId)
  return values
}

/** Postorder: Left → Right → Root. */
export function postorderTraversal(snapshot: RBTreeSnapshot): number[] {
  const byId = nodeMap(snapshot)
  const values: number[] = []

  function visit(id: string | null) {
    if (id === null) {
      return
    }
    const node = byId.get(id)
    if (!node) {
      return
    }
    visit(node.leftId)
    visit(node.rightId)
    values.push(node.value)
  }

  visit(snapshot.rootId)
  return values
}

/** Level-order (breadth-first) traversal. */
export function levelOrderTraversal(snapshot: RBTreeSnapshot): number[] {
  if (snapshot.rootId === null) {
    return []
  }

  const byId = nodeMap(snapshot)
  const values: number[] = []
  const queue: string[] = [snapshot.rootId]

  while (queue.length > 0) {
    const id = queue.shift()
    if (!id) {
      continue
    }
    const node = byId.get(id)
    if (!node) {
      continue
    }
    values.push(node.value)
    if (node.leftId) {
      queue.push(node.leftId)
    }
    if (node.rightId) {
      queue.push(node.rightId)
    }
  }

  return values
}

export type MinMaxResult = {
  readonly value: number | null
  readonly nodeId: string | null
}

/** Minimum value = leftmost node. Empty → null. */
export function findMin(snapshot: RBTreeSnapshot): MinMaxResult {
  if (snapshot.rootId === null) {
    return { value: null, nodeId: null }
  }
  const node = findMinNode(snapshot, snapshot.rootId)
  return node
    ? { value: node.value, nodeId: node.id }
    : { value: null, nodeId: null }
}

/** Maximum value = rightmost node. Empty → null. */
export function findMax(snapshot: RBTreeSnapshot): MinMaxResult {
  if (snapshot.rootId === null) {
    return { value: null, nodeId: null }
  }
  const byId = nodeMap(snapshot)
  let current = byId.get(snapshot.rootId) ?? null
  while (current?.rightId) {
    current = byId.get(current.rightId) ?? null
  }
  return current
    ? { value: current.value, nodeId: current.id }
    : { value: null, nodeId: null }
}

/**
 * Height in edges. Empty tree → −1. Leaf → 0.
 */
export function height(snapshot: RBTreeSnapshot): number {
  const byId = nodeMap(snapshot)

  function h(id: string | null): number {
    if (id === null) {
      return -1
    }
    const node = byId.get(id)
    if (!node) {
      return -1
    }
    return 1 + Math.max(h(node.leftId), h(node.rightId))
  }

  return h(snapshot.rootId)
}

/** Number of stored nodes. */
export function size(snapshot: RBTreeSnapshot): number {
  return snapshot.nodes.length
}

/**
 * Black-height of a node (CLRS): number of black nodes on any path from
 * the node (not including itself) down to a NIL leaf.
 * NIL → 0. Returns null when black-heights disagree (invalid tree).
 */
export function blackHeight(
  snapshot: RBTreeSnapshot,
  nodeId: string | null,
): number | null {
  if (nodeId === null) {
    return 0
  }
  const node = getNode(snapshot, nodeId)
  if (!node) {
    return null
  }
  const left = blackHeight(snapshot, node.leftId)
  const right = blackHeight(snapshot, node.rightId)
  if (left === null || right === null || left !== right) {
    return null
  }
  return left + (node.color === 'black' ? 1 : 0)
}

/** Black-height of the root (or 0 for empty). Null if invalid. */
export function rootBlackHeight(snapshot: RBTreeSnapshot): number | null {
  if (snapshot.rootId === null) {
    return 0
  }
  return blackHeight(snapshot, snapshot.rootId)
}

/**
 * Validate all five Red-Black properties plus BST order and parent links.
 */
export function isValidRedBlackTree(snapshot: RBTreeSnapshot): boolean {
  try {
    assertInvariants(snapshot)
    return true
  } catch {
    return false
  }
}

/** Compact text form for previews, e.g. `[10, 20, 30]`. */
export function formatTree(snapshot: RBTreeSnapshot): string {
  if (isEmpty(snapshot)) {
    return '[]'
  }
  return `[${toArray(snapshot).join(', ')}]`
}

/**
 * Structural + BST + Red-Black checks for tests.
 */
export function assertInvariants(snapshot: RBTreeSnapshot): void {
  const ids = new Set<string>()
  for (const node of snapshot.nodes) {
    if (ids.has(node.id)) {
      throw new Error(`Duplicate node id: ${node.id}`)
    }
    ids.add(node.id)
  }

  if (snapshot.rootId === null) {
    if (snapshot.nodes.length !== 0) {
      throw new Error('Empty root but non-empty nodes')
    }
    return
  }

  if (!ids.has(snapshot.rootId)) {
    throw new Error(`Root id ${snapshot.rootId} missing from nodes`)
  }

  const root = getNode(snapshot, snapshot.rootId)
  if (!root) {
    throw new Error('Root missing')
  }
  if (root.color !== 'black') {
    throw new Error('Root must be black')
  }
  if (root.parentId !== null) {
    throw new Error('Root parentId must be null')
  }

  for (const node of snapshot.nodes) {
    if (node.leftId !== null && !ids.has(node.leftId)) {
      throw new Error(`Left child ${node.leftId} missing`)
    }
    if (node.rightId !== null && !ids.has(node.rightId)) {
      throw new Error(`Right child ${node.rightId} missing`)
    }
    if (node.parentId !== null && !ids.has(node.parentId)) {
      throw new Error(`Parent ${node.parentId} missing for ${node.id}`)
    }

    if (node.leftId) {
      const left = getNode(snapshot, node.leftId)
      if (!left || left.parentId !== node.id) {
        throw new Error(`Parent pointer mismatch on left child of ${node.id}`)
      }
      if (left.value >= node.value) {
        throw new Error(
          `BST order violated: left ${left.value} >= ${node.value}`,
        )
      }
    }
    if (node.rightId) {
      const right = getNode(snapshot, node.rightId)
      if (!right || right.parentId !== node.id) {
        throw new Error(`Parent pointer mismatch on right child of ${node.id}`)
      }
      if (right.value <= node.value) {
        throw new Error(
          `BST order violated: right ${right.value} <= ${node.value}`,
        )
      }
    }

    // Property 4: red node cannot have red child
    if (node.color === 'red') {
      if (isRed(snapshot, node.leftId) || isRed(snapshot, node.rightId)) {
        throw new Error(
          `Red-red violation at node ${node.id} (value ${node.value})`,
        )
      }
    }
  }

  // Property 5: equal black-height on all paths
  if (blackHeight(snapshot, snapshot.rootId) === null) {
    throw new Error('Black-height mismatch on some root-to-NIL path')
  }

  const values = inorderTraversal(snapshot)
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! <= values[i - 1]!) {
      throw new Error(
        `Inorder not strictly increasing: ${values.join(', ')}`,
      )
    }
  }
}

/**
 * Imperative wrapper matching the lesson API surface.
 * Internally keeps an immutable snapshot.
 */
export class RedBlackTree {
  private snapshot: RBTreeSnapshot

  constructor(values: readonly number[] = []) {
    this.snapshot = snapshotFromArray(values)
  }

  /** Current immutable snapshot (clone for safety). */
  getSnapshot(): RBTreeSnapshot {
    return cloneSnapshot(this.snapshot)
  }

  getRoot(): number | null {
    if (!this.snapshot.rootId) {
      return null
    }
    return getNode(this.snapshot, this.snapshot.rootId)?.value ?? null
  }

  insert(value: number): boolean {
    const result = insert(this.snapshot, value)
    this.snapshot = result.snapshot
    return result.inserted
  }

  search(value: number): boolean {
    return search(this.snapshot, value).found
  }

  contains(value: number): boolean {
    return contains(this.snapshot, value)
  }

  delete(value: number): boolean {
    const result = deleteValue(this.snapshot, value)
    this.snapshot = result.snapshot
    return result.deleted
  }

  findMin(): number | null {
    return findMin(this.snapshot).value
  }

  findMax(): number | null {
    return findMax(this.snapshot).value
  }

  getHeight(): number {
    return height(this.snapshot)
  }

  height(): number {
    return height(this.snapshot)
  }

  inorderTraversal(): number[] {
    return inorderTraversal(this.snapshot)
  }

  preorderTraversal(): number[] {
    return preorderTraversal(this.snapshot)
  }

  postorderTraversal(): number[] {
    return postorderTraversal(this.snapshot)
  }

  levelOrderTraversal(): number[] {
    return levelOrderTraversal(this.snapshot)
  }

  isValidRedBlackTree(): boolean {
    return isValidRedBlackTree(this.snapshot)
  }

  isEmpty(): boolean {
    return isEmpty(this.snapshot)
  }

  clear(): void {
    this.snapshot = createEmpty()
  }

  toArray(): number[] {
    return toArray(this.snapshot)
  }
}
