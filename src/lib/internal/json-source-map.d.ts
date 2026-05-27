declare module 'json-source-map' {
  interface SourceLocation {
    line: number
    column: number
    pos: number
  }

  interface PointerEntry {
    key?: SourceLocation
    keyEnd?: SourceLocation
    value?: SourceLocation
    valueEnd?: SourceLocation
  }

  interface ParseResult {
    data: unknown
    pointers: Record<string, PointerEntry>
  }

  const jsonSourceMap: {
    parse(text: string): ParseResult
  }

  export default jsonSourceMap
}
