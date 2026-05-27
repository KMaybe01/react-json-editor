# 自定义值渲染器

`react-jsoneditor` 提供了一个独特的桥接机制 `createReactValueAction`，使得 React 组件能够在 vanilla-jsoneditor 的 Svelte 渲染管线中作为自定义值渲染器使用。

**源码位置**: `src/lib/createReactValueAction.tsx` (29 行)

## createReactValueAction

```typescript
import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'

export function createReactValueAction<TProps extends object>(
  Component: ComponentType<TProps>
): Action<HTMLElement, Record<string, unknown>> {
  return (node, props) => {
    const root = createRoot(node)
    root.render(<Component {...(props as TProps)} />)

    return {
      update(newProps) {
        root.render(<Component {...(newProps as TProps)} />)
      },
      destroy() {
        root.unmount()
      },
    }
  }
}
```

### 工作原理

1. 接收一个 React 组件作为参数
2. 返回一个符合 Svelte `Action<HTMLElement, Record<string, unknown>>` 签名的函数
3. 当 Svelte 编辑器调用该 action 时：
   - 在目标 DOM 节点上通过 `ReactDOM.createRoot(node)` 创建 React 根
   - 将 React 组件渲染到该根中
   - `update()` 时重新渲染新 props
   - `destroy()` 时卸载 React 根

## 演示示例中的自定义渲染器

### ReadonlyPasswordValue

密码展示渲染器，将值掩盖为 `•` 字符。

```typescript
interface ReadonlyPasswordProps {
  value: unknown
  path: JSONPath
  readOnly?: boolean
  onSelect?: (selection: JSONEditorSelection) => void
}

const ReadonlyPasswordValue: React.FC<ReadonlyPasswordProps> = ({
  value, path, readOnly, onSelect
}) => {
  const masked = '•'.repeat(String(value).length)
  const handleDoubleClick = () => {
    if (!readOnly) {
      onSelect?.(createEditValueSelection(path))
    }
  }
  return <span onDoubleClick={handleDoubleClick}>{masked}</span>
}

export const readonlyPasswordAction = createReactValueAction(ReadonlyPasswordValue)
```

### EvaluatorValue

计算器渲染器，展示简单算术表达式的计算结果。

```typescript
const EvaluatorValue: React.FC<EvaluatorActionProps> = ({ value }) => {
  const parts = String(value).split('+').map(s => Number(s.trim()))
  if (parts.some(isNaN)) return <span>{String(value)}</span>

  const sum = parts.reduce((a, b) => a + b, 0)
  return <span>The result of &quot;{String(value)}&quot; is <strong>{sum}</strong></span>
}

export const evaluatorAction = createReactValueAction(EvaluatorValue)
```

### EditableValueInput

内联可编辑输入框，允许在树视图中直接编辑值。

```typescript
const EditableValueInput: React.FC<EditableValueInputProps> = ({
  value, path, enforceString, onPatch, focus
}) => {
  const [editValue, setEditValue] = useState(stringify(value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (focus) inputRef.current?.focus() }, [focus])

  const handleApply = () => {
    const patches = [{ op: 'replace', path, value: convertInputValue(editValue, enforceString) }]
    onPatch?.(patches)
  }

  // 转换输入值为 JSON 类型
  function convertInputValue(raw: string, enforceString?: boolean): unknown {
    if (enforceString) return raw
    if (raw === 'null') return null
    if (raw === 'true') return true
    if (raw === 'false') return false
    const num = Number(raw)
    if (!isNaN(num) && raw.trim() !== '') return num
    return raw
  }

  return (
    <span className="jse-react-editor-inline">
      <input ref={inputRef} value={editValue} onChange={e => setEditValue(e.target.value)} />
      <button onClick={handleApply}>Apply</button>
      <button onClick={() => onSelect?.(createValueSelection(path))}>Cancel</button>
    </span>
  )
}

export const editableValueInputAction = createReactValueAction(EditableValueInput)
```

## 使用方式

在 `ReactJsonEditor` 的 `onRenderValue` 回调中使用这些 action：

```typescript
<ReactJsonEditor
  content={content}
  onRenderValue={(props) => {
    const { path, value } = props
    if (path matches password field) return renderValue(props, passwordAction)
    if (path matches expression field) return renderValue(props, evaluatorAction)
    return undefined // 使用默认渲染
  }}
/>
```

### renderValue 工具函数

```typescript
// 来自 vanilla-jsoneditor
function renderValue(
  props: ValueRendererProps,
  action: Action<HTMLElement, Record<string, unknown>>
): ValueRendererReturn {
  return { action, props }
}
```

## 注意事项

- 每个自定义渲染器会创建一个独立的 `createRoot`，大量使用可能影响性能
- 自定义渲染器仅在 vanilla-jsoneditor 的 tree/table 模式下生效（NativeTreeMode 和 NativeTextMode 不支持）
- React 组件的 props 由 vanilla-jsoneditor 通过 Svelte action update 机制传递
- `onPatch` 回调用于触发展示模式的 JSON Patch 操作
