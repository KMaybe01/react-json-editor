# VanillaJsonEditorHost 宿主模式

`VanillaJsonEditorHost` 是一个薄封装层，将 [vanilla-jsoneditor](https://github.com/josdejong/vanilla-jsoneditor) 的 `createJSONEditor()` Svelte 编辑器嵌入到 React div 容器中。当 `mode="tree"` 或 `mode="table"` 且非只读时自动启用。

**源码位置**: `src/lib/internal/VanillaJsonEditorHost.tsx` (100 行)

## 工作原理

```typescript
const VanillaJsonEditorHost = forwardRef<ReactJsonEditorHandle, ReactJsonEditorProps>(
  function VanillaJsonEditorHost(props, ref) { ... }
)
```

### 挂载生命周期

```typescript
useEffect(() => {
  const editor = createJSONEditor({
    target: hostRef.current!,
    props: editorProps,
  })
  editorRef.current = editor

  return () => {
    editor.destroy()
    editorRef.current = null
  }
}, []) // 仅在挂载时创建
```

### Props 更新

```typescript
useEffect(() => {
  editorRef.current?.updateProps(editorProps)
}, [editorProps]) // 每次 props 变化时更新
```

### Handle 委托

所有命令式 API 方法直接委托给 `editorRef.current`（vanilla 编辑器实例）：

| 方法 | 委托方式 |
|------|----------|
| `get` | `editorRef.current?.get() ?? editorProps.content` |
| `set` | `editorRef.current?.set(newContent)` |
| `update` | `editorRef.current?.update(updatedContent)` |
| `patch` | `editorRef.current?.patch(operations)` |
| `select` | `editorRef.current?.select(newSelection)` |
| `expand` | `editorRef.current?.expand(path, callback)` |
| `collapse` | `editorRef.current?.collapse(path, recursive)` |
| `transform` | `editorRef.current?.transform(options)` |
| `validate` | `editorRef.current?.validate()` |
| `acceptAutoRepair` | `editorRef.current?.acceptAutoRepair() ?? editorProps.content` |
| `scrollTo` | `editorRef.current?.scrollTo(path)` |
| `findElement` | `editorRef.current?.findElement(path)` |
| `focus` | `editorRef.current?.focus()` |
| `refresh` | `editorRef.current?.refresh()` |
| `updateProps` | `editorRef.current?.updateProps(props)` |
| `destroy` | `editorRef.current?.destroy()` + 置空引用 |

## 渲染

```tsx
<div ref={hostRef} className="react-jsoneditor-host" />
```

vanilla-jsoneditor 在此 div 内创建其完整的 DOM 结构，包括工具栏、编辑区域、状态栏等。

## 功能特性

通过 vanilla-jsoneditor 提供完整的编辑功能：

- **Tree 模式**：可视化树形编辑，支持添加/删除/拖拽节点
- **Table 模式**：表格视图编辑
- **Text 模式**：内置文本编辑器（注：当模式为 text 时由 NativeTextMode 接管）
- **右键菜单**：上下文相关菜单
- **拖拽排序**：支持节点拖拽重排
- **查找/替换**：搜索功能
- **撤销/重做**
- **变换操作**：压缩、格式化、排序等
- **验证**：实时验证反馈

## 样式

宿主 div 类名：`react-jsoneditor-host`，同时会传递 `className` prop。
