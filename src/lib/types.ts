import type { JSONPatchDocument, JSONPath } from 'immutable-json-patch'
import type { CSSProperties } from 'react'
import type {
  Content,
  ContentErrors,
  JSONEditorPropsOptional,
  JSONEditorSelection,
  JSONPatchResult,
  OnExpand,
  TransformModalOptions,
} from 'vanilla-jsoneditor'

export type { Content, JSONEditorPropsOptional, JSONEditorSelection } from 'vanilla-jsoneditor'

export interface ReactJsonEditorHandle {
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

export type ReactJsonEditorProps = JSONEditorPropsOptional & {
  className?: string
  style?: CSSProperties
}
