import { Button, Divider, Space, Typography } from 'antd'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'

import type { JSONPatchDocument, JSONPath } from 'immutable-json-patch'
import type {
  Content,
  ContentErrors,
  JSONEditorPropsOptional,
  JSONEditorSelection,
  JSONPatchResult,
  MenuItem,
  TransformModalOptions,
  ValidationError,
} from 'vanilla-jsoneditor'
import { Mode } from 'vanilla-jsoneditor'
import type { NativeTextModeHandle } from './NativeTextMode'
import {
  type TreeNode,
  collapseAllNodes,
  createInitialExpandState,
  expandAllNodes,
  findNodeElement,
  formatValue,
  parseContent,
  parseTree,
  pathToPointer,
  scrollToPath,
  valueType,
} from './treeUtils'
type NativeTreeModeProps = JSONEditorPropsOptional
type ResolvedTreeModeProps = JSONEditorPropsOptional & {
  content: Content
  readOnly: boolean
  indentation: number | string
  truncateTextSize: number
  mode: Mode
  mainMenuBar: boolean
  parser: NonNullable<JSONEditorPropsOptional['parser']>
  validationParser: NonNullable<JSONEditorPropsOptional['validationParser']>
}

export const NativeTreeMode = forwardRef<NativeTextModeHandle, NativeTreeModeProps>(
  function NativeTreeMode(rawProps, forwardedRef) {
    const props = useMemo<ResolvedTreeModeProps>(() => {
      return {
        content: rawProps.content ?? { text: '' },
        readOnly: rawProps.readOnly ?? true,
        indentation: rawProps.indentation ?? 2,
        truncateTextSize: rawProps.truncateTextSize ?? 500,
        mode: rawProps.mode ?? Mode.tree,
        mainMenuBar: rawProps.mainMenuBar ?? true,
        parser: rawProps.parser ?? JSON,
        validationParser: rawProps.validationParser ?? rawProps.parser ?? JSON,
        ...rawProps,
      }
    }, [rawProps])

    const hostRef = useRef<HTMLDivElement | null>(null)
    const contentRef = useRef<Content>(props.content)

    useEffect(() => {
      contentRef.current = props.content
    }, [props.content])

    const parsed = useMemo(() => {
      const { json } = parseContent(props.content, props.parser)
      return json
    }, [props.content, props.parser])

    const treeNode = useMemo(() => {
      if (parsed === undefined) {
        return null
      }
      return parseTree(parsed)
    }, [parsed])

    const [expandState, setExpandState] = useState<Record<string, boolean>>({})

    const computedExpandState = useMemo(() => {
      if (treeNode && Object.keys(expandState).length === 0) {
        return createInitialExpandState(treeNode)
      }
      if (!treeNode) {
        return {}
      }
      return expandState
    }, [treeNode, expandState])

    useEffect(() => {
      if (treeNode) {
        setExpandState({})
      }
    }, [treeNode])

    const isTreeReady = treeNode !== null

    const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])

    useEffect(() => {
      if (parsed === undefined || !props.validator) {
        setValidationErrors([])
        return
      }

      const errors = props.validator(parsed)
      setValidationErrors(errors ?? [])
    }, [parsed, props.validator])

    const handleExpandAll = useCallback(() => {
      if (treeNode) {
        setExpandState(expandAllNodes(treeNode))
      }
    }, [treeNode])

    const handleCollapseAll = useCallback(() => {
      if (treeNode) {
        setExpandState(collapseAllNodes(treeNode))
      }
    }, [treeNode])

    const toggleExpand = useCallback((pointer: string) => {
      setExpandState((prev) => ({
        ...prev,
        [pointer]: !prev[pointer],
      }))
    }, [])

    useImperativeHandle(
      forwardedRef,
      () => ({
        get: () => contentRef.current,
        set: (newContent) => {
          contentRef.current = newContent
        },
        update: (updatedContent) => {
          contentRef.current = updatedContent
        },
        patch: (_operations: JSONPatchDocument) => {
          throw new Error('Cannot apply patch: use tree/table mode instead')
        },
        select: (_newSelection: JSONEditorSelection | undefined) => {},
        expand: (_path?: JSONPath, _callback?: (relativePath: JSONPath) => boolean) => {},
        collapse: (_path: JSONPath, _recursive?: boolean) => {},
        transform: (_options?: TransformModalOptions) => {},
        validate: () => {
          if (validationErrors.length > 0) {
            return { validationErrors }
          }
          return undefined
        },
        acceptAutoRepair: () => contentRef.current,
        scrollTo: async (path: JSONPath) => {
          scrollToPath(hostRef.current, path)
        },
        findElement: (path: JSONPath) => findNodeElement(hostRef.current, path),
        focus: () => {
          hostRef.current?.focus()
        },
        refresh: () => {},
        updateProps: () => {},
        destroy: () => {},
      }),
      [validationErrors]
    )

    const menuItems: MenuItem[] = [
      {
        type: 'button',
        text: 'text',
        title: 'Switch to text mode',
        className: undefined,
        onClick: () => props.onChangeMode?.(Mode.text),
      },
      {
        type: 'button',
        text: 'tree',
        title: 'Switch to tree mode',
        className: 'is-selected',
        onClick: () => props.onChangeMode?.(Mode.tree),
      },
      {
        type: 'button',
        text: 'table',
        title: 'Switch to table mode',
        onClick: () => props.onChangeMode?.(Mode.table),
      },
      { type: 'separator' },
      {
        type: 'button',
        text: 'Expand All',
        title: 'Expand all nodes',
        disabled: !isTreeReady,
        onClick: () => handleExpandAll(),
      },
      {
        type: 'button',
        text: 'Collapse All',
        title: 'Collapse all nodes',
        disabled: !isTreeReady,
        onClick: () => handleCollapseAll(),
      },
    ]

    const renderedMenuItems =
      props.onRenderMenu?.([...menuItems], {
        mode: Mode.tree,
        modal: false,
        readOnly: props.readOnly,
      }) ?? menuItems

    return (
      <div className='jse-native-tree-mode'>
        {props.mainMenuBar && (
          <div className='jse-native-tree-toolbar'>
            <Space wrap size={4}>
              {renderedMenuItems.map((item, index) => renderMenuItem(item, index))}
            </Space>
          </div>
        )}

        <div className='jse-native-tree-body' ref={hostRef}>
          {!isTreeReady && (
            <div className='jse-native-tree-welcome'>
              <Typography.Text type='secondary'>Empty document</Typography.Text>
            </div>
          )}

          {isTreeReady && treeNode && (
            <div className='jse-native-tree-content'>
              <TreeNodeView
                node={treeNode}
                expandState={computedExpandState}
                onToggle={toggleExpand}
                depth={0}
                truncateTextSize={props.truncateTextSize}
                onClassName={props.onClassName}
                readOnly={props.readOnly}
              />
            </div>
          )}
        </div>

        {validationErrors.length > 0 && (
          <div className='jse-native-tree-errors'>
            {validationErrors.slice(0, 5).map((error, index) => (
              <div
                key={`${JSON.stringify(error.path)}-${index}`}
                className='jse-native-tree-error-item'
              >
                <Typography.Text type='danger' style={{ fontSize: 12 }}>
                  {error.message}
                </Typography.Text>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }
)

function TreeNodeView({
  node,
  expandState,
  onToggle,
  depth,
  truncateTextSize,
  onClassName,
  readOnly,
}: {
  node: TreeNode
  expandState: Record<string, boolean>
  onToggle: (pointer: string) => void
  depth: number
  truncateTextSize: number
  onClassName?: (path: JSONPath, value: unknown) => string | undefined
  readOnly: boolean
}) {
  if (node.type === 'value') {
    return <ValueNode node={node} truncateTextSize={truncateTextSize} onClassName={onClassName} />
  }

  if (node.type === 'object') {
    return (
      <ObjectNode
        node={node}
        expandState={expandState}
        onToggle={onToggle}
        depth={depth}
        truncateTextSize={truncateTextSize}
        onClassName={onClassName}
        readOnly={readOnly}
      />
    )
  }

  if (node.type === 'array') {
    return (
      <ArrayNode
        node={node}
        expandState={expandState}
        onToggle={onToggle}
        depth={depth}
        truncateTextSize={truncateTextSize}
        onClassName={onClassName}
        readOnly={readOnly}
      />
    )
  }

  return null
}

function ObjectNode({
  node,
  expandState,
  onToggle,
  depth,
  truncateTextSize,
  onClassName,
  readOnly,
}: {
  node: TreeNode & { type: 'object' }
  expandState: Record<string, boolean>
  onToggle: (pointer: string) => void
  depth: number
  truncateTextSize: number
  onClassName?: (path: JSONPath, value: unknown) => string | undefined
  readOnly: boolean
}) {
  const pointer = pathToPointer(node.path)
  const expanded = expandState[pointer] ?? depth === 0
  const extraClass = onClassName?.(node.path, null)

  return (
    <div className={`jse-tree-node${extraClass ? ` ${extraClass}` : ''}`} data-pointer={pointer}>
      <div className='jse-tree-node-header' style={{ paddingLeft: depth * 20 }}>
        <ExpandButton expanded={expanded} onToggle={() => onToggle(pointer)} />
        <span className='jse-tree-bracket'>{'{'}</span>
        {!expanded && (
          <span className='jse-tree-summary'>
            {`${node.properties.length} ${pluralProperty(node.properties.length)}`}
            <span className='jse-tree-bracket'>{'}'}</span>
          </span>
        )}
      </div>

      {expanded && (
        <div className='jse-tree-node-children'>
          {node.properties.length === 0 && (
            <div className='jse-tree-empty' style={{ paddingLeft: (depth + 1) * 20 + 20 }}>
              <span className='jse-tree-bracket'>{'}'}</span>
            </div>
          )}

          {node.properties.map(([key, child]) => (
            <div key={key} className='jse-tree-property'>
              <div className='jse-tree-property-row' style={{ paddingLeft: (depth + 1) * 20 }}>
                <span className='jse-tree-key'>{JSON.stringify(key)}</span>
                <span className='jse-tree-colon'>: </span>
                {child.type === 'value' ? (
                  <ValueNode
                    node={child}
                    truncateTextSize={truncateTextSize}
                    onClassName={onClassName}
                  />
                ) : (
                  <TreeNodeView
                    node={child}
                    expandState={expandState}
                    onToggle={onToggle}
                    depth={depth + 1}
                    truncateTextSize={truncateTextSize}
                    onClassName={onClassName}
                    readOnly={readOnly}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ArrayNode({
  node,
  expandState,
  onToggle,
  depth,
  truncateTextSize,
  onClassName,
  readOnly,
}: {
  node: TreeNode & { type: 'array' }
  expandState: Record<string, boolean>
  onToggle: (pointer: string) => void
  depth: number
  truncateTextSize: number
  onClassName?: (path: JSONPath, value: unknown) => string | undefined
  readOnly: boolean
}) {
  const pointer = pathToPointer(node.path)
  const expanded = expandState[pointer] ?? depth === 0
  const extraClass = onClassName?.(node.path, null)

  return (
    <div className={`jse-tree-node${extraClass ? ` ${extraClass}` : ''}`} data-pointer={pointer}>
      <div className='jse-tree-node-header' style={{ paddingLeft: depth * 20 }}>
        <ExpandButton expanded={expanded} onToggle={() => onToggle(pointer)} />
        <span className='jse-tree-bracket'>{'['}</span>
        {!expanded && (
          <span className='jse-tree-summary'>
            {`${node.items.length} ${pluralItem(node.items.length)}`}
            <span className='jse-tree-bracket'>{']'}</span>
          </span>
        )}
      </div>

      {expanded && (
        <div className='jse-tree-node-children'>
          {node.items.length === 0 && (
            <div className='jse-tree-empty' style={{ paddingLeft: (depth + 1) * 20 + 20 }}>
              <span className='jse-tree-bracket'>{']'}</span>
            </div>
          )}

          {node.items.map((child, index) => (
            <div key={pathToPointer(child.path)} className='jse-tree-array-item'>
              <div className='jse-tree-array-item-row' style={{ paddingLeft: (depth + 1) * 20 }}>
                {child.type === 'value' ? (
                  <>
                    <span className='jse-tree-index'>{index}: </span>
                    <ValueNode
                      node={child}
                      truncateTextSize={truncateTextSize}
                      onClassName={onClassName}
                    />
                  </>
                ) : (
                  <TreeNodeView
                    node={child}
                    expandState={expandState}
                    onToggle={onToggle}
                    depth={depth + 1}
                    truncateTextSize={truncateTextSize}
                    onClassName={onClassName}
                    readOnly={readOnly}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ValueNode({
  node,
  truncateTextSize,
  onClassName,
}: {
  node: TreeNode & { type: 'value' }
  truncateTextSize: number
  onClassName?: (path: JSONPath, value: unknown) => string | undefined
}) {
  const formatted = formatValue(node.value)
  const displayText =
    truncateTextSize && formatted.length > truncateTextSize
      ? `${formatted.slice(0, truncateTextSize)}\u2026`
      : formatted
  const vtype = valueType(node.value)
  const extraClass = onClassName?.(node.path, node.value)

  return (
    <span className={`jse-tree-value jse-value-${vtype}${extraClass ? ` ${extraClass}` : ''}`}>
      {displayText}
    </span>
  )
}

function ExpandButton({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <button
      type='button'
      className='jse-tree-expand-button'
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      tabIndex={-1}
      aria-label={expanded ? 'Collapse' : 'Expand'}
    >
      {expanded ? '\u25BC' : '\u25B6'}
    </button>
  )
}

function renderMenuItem(item: MenuItem, index: number) {
  if (item.type === 'separator') {
    return <Divider key={`separator-${index}`} type='vertical' className='jse-native-divider' />
  }

  if (item.type === 'space') {
    return <span key={`space-${index}`} className='jse-native-space' />
  }

  return (
    <Button
      key={`button-${index}`}
      size='small'
      disabled={item.disabled}
      className={item.className}
      onClick={() => item.onClick(new MouseEvent('click'))}
    >
      <span>{item.text ?? item.title ?? 'Action'}</span>
    </Button>
  )
}

function pluralProperty(count: number): string {
  return count === 1 ? 'property' : 'properties'
}

function pluralItem(count: number): string {
  return count === 1 ? 'item' : 'items'
}
