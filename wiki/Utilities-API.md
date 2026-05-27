# 工具函数 API

## textUtils

**源码位置**: `src/lib/internal/textUtils.ts` (363 行)

提供文本模式下的 JSON 处理工具函数。

### 常量

| 常量 | 值 | 说明 |
|------|-----|------|
| `TEXT_MODE_ONCHANGE_DELAY` | `300` | onChange 防抖延迟（毫秒） |
| `MAX_VALIDATABLE_SIZE` | `100 MB` | 运行验证的最大文档大小 |
| `MAX_AUTO_REPAIRABLE_SIZE` | `1 MB` | 自动修复的最大文档大小 |
| `MAX_DOCUMENT_SIZE_TEXT_MODE` | `10 MB` | 文本模式最大文档大小 |
| `MAX_CHARACTERS_TEXT_PREVIEW` | `20000` | 文本预览最大字符数 |

### 函数

#### 内容操作

```typescript
function getText(
  content: Content,
  indentation: number,
  parser: JSONParser
): string
```

从 `Content` 对象中提取文本。如果 `content.text` 存在直接返回，否则通过 `parser.stringify(content.json, null, indentation)` 序列化。

```typescript
function isContentEqual(a: Content, b: Content): boolean
```

两个 `Content` 对象的深度比较。

#### 文本规范化

```typescript
function createNormalizationFunctions(options: {
  escapeControlCharacters?: boolean
  escapeUnicodeCharacters?: boolean
}): ValueNormalization
```

创建成对的转义/反转义函数。返回 `{ escapeValue, unescapeValue }`。

```typescript
function jsonEscapeUnicode(value: string): string
function jsonUnescapeUnicode(value: string): string
function jsonEscapeControl(value: string): string
function jsonUnescapeControl(value: string): string
```

分别用于转义/反转义 Unicode 字符和控制字符。

#### 检测与格式化

```typescript
function needsFormatting(jsonText: string): boolean
```

检测 JSON 是否为压缩格式（无换行、冒号/逗号紧跟非空白字符）。

```typescript
function truncate(text: string, maxLength: number): string
```

截断文本至指定长度，末尾添加 `...`。

```typescript
function formatSize(size: number, kilo?: number): string
```

格式化字节数为可读字符串（B、KB、MB、GB、TB）。

#### 验证

```typescript
function validateText(
  text: string,
  validator?: (json: unknown) => ValidationError[],
  parser?: JSONParser,
  validationParser?: JSONParser
): ValidationResult
```

验证 JSON 文本。
1. 使用 `parser.parse(text)` 解析
2. 如果解析失败，返回 `{ parseError }`
3. 如果解析成功，调用 `validator(json)` 获取验证错误
4. 返回 `{ validationErrors }` 或 `{ parseError }`

```typescript
function normalizeJsonParseError(
  jsonText: string,
  parseErrorMessage: string
): ParseError
```

从 JSON 解析错误信息中提取位置/行号/列号。

```typescript
function canAutoRepair(text: string, parser: JSONParser): boolean
```

检查 JSON 文本是否可以自动修复（通过 `jsonrepair`）。

#### 类型守卫

```typescript
function isTextSelection(selection: JSONEditorSelection | undefined): selection is { type: 'text' }
function isContentParseError(contentErrors: ContentErrors): contentErrors is { parseError: ParseError }
function isContentValidationErrors(contentErrors: ContentErrors): contentErrors is { validationErrors: ValidationError[] }
```

#### 位置计算

```typescript
function findTextLocation(text: string, path: JSONPath): { line: number; column: number; position: number } | null
```

通过 `json-source-map` 查找 JSON 路径在文本中的行/列/位置。

```typescript
function calculatePosition(text: string, line: number, column: number): number
```

从 0 起始的行号/列号计算字符位置。

---

## treeUtils

**源码位置**: `src/lib/internal/treeUtils.ts` (248 行)

提供树模式下的 JSON 处理工具函数。

### 类型

```typescript
type TreeNode =
  | { type: 'object'; path: JSONPath; properties: [string, TreeNode][] }
  | { type: 'array'; path: JSONPath; items: TreeNode[] }
  | { type: 'value'; path: JSONPath; value: unknown }
```

### 函数

```typescript
function parseTree(json: unknown, path?: JSONPath): TreeNode
```

递归将 JSON 值转换为 `TreeNode` 树结构。

```typescript
function pathToPointer(path: JSONPath): string
```

将 `JSONPath`（如 `['foo', 'bar', 0]`）转换为 JSON Pointer 字符串（如 `"/foo/bar/0"`）。

```typescript
function createInitialExpandState(
  node: TreeNode,
  maxAutoExpandSize?: number
): Record<string, boolean>
```

创建初始展开状态：展开根节点及深度不超过 3 层的子节点（在大小限制内）。

```typescript
function getVisiblePaths(node: TreeNode, expandState: Record<string, boolean>): string[]
```

返回所有可见（祖先均为展开状态）节点的 JSON Pointer 列表。

```typescript
function expandAllNodes(node: TreeNode): Record<string, boolean>
function collapseAllNodes(node: TreeNode): Record<string, boolean>
```

返回全部展开/全部折叠的状态映射。

```typescript
function getNodeByPath(node: TreeNode, path: JSONPath): TreeNode | undefined
```

按路径遍历树查找节点。

```typescript
function findNodeElement(container: HTMLElement, path: JSONPath): Element | undefined
function scrollToPath(container: HTMLElement, path: JSONPath): void
```

DOM 元素查找与滚动。

```typescript
function parseContent(content: Content, parser?: JSONParser): { json: unknown; text: string }
```

解析 `Content` 对象，提取 JSON 和文本。

```typescript
function formatValue(value: unknown): string
```

格式化值为可读字符串：null → `'null'`、undefined → `'undefined'`、字符串 → `JSON.stringify`、否则 → `String()`。

```typescript
function valueType(value: unknown): 'null' | 'boolean' | 'number' | 'string' | 'object' | 'array'
```

返回值类型字符串。
