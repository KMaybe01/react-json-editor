# 架构设计

## 整体架构

```
src/main.tsx
  └─ <BrowserRouter>
       └─ src/app/App.tsx       (Ant Design Layout + React Router)
            ├─ HomePage         (route: /)
            └─ ExamplePage      (route: /:exampleKey)
                 └─ <ReactJsonEditor>     (THE LIBRARY COMPONENT)
                      ├─ NativeTextMode   (CodeMirror 6, full text editing)
                      ├─ NativeTreeMode   (React tree, read-only)
                      └─ VanillaJsonEditorHost  (Svelte-based vanilla-jsoneditor)
                           └─ createJSONEditor()  (the underlying Svelte editor)
```

## 模式选择机制

`ReactJsonEditor` 组件根据 props 自动选择渲染模式：

```
                  ┌─────────────────────────┐
                  │  ReactJsonEditor        │
                  │  (forwardRef)           │
                  └──────────┬──────────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
      ┌────────────┐ ┌────────────┐ ┌────────────────┐
      │ Mode.text  │ │ Mode.tree  │ │ Mode.tree/table │
      │            │ │ + readOnly │ │ (其他情况)       │
      │ NativeText │ │ NativeTree │ │ VanillaJson     │
      │ Mode       │ │ Mode       │ │ EditorHost      │
      │ (CM 6)     │ │ (React)    │ │ (Svelte)        │
      └────────────┘ └────────────┘ └────────────────┘
```

选择逻辑在 `ReactJsonEditor.tsx:27-36`：

```typescript
const activeHandleRef = useMemo(() => {
  const mode = mergedProps.mode ?? Mode.tree
  if (mode === Mode.text) return nativeTextRef
  if (mode === Mode.tree && mergedProps.readOnly) return nativeTreeRef
  return vanillaHostRef
}, [mergedProps.mode, mergedProps.readOnly])
```

## Ref 路由机制

组件使用 `forwardRef` 暴露统一命令式 API。内部维护三个子 ref，根据当前激活模式动态路由：

- `nativeTextRef` → NativeTextMode 的 handle
- `nativeTreeRef` → NativeTreeMode 的 handle
- `vanillaHostRef` → VanillaJsonEditorHost 的 handle

`useImperativeHandle` 将所有方法调用委托给 `activeHandleRef.current`。

## 自定义值渲染器架构

```
React 组件 (如 PasswordRenderer)
        │
        ▼
createReactValueAction(Component)
        │
        ▼
Svelte Action<HTMLElement, ...>
        │
        ▼
vanilla-jsoneditor 的 onRenderValue 配置
        │
        ▼
Svelte 编辑器在 DOM 中创建元素 → ReactDOM.createRoot → 渲染 React 组件
```

这个桥接模式通过 `src/lib/createReactValueAction.tsx` 实现：

```typescript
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

## 验证架构

```
┌──────────────────────────────────────────────┐
│ validateText(text, validator, parser,        │
│              validationParser)                │
│                                              │
│  1. parser.parse(text) → json                │
│     ├─ 失败 → 返回 { parseError }            │
│     └─ 成功 →                                │
│  2. validator(json) → ValidationError[]      │
│     └─ 返回 { validationErrors }             │
└──────────────────────────────────────────────┘
```

验证结果通过两种方式呈现：
- **文本模式**：转换为 CodeMirror `Diagnostic[]`，在 lint 槽中显示
- **树模式**：在视图底部以列表形式显示错误信息

## 关键数据流

### 内容管理

```
用户编辑 → CodeMirror/vanilla Editor 更新
  → 防抖 300ms (NativeTextMode)
  → onChange(content)
  → 父组件更新状态
  → ReactJsonEditor 接收新 content prop
  → applyContent() 同步编辑器
```

### 文本规范化

```
原始文本 → escapeControlCharacters? → escapeUnicodeCharacters? → 显示文本
显示文本 → unescapeControlCharacters? → unescapeUnicodeCharacters? → 实际 JSON
```

通过 `createNormalizationFunctions()` 在 `textUtils.ts` 中创建成对的转义/反转义函数。
