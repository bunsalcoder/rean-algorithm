import type { Lesson } from './types'

export const redBlackTree: Lesson = {
  slug: 'red-black-tree',
  title: 'Red-Black Tree',
  description:
    'Learn self-balancing BSTs with node colors: the five Red-Black properties, recoloring, rotations, insertion fix-up, and deletion fix-up with double-black repair.',
  category: 'Data Structures',
  difficulty: 'Intermediate',
  estimatedTime: '50 min',
  tags: [
    'Data Structures',
    'Trees',
    'Red-Black',
    'Self-Balancing',
    'Binary Search Tree',
    'Rotations',
    'Intermediate',
  ],

  objectives: [
    'Explain why ordinary BSTs can become unbalanced and why balancing matters.',
    'State the five Red-Black Tree properties, including black-height and NIL sentinels.',
    'Contrast Red-Black balancing with AVL height/balance-factor rules.',
    'Insert a value (BST place → color red → fix-up) and identify recoloring vs rotation cases.',
    'Perform left and right rotations while preserving BST order.',
    'Delete a value including double-black sibling repair cases.',
    'State Red-Black complexities and typical applications (ordered maps/sets, library trees).',
  ],

  overview: [
    'An ordinary binary search tree keeps left < node < right, but it does not control height. Sorted inserts can grow a stick of height n − 1 and turn hoped-for O(log n) work into O(n).',
    'A Red-Black tree is a BST that paints every node red or black and enforces five color invariants. NIL leaves are conceptual black sentinels (often stored as null). Those rules force the height to stay O(log n).',
    'Compared with AVL trees, Red-Black trees are usually less strictly balanced: they tolerate a bit more height in exchange for fewer rotations on many update sequences. Both still guarantee logarithmic search, insert, and delete.',
    'Default playground sequence: insert 10, then 20, then 30. Watch BST placement, red coloring, and the fix-up that restores a valid Red-Black tree (often via recoloring and/or a left rotation).',
  ],

  whyItMatters: [
    'Self-balancing trees give a strong height guarantee: search, insert, and delete stay O(log n) even for adversarial input order.',
    'Red-Black trees are the classic backbone of many ordered maps and sets in language runtimes (for example TreeMap-style structures) and appear in OS and library internals.',
    'Understanding colors, black-height, and fix-up cases transfers to reading real implementations and interviewing on balanced trees.',
    'Knowing AVL vs Red-Black trade-offs helps you choose (or explain) a balanced tree without claiming one is universally faster.',
  ],

  visualization: {
    title: 'Red-Black tree in action',
    description:
      'Step through insert, delete, and search with red/black colors, NIL hints, recoloring, rotations, and black-height. Try the default 10 → 20 → 30 demo and the rotation presets.',
    type: 'red-black-tree',
  },

  steps: [
    {
      title: 'See why BSTs can skew',
      description:
        'Sorted inserts into an ordinary BST grow a linked-list shape. Path length becomes linear in n.',
    },
    {
      title: 'Learn the five color properties',
      description:
        'Every node is red or black; root is black; NIL leaves are black; no red-red parent/child; equal black-height on every path to NIL.',
    },
    {
      title: 'Insert as BST, color red',
      description:
        'Place the key with ordinary BST logic, color the new node red so black-height stays the same, then check for violations.',
    },
    {
      title: 'Fix with recoloring or rotations',
      description:
        'If the parent is black, stop. If parent and uncle are red, recolor. If the uncle is black, resolve LL / LR / RR / RL with rotations and recolor.',
    },
    {
      title: 'Practice left and right rotations',
      description:
        'A rotation promotes a child, transfers one subtree, and updates parent links — BST inorder order never changes.',
    },
    {
      title: 'Delete with double-black repair',
      description:
        'Delete like a BST. Removing a black node creates a double-black that sibling cases (red sibling, black children, near/far red child) repair.',
    },
    {
      title: 'Compare with AVL and check complexity',
      description:
        'Both are O(log n). AVL is more rigidly balanced; Red-Black often rotates less on update-heavy workloads.',
    },
  ],

  thinkingGuide: {
    title: 'Think “place → color → repair”',
    description:
      'Red-Black updates are BST updates plus a disciplined color fix-up.',
    steps: [
      'Perform the ordinary BST insert or delete (leaf / one child / successor).',
      'On insert: color the new node red. On delete: remember whether a black node disappeared.',
      'If a red parent appears (insert) or a double-black appears (delete), classify the case from parent/uncle or sibling colors.',
      'Apply recoloring and/or left/right rotations; preserve BST order and parent pointers.',
      'Always finish with a black root.',
      'Confirm all five properties (and sorted inorder) after the operation.',
    ],
  },

  complexity: {
    time: {
      best: 'O(log n)',
      average: 'O(log n)',
      worst: 'O(log n)',
    },
    space: 'O(n)',
    notes: {
      time: [
        'Search / insert / delete / find min / find max are O(log n) because Red-Black height is O(log n).',
        'A proof sketch: every path has the same black-height bh; no path can be more than twice as long as a shortest (all-black) path, so height ≤ 2·bh = O(log n).',
        'Insert fix-up uses a constant number of rotations (at most two) plus O(log n) recolors up the tree. Delete fix-up is also O(log n).',
        'Any full traversal remains Θ(n).',
      ],
      space: [
        'O(n) for nodes; each node stores a color bit (and typically parent/child pointers).',
        'NIL leaves are conceptual — implementations often use null rather than explicit sentinel objects.',
        'Recursive implementations use O(log n) call-stack space on a valid tree.',
      ],
    },
  },

  commonMistakes: {
    description:
      'Most Red-Black bugs come from forgetting NIL blackness, breaking parent pointers in rotations, or skipping delete fix-up.',
    mistakes: [
      {
        title: 'Treating null as “no node” with no color',
        explanation:
          'NIL is a black sentinel for the properties even when the code stores null. Black-height and delete fix-up depend on that.',
      },
      {
        title: 'Forgetting to blacken the root',
        explanation:
          'Recoloring can temporarily paint the root red. Property 2 requires finishing with a black root.',
      },
      {
        title: 'Rotating without updating parent pointers',
        explanation:
          'Every rotation rewires three subtrees and the link from the old subtree’s parent (or the tree root). Miss one link and BST order or fix-up walks break.',
      },
      {
        title: 'Only implementing insertion',
        explanation:
          'Deletion of a black node needs double-black sibling cases. A lesson that stops at insert is incomplete.',
      },
      {
        title: 'Confusing uncle cases with AVL balance factors',
        explanation:
          'AVL keys off heights. Red-Black keys off colors. The LL/LR/RR/RL geometry is similar, but the decision rule is color-based.',
      },
      {
        title: 'Claiming Red-Black is always faster than AVL',
        explanation:
          'Both are O(log n). AVL is often slightly shallower (better for search-heavy loads); Red-Black often does less rebalancing work on frequent updates. Workload decides.',
      },
    ],
  },

  algorithmConnection: {
    title: 'AVL Tree vs Red-Black Tree',
    eyebrow: 'COMPARE',
    description:
      'Same logarithmic goals — different balancing strategies. Neither is universally faster.',
    items: [
      {
        title: 'Balancing',
        description:
          'AVL: more strictly balanced (|BF| ≤ 1). Red-Black: less strictly balanced via color invariants.',
      },
      {
        title: 'Search / insert / delete',
        description:
          'Both O(log n) worst case. Prefer measuring your workload over assuming a winner.',
      },
      {
        title: 'Rotations per update',
        description:
          'AVL may rebalance multiple ancestors. Red-Black insert uses at most two rotations; delete fix-up is also tightly bounded.',
      },
      {
        title: 'Extra metadata',
        description:
          'AVL stores heights (or equivalent). Red-Black stores a color bit per node.',
      },
      {
        title: 'Typical strength',
        description:
          'AVL shines on search-heavy workloads. Red-Black is common when inserts and deletes are frequent (maps/sets in many libraries).',
      },
      {
        title: 'When either wins',
        description:
          'Choose a balanced BST when you need ordered keys with reliable logarithmic worst-case updates — not only average-case hope from an unbalanced BST.',
      },
    ],
  },

  pseudocode: `RB node
  value
  color ∈ {RED, BLACK}
  left = NIL          // NIL is a conceptual BLACK leaf
  right = NIL
  parent = NIL

Properties
  1. Every node is RED or BLACK
  2. Root is BLACK
  3. Every NIL is BLACK
  4. A RED node has only BLACK children
  5. Every path from a node to descendant NILs has the same # of BLACK nodes

RotateLeft(x) / RotateRight(y)   // same geometry as AVL; update parent links

Insert(value)
  // 1) Ordinary BST insert of a new node z
  z.color = RED
  // 2) while z.p is RED:
  //      if uncle is RED: recolor parent+uncle BLACK, grandparent RED; z = grandparent
  //      else: if zig-zag, rotate parent first; then rotate grandparent + recolor
  // 3) root.color = BLACK

Delete(value)
  // Ordinary BST delete (leaf / one child / successor copy)
  // If the removed node was BLACK:
  //   repair double-black x using sibling w cases:
  //     w RED → recolor + rotate; continue
  //     w BLACK with two BLACK children → recolor w RED; move up
  //     w BLACK with RED near child → rotate w; continue
  //     w BLACK with RED far child → recolor + rotate; done
  // Mirror left/right. Finish with root BLACK.`,

  code: {
    python: `RED, BLACK = "red", "black"

class Node:
    def __init__(self, value, color=RED):
        self.value = value
        self.color = color
        self.left = None   # None = NIL (BLACK)
        self.right = None
        self.parent = None


def is_red(node):
    return node is not None and node.color == RED


class RedBlackTree:
    def __init__(self):
        self.root = None

    def search(self, value):
        node = self.root
        while node is not None:
            if value == node.value:
                return True
            node = node.left if value < node.value else node.right
        return False

    def rotate_left(self, x):
        y = x.right
        x.right = y.left
        if y.left is not None:
            y.left.parent = x
        y.parent = x.parent
        if x.parent is None:
            self.root = y
        elif x is x.parent.left:
            x.parent.left = y
        else:
            x.parent.right = y
        y.left = x
        x.parent = y

    def rotate_right(self, y):
        x = y.left
        y.left = x.right
        if x.right is not None:
            x.right.parent = y
        x.parent = y.parent
        if y.parent is None:
            self.root = x
        elif y is y.parent.left:
            y.parent.left = x
        else:
            y.parent.right = x
        x.right = y
        y.parent = x

    def insert(self, value):
        parent = None
        node = self.root
        while node is not None:
            parent = node
            if value == node.value:
                return False  # duplicate ignored
            node = node.left if value < node.value else node.right
        z = Node(value, RED)
        z.parent = parent
        if parent is None:
            self.root = z
            z.color = BLACK
            return True
        if value < parent.value:
            parent.left = z
        else:
            parent.right = z
        self._insert_fixup(z)
        self.root.color = BLACK
        return True

    def _insert_fixup(self, z):
        while z.parent is not None and is_red(z.parent):
            p = z.parent
            g = p.parent
            if g is None:
                break
            if p is g.left:
                uncle = g.right
                if is_red(uncle):
                    p.color = BLACK
                    uncle.color = BLACK
                    g.color = RED
                    z = g
                    continue
                if z is p.right:
                    z = p
                    self.rotate_left(z)
                    p = z.parent
                    g = p.parent if p else None
                if p and g:
                    p.color = BLACK
                    g.color = RED
                    self.rotate_right(g)
                break
            else:
                uncle = g.left
                if is_red(uncle):
                    p.color = BLACK
                    uncle.color = BLACK
                    g.color = RED
                    z = g
                    continue
                if z is p.left:
                    z = p
                    self.rotate_right(z)
                    p = z.parent
                    g = p.parent if p else None
                if p and g:
                    p.color = BLACK
                    g.color = RED
                    self.rotate_left(g)
                break

    def inorder(self):
        out = []

        def walk(n):
            if n is None:
                return
            walk(n.left)
            out.append(n.value)
            walk(n.right)

        walk(self.root)
        return out


rb = RedBlackTree()
for v in [10, 20, 30]:
    rb.insert(v)
print(rb.inorder())  # [10, 20, 30]
print(rb.root.value, rb.root.color)  # balanced root, BLACK`,
    javascript: `const RED = 'red'
const BLACK = 'black'

class Node {
  constructor(value, color = RED) {
    this.value = value
    this.color = color
    this.left = null // null = NIL (BLACK)
    this.right = null
    this.parent = null
  }
}

function isRed(node) {
  return node !== null && node.color === RED
}

class RedBlackTree {
  constructor() {
    this.root = null
  }

  search(value) {
    let node = this.root
    while (node !== null) {
      if (value === node.value) return true
      node = value < node.value ? node.left : node.right
    }
    return false
  }

  rotateLeft(x) {
    const y = x.right
    x.right = y.left
    if (y.left) y.left.parent = x
    y.parent = x.parent
    if (!x.parent) this.root = y
    else if (x === x.parent.left) x.parent.left = y
    else x.parent.right = y
    y.left = x
    x.parent = y
  }

  rotateRight(y) {
    const x = y.left
    y.left = x.right
    if (x.right) x.right.parent = y
    x.parent = y.parent
    if (!y.parent) this.root = x
    else if (y === y.parent.left) y.parent.left = x
    else y.parent.right = x
    x.right = y
    y.parent = x
  }

  insert(value) {
    let parent = null
    let node = this.root
    while (node !== null) {
      parent = node
      if (value === node.value) return false
      node = value < node.value ? node.left : node.right
    }
    const z = new Node(value, RED)
    z.parent = parent
    if (!parent) {
      this.root = z
      z.color = BLACK
      return true
    }
    if (value < parent.value) parent.left = z
    else parent.right = z
    this.insertFixup(z)
    this.root.color = BLACK
    return true
  }

  insertFixup(z) {
    while (z.parent && isRed(z.parent)) {
      const p = z.parent
      const g = p.parent
      if (!g) break
      if (p === g.left) {
        const uncle = g.right
        if (isRed(uncle)) {
          p.color = BLACK
          uncle.color = BLACK
          g.color = RED
          z = g
          continue
        }
        if (z === p.right) {
          z = p
          this.rotateLeft(z)
        }
        z.parent.color = BLACK
        z.parent.parent.color = RED
        this.rotateRight(z.parent.parent)
        break
      } else {
        const uncle = g.left
        if (isRed(uncle)) {
          p.color = BLACK
          uncle.color = BLACK
          g.color = RED
          z = g
          continue
        }
        if (z === p.left) {
          z = p
          this.rotateRight(z)
        }
        z.parent.color = BLACK
        z.parent.parent.color = RED
        this.rotateLeft(z.parent.parent)
        break
      }
    }
  }

  inorder() {
    const out = []
    const walk = (n) => {
      if (!n) return
      walk(n.left)
      out.push(n.value)
      walk(n.right)
    }
    walk(this.root)
    return out
  }
}

const rb = new RedBlackTree()
for (const v of [10, 20, 30]) rb.insert(v)
console.log(rb.inorder()) // [10, 20, 30]
console.log(rb.root.value, rb.root.color)`,
    typescript: `type RBColor = 'red' | 'black'

class RBNode {
  left: RBNode | null = null // null = NIL (black)
  right: RBNode | null = null
  parent: RBNode | null = null
  constructor(
    public value: number,
    public color: RBColor = 'red',
  ) {}
}

function isRed(node: RBNode | null): boolean {
  return node !== null && node.color === 'red'
}

class RedBlackTree {
  root: RBNode | null = null

  search(value: number): boolean {
    let node = this.root
    while (node !== null) {
      if (value === node.value) return true
      node = value < node.value ? node.left : node.right
    }
    return false
  }

  contains(value: number): boolean {
    return this.search(value)
  }

  private rotateLeft(x: RBNode): void {
    const y = x.right!
    x.right = y.left
    if (y.left) y.left.parent = x
    y.parent = x.parent
    if (!x.parent) this.root = y
    else if (x === x.parent.left) x.parent.left = y
    else x.parent.right = y
    y.left = x
    x.parent = y
  }

  private rotateRight(y: RBNode): void {
    const x = y.left!
    y.left = x.right
    if (x.right) x.right.parent = y
    x.parent = y.parent
    if (!y.parent) this.root = x
    else if (y === y.parent.left) y.parent.left = x
    else y.parent.right = x
    x.right = y
    y.parent = x
  }

  insert(value: number): boolean {
    let parent: RBNode | null = null
    let node = this.root
    while (node !== null) {
      parent = node
      if (value === node.value) return false
      node = value < node.value ? node.left : node.right
    }
    const z = new RBNode(value, 'red')
    z.parent = parent
    if (!parent) {
      this.root = z
      z.color = 'black'
      return true
    }
    if (value < parent.value) parent.left = z
    else parent.right = z
    this.insertFixup(z)
    if (this.root) this.root.color = 'black'
    return true
  }

  private insertFixup(z: RBNode): void {
    while (z.parent && isRed(z.parent)) {
      const p = z.parent
      const g = p.parent
      if (!g) break
      if (p === g.left) {
        const uncle = g.right
        if (isRed(uncle)) {
          p.color = 'black'
          uncle!.color = 'black'
          g.color = 'red'
          z = g
          continue
        }
        if (z === p.right) {
          z = p
          this.rotateLeft(z)
        }
        z.parent!.color = 'black'
        z.parent!.parent!.color = 'red'
        this.rotateRight(z.parent!.parent!)
        break
      } else {
        const uncle = g.left
        if (isRed(uncle)) {
          p.color = 'black'
          uncle!.color = 'black'
          g.color = 'red'
          z = g
          continue
        }
        if (z === p.left) {
          z = p
          this.rotateRight(z)
        }
        z.parent!.color = 'black'
        z.parent!.parent!.color = 'red'
        this.rotateLeft(z.parent!.parent!)
        break
      }
    }
  }

  inorderTraversal(): number[] {
    const out: number[] = []
    const walk = (n: RBNode | null) => {
      if (!n) return
      walk(n.left)
      out.push(n.value)
      walk(n.right)
    }
    walk(this.root)
    return out
  }

  getRoot(): number | null {
    return this.root?.value ?? null
  }

  clear(): void {
    this.root = null
  }

  toArray(): number[] {
    return this.inorderTraversal()
  }
}

const rb = new RedBlackTree()
for (const v of [10, 20, 30]) rb.insert(v)
console.log(rb.inorderTraversal()) // [10, 20, 30]
console.log(rb.getRoot())`,
  },

  whenToUse: [
    'You need ordered data with guaranteed O(log n) search, insert, and delete.',
    'Inputs may arrive sorted or adversarial and an ordinary BST would skew.',
    'You want successor/predecessor, range scans, or sorted iteration with a height bound.',
    'You are implementing or studying ordered maps/sets similar to common library tree maps.',
  ],

  whenNotToUse: [
    'You only need unordered key → value lookup — a hash table is usually simpler and faster on average.',
    'You want the absolute simplest teaching BST without colors — start with the ordinary BST lesson first.',
    'You specifically want stricter balance via heights — see the AVL Tree lesson.',
    'You only need priority extraction — a heap / priority queue is a better fit.',
  ],

  keyTakeaways: [
    'Ordinary BSTs can become O(n) tall; Red-Black trees keep height O(log n) via colors and fix-up.',
    'Five properties: node colors, black root, black NILs, no red-red, equal black-height on paths.',
    'Insert: BST place → color red → recolor and/or rotate → blacken root.',
    'Delete: BST delete → if a black node left, repair double-black with sibling cases.',
    'Search, insert, and delete are O(log n); traversals are O(n).',
    'AVL is more rigidly balanced; Red-Black is common for update-friendly ordered maps — neither is universally faster.',
  ],

  previousLesson: {
    title: 'AVL Tree',
    href: '/learn/avl-tree',
  },

  nextLesson: {
    title: 'Heap',
    href: '/learn/heap',
  },

  categoryHref: '/data-structures',
}
