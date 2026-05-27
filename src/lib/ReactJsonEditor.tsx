import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Mode } from 'vanilla-jsoneditor'

import type { JSONPath } from 'immutable-json-patch'
import type { OnExpand, TransformModalOptions } from 'vanilla-jsoneditor'
import { NativeTextMode } from './internal/NativeTextMode'
import { NativeTreeMode } from './internal/NativeTreeMode'
import { VanillaJsonEditorHost } from './internal/VanillaJsonEditorHost'
import type { ReactJsonEditorHandle, ReactJsonEditorProps } from './types'

export const ReactJsonEditor = forwardRef<ReactJsonEditorHandle, ReactJsonEditorProps>(
  function ReactJsonEditor({ className, style, ...editorProps }, forwardedRef) {
    const nativeTextRef = useRef<ReactJsonEditorHandle | null>(null)
    const nativeTreeRef = useRef<ReactJsonEditorHandle | null>(null)
    const vanillaHostRef = useRef<ReactJsonEditorHandle | null>(null)
    const [imperativeProps, setImperativeProps] = useState<Partial<ReactJsonEditorProps>>({})

    const mergedProps = useMemo<ReactJsonEditorProps>(() => {
      return {
        ...editorProps,
        ...imperativeProps,
        className,
        style,
      }
    }, [className, editorProps, imperativeProps, style])

    const activeHandleRef = useMemo(() => {
      const mode = mergedProps.mode ?? Mode.tree
      if (mode === Mode.text) {
        return nativeTextRef
      }
      if (mode === Mode.tree && mergedProps.readOnly) {
        return nativeTreeRef
      }
      return vanillaHostRef
    }, [mergedProps.mode, mergedProps.readOnly])

    useImperativeHandle(
      forwardedRef,
      () => ({
        get: () => activeHandleRef.current?.get() ?? mergedProps.content ?? { text: '' },
        set: (newContent) => {
          activeHandleRef.current?.set(newContent)
        },
        update: (updatedContent) => {
          activeHandleRef.current?.update(updatedContent)
        },
        patch: (operations) => {
          if (!activeHandleRef.current) {
            throw new Error('JSON editor has not been mounted yet')
          }

          return activeHandleRef.current.patch(operations)
        },
        select: (newSelection) => {
          activeHandleRef.current?.select(newSelection)
        },
        expand: (path?: JSONPath, callback?: OnExpand) => {
          activeHandleRef.current?.expand(path, callback)
        },
        collapse: (path: JSONPath, recursive?: boolean) => {
          activeHandleRef.current?.collapse(path, recursive)
        },
        transform: (options?: TransformModalOptions) => {
          activeHandleRef.current?.transform(options)
        },
        validate: () => activeHandleRef.current?.validate(),
        acceptAutoRepair: () => {
          if (!activeHandleRef.current) {
            return mergedProps.content ?? { text: '' }
          }

          return activeHandleRef.current.acceptAutoRepair()
        },
        scrollTo: async (path) => {
          await activeHandleRef.current?.scrollTo(path)
        },
        findElement: (path) => activeHandleRef.current?.findElement(path),
        focus: () => {
          activeHandleRef.current?.focus()
        },
        refresh: async () => {
          await activeHandleRef.current?.refresh()
        },
        updateProps: (props) => {
          setImperativeProps((current) => ({
            ...current,
            ...props,
          }))
        },
        destroy: () => {
          activeHandleRef.current?.destroy()
          nativeTextRef.current = null
          nativeTreeRef.current = null
          vanillaHostRef.current = null
        },
      }),
      [activeHandleRef, mergedProps.content]
    )

    const mode = mergedProps.mode ?? Mode.tree

    if (mode === Mode.text) {
      return <NativeTextMode ref={nativeTextRef} {...mergedProps} />
    }

    if (mode === Mode.tree && mergedProps.readOnly) {
      return <NativeTreeMode ref={nativeTreeRef} {...mergedProps} />
    }

    return <VanillaJsonEditorHost ref={vanillaHostRef} {...mergedProps} />
  }
)
