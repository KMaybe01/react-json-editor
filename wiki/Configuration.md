# 配置参考

## TypeScript 配置

**文件**: `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "strict": true,
    "noEmit": true,
    "isolatedModules": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] },
    "types": ["node"]
  },
  "include": ["src", "vite.config.ts", "vite.lib.config.ts"]
}
```

关键设置：
- **ES2022** 目标 — 使用现代 JavaScript 特性
- **Bundler** 模块解析 — 适配 Vite 的打包模式
- **react-jsx** — React 19 JSX 转换（自动导入 jsx 运行时）
- **@ 路径别名** — 映射到 `./src`

## Vite 演示配置

**文件**: `vite.config.ts`

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: { port: 4178 },
})
```

## Vite 库构建配置

**文件**: `vite.lib.config.ts`

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    dts({
      entryRoot: 'src/lib',
      include: ['src/lib'],
      outDir: 'dist-lib',
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  build: {
    outDir: 'dist-lib',
    lib: {
      entry: 'src/lib/index.ts',
      name: 'ReactJsonEditor',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
    },
  },
})
```

关键设置：
- `vite-plugin-dts` — 从 TypeScript 源码自动生成 `.d.ts` 声明文件
- 双格式输出：ESM (`index.js`) + CommonJS (`index.cjs`)
- `react` 和 `react-dom` 外部化（不打包进库）

## Biome 配置

**文件**: `biome.json`

```json
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true
    }
  },
  "organizeImports": {
    "enabled": true
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "jsxQuoteStyle": "single",
      "semicolons": "asNeeded",
      "trailingCommas": "es5"
    }
  },
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  }
}
```

关键设置：
- 2 空格缩进，100 字符行宽
- 推荐规则集
- `useExhaustiveDependencies` 关闭（不使用 exhaustive-deps 规则）
- `noNonNullAssertion` 关闭（允许非空断言）
- 单引号、ES5 尾逗号、按需分号
- 导入自动组织排序

## package.json 入口

```json
{
  "main": "./dist-lib/index.cjs",
  "module": "./dist-lib/index.js",
  "types": "./dist-lib/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist-lib/index.d.ts",
      "import": "./dist-lib/index.js",
      "require": "./dist-lib/index.cjs"
    }
  }
}
```

三种导入方式均支持：
- `import { ReactJsonEditor } from 'react-jsoneditor'` → ESM
- `const { ReactJsonEditor } = require('react-jsoneditor')` → CJS
- TypeScript 类型 → `.d.ts`

## 样式主题

### CSS 变量

编辑器支持通过 CSS 自定义属性（变量）定制主题：

```css
--jse-theme-color: #ec1897
--jse-font-size-mono: 16px
--jse-contents-background-color: #bfff66
```

### 内置主题

| 主题类名 | 说明 |
|----------|------|
| `jse-theme-default` | 默认亮色主题 |
| `jse-theme-dark` | 暗色主题 |
| `jse-theme-big` | 大字体主题 |

### 字体大小

| 类名 | 说明 |
|------|------|
| `jse-font-small` | 小字体（12px） |
| `jse-font-normal` | 正常字体（14px） |
| `jse-font-large` | 大字体（18px） |
