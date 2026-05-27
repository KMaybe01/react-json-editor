# react-jsoneditor Wiki

## 项目概述

**react-jsoneditor** 是一个 React 19 组件库，是对 [vanilla-jsoneditor](https://github.com/josdejong/vanilla-jsoneditor) v3 的完整 React 封装。它不仅提供了对原始 Svelte 版编辑器的 React 托管支持，还实现了两个原生 React 替代模式——基于 CodeMirror 6 的文本编辑器和纯 React 实现的只读树视图。

同时，该项目附带一个完整的演示应用（SPA），包含 13 个交互式示例，展示编辑器各种功能的用法。

### 核心特性

- **三种渲染模式自动切换**：text（原生 CodeMirror 6）、tree（原生 React 或 Svelte）、table（Svelte）
- **原生 React 文本编辑器**：基于 CodeMirror 6，支持语法高亮、自动补全、搜索、撤销/重做、格式化/压缩/自动修复、验证 UI
- **原生 React 树视图**：只读树形展示，支持展开/折叠、JSON Pointer 导航、验证信息显示
- **Svelte 编辑器托管**：通过 React div 容器嵌入完整的 vanilla-jsoneditor（tree/table/text 模式）
- **命令式 API**：通过 `forwardRef` 暴露 18 个方法
- **自定义值渲染器**：通过 `createReactValueAction` 桥接 React 组件到 vanilla-jsoneditor 的 Svelte 渲染系统
- **JSON Schema 验证**：通过 Ajv 实现
- **自定义 JSON 解析器**：支持替换为 lossless-json 等

### 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| React | ^19.0.0 | 组件库与演示 UI |
| vanilla-jsoneditor | ^3.10.0 | 核心 JSON 编辑器 |
| CodeMirror 6 | ^6.x | 原生文本编辑模式 |
| Ant Design | ^5.28.0 | 演示 UI 框架 |
| Zustand | ^5.0.8 | 演示状态管理 |
| React Router | ^7.9.4 | 演示路由 |
| Vite | ^8.0.0 | 构建工具 |
| Biome | ^1.9.4 | 代码检查与格式化 |
| TypeScript | ^5.9.3 | 类型系统 |
| Bun | 1.2.15 | 包管理器 |

### 项目结构

```
react-jsoneditor/
├── index.html                  # Vite 入口 HTML
├── package.json                # 项目清单
├── biome.json                  # Biome 格式化/检查配置
├── tsconfig.json               # TypeScript 配置
├── vite.config.ts              # 演示应用 Vite 配置
├── vite.lib.config.ts          # 库构建 Vite 配置
├── src/
│   ├── main.tsx                # 应用入口
│   ├── app/App.tsx             # 根组件 (Ant Design Layout + Router)
│   ├── lib/                    # 库源码（发布为 npm 包）
│   │   ├── index.ts            # 库入口（barrel export）
│   │   ├── types.ts            # 类型定义
│   │   ├── ReactJsonEditor.tsx # 主组件
│   │   ├── createReactValueAction.tsx  # React→Svelte 桥接
│   │   └── internal/
│   │       ├── NativeTextMode.tsx      # CodeMirror 6 文本模式
│   │       ├── NativeTreeMode.tsx      # React 树视图模式
│   │       ├── VanillaJsonEditorHost.tsx  # Svelte 编辑器托管
│   │       ├── textUtils.ts            # 文本工具函数
│   │       └── treeUtils.ts            # 树工具函数
│   ├── demo/                   # 演示应用
│   │   ├── pages/HomePage.tsx   # 首页
│   │   ├── pages/ExamplePage.tsx # 示例详情页
│   │   ├── routes/exampleCatalog.ts # 示例目录
│   │   ├── stores/useDemoStore.ts # Zustand 状态管理
│   │   ├── data/sampleContent.ts    # 示例数据
│   │   └── renderers.tsx       # 自定义渲染器
│   └── styles/index.css        # 全局样式
└── dist-lib/                   # 库构建输出
    ├── index.js                # ESM
    ├── index.cjs               # CommonJS
    └── index.d.ts              # 类型声明
```
