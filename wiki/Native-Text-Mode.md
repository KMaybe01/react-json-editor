# NativeTextMode 原生文本模式

`NativeTextMode` 是基于 CodeMirror 6 构建的原生 JSON 文本编辑器，当 `mode="text"` 时自动启用。该组件完全使用 React 实现，不依赖 vanilla-jsoneditor 的 Svelte 运行时。

**源码位置**: `src/lib/internal/NativeTextMode.tsx` (1110 行)

## 功能一览

- 语法高亮（支持 JSON 语法）
- 自动补全（JSON 键值、引号匹配）
- 括号匹配与自动闭合
- 代码折叠（Folding）
- 行号与活跃行高亮
- 矩形选择（Alt+鼠标拖拽）
- 撤销/重做历史（带按钮状态反馈）
- 搜索面板（CodeMirror 自带搜索）
- 格式化/压缩 JSON
- 自动检测压缩 JSON 并提示格式化
- 自动修复损坏的 JSON（使用 `jsonrepair`）
- 实时验证（lint 槽 + 错误提示栏）
- Unicode/控制字符转义
- 大文档检测（>10MB 时禁用编辑）
- 状态栏（行号/列号 + 字符数）
- 300ms 防抖 onChange

## CodeMirror 扩展

组件配置了以下 CodeMirror 6 扩展：

| 扩展 | 来源 | 用途 |
|------|------|------|
| `json()` | `@codemirror/lang-json` | JSON 语言支持 |
| `history()` | `@codemirror/commands` | 撤销/重做历史 |
| `defaultKeymap` | `@codemirror/commands` | 默认快捷键 |
| `historyKeymap` | `@codemirror/commands` | 撤销/重做快捷键 |
| `autocompletion()` | `@codemirror/autocomplete` | 自动补全 |
| `completionKeymap` | `@codemirror/autocomplete` | 补全快捷键 |
| `linting` | `@codemirror/lint` | 验证信息的 lint 展示 |
| `search()`, `searchKeymap` | `@codemirror/search` | 搜索与替换 |
| `lineNumbers()` | `@codemirror/view` | 行号 |
| `highlightActiveLineGutter()` | `@codemirror/view` | 活跃行高亮 |
| `highlightSpecialChars()` | `@codemirror/view` | 特殊字符高亮 |
| `drawSelection()` | `@codemirror/view` | 选择区域绘制 |
| `rectangularSelection()` | `@codemirror/view` | 矩形选择 |
| `crosshairCursor()` | `@codemirror/view` | 跨线光标 |
| `bracketMatching()` | `@codemirror/language` | 括号匹配 |
| `foldGutter()` | `@codemirror/language` | 折叠槽 |
| `syntaxHighlighting()` | `@codemirror/language` | 语法高亮主题 |
| `EditorState.allowMultipleSelections.of(true)` | `@codemirror/state` | 允许多选 |
| `EditorState.tabSize.of(tabSize)` | `@codemirror/state` | Tab 大小 |

## 动态编译区（Compartment）

使用 CodeMirror 的 `Compartment` 机制动态更新以下配置：

- `linter` — 在 `validator` prop 变化时重新创建 lint 扩展
- `readOnly` — 在 `readOnly` prop 变化时切换
- `tabSize` — 在 `tabSize` prop 变化时更新
- `indentation` — 在 `indentUnit` prop 变化时更新（通过 `EditorState` 重新配置）

## 验证管道

```typescript
// 验证流程
rawText → parser.parse(text) → json
  ├─ 解析失败 → normalizeJsonParseError() → 显示解析错误 + 自动修复按钮
  └─ 解析成功 → validator(json) → ValidationError[]
       └─ toDiagnostics() → CodeMirror Diagnostic[] → lint 槽显示
```

验证结果通过两种方式展示：
1. **lint 槽**：行内红色波浪线，悬停显示错误信息
2. **错误栏**：编辑器底部显示解析错误（可定位/修复）和验证错误（可点击定位）

## 大文档处理

当文档大小超过 `maxDocumentSizeTextMode`（默认 10MB）时：

1. 编辑器显示禁用状态
2. 截取前 20000 个字符作为预览
3. 提供两个操作按钮：
   - "Continue opening" — 忽略大小限制继续编辑
   - "Switch to tree mode" — 切换到树模式

## 菜单栏

菜单栏通过 `buildMenuItems()` 构建，包含：

| 按钮 | 功能 |
|------|------|
| View Mode 切换 | text / tree / table 三种模式切换 |
| Undo | 撤销（带可用状态） |
| Redo | 重做（带可用状态） |
| Format | 格式化 JSON（美化输出） |
| Compact | 压缩 JSON |
| Search | 切换搜索面板 |
| Repair | 自动修复损坏 JSON |

## 快捷键

除了 CodeMirror 默认快捷键外，组件还支持：
- `Ctrl+Z` / `Ctrl+Y` — 撤销/重做
- `Ctrl+F` — 搜索
- `Shift+Alt+F` — 格式化（CodeMirror 默认）

## 解构

```typescript
const NativeTextMode = forwardRef<NativeTextModeHandle, NativeTextModeProps>(
  function NativeTextMode(props, forwardedRef) { ... }
)
```

### Handle 实现

| 方法 | 实现 |
|------|------|
| `get` | `() => content` |
| `set` | `(newContent) => applyContent(newContent)` |
| `update` | `(updatedContent) => applyContent(updatedContent, true)` |
| `patch` | 通过 `immutable-json-patch` 应用补丁 |
| `validate` | `() => validationState` |
| `acceptAutoRepair` | 使用 `jsonrepair` 修复文本 |
| `focus` | `viewRef.current?.focus()` |
| `scrollTo` | 使用 `findTextLocation` 定位并滚动 |
| `findElement` | 通过 `findTextLocation` 返回位置信息 |
