# NativeTreeMode 原生树模式

`NativeTreeMode` 是一个纯 React 实现的只读 JSON 树视图，当 `mode="tree"` 且 `readOnly=true` 时自动启用。它不依赖 vanilla-jsoneditor 或 CodeMirror，完全使用 React 组件递归渲染。

**源码位置**: `src/lib/internal/NativeTreeMode.tsx` (538 行)

## 功能一览

- JSON 树形结构渲染（对象、数组、值）
- 展开/折叠单个节点
- 全部展开 / 全部折叠
- JSON Pointer 导航（通过 `data-pointer` 属性）
- 验证错误显示
- 颜色编码值类型（字符串绿色、数字蓝色、布尔橙色、null 灰色）
- 欢迎界面（空文档时）
- 暗色主题支持
- 内容预览（截断长字符串）

## TreeNode 数据结构

```typescript
type TreeNode =
  | { type: 'object'; path: JSONPath; properties: [string, TreeNode][] }
  | { type: 'array'; path: JSONPath; items: TreeNode[] }
  | { type: 'value'; path: JSONPath; value: unknown }
```

递归解析函数 `parseTree()` 位于 `src/lib/internal/treeUtils.ts`：

```typescript
function parseTree(json: unknown, path: JSONPath = []): TreeNode {
  if (json === null) return { type: 'value', path, value: null }
  if (Array.isArray(json))
    return { type: 'array', path, items: json.map((item, i) => parseTree(item, [...path, i])) }
  if (typeof json === 'object' && json !== null)
    return { type: 'object', path, properties: Object.entries(json).map(([k, v]) => [k, parseTree(v, [...path, k])]) }
  return { type: 'value', path, value: json }
}
```

## 展开/折叠状态

展开状态由 `expandState: Record<string, boolean>` 管理，键为 JSON Pointer 字符串（如 `"/foo/bar"`）。

关键逻辑：

- `computedExpandState` — 当 `expandState` 为空时，使用 `createInitialExpandState()` 自动计算初始展开状态
- `createInitialExpandState()` — 展开根节点及前 3 层子节点（在大小限制内）
- `expandAllNodes()` / `collapseAllNodes()` — 设置全部展开/折叠
- `toggleExpand(pointer)` — 切换单个节点

## 组件结构

### 渲染组件

```
TreeView
  ├── Toolbar (模式切换 + 展开/折叠按钮)
  └── TreeBody
       └── TreeNodeView (type dispatcher)
            ├── ObjectNode → { bracket + properties + } bracket
            │    ├── 折叠时: { N properties }
            │    └── 展开时: 逐行 key: value
            ├── ArrayNode  → [ bracket + items + ] bracket
            │    ├── 折叠时: [ N items ]
            │    └── 展开时: 逐行 index: value
            └── ValueNode  → 格式化后的值
                 ├── string: 绿色 (jse-value-string)
                 ├── number: 蓝色 (jse-value-number)
                 ├── boolean: 橙色 (jse-value-boolean)
                 └── null: 灰色 (jse-value-null)
```

### ExpandButton

展开按钮使用 Unicode 符号：
- `▶` (U+25B6) — 折叠状态
- `▼` (U+25BC) — 展开状态

## 验证

```typescript
useEffect(() => {
  if (parsed && props.validator) {
    const errors = props.validator(parsed)
    setValidationErrors(errors)
  } else {
    setValidationErrors(null)
  }
}, [parsed, props.validator])
```

验证错误显示在编辑器底部，最多显示 5 条，每条包含路径和消息。

## Handle 实现

| 方法 | 实现 |
|------|------|
| `get` | 返回当前 content |
| `set` | 更新 content 并重新解析 |
| `patch` | 抛出错误："Cannot apply patch: use tree/table mode instead" |
| `validate` | 返回 `{ validationErrors }` |
| `scrollTo` | 查询 `[data-pointer="{path}"]` 并调用 `scrollIntoView()` |
| `findElement` | 查询 `[data-pointer="{path}"]` 返回 DOM 元素 |
| `expand` | 调用 `expandAllNodes()` 或 `toggleExpand()` |
| `collapse` | 调用 `collapseAllNodes()` 或 `toggleExpand()` |

## CSS 类名

| 类名 | 用途 |
|------|------|
| `.jse-native-tree-mode` | 根容器 |
| `.jse-tree-toolbar` | 工具栏 |
| `.jse-tree-body` | 树内容区域 |
| `.jse-tree-welcome` | 空文档欢迎界面 |
| `.jse-tree-node` | 节点容器 |
| `.jse-tree-node-header` | 对象/数组节点头 |
| `.jse-tree-expand-button` | 展开/折叠按钮 |
| `.jse-tree-bracket` | 括号 `{` `}` `[` `]` |
| `.jse-tree-summary` | 折叠时摘要（N properties / N items） |
| `.jse-tree-key` | 对象键名 |
| `.jse-tree-colon` | 冒号 `:` |
| `.jse-tree-index` | 数组索引 |
| `.jse-tree-value` | 值容器 |
| `.jse-value-string` | 字符串值 |
| `.jse-value-number` | 数值 |
| `.jse-value-boolean` | 布尔值 |
| `.jse-value-null` | null 值 |
| `.jse-tree-error-items` | 验证错误列表 |
