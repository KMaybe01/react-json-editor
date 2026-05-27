# 演示应用

`react-jsoneditor` 附带一个完整的单页应用（SPA）演示，展示编辑器的 13 个交互式示例。

## 技术栈

- **UI 框架**: Ant Design v5（Layout、Card、Menu、Button、Select、Typography 等）
- **路由**: React Router v7（BrowserRouter）
- **状态管理**: Zustand v5
- **图标**: @ant-design/icons + @fortawesome/react-fontawesome
- **构建**: Vite 8

## 启动

```bash
bun run dev
# 打开 http://localhost:4178
```

## 页面结构

### 首页 (`/`)

`HomePage.tsx` — 示例目录页，以卡片列表显示所有示例。

### 示例详情页 (`/:exampleKey`)

`ExamplePage.tsx` — 每个示例的详细展示页面，根据 `exampleKey` 加载不同的配置。

## 示例目录

| Key | 标题 | 说明 |
|-----|------|------|
| `basic-usage-one-way-binding` | Basic Usage: One-way binding | 通过 `onChange` 受控更新内容 |
| `basic-usage-two-way-binding` | Basic Usage: Two-way binding | 同一状态源驱动编辑器与预览 |
| `custom-context-menu-buttons` | Custom Context Menu Buttons | 扩展右键菜单，增加"计算文档大小" |
| `custom-dynamic-styling` | Custom Dynamic Styling | 基于 path 与 value 动态应用 className |
| `custom-json-parser` | Custom JSON Parser | 以 lossless-json 替代原生 JSON parser |
| `custom-menu-buttons` | Custom Menu Buttons | 扩展主工具栏，增加复制文档按钮 |
| `custom-theme-color` | Custom Theme Color | 通过 CSS 变量覆盖主题主色 |
| `custom-validation` | Custom Validation | 自定义 validator 函数 |
| `custom-value-renderer` | Custom Value Renderer | React action + 原生 renderer 混合 |
| `custom-value-renderer-2` | Custom Value Renderer 2 | React action 渲染可编辑输入框 |
| `json-schema-validation` | JSON Schema Validation | Ajv schema 验证与 enum 渲染 |
| `switch-themes` | Switch Themes | 切换主题与字体尺寸 |
| `use-methods` | Use Methods | 通过 ref 调用编辑器实例方法 |

## 示例详解

### 自定义菜单按钮

```typescript
case 'custom-menu-buttons':
  editorProps.onRenderMenu = (items) => [
    ...items,
    {
      type: 'button',
      text: 'Copy to clipboard',
      onClick: () => {
        const content = editorRef.current?.get()
        navigator.clipboard.writeText('text' in content ? content.text : JSON.stringify(content.json))
        message.success('Copied to clipboard!')
      },
    },
  ]
```

### 自定义右键菜单

```typescript
case 'custom-context-menu-buttons':
  editorProps.onRenderContextMenu = (items, context) => [
    ...items,
    {
      type: 'button',
      text: 'Calculate document size',
      onClick: () => {
        const content = editorRef.current?.get()
        const text = 'text' in content ? content.text : JSON.stringify(content.json)
        message.info(`Document size: ${text.length} characters`)
      },
    },
  ]
```

### 自定义动态样式

```typescript
case 'custom-dynamic-styling':
  editorProps.onClassName = (path, value) => {
    if (typeof value === 'boolean') return 'custom-class-boolean'
    if (path.length > 0 && path[path.length - 1] === 'highlight') return 'custom-class-highlight'
    return ''
  }
```

### 自定义 JSON 解析器（lossless-json）

```typescript
import { parse, stringify } from 'lossless-json'

case 'custom-json-parser':
  editorProps.parser = { parse, stringify }
  editorProps.validationParser = JSON
```

### JSON Schema 验证

```typescript
import { createAjvValidator } from 'vanilla-jsoneditor'

case 'json-schema-validation':
  const schema = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      age: { type: 'number', minimum: 0, maximum: 150 },
    },
    required: ['name'],
  }
  editorProps.validator = createAjvValidator(schema)
```

### 自定义值渲染器

```typescript
case 'custom-value-renderer':
  editorProps.onRenderValue = (props) => {
    if (isPassword(props.path)) return renderValue(props, readonlyPasswordAction)
    if (isEnum(props.path)) return renderValue(props, enumAction)
    if (isExpression(props.path)) return renderValue(props, evaluatorAction)
    return undefined
  }
```

## Zustand Store

`useDemoStore` 管理演示应用的全局状态：

```typescript
interface DemoState {
  theme: DemoTheme          // 'jse-theme-default' | 'jse-theme-dark' | 'jse-theme-big'
  fontSize: DemoFontSize    // 'jse-font-small' | 'jse-font-normal' | 'jse-font-large'
  contents: Record<ExampleKey, Content>

  setTheme: (theme: DemoTheme) => void
  setFontSize: (fontSize: DemoFontSize) => void
  setContent: (exampleKey: ExampleKey, content: Content) => void
  resetContent: (exampleKey: ExampleKey) => void
}
```

每个示例有独立的初始内容，通过 `buildInitialContents()` 在 store 创建时初始化。

## 路由配置

```typescript
<Routes>
  <Route path="/" element={<HomePage />} />
  <Route path="/:exampleKey" element={<ExamplePage />} />
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes>
```

## 布局

```
┌─────────────────────────────────────────────────┐
│ Header: "React 19 + Ant Design + Zustand + ..." │
├──────────┬──────────────────────────────────────┤
│ Sidebar  │  Content                             │
│ 320px    │                                      │
│          │  ┌──────┬────────────┐               │
│ Overview │  │Editor│  Info      │               │
│ Example1 │  │(16)  │  Panel     │               │
│ Example2 │  │      │  (8)       │               │
│ ...      │  │      │            │               │
│          │  └──────┴────────────┘               │
└──────────┴──────────────────────────────────────┘
```
