import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { createJSONEditor } from 'vanilla-jsoneditor'

import type { JSONPath } from 'immutable-json-patch'
import type { ReactJsonEditorHandle, ReactJsonEditorProps } from '../types'

export const VanillaJsonEditorHost = forwardRef<ReactJsonEditorHandle, ReactJsonEditorProps>(
  function VanillaJsonEditorHost({ className, style, ...editorProps }, forwardedRef) {
    const hostRef = useRef<HTMLDivElement | null>(null)
    const editorRef = useRef<ReturnType<typeof createJSONEditor> | null>(null)

    const safeClassName = useMemo(() => {
      return className ? `react-jsoneditor-host ${className}` : 'react-jsoneditor-host'
    }, [className])

    useImperativeHandle(
      forwardedRef,
      () => ({
        get: () => editorRef.current?.get() ?? editorProps.content ?? { text: '' },
        set: (newContent) => {
          editorRef.current?.set(newContent)
        },
        update: (updatedContent) => {
          editorRef.current?.update(updatedContent)
        },
        patch: (operations) => {
          if (!editorRef.current) {
            throw new Error('JSON editor has not been mounted yet')
          }

          return editorRef.current.patch(operations)
        },
        select: (newSelection) => {
          editorRef.current?.select(newSelection)
        },
        expand: (path, callback) => {
          editorRef.current?.expand(path ?? [], callback)
        },
        collapse: (path, recursive) => {
          editorRef.current?.collapse(path, recursive)
        },
        transform: (options) => {
          editorRef.current?.transform(options)
        },
        validate: () => editorRef.current?.validate(),
        acceptAutoRepair: () => {
          if (!editorRef.current) {
            return editorProps.content ?? { text: '' }
          }

          return editorRef.current.acceptAutoRepair()
        },
        scrollTo: async (path: JSONPath) => {
          await editorRef.current?.scrollTo(path)
        },
        findElement: (path) => editorRef.current?.findElement(path),
        focus: () => {
          editorRef.current?.focus()
        },
        refresh: async () => {
          await editorRef.current?.refresh()
        },
        updateProps: (props) => {
          editorRef.current?.updateProps(props)
        },
        destroy: () => {
          editorRef.current?.destroy()
          editorRef.current = null
        },
      }),
      [editorProps.content]
    )

    useEffect(() => {
      if (!hostRef.current || editorRef.current) {
        return
      }

      editorRef.current = createJSONEditor({
        target: hostRef.current,
        props: editorProps,
      })

      return () => {
        editorRef.current?.destroy()
        editorRef.current = null
      }
    }, [])

    useEffect(() => {
      if (!editorRef.current) {
        return
      }

      editorRef.current.updateProps(editorProps)
    }, [editorProps])

    return <div ref={hostRef} className={safeClassName} style={style} />
  }
)
