import type { JSONPath } from 'immutable-json-patch'
import type { JSONParser } from 'vanilla-jsoneditor'

export type TreeNode =
  | { type: 'object'; path: JSONPath; properties: [string, TreeNode][] }
  | { type: 'array'; path: JSONPath; items: TreeNode[] }
  | { type: 'value'; path: JSONPath; value: unknown }

export function parseTree(json: unknown, path: JSONPath = []): TreeNode {
  if (Array.isArray(json)) {
    return {
      type: 'array',
      path,
      items: json.map((item, index) => parseTree(item, [...path, String(index)])),
    }
  }

  if (json !== null && typeof json === 'object') {
    return {
      type: 'object',
      path,
      properties: Object.entries(json).map(([key, value]) => [
        key,
        parseTree(value, [...path, key]),
      ]),
    }
  }

  return { type: 'value', path, value: json }
}

function pathToPointer(path: JSONPath): string {
  return `/${path.map((segment) => segment.replace(/~/g, '~0').replace(/\//g, '~1')).join('/')}`
}

export { pathToPointer }

export function createInitialExpandState(
  node: TreeNode,
  maxAutoExpandSize = 50
): Record<string, boolean> {
  const state: Record<string, boolean> = {}

  function walk(n: TreeNode, depth: number) {
    if (n.type === 'value') {
      return
    }

    const pointer = pathToPointer(n.path)

    if (n.type === 'object') {
      const size = n.properties.length
      const shouldExpand = depth === 0 || (size <= maxAutoExpandSize && depth < 3)
      state[pointer] = shouldExpand

      if (shouldExpand) {
        for (const [, child] of n.properties) {
          walk(child, depth + 1)
        }
      }
    }

    if (n.type === 'array') {
      const size = n.items.length
      const shouldExpand = depth === 0 || (size <= maxAutoExpandSize && depth < 3)
      state[pointer] = shouldExpand

      if (shouldExpand) {
        for (const item of n.items) {
          walk(item, depth + 1)
        }
      }
    }
  }

  walk(node, 0)
  return state
}

export function getVisiblePaths(
  node: TreeNode,
  expandState: Record<string, boolean>,
  _pointer = ''
): string[] {
  const paths: string[] = []

  function walk(n: TreeNode, parentExpanded: boolean) {
    const pointer = pathToPointer(n.path)

    if (n.type === 'value') {
      paths.push(pointer)
      return
    }

    if (n.type === 'object') {
      if (parentExpanded) {
        paths.push(pointer)
        const expanded = expandState[pointer] ?? false
        if (expanded) {
          for (const [, child] of n.properties) {
            walk(child, expanded)
          }
        }
      }
    }

    if (n.type === 'array') {
      if (parentExpanded) {
        paths.push(pointer)
        const expanded = expandState[pointer] ?? false
        if (expanded) {
          for (const item of n.items) {
            walk(item, expanded)
          }
        }
      }
    }
  }

  walk(node, true)
  return paths
}

export function expandAllNodes(node: TreeNode): Record<string, boolean> {
  const state: Record<string, boolean> = {}

  function walk(n: TreeNode) {
    if (n.type === 'value') {
      return
    }

    const pointer = pathToPointer(n.path)
    state[pointer] = true

    if (n.type === 'object') {
      for (const [, child] of n.properties) {
        walk(child)
      }
    }

    if (n.type === 'array') {
      for (const item of n.items) {
        walk(item)
      }
    }
  }

  walk(node)
  return state
}

export function collapseAllNodes(_node: TreeNode): Record<string, boolean> {
  return { '/': false }
}

export function getNodeByPath(node: TreeNode, path: JSONPath): TreeNode | undefined {
  if (path.length === 0) {
    return node
  }

  const [segment, ...rest] = path

  if (node.type === 'object') {
    const child = node.properties.find(([key]) => key === segment)
    if (!child) {
      return undefined
    }
    return rest.length === 0 ? child[1] : getNodeByPath(child[1], rest)
  }

  if (node.type === 'array') {
    const index = typeof segment === 'string' ? Number.parseInt(segment, 10) : segment
    const child = node.items[index]
    if (!child) {
      return undefined
    }
    return rest.length === 0 ? child : getNodeByPath(child, rest)
  }

  return undefined
}

export function findNodeElement(
  container: HTMLElement | null,
  path: JSONPath
): Element | undefined {
  if (!container) {
    return undefined
  }

  const pointer = pathToPointer(path)
  return container.querySelector(`[data-pointer="${pointer}"]`) ?? undefined
}

export function scrollToPath(container: HTMLElement | null, path: JSONPath): void {
  const el = findNodeElement(container, path)
  el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}

export function parseContent(
  content: { json?: unknown; text?: string },
  parser: JSONParser
): { json: unknown; text: string } {
  if ('json' in content && content.json !== undefined) {
    return { json: content.json, text: '' }
  }

  if ('text' in content && content.text !== undefined) {
    try {
      const json = parser.parse(content.text)
      return { json, text: content.text }
    } catch {
      return { json: undefined, text: content.text }
    }
  }

  return { json: undefined, text: '' }
}

export function formatValue(value: unknown): string {
  if (value === null) {
    return 'null'
  }

  if (value === undefined) {
    return 'undefined'
  }

  if (typeof value === 'string') {
    return JSON.stringify(value)
  }

  return String(value)
}

export function valueType(
  value: unknown
): 'null' | 'boolean' | 'number' | 'string' | 'object' | 'array' {
  if (value === null) {
    return 'null'
  }

  if (Array.isArray(value)) {
    return 'array'
  }

  return typeof value as 'boolean' | 'number' | 'string' | 'object'
}
