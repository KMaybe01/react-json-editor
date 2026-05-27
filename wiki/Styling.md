# 样式指南

**源码位置**: `src/styles/index.css` (453 行)

## CSS 结构概览

| 区域 | 行号 | 内容 |
|------|------|------|
| 根变量 | 1-12 | 字体、颜色、背景 |
| Demo Shell 布局 | 18-40 | `.demo-shell`、`.demo-brand`、`.demo-header`、`.demo-content` |
| 编辑器视口 | 47-59 | `.editor-card`、`.editor-viewport`、`.react-jsoneditor-host` |
| NativeTextMode | 61-137 | 工具栏、CM6 覆盖、预览、错误、状态栏 |
| NativeTreeMode | 139-291 | 工具栏、欢迎页、节点头、括号、摘要、值颜色 |
| 暗色主题 | 292-363 | `.jse-theme-dark` 覆盖 |
| 粉色主题 | 365-368 | `--jse-theme-color: #ec1897` |
| 高亮类 | 370-372 | `--jse-contents-background-color: #bfff66` |
| React 值渲染器 | 388-406 | password、evaluator、inline-input |
| 字体大小 | 413-423 | `--jse-font-size-mono` |
| Big 主题 | 425-453 | `.jse-theme-big` 覆盖 |

## NativeTextMode 样式

### 工具栏

```css
.jse-native-text-mode .jse-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-bottom: 1px solid var(--jse-border-color, #ddd);
}
```

### CodeMirror 6 覆盖

```css
.jse-native-text-mode .cm-editor {
  height: 100%;
  font-family: var(--jse-font-family-mono, 'Monaco', 'Menlo', 'Consolas', monospace);
}

.jse-native-text-mode .cm-scroller {
  overflow: auto;
}

.jse-native-text-mode .cm-gutters {
  border-right: 1px solid var(--jse-border-color, #ddd);
}
```

### 状态栏

```css
.jse-native-text-mode .jse-status-bar {
  display: flex;
  justify-content: flex-end;
  padding: 2px 8px;
  font-size: 12px;
  border-top: 1px solid var(--jse-border-color, #ddd);
}
```

## NativeTreeMode 样式

### 树节点

```css
.jse-tree-node {
  font-family: var(--jse-font-family-mono, 'Monaco', 'Menlo', 'Consolas', monospace);
  line-height: 1.5;
}
```

### 值颜色

```css
.jse-value-string { color: #0a0; }
.jse-value-number { color: #05a; }
.jse-value-boolean { color: #e80; }
.jse-value-null { color: #999; }
```

### 展开按钮

```css
.jse-tree-expand-button {
  cursor: pointer;
  user-select: none;
  font-size: 10px;
  margin-right: 4px;
  opacity: 0.6;
}
.jse-tree-expand-button:hover { opacity: 1; }
```

## 暗色主题

```css
.jse-theme-dark {
  --jse-background-color: #1e1e1e;
  --jse-text-color: #d4d4d4;
  --jse-border-color: #444;
  --jse-key-color: #9cdcfe;
  --jse-value-string-color: #ce9178;
  --jse-value-number-color: #b5cea8;
  --jse-value-boolean-color: #569cd6;
  --jse-value-null-color: #808080;
}
```

## Big 主题

```css
.jse-theme-big {
  --jse-font-size: 18px;
  --jse-font-size-mono: 18px;
  --jse-line-height: 1.6;
  --jse-indent-size: 24px;
  --jse-padding: 12px;
}
```

## 自定义值渲染器样式

```css
.jse-react-password {
  filter: blur(4px);
  cursor: pointer;
  user-select: none;
}

.jse-react-evaluator {
  background: #eef;
  border-radius: 4px;
  padding: 0 4px;
}

.jse-react-inline-input {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
```

## 字体大小变量

```css
.jse-font-small  { --jse-font-size-mono: 12px; }
.jse-font-normal { --jse-font-size-mono: 14px; }
.jse-font-large  { --jse-font-size-mono: 18px; }
```

## 主题色覆盖

通过 CSS 变量覆盖主题色：

```css
/* 粉色主题 */
:root {
  --jse-theme-color: #ec1897;
  --jse-theme-color-highlight: rgba(236, 24, 151, 0.2);
}
```

## 滚动条样式

对暗色主题自定义滚动条：

```css
.jse-theme-dark .cm-scroller::-webkit-scrollbar {
  width: 8px;
}
.jse-theme-dark .cm-scroller::-webkit-scrollbar-track {
  background: #333;
}
.jse-theme-dark .cm-scroller::-webkit-scrollbar-thumb {
  background: #555;
  border-radius: 4px;
}
```
