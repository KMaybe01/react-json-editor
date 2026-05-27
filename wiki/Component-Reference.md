# ReactJsonEditor 组件参考

## 导入

```typescript
import { ReactJsonEditor, createReactValueAction } from 'react-jsoneditor'
import type { ReactJsonEditorHandle, ReactJsonEditorProps, Content } from 'react-jsoneditor'
```

## Props

`ReactJsonEditorProps` 继承自 `JSONEditorPropsOptional` (vanilla-jsoneditor)，并扩展了以下属性：

### 扩展属性

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `className` | `string` | - | CSS 类名 |
| `style` | `CSSProperties` | - | 内联样式 |

### 继承的主要属性

以下属性来自 `JSONEditorPropsOptional`（vanilla-jsoneditor）：

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `content` | `Content` | `{ text: '' }` | 编辑器内容 |
| `onChange` | `(content: Content) => void` | - | 内容变化回调 |
| `onSelect` | `(selection: JSONEditorSelection) => void` | - | 选择变化回调 |
| `mode` | `Mode` | `Mode.tree` | 编辑模式：`text`、`tree`、`table` |
| `readOnly` | `boolean` | `false` | 是否只读 |
| `indentation` | `number` | `2` | 缩进空格数 |
| `tabSize` | `number` | `4` | Tab 大小（文本模式） |
| `parser` | `JSONParser` | `JSON` | JSON 解析器 |
| `validationParser` | `JSONParser` | `parser` | 验证用解析器 |
| `validator` | `(json: unknown) => ValidationError[]` | - | 自定义验证函数 |
| `onRenderMenu` | `(items: MenuItem[], editor: JSONEditor) => MenuItem[]` | - | 自定义菜单 |
| `onRenderContextMenu` | `(items: MenuItem[], context: Context) => MenuItem[]` | - | 自定义右键菜单 |
| `onClassName` | `(path: JSONPath, value: unknown) => string` | - | 动态样式类 |
| `onRenderValue` | `(props: ValueRendererProps) => ValueRendererReturn` | - | 自定义值渲染器 |
| `mainMenuBar` | `boolean` | `true` | 显示主菜单栏 |
| `statusBar` | `boolean` | `true` | 显示状态栏 |
| `askToFormat` | `boolean` | `true` | 检测到压缩 JSON 时询问格式化 |
| `escapeUnicodeCharacters` | `boolean` | `false` | 转义 Unicode 字符 |
| `escapeControlCharacters` | `boolean` | `false` | 转义控制字符 |
| `maxDocumentSizeTextMode` | `number` | `10485760` (10MB) | 文本模式最大文档大小 |

更多属性请参考 [vanilla-jsoneditor 文档](https://github.com/josdejong/vanilla-jsoneditor)。

## 命令式 Handle

通过 `ref` 获取的 `ReactJsonEditorHandle` 提供以下 18 个方法：

### 内容管理

| 方法 | 签名 | 说明 |
|------|------|------|
| `get` | `() => Content` | 获取当前编辑器内容 |
| `set` | `(newContent: Content) => void` | 设置编辑器内容 |
| `update` | `(updatedContent: Content) => void` | 更新编辑器内容（触发 onChange） |
| `patch` | `(operations: JSONPatchDocument) => JSONPatchResult` | 应用 JSON Patch (RFC 6902) 操作 |

### 选择与导航

| 方法 | 签名 | 说明 |
|------|------|------|
| `select` | `(newSelection: JSONEditorSelection \| undefined) => void` | 设置选择区域 |
| `expand` | `(path?: JSONPath, callback?: OnExpand) => void` | 展开指定路径节点 |
| `collapse` | `(path: JSONPath, recursive?: boolean) => void` | 折叠指定路径节点 |
| `scrollTo` | `(path: JSONPath) => Promise<void>` | 滚动到指定路径 |
| `findElement` | `(path: JSONPath) => Element \| undefined` | 查找路径对应的 DOM 元素 |

### 验证与修复

| 方法 | 签名 | 说明 |
|------|------|------|
| `validate` | `() => ContentErrors \| undefined` | 触发验证并返回错误 |
| `acceptAutoRepair` | `() => Content` | 接受自动修复结果 |

### 编辑操作

| 方法 | 签名 | 说明 |
|------|------|------|
| `transform` | `(options?: TransformModalOptions) => void` | 打开变换弹窗 |
| `focus` | `() => void` | 聚焦到编辑器 |

### 生命周期

| 方法 | 签名 | 说明 |
|------|------|------|
| `refresh` | `() => Promise<void>` | 刷新编辑器 |
| `updateProps` | `(props: JSONEditorPropsOptional) => void` | 动态更新 props（不触发重新渲染） |
| `destroy` | `() => void` | 销毁编辑器实例 |

## 类型定义

### Content

```typescript
type Content =
  | { text: string }
  | { json: unknown }
```

### ReactJsonEditorHandle

```typescript
interface ReactJsonEditorHandle {
  get: () => Content
  set: (newContent: Content) => void
  update: (updatedContent: Content) => void
  patch: (operations: JSONPatchDocument) => JSONPatchResult
  select: (newSelection: JSONEditorSelection | undefined) => void
  expand: (path?: JSONPath, callback?: OnExpand) => void
  collapse: (path: JSONPath, recursive?: boolean) => void
  transform: (options?: TransformModalOptions) => void
  validate: () => ContentErrors | undefined
  acceptAutoRepair: () => Content
  scrollTo: (path: JSONPath) => Promise<void>
  findElement: (path: JSONPath) => Element | undefined
  focus: () => void
  refresh: () => Promise<void>
  updateProps: (props: JSONEditorPropsOptional) => void
  destroy: () => void
}
```

### ReactJsonEditorProps

```typescript
type ReactJsonEditorProps = JSONEditorPropsOptional & {
  className?: string
  style?: CSSProperties
}
```
