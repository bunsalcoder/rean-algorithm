import { describe, expect, it } from 'vitest'
import { getLesson } from '../lessons'
import {
  dataStructureLearningPath,
  dataStructures,
  getAvailableDataStructures,
  getComingSoonDataStructures,
  getDataStructureById,
  getDataStructuresStartHref,
  PLACEHOLDER_DATA_STRUCTURE_ROUTES,
  structureScenarios,
  type DataStructureId,
} from './index'

const KNOWN_HUB_ROUTES = new Set([
  '/data-structures',
  '/algorithms/array-string',
  '/algorithms/sorting',
  '/algorithms/searching',
  '/roadmap',
  '/practice',
])

function resolveHref(href: string): { kind: 'hub' | 'lesson' | 'hash'; ok: boolean } {
  const [path, hash] = href.split('#')
  if (path === '/data-structures' && hash) {
    return { kind: 'hash', ok: true }
  }
  if (path.startsWith('/learn/')) {
    const slug = path.slice('/learn/'.length)
    return { kind: 'lesson', ok: getLesson(slug) !== undefined }
  }
  return { kind: 'hub', ok: KNOWN_HUB_ROUTES.has(path) }
}

describe('data structures catalog', () => {
  it('defines the core structures with required metadata', () => {
    const expectedIds: DataStructureId[] = [
      'arrays',
      'linked-lists',
      'stacks',
      'queues',
      'circular-queues',
      'deques',
      'hash-tables',
      'trees',
      'avl-trees',
      'red-black-trees',
      'heaps',
      'priority-queues',
      'graphs',
      'union-find',
      'tries',
      'fenwick-trees',
      'segment-trees',
      'lazy-propagation',
      'sparse-tables',
      'sqrt-decomposition',
      'mos-algorithm',
      'coordinate-compression',
      'inversion-count',
      'count-smaller-elements',
    ]

    expect(dataStructures.map((s) => s.id)).toEqual(expectedIds)

    for (const structure of dataStructures) {
      expect(structure.name.length).toBeGreaterThan(0)
      expect(structure.description.length).toBeGreaterThan(0)
      expect(structure.organization.length).toBeGreaterThan(0)
      expect(structure.useCase.length).toBeGreaterThan(0)
      expect(structure.useCases.length).toBeGreaterThan(0)
      expect(structure.operations.length).toBeGreaterThan(0)
      expect(structure.advantages.length).toBeGreaterThan(0)
      expect(structure.limitations.length).toBeGreaterThan(0)
      expect(structure.complexityNote.length).toBeGreaterThan(0)
      expect(['available', 'coming-soon']).toContain(structure.availability)
    }
  })

  it('marks only structures with real learning destinations as available', () => {
    const available = getAvailableDataStructures()
    const comingSoon = getComingSoonDataStructures()

    expect(available.map((s) => s.id).sort()).toEqual(
      [
        'arrays',
        'avl-trees',
        'circular-queues',
        'deques',
        'graphs',
        'hash-tables',
        'heaps',
        'linked-lists',
        'priority-queues',
        'queues',
        'red-black-trees',
        'stacks',
        'trees',
        'fenwick-trees',
        'lazy-propagation',
        'segment-trees',
        'sparse-tables',
        'sqrt-decomposition',
        'mos-algorithm',
        'coordinate-compression',
        'inversion-count',
        'count-smaller-elements',
        'tries',
        'union-find',
      ].sort(),
    )
    expect(comingSoon.length).toBe(0)

    for (const structure of available) {
      expect(structure.href).toBeDefined()
      expect(structure.hrefLabel).toBeDefined()
      const resolved = resolveHref(structure.href!)
      expect(resolved.ok, `unresolved href: ${structure.href}`).toBe(true)
      expect(PLACEHOLDER_DATA_STRUCTURE_ROUTES).not.toContain(structure.href)
    }

    for (const structure of comingSoon) {
      expect(structure.href).toBeUndefined()
    }
  })

  it('does not treat placeholder category routes as available content', () => {
    for (const route of PLACEHOLDER_DATA_STRUCTURE_ROUTES) {
      expect(
        dataStructures.some(
          (s) => s.availability === 'available' && s.href === route,
        ),
      ).toBe(false)
    }
  })

  it('resolves selection helpers used by the Structure Explorer', () => {
    expect(getDataStructureById('arrays')?.name).toBe('Arrays')
    expect(getDataStructureById('tries')?.availability).toBe('available')
    expect(getDataStructureById('tries')?.href).toBe('/learn/trie')
    expect(getDataStructureById('hash-tables')?.href).toBe(
      '/learn/hash-table',
    )
    expect(getDataStructureById('linked-lists')?.href).toBe(
      '/learn/singly-linked-list',
    )
    expect(getDataStructureById('stacks')?.href).toBe('/learn/stack')
    expect(getDataStructureById('queues')?.href).toBe('/learn/queue')
    expect(getDataStructureById('circular-queues')?.href).toBe(
      '/learn/circular-queue',
    )
    expect(getDataStructureById('deques')?.href).toBe('/learn/deque')
    expect(getDataStructureById('trees')?.href).toBe(
      '/learn/binary-search-tree',
    )
    expect(getDataStructureById('avl-trees')?.href).toBe('/learn/avl-tree')
    expect(getDataStructureById('red-black-trees')?.href).toBe(
      '/learn/red-black-tree',
    )
    expect(getDataStructureById('heaps')?.href).toBe('/learn/heap')
    expect(getDataStructureById('priority-queues')?.href).toBe(
      '/learn/priority-queue',
    )
    expect(getDataStructureById('graphs')?.availability).toBe('available')
    expect(getDataStructureById('graphs')?.href).toBe('/learn/graph')
    expect(getLesson('frequency-counting')).toBeDefined()
    expect(getLesson('hash-table')).toBeDefined()
    expect(getLesson('binary-search-tree')).toBeDefined()
    expect(getLesson('avl-tree')).toBeDefined()
    expect(getLesson('red-black-tree')).toBeDefined()
    expect(getLesson('heap')).toBeDefined()
    expect(getLesson('priority-queue')).toBeDefined()
    expect(getLesson('graph')).toBeDefined()
    expect(getLesson('trie')).toBeDefined()
    expect(getDataStructureById('fenwick-trees')?.href).toBe(
      '/learn/fenwick-tree',
    )
    expect(getLesson('fenwick-tree')).toBeDefined()
    expect(getDataStructureById('segment-trees')?.href).toBe(
      '/learn/segment-tree',
    )
    expect(getLesson('segment-tree')).toBeDefined()
    expect(getDataStructureById('lazy-propagation')?.href).toBe(
      '/learn/lazy-propagation',
    )
    expect(getLesson('lazy-propagation')).toBeDefined()
    expect(getDataStructureById('sparse-tables')?.href).toBe(
      '/learn/sparse-table',
    )
    expect(getLesson('sparse-table')).toBeDefined()
    expect(getDataStructureById('sqrt-decomposition')?.href).toBe(
      '/learn/sqrt-decomposition',
    )
    expect(getLesson('sqrt-decomposition')).toBeDefined()
    expect(getDataStructureById('mos-algorithm')?.href).toBe(
      '/learn/mos-algorithm',
    )
    expect(getLesson('mos-algorithm')).toBeDefined()
    expect(getDataStructureById('coordinate-compression')?.href).toBe(
      '/learn/coordinate-compression',
    )
    expect(getLesson('coordinate-compression')).toBeDefined()
    expect(getDataStructureById('inversion-count')?.href).toBe(
      '/learn/inversion-count',
    )
    expect(getLesson('inversion-count')).toBeDefined()
    expect(getDataStructureById('count-smaller-elements')?.href).toBe(
      '/learn/count-smaller-elements',
    )
    expect(getLesson('count-smaller-elements')).toBeDefined()
    expect(getLesson('heap-sort')).toBeDefined()
    expect(getLesson('singly-linked-list')).toBeDefined()
    expect(getLesson('doubly-linked-list')).toBeDefined()
    expect(getLesson('stack')).toBeDefined()
    expect(getLesson('queue')).toBeDefined()
    expect(getLesson('circular-queue')).toBeDefined()
    expect(getLesson('deque')).toBeDefined()
  })

  it('documents accurate complexity assumptions for arrays and hash tables', () => {
    const arrays = getDataStructureById('arrays')!
    const access = arrays.operations.find((op) =>
      op.name.toLowerCase().includes('access'),
    )
    const search = arrays.operations.find((op) =>
      op.name.toLowerCase().includes('search'),
    )
    expect(access?.complexity).toBe('O(1)')
    expect(search?.complexity).toBe('O(n)')

    const hash = getDataStructureById('hash-tables')!
    const average = hash.operations.find((op) =>
      op.name.toLowerCase().includes('average'),
    )
    const worst = hash.operations.find((op) =>
      op.name.toLowerCase().includes('worst'),
    )
    expect(average?.complexity).toBe('O(1)')
    expect(worst?.complexity).toBe('O(n)')
    expect(hash.complexityNote.toLowerCase()).toContain('degrade')
  })

  it('keeps choosing-guide scenarios aligned with catalog ids', () => {
    expect(structureScenarios.length).toBe(23) // includes fenwick-trees, segment-trees, lazy-propagation, sparse-tables, sqrt-decomposition, mos-algorithm, coordinate-compression, inversion-count, count-smaller-elements
    for (const scenario of structureScenarios) {
      const structure = getDataStructureById(scenario.structureId)
      expect(structure, scenario.id).toBeDefined()
      expect(scenario.structureName.length).toBeGreaterThan(0)
      expect(scenario.need.length).toBeGreaterThan(0)
      expect(scenario.rationale.length).toBeGreaterThan(0)
    }
  })

  it('only links learning-path steps to implemented routes or in-page anchors', () => {
    for (const step of dataStructureLearningPath) {
      if (step.availability === 'coming-soon') {
        expect(step.href).toBeUndefined()
        continue
      }
      expect(step.href).toBeDefined()
      expect(resolveHref(step.href!).ok, step.href).toBe(true)
    }

    expect(getDataStructuresStartHref()).toBe('/algorithms/array-string')
  })
})
