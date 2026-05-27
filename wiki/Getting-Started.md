# 快速开始

## 安装

```bash
npm install react-jsoneditor
```

### 依赖要求

需要 React 19 作为对等依赖：

```json
{
  "peerDependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  }
}
```

## 基本用法

### 最简单的编辑器

```tsx
import { useState } from 'react'
import { ReactJsonEditor } from 'react-jsoneditor'
import type { Content } from 'react-jsoneditor'

function App() {
  const [content, setContent] = useState<Content>({
    text: '{"hello":"world"}'
  })

  return (
    <ReactJsonEditor
      content={content}
      onChange={(newContent) => setContent(newContent)}
    />
  )
}
```

### 使用 ref 命令式 API

```tsx
import { useRef } from 'react'
import { ReactJsonEditor } from 'react-jsoneditor'
import type { ReactJsonEditorHandle, Content } from 'react-jsoneditor'

function App() {
  const editorRef = useRef<ReactJsonEditorHandle>(null)

  return (
    <>
      <ReactJsonEditor
        ref={editorRef}
        content={{ text: '{"name": "react-jsoneditor"}' }}
      />
      <button onClick={() => console.log(editorRef.current?.get())}>
        Get Content
      </button>
      <button onClick={() => editorRef.current?.focus()}>
        Focus
      </button>
      <button onClick={() => editorRef.current?.validate()}>
        Validate
      </button>
    </>
  )
}
```

### 只读模式

```tsx
<ReactJsonEditor
  content={{ text: '{"readonly": true}' }}
  readOnly={true}
  mode="tree"
/>
```

当 `mode="tree"` 且 `readOnly=true` 时，自动渲染为 **NativeTreeMode**（纯 React 树视图）。

## 开发环境

### 前置要求

- [Bun](https://bun.sh) 1.2.15+
- Node.js 20+

### 本地开发

```bash
# 安装依赖
bun install

# 启动演示开发服务器（http://localhost:4178）
bun run dev

# 类型检查
bun run check

# 代码检查
bun run lint

# 格式化
bun run format
```

### 构建

```bash
# 构建演示应用
bun run build:demo

# 构建库（ESM + CJS + 类型声明）
bun run build:lib

# 同时构建两者
bun run build
```

库构建输出到 `dist-lib/`：

```
dist-lib/
├── index.js     # ESM (import)
├── index.cjs    # CommonJS (require)
└── index.d.ts   # TypeScript 类型声明
```
