export type ExampleKey =
  | 'basic-usage-one-way-binding'
  | 'basic-usage-two-way-binding'
  | 'custom-context-menu-buttons'
  | 'custom-dynamic-styling'
  | 'custom-json-parser'
  | 'custom-menu-buttons'
  | 'custom-theme-color'
  | 'custom-validation'
  | 'custom-value-renderer'
  | 'custom-value-renderer-2'
  | 'json-schema-validation'
  | 'switch-themes'
  | 'use-methods'

export interface ExampleMeta {
  key: ExampleKey
  title: string
  description: string
}

export const exampleCatalog: ExampleMeta[] = [
  {
    key: 'basic-usage-one-way-binding',
    title: 'Basic Usage: One-way binding',
    description: '通过 onChange 受控更新内容。',
  },
  {
    key: 'basic-usage-two-way-binding',
    title: 'Basic Usage: Two-way binding',
    description: '使用同一状态源驱动编辑器与预览。',
  },
  {
    key: 'custom-context-menu-buttons',
    title: 'Custom Context Menu Buttons',
    description: '扩展右键菜单，增加“计算文档大小”。',
  },
  {
    key: 'custom-dynamic-styling',
    title: 'Custom Dynamic Styling',
    description: '基于 path 与 value 动态应用 className。',
  },
  {
    key: 'custom-json-parser',
    title: 'Custom JSON Parser',
    description: '演示以 lossless-json 替代原生 JSON parser。',
  },
  {
    key: 'custom-menu-buttons',
    title: 'Custom Menu Buttons',
    description: '扩展主工具栏，增加复制文档按钮。',
  },
  {
    key: 'custom-theme-color',
    title: 'Custom Theme Color',
    description: '通过 CSS 变量覆盖主题主色。',
  },
  {
    key: 'custom-validation',
    title: 'Custom Validation',
    description: '提供自定义 validator。',
  },
  {
    key: 'custom-value-renderer',
    title: 'Custom Value Renderer',
    description: 'React action + 原生 renderer 混合自定义 value。',
  },
  {
    key: 'custom-value-renderer-2',
    title: 'Custom Value Renderer 2',
    description: '用 React action 渲染可编辑输入框。',
  },
  {
    key: 'json-schema-validation',
    title: 'JSON Schema Validation',
    description: 'Ajv schema 验证与 enum 渲染。',
  },
  {
    key: 'switch-themes',
    title: 'Switch Themes',
    description: '切换主题与字体尺寸。',
  },
  {
    key: 'use-methods',
    title: 'Use Methods',
    description: '通过 ref 调用编辑器实例方法。',
  },
]
