import { describe, expect, it } from 'vitest'
import {
  assertInvariants,
  blackHeight,
  clear,
  createEmpty,
  deleteValue,
  findMax,
  findMin,
  height,
  inorderTraversal,
  insert,
  isEmpty,
  isValidRedBlackTree,
  levelOrderTraversal,
  postorderTraversal,
  preorderTraversal,
  RB_DEFAULT_VALUES,
  RB_LEFT_RIGHT_SEQUENCE,
  RB_PLAYGROUND_VALUES,
  RB_RECOLOR_SEQUENCE,
  RB_RIGHT_LEFT_SEQUENCE,
  RB_RIGHT_ROTATION_SEQUENCE,
  RedBlackTree,
  rotateLeft,
  rotateRight,
  search,
  size,
  snapshotFromArray,
  toArray,
} from './redBlackTree'
import {
  buildRBTreeSteps,
  parseTreeSnapshot,
  serializeTreeSnapshot,
  snapshotFromFinalStep,
} from './redBlackTreeSteps'

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state
  }
}

describe('empty tree', () => {
  it('starts empty with height -1', () => {
    const tree = createEmpty()
    expect(isEmpty(tree)).toBe(true)
    expect(size(tree)).toBe(0)
    expect(height(tree)).toBe(-1)
    expect(toArray(tree)).toEqual([])
    expect(findMin(tree).value).toBeNull()
    expect(findMax(tree).value).toBeNull()
    expect(search(tree, 10).found).toBe(false)
    expect(isValidRedBlackTree(tree)).toBe(true)
    expect(blackHeight(tree, null)).toBe(0)
    assertInvariants(tree)
  })
})

describe('insert', () => {
  it('inserts a single black root', () => {
    const result = insert(createEmpty(), 42)
    expect(result.inserted).toBe(true)
    expect(toArray(result.snapshot)).toEqual([42])
    expect(result.snapshot.nodes[0]?.color).toBe('black')
    assertInvariants(result.snapshot)
  })

  it('balances the default right-leaning sequence', () => {
    const tree = snapshotFromArray(RB_DEFAULT_VALUES)
    expect(toArray(tree)).toEqual([10, 20, 30])
    expect(isValidRedBlackTree(tree)).toBe(true)
    assertInvariants(tree)
  })

  it('handles recolor, LL, LR, and RL demos', () => {
    for (const sequence of [
      RB_RECOLOR_SEQUENCE,
      RB_RIGHT_ROTATION_SEQUENCE,
      RB_LEFT_RIGHT_SEQUENCE,
      RB_RIGHT_LEFT_SEQUENCE,
    ]) {
      const tree = snapshotFromArray(sequence)
      assertInvariants(tree)
      expect([...toArray(tree)].sort((a, b) => a - b)).toEqual(
        [...sequence].sort((a, b) => a - b),
      )
    }
  })

  it('ignores duplicate insertions', () => {
    let tree = insert(createEmpty(), 50).snapshot
    const dup = insert(tree, 50)
    expect(dup.inserted).toBe(false)
    expect(size(dup.snapshot)).toBe(1)
    expect(dup.snapshot).toBe(tree)
  })

  it('handles negative values and zero', () => {
    let tree = createEmpty()
    tree = insert(tree, 0).snapshot
    tree = insert(tree, -5).snapshot
    tree = insert(tree, 3).snapshot
    tree = insert(tree, -5).snapshot
    expect(toArray(tree)).toEqual([-5, 0, 3])
    assertInvariants(tree)
  })

  it('keeps a larger playground tree valid', () => {
    const tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    expect(toArray(tree)).toEqual([5, 10, 15, 20, 25, 30, 35])
    expect(isValidRedBlackTree(tree)).toBe(true)
    assertInvariants(tree)
  })

  it('keeps height logarithmic on sorted inserts', () => {
    let tree = createEmpty()
    for (let i = 1; i <= 31; i += 1) {
      tree = insert(tree, i).snapshot
      assertInvariants(tree)
    }
    expect(height(tree)).toBeLessThanOrEqual(10)
    expect(toArray(tree)).toEqual(
      Array.from({ length: 31 }, (_, index) => index + 1),
    )
  })
})

describe('rotations', () => {
  it('left rotation promotes the right child', () => {
    // Build 10 —right→ 20 without full fix-up by using a tiny manual tree
    let tree = insert(createEmpty(), 20).snapshot
    tree = insert(tree, 10).snapshot
    tree = insert(tree, 30).snapshot
    assertInvariants(tree)
    const rootId = tree.rootId!
    const root = tree.nodes.find((n) => n.id === rootId)!
    if (root.rightId) {
      const rotated = rotateLeft(tree, rootId)
      expect(rotated).not.toBeNull()
      if (rotated) {
        expect(rotated.risingId).toBe(root.rightId)
        expect(rotated.pivotId).toBe(rootId)
        // May temporarily violate colors; check BST order via inorder
        expect(inorderTraversal(rotated.snapshot)).toEqual(
          inorderTraversal(tree),
        )
      }
    }
  })

  it('right rotation promotes the left child', () => {
    let tree = insert(createEmpty(), 20).snapshot
    tree = insert(tree, 10).snapshot
    tree = insert(tree, 30).snapshot
    assertInvariants(tree)
    const rootId = tree.rootId!
    const root = tree.nodes.find((n) => n.id === rootId)!
    if (root.leftId) {
      const rotated = rotateRight(tree, rootId)
      expect(rotated).not.toBeNull()
      if (rotated) {
        expect(rotated.risingId).toBe(root.leftId)
        expect(inorderTraversal(rotated.snapshot)).toEqual(
          inorderTraversal(tree),
        )
      }
    }
  })
})

describe('search', () => {
  const tree = snapshotFromArray(RB_PLAYGROUND_VALUES)

  it('finds existing values and records the path', () => {
    const result = search(tree, 30)
    expect(result.found).toBe(true)
    expect(result.pathIds.length).toBeGreaterThan(0)
    const byId = new Map(tree.nodes.map((n) => [n.id, n]))
    expect(byId.get(result.nodeId!)!.value).toBe(30)
  })

  it('reports missing values with the failed path', () => {
    const result = search(tree, 45)
    expect(result.found).toBe(false)
    expect(result.nodeId).toBeNull()
    expect(result.pathIds.length).toBeGreaterThan(0)
  })
})

describe('min max and traversals', () => {
  const tree = snapshotFromArray(RB_PLAYGROUND_VALUES)

  it('finds min and max', () => {
    expect(findMin(tree).value).toBe(5)
    expect(findMax(tree).value).toBe(35)
  })

  it('traverses inorder / preorder / postorder / level-order', () => {
    expect(inorderTraversal(tree)).toEqual([5, 10, 15, 20, 25, 30, 35])
    expect(preorderTraversal(tree).length).toBe(7)
    expect(postorderTraversal(tree).length).toBe(7)
    expect(levelOrderTraversal(tree).length).toBe(7)
    expect([...preorderTraversal(tree)].sort((a, b) => a - b)).toEqual(
      inorderTraversal(tree),
    )
  })
})

describe('delete', () => {
  it('deletes a leaf and stays valid', () => {
    let tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    const result = deleteValue(tree, 5)
    expect(result.deleted).toBe(true)
    expect(result.caseKind).toBe('leaf')
    expect(toArray(result.snapshot)).toEqual([10, 15, 20, 25, 30, 35])
    assertInvariants(result.snapshot)
  })

  it('deletes a node with one child', () => {
    let tree = snapshotFromArray([20, 10, 30, 5])
    const result = deleteValue(tree, 10)
    expect(result.deleted).toBe(true)
    expect(['leaf', 'one-child']).toContain(result.caseKind)
    expect(toArray(result.snapshot)).toEqual([5, 20, 30])
    assertInvariants(result.snapshot)
  })

  it('deletes a node with two children via successor', () => {
    let tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    const result = deleteValue(tree, 20)
    expect(result.deleted).toBe(true)
    expect(result.caseKind).toBe('two-children')
    expect(toArray(result.snapshot)).toEqual([5, 10, 15, 25, 30, 35])
    assertInvariants(result.snapshot)
  })

  it('deletes the root', () => {
    let tree = snapshotFromArray(RB_DEFAULT_VALUES)
    const rootValue = tree.nodes.find((n) => n.id === tree.rootId)!.value
    const result = deleteValue(tree, rootValue)
    expect(result.deleted).toBe(true)
    expect(toArray(result.snapshot).length).toBe(2)
    assertInvariants(result.snapshot)
  })

  it('ignores missing values', () => {
    const tree = snapshotFromArray(RB_DEFAULT_VALUES)
    const result = deleteValue(tree, 999)
    expect(result.deleted).toBe(false)
    expect(result.snapshot).toBe(tree)
  })

  it('empties the tree through repeated deletes', () => {
    let tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    for (const value of [...RB_PLAYGROUND_VALUES].reverse()) {
      tree = deleteValue(tree, value).snapshot
      assertInvariants(tree)
    }
    expect(isEmpty(tree)).toBe(true)
    expect(clear(tree)).toEqual(createEmpty())
  })

  it('handles deleting red and black nodes in mixed trees', () => {
    let tree = createEmpty()
    for (const value of [50, 25, 75, 10, 30, 60, 80, 5, 15, 27, 55]) {
      tree = insert(tree, value).snapshot
      assertInvariants(tree)
    }
    for (const value of [27, 75, 50, 5, 80, 10]) {
      tree = deleteValue(tree, value).snapshot
      assertInvariants(tree)
    }
  })
})

describe('isValidRedBlackTree', () => {
  it('rejects a red root', () => {
    let tree = insert(createEmpty(), 1).snapshot
    tree = {
      ...tree,
      nodes: tree.nodes.map((node) =>
        node.id === tree.rootId ? { ...node, color: 'red' as const } : node,
      ),
    }
    expect(isValidRedBlackTree(tree)).toBe(false)
  })

  it('rejects a red-red violation', () => {
    let tree = snapshotFromArray([10, 5, 15])
    // Force left child red while parent red if possible; else paint root red child.
    const root = tree.nodes.find((n) => n.id === tree.rootId)!
    if (root.leftId) {
      tree = {
        ...tree,
        nodes: tree.nodes.map((node) => {
          if (node.id === root.id) {
            return { ...node, color: 'black' as const }
          }
          if (node.id === root.leftId) {
            return { ...node, color: 'red' as const }
          }
          if (node.id === root.leftId /* force grandchild */) {
            return node
          }
          return node
        }),
      }
      // Insert a red child under a red node manually
      const left = tree.nodes.find((n) => n.id === root.leftId)!
      const fakeId = 'n_fake'
      tree = {
        ...tree,
        nextIdCounter: tree.nextIdCounter + 1,
        nodes: [
          ...tree.nodes.map((node) =>
            node.id === left.id
              ? { ...node, color: 'red' as const, leftId: fakeId }
              : node,
          ),
          {
            id: fakeId,
            value: 1,
            color: 'red' as const,
            leftId: null,
            rightId: null,
            parentId: left.id,
          },
        ],
      }
      expect(isValidRedBlackTree(tree)).toBe(false)
    }
  })

  it('accepts valid trees after every insert in a sequence', () => {
    let tree = createEmpty()
    for (const value of [7, 3, 18, 10, 22, 8, 11, 26]) {
      tree = insert(tree, value).snapshot
      expect(isValidRedBlackTree(tree)).toBe(true)
    }
  })
})

describe('parent pointers and class API', () => {
  it('keeps parent pointers consistent', () => {
    const tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    const byId = new Map(tree.nodes.map((n) => [n.id, n]))
    for (const node of tree.nodes) {
      if (node.leftId) {
        expect(byId.get(node.leftId)!.parentId).toBe(node.id)
      }
      if (node.rightId) {
        expect(byId.get(node.rightId)!.parentId).toBe(node.id)
      }
    }
    expect(byId.get(tree.rootId!)!.parentId).toBeNull()
  })

  it('exposes the RedBlackTree class API', () => {
    const tree = new RedBlackTree([10, 20, 30])
    expect(tree.contains(20)).toBe(true)
    expect(tree.search(99)).toBe(false)
    expect(tree.findMin()).toBe(10)
    expect(tree.findMax()).toBe(30)
    expect(tree.getHeight()).toBeGreaterThanOrEqual(1)
    expect(tree.inorderTraversal()).toEqual([10, 20, 30])
    expect(tree.preorderTraversal().length).toBe(3)
    expect(tree.postorderTraversal().length).toBe(3)
    expect(tree.isValidRedBlackTree()).toBe(true)
    expect(tree.insert(20)).toBe(false)
    expect(tree.insert(25)).toBe(true)
    expect(tree.delete(10)).toBe(true)
    expect(tree.delete(999)).toBe(false)
    expect(tree.toArray()).toEqual([20, 25, 30])
    expect(tree.getRoot()).not.toBeNull()
    tree.clear()
    expect(tree.isEmpty()).toBe(true)
    expect(tree.getRoot()).toBeNull()
  })
})

describe('randomized operations vs sorted-array model', () => {
  it('matches a sorted unique-array reference', () => {
    const random = mulberry32(63)
    let tree = createEmpty()
    const model = new Set<number>()

    for (let i = 0; i < 200; i += 1) {
      const value = Math.floor(random() * 80)
      if (random() < 0.55) {
        const result = insert(tree, value)
        tree = result.snapshot
        if (result.inserted) {
          model.add(value)
        }
      } else {
        const result = deleteValue(tree, value)
        tree = result.snapshot
        if (result.deleted) {
          model.delete(value)
        }
      }
      assertInvariants(tree)
      expect(toArray(tree)).toEqual([...model].sort((a, b) => a - b))
    }
  })
})

describe('visualization steps', () => {
  it('serializes immutable snapshots per step', () => {
    const initial = snapshotFromArray(RB_DEFAULT_VALUES)
    const steps = buildRBTreeSteps(initial, 'insert', 25)
    expect(steps.length).toBeGreaterThan(2)
    const firstRaw = steps[0]?.meta?.treeSnapshot
    expect(typeof firstRaw).toBe('string')
    const parsed = parseTreeSnapshot(firstRaw as string)
    expect(toArray(parsed)).toEqual(toArray(initial))

    // Mutating the live tree must not rewrite historical step JSON
    const mutated = insert(initial, 99).snapshot
    expect(toArray(mutated)).not.toEqual(toArray(initial))
    expect(toArray(parseTreeSnapshot(firstRaw as string))).toEqual(
      toArray(initial),
    )

    const finalSnap = snapshotFromFinalStep(steps)
    expect(isValidRedBlackTree(finalSnap)).toBe(true)
    expect(toArray(finalSnap)).toContain(25)
  })

  it('builds search and delete step sequences', () => {
    const tree = snapshotFromArray(RB_PLAYGROUND_VALUES)
    const searchSteps = buildRBTreeSteps(tree, 'search', 15)
    expect(searchSteps.some((s) => s.meta?.phase === 'found')).toBe(true)

    const deleteSteps = buildRBTreeSteps(tree, 'delete', 5)
    expect(deleteSteps.length).toBeGreaterThan(2)
    expect(snapshotFromFinalStep(deleteSteps).nodes.every((n) => n.value !== 5)).toBe(
      true,
    )
  })

  it('builds rotation demos', () => {
    for (const operation of [
      'rotate-left',
      'rotate-right',
      'rotate-left-right',
      'rotate-right-left',
    ] as const) {
      const steps = buildRBTreeSteps(createEmpty(), operation, null)
      expect(steps.length).toBeGreaterThan(3)
      expect(isValidRedBlackTree(snapshotFromFinalStep(steps))).toBe(true)
    }
  })

  it('round-trips serialize/parse', () => {
    const tree = snapshotFromArray(RB_RECOLOR_SEQUENCE)
    const raw = serializeTreeSnapshot(tree)
    expect(parseTreeSnapshot(raw)).toEqual(tree)
  })
})
