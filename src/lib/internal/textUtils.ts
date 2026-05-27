import type { JSONPath } from 'immutable-json-patch'
import { compileJSONPointer } from 'immutable-json-patch'
import jsonSourceMap from 'json-source-map'
import { jsonrepair } from 'jsonrepair'
import type {
  Content,
  ContentErrors,
  JSONEditorSelection,
  JSONParser,
  ParseError,
  ValidationError,
  Validator,
  ValueNormalization,
} from 'vanilla-jsoneditor'
import { ValidationSeverity } from 'vanilla-jsoneditor'

export const TEXT_MODE_ONCHANGE_DELAY = 300
export const MAX_VALIDATABLE_SIZE = 100 * 1024 * 1024
export const MAX_AUTO_REPAIRABLE_SIZE = 1024 * 1024
export const MAX_DOCUMENT_SIZE_TEXT_MODE = 10 * 1024 * 1024
export const MAX_CHARACTERS_TEXT_PREVIEW = 20000

export interface RichValidationError extends ValidationError {
  line: number | undefined
  column: number | undefined
  from: number | undefined
  to: number | undefined
}

export type JSONStatus = 'valid' | 'repairable' | 'invalid'

export function createNormalizationFunctions({
  escapeControlCharacters,
  escapeUnicodeCharacters,
}: {
  escapeControlCharacters: boolean
  escapeUnicodeCharacters: boolean
}): ValueNormalization {
  if (escapeControlCharacters) {
    return escapeUnicodeCharacters ? normalizeControlAndUnicode : normalizeControl
  }

  return escapeUnicodeCharacters ? normalizeUnicode : normalizeNothing
}

const normalizeControlAndUnicode: ValueNormalization = {
  escapeValue: (value) => jsonEscapeUnicode(jsonEscapeControl(String(value))),
  unescapeValue: (value) => jsonUnescapeControl(jsonUnescapeUnicode(value)),
}

const normalizeControl: ValueNormalization = {
  escapeValue: (value) => jsonEscapeControl(String(value)),
  unescapeValue: (value) => jsonUnescapeControl(value),
}

const normalizeUnicode: ValueNormalization = {
  escapeValue: (value) => jsonEscapeUnicode(String(value)),
  unescapeValue: (value) => jsonUnescapeUnicode(value),
}

const normalizeNothing: ValueNormalization = {
  escapeValue: (value) => String(value),
  unescapeValue: (value) => value,
}

const controlCharacters: Record<string, string> = {
  '"': '\\"',
  '\\': '\\\\',
  '\b': '\\b',
  '\f': '\\f',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
}

const escapedControlCharacters: Record<string, string> = {
  '\\"': '"',
  '\\\\': '\\',
  '\\/': '/',
  '\\b': '\b',
  '\\f': '\f',
  '\\n': '\n',
  '\\r': '\r',
  '\\t': '\t',
}

export function jsonEscapeUnicode(value: string): string {
  return value.replace(/[^\x20-\x7F]/g, (character) => {
    if (
      character === '\b' ||
      character === '\f' ||
      character === '\n' ||
      character === '\r' ||
      character === '\t'
    ) {
      return character
    }

    return `\\u${`000${character.codePointAt(0)?.toString(16)}`.slice(-4)}`
  })
}

export function jsonUnescapeUnicode(value: string): string {
  return value.replace(/\\u[a-fA-F0-9]{4}/g, (character) => {
    try {
      const unescaped = JSON.parse(`"${character}"`) as string
      return escapedControlCharacters[unescaped] ?? unescaped
    } catch {
      return character
    }
  })
}

export function jsonEscapeControl(value: string): string {
  return value.replace(/["\b\f\n\r\t\\]/g, (character) => {
    return controlCharacters[character] ?? character
  })
}

export function jsonUnescapeControl(value: string): string {
  return value.replace(/\\["bfnrt\\/]/g, (character) => {
    return escapedControlCharacters[character] ?? character
  })
}

export function getText(
  content: Content,
  indentation: number | string,
  parser: JSONParser
): string {
  return 'text' in content
    ? content.text
    : (parser.stringify(content.json, null, indentation) ?? '')
}

export function needsFormatting(jsonText: string): boolean {
  const head = jsonText.substring(0, 999).trim()
  return !head.includes('\n') && /[,:]\S/.test(head)
}

export function truncate(text: string, maxLength: number): string {
  const ellipsis = '...'
  const maxTextLength = maxLength - ellipsis.length
  return text.length > maxLength ? `${text.substring(0, maxTextLength)}${ellipsis}` : text
}

export function formatSize(size: number, kilo = 1000): string {
  if (size < 0.9 * kilo) {
    return `${size.toFixed()} B`
  }

  const kb = size / kilo
  if (kb < 0.9 * kilo) {
    return `${kb.toFixed(1)} KB`
  }

  const mb = kb / kilo
  if (mb < 0.9 * kilo) {
    return `${mb.toFixed(1)} MB`
  }

  const gb = mb / kilo
  if (gb < 0.9 * kilo) {
    return `${gb.toFixed(1)} GB`
  }

  return `${(gb / kilo).toFixed(1)} TB`
}

export function isTextSelection(
  selection: JSONEditorSelection | undefined
): selection is Extract<JSONEditorSelection, { type: 'text' }> {
  return selection?.type === 'text'
}

export function isContentParseError(
  contentErrors: ContentErrors | undefined
): contentErrors is Extract<ContentErrors, { parseError: ParseError }> {
  return Boolean(contentErrors && 'parseError' in contentErrors)
}

export function isContentValidationErrors(
  contentErrors: ContentErrors | undefined
): contentErrors is Extract<ContentErrors, { validationErrors: ValidationError[] }> {
  return Boolean(contentErrors && 'validationErrors' in contentErrors)
}

export function isContentEqual(a: Content, b: Content): boolean {
  if ('text' in a && 'text' in b) {
    return a.text === b.text
  }

  if ('json' in a && 'json' in b) {
    return JSON.stringify(a.json) === JSON.stringify(b.json)
  }

  return false
}

export function normalizeJsonParseError(jsonText: string, parseErrorMessage: string): ParseError {
  const positionMatch = /(position|char) (\d+)/.exec(parseErrorMessage)
  if (positionMatch) {
    const position = Number.parseInt(positionMatch[2], 10)
    const line = countCharacterOccurrences(jsonText, '\n', 0, position)
    const lastIndex = jsonText.lastIndexOf('\n', position)
    const column = position - lastIndex - 1

    return {
      position,
      line,
      column,
      message: parseErrorMessage.replace(
        /(position|char) (\d+)/,
        `line ${line + 1} column ${column + 1}`
      ),
    }
  }

  const lineOneBased = Number.parseInt(/line (\d+)/.exec(parseErrorMessage)?.[1] ?? '', 10)
  const columnOneBased = Number.parseInt(/column (\d+)/.exec(parseErrorMessage)?.[1] ?? '', 10)
  const line = Number.isNaN(lineOneBased) ? undefined : lineOneBased - 1
  const column = Number.isNaN(columnOneBased) ? undefined : columnOneBased - 1

  return {
    position:
      line !== undefined && column !== undefined
        ? calculatePosition(jsonText, line, column)
        : undefined,
    line,
    column,
    message: parseErrorMessage.replace(/^JSON.parse: /, '').replace(/ of the JSON data$/, ''),
  }
}

export function validateText(
  text: string,
  validator: Validator | undefined,
  parser: JSONParser,
  validationParser: JSONParser
): ContentErrors | undefined {
  if (text.length > MAX_VALIDATABLE_SIZE) {
    return {
      validationErrors: [
        {
          path: [],
          message: 'Validation turned off: the document is too large',
          severity: ValidationSeverity.info,
        },
      ],
    }
  }

  if (text.length === 0) {
    return undefined
  }

  try {
    const json = parser.parse(text)
    if (!validator) {
      return undefined
    }

    const converted = parser === validationParser ? json : validationParser.parse(text)
    const validationErrors = validator(converted)
    return validationErrors.length > 0 ? { validationErrors } : undefined
  } catch (error) {
    return {
      parseError: normalizeJsonParseError(text, (error as Error).message || String(error)),
      isRepairable: canAutoRepair(text, parser),
    }
  }
}

export function findTextLocation(text: string, path: JSONPath): RichValidationError {
  try {
    const sourceMap = jsonSourceMap.parse(text)
    const pointer = sourceMap.pointers[compileJSONPointer(path)]

    if (pointer) {
      return {
        path,
        line: pointer.key?.line ?? pointer.value?.line ?? 0,
        column: pointer.key?.column ?? pointer.value?.column ?? 0,
        from: pointer.key?.pos ?? pointer.value?.pos ?? 0,
        to: pointer.keyEnd?.pos ?? pointer.valueEnd?.pos ?? 0,
        message: '',
        severity: ValidationSeverity.error,
      }
    }
  } catch {
    // Ignore source-map failures and fall back to the top of the document.
  }

  return {
    path,
    line: 0,
    column: 0,
    from: 0,
    to: 0,
    message: '',
    severity: ValidationSeverity.error,
  }
}

export function toRichValidationError(text: string, error: ValidationError): RichValidationError {
  const location = findTextLocation(text, error.path)
  return {
    ...error,
    line: location.line,
    column: location.column,
    from: location.from,
    to: location.to,
  }
}

export function toRichParseError(parseError: ParseError): RichValidationError {
  return {
    path: [],
    line: parseError.line,
    column: parseError.column,
    from: parseError.position,
    to: parseError.position,
    message: parseError.message,
    severity: ValidationSeverity.error,
  }
}

export function calculatePosition(text: string, line: number, column: number): number | undefined {
  let index = text.indexOf('\n')
  let currentLine = 1

  while (currentLine < line && index !== -1) {
    index = text.indexOf('\n', index + 1)
    currentLine += 1
  }

  return index !== -1 ? index + column + 1 : undefined
}

function countCharacterOccurrences(text: string, character: string, start = 0, end = text.length) {
  let count = 0

  for (let index = start; index < end; index += 1) {
    if (text.charAt(index) === character) {
      count += 1
    }
  }

  return count
}

function canAutoRepair(text: string, parser: JSONParser): boolean {
  if (text.length > MAX_AUTO_REPAIRABLE_SIZE) {
    return false
  }

  try {
    parser.parse(jsonrepair(text))
    return true
  } catch {
    return false
  }
}
