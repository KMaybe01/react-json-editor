import {
  CompressOutlined,
  ExpandOutlined,
  EyeOutlined,
  RedoOutlined,
  SearchOutlined,
  ToolOutlined,
  UndoOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete'
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from '@codemirror/commands'
import { json as jsonLang } from '@codemirror/lang-json'
import {
  bracketMatching,
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language'
import { type Diagnostic, lintGutter, linter } from '@codemirror/lint'
import { closeSearchPanel, openSearchPanel, search, searchKeymap } from '@codemirror/search'
import { Compartment, EditorSelection, EditorState, type Extension } from '@codemirror/state'
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
} from '@codemirror/view'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Alert, Button, Divider, Flex, Space, Typography } from 'antd'
import {
  type JSONPatchDocument,
  type JSONPath,
  immutableJSONPatch,
  revertJSONPatch,
} from 'immutable-json-patch'
import { jsonrepair } from 'jsonrepair'
import { debounce } from 'lodash-es'
import memoizeOne from 'memoize-one'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type {
  Content,
  ContentErrors,
  JSONEditorPropsOptional,
  JSONEditorSelection,
  JSONPatchResult,
  MenuItem,
  OnExpand,
  ParseError,
  TransformModalOptions,
  ValidationError,
} from 'vanilla-jsoneditor'
import { Mode, SelectionType, ValidationSeverity } from 'vanilla-jsoneditor'

import {
  type JSONStatus,
  MAX_CHARACTERS_TEXT_PREVIEW,
  TEXT_MODE_ONCHANGE_DELAY,
  createNormalizationFunctions,
  findTextLocation,
  formatSize,
  getText,
  isContentEqual,
  isContentParseError,
  isContentValidationErrors,
  isTextSelection,
  needsFormatting,
  toRichParseError,
  toRichValidationError,
  truncate,
  validateText,
} from './textUtils'

type NativeTextModeProps = JSONEditorPropsOptional
type ResolvedTextModeProps = JSONEditorPropsOptional & {
  content: Content
  selection: JSONEditorSelection | undefined
  readOnly: boolean
  indentation: number | string
  tabSize: number
  truncateTextSize: number
  mode: Mode
  mainMenuBar: boolean
  statusBar: boolean
  askToFormat: boolean
  escapeUnicodeCharacters: boolean
  parser: NonNullable<JSONEditorPropsOptional['parser']>
  validationParser: NonNullable<JSONEditorPropsOptional['validationParser']>
  maxDocumentSizeTextMode: number
}

interface ValidationUiState {
  jsonStatus: JSONStatus
  parseError: ParseError | null
  validationErrors: ValidationError[]
  isRepairable: boolean
}

export interface NativeTextModeHandle {
  get: () => Content
  set: (newContent: Content) => void
  update: (updatedContent: Content) => void
  patch: (operations: JSONPatchDocument) => JSONPatchResult
  select: (newSelection: JSONEditorSelection | undefined) => void
  expand: (path?: JSONPath, callback?: OnExpand) => void
  collapse: (_path: JSONPath, _recursive?: boolean) => void
  transform: (_options?: TransformModalOptions) => void
  validate: () => ContentErrors | undefined
  acceptAutoRepair: () => Content
  scrollTo: (path: JSONPath) => Promise<void>
  findElement: (_path: JSONPath) => Element | undefined
  focus: () => void
  refresh: () => void
  updateProps: (props: JSONEditorPropsOptional) => void
  destroy: () => void
}

export const NativeTextMode = forwardRef<NativeTextModeHandle, NativeTextModeProps>(
  function NativeTextMode(rawProps, forwardedRef) {
    const props = useMemo<ResolvedTextModeProps>(() => {
      return {
        content: rawProps.content ?? { text: '' },
        selection: rawProps.selection ?? undefined,
        readOnly: rawProps.readOnly ?? false,
        indentation: rawProps.indentation ?? 2,
        tabSize: rawProps.tabSize ?? 4,
        truncateTextSize: rawProps.truncateTextSize ?? 500,
        mode: rawProps.mode ?? Mode.text,
        mainMenuBar: rawProps.mainMenuBar ?? true,
        statusBar: rawProps.statusBar ?? true,
        askToFormat: rawProps.askToFormat ?? true,
        escapeUnicodeCharacters: rawProps.escapeUnicodeCharacters ?? false,
        parser: rawProps.parser ?? JSON,
        validationParser: rawProps.validationParser ?? rawProps.parser ?? JSON,
        maxDocumentSizeTextMode: rawProps.maxDocumentSizeTextMode ?? 10 * 1024 * 1024,
        ...rawProps,
      }
    }, [rawProps])

    const propsRef = useRef(props)
    propsRef.current = props

    const hostRef = useRef<HTMLDivElement | null>(null)
    const editorViewRef = useRef<EditorView | null>(null)
    const linterCompartmentRef = useRef(new Compartment())
    const readOnlyCompartmentRef = useRef(new Compartment())
    const tabSizeCompartmentRef = useRef(new Compartment())
    const indentCompartmentRef = useRef(new Compartment())
    const syncSelectionRef = useRef(false)
    const suppressDocumentChangeRef = useRef(false)
    const latestValidationRef = useRef<ContentErrors | undefined>(undefined)
    const latestExternalContentRef = useRef(props.content)
    const latestExternalSelectionRef = useRef<JSONEditorSelection | undefined>(props.selection)
    const contentRef = useRef<Content>(props.content)
    const selectionRef = useRef<JSONEditorSelection | undefined>(props.selection)
    const validateTextMemo = useMemo(() => memoizeOne(validateText), [])
    const normalization = useMemo(
      () =>
        createNormalizationFunctions({
          escapeControlCharacters: false,
          escapeUnicodeCharacters: props.escapeUnicodeCharacters,
        }),
      [props.escapeUnicodeCharacters]
    )

    const [contentState, setContentState] = useState<Content>(props.content)
    const [selectionState, setSelectionState] = useState<JSONEditorSelection | undefined>(
      props.selection
    )
    const [validationState, setValidationState] = useState<ValidationUiState>({
      jsonStatus: 'valid',
      parseError: null,
      validationErrors: [],
      isRepairable: false,
    })
    const [canUndo, setCanUndo] = useState(false)
    const [canRedo, setCanRedo] = useState(false)
    const [acceptTooLarge, setAcceptTooLarge] = useState(false)
    const [searchOpen, setSearchOpen] = useState(false)
    const [askToFormatDismissed, setAskToFormatDismissed] = useState(false)

    const rawText = useMemo(() => {
      return getText(contentState, props.indentation, props.parser)
    }, [contentState, props.indentation, props.parser])

    const displayText = useMemo(() => normalization.escapeValue(rawText), [normalization, rawText])
    const editorDisabled = rawText.length > props.maxDocumentSizeTextMode && !acceptTooLarge

    const updateUndoRedo = () => {
      const view = editorViewRef.current
      if (!view) {
        setCanUndo(false)
        setCanRedo(false)
        return
      }

      setCanUndo(undoDepth(view.state) > 0)
      setCanRedo(redoDepth(view.state) > 0)
    }

    const updateSearchState = () => {
      const view = editorViewRef.current
      setSearchOpen(Boolean(view?.dom.querySelector('.cm-search')))
    }

    const runValidation = (nextDisplayText: string, updateUi = true): ContentErrors | undefined => {
      const currentProps = propsRef.current
      const contentErrors = validateTextMemo(
        nextDisplayText,
        currentProps.validator,
        currentProps.parser,
        currentProps.validationParser
      )

      latestValidationRef.current = contentErrors

      if (updateUi) {
        if (isContentParseError(contentErrors)) {
          setValidationState({
            jsonStatus: contentErrors.isRepairable ? 'repairable' : 'invalid',
            parseError: contentErrors.parseError,
            validationErrors: [],
            isRepairable: contentErrors.isRepairable,
          })
        } else {
          setValidationState({
            jsonStatus: 'valid',
            parseError: null,
            validationErrors: isContentValidationErrors(contentErrors)
              ? contentErrors.validationErrors
              : [],
            isRepairable: false,
          })
        }
      }

      return contentErrors
    }

    const toDiagnostics = (contentErrors: ContentErrors | undefined): Diagnostic[] => {
      if (isContentParseError(contentErrors)) {
        const parseError = toRichParseError(contentErrors.parseError)
        return [
          {
            from: parseError.from ?? 0,
            to: parseError.to ?? 0,
            message: parseError.message,
            severity: 'error',
          },
        ]
      }

      if (isContentValidationErrors(contentErrors)) {
        return contentErrors.validationErrors.map((error) => {
          const richError = toRichValidationError(displayText, error)
          return {
            from: richError.from ?? 0,
            to: richError.to ?? 0,
            message: richError.message,
            severity: mapSeverity(richError.severity),
          }
        })
      }

      return []
    }

    const createIndent = (indentation: number | string): Extension => {
      return indentUnit.of(typeof indentation === 'number' ? ' '.repeat(indentation) : indentation)
    }

    const applySelection = (selection: JSONEditorSelection | undefined, emitSelect = false) => {
      selectionRef.current = selection
      setSelectionState(selection)

      const view = editorViewRef.current
      if (!view || !isValidTextSelection(selection, view.state.doc.length)) {
        return
      }

      syncSelectionRef.current = !emitSelect
      view.dispatch({
        selection: EditorSelection.fromJSON(selection),
      })
    }

    const replaceEditorDocument = (nextDisplayText: string) => {
      const view = editorViewRef.current
      if (!view || editorDisabled) {
        return
      }

      suppressDocumentChangeRef.current = true
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: nextDisplayText,
        },
      })
      updateUndoRedo()
    }

    const emitSelection = () => {
      const view = editorViewRef.current
      if (!view) {
        return
      }

      const nextSelection = {
        type: SelectionType.text,
        ...view.state.selection.toJSON(),
      } as JSONEditorSelection

      selectionRef.current = nextSelection
      setSelectionState(nextSelection)
      propsRef.current.onSelect?.(nextSelection)
    }

    const applyContent = (
      nextContent: Content,
      options?: {
        emitChange?: boolean
        patchResult?: JSONPatchResult | null
        resetAskToFormat?: boolean
      }
    ) => {
      const previousContent = contentRef.current
      const nextRawText = getText(
        nextContent,
        propsRef.current.indentation,
        propsRef.current.parser
      )
      const nextDisplayText = normalization.escapeValue(nextRawText)

      contentRef.current = nextContent
      setContentState(nextContent)

      if (options?.resetAskToFormat ?? true) {
        setAskToFormatDismissed(false)
      }

      replaceEditorDocument(nextDisplayText)
      const contentErrors = runValidation(nextDisplayText, true)
      updateUndoRedo()

      if (options?.emitChange && !isContentEqual(previousContent, nextContent)) {
        propsRef.current.onChange?.(nextContent, previousContent, {
          contentErrors: contentErrors ?? undefined,
          patchResult: options.patchResult ?? undefined,
        })
      }
    }

    const flushChangesRef = useRef(
      debounce(() => {
        const view = editorViewRef.current
        if (!view) {
          return
        }

        const nextRawText = normalization.unescapeValue(view.state.doc.toString())
        const previousContent = contentRef.current
        const previousRawText = getText(
          previousContent,
          propsRef.current.indentation,
          propsRef.current.parser
        )

        if (nextRawText === previousRawText) {
          return
        }

        const nextContent: Content = { text: nextRawText }
        contentRef.current = nextContent
        setContentState(nextContent)
        const contentErrors = runValidation(normalization.escapeValue(nextRawText), true)
        updateUndoRedo()

        propsRef.current.onChange?.(nextContent, previousContent, {
          contentErrors: contentErrors ?? undefined,
          patchResult: undefined,
        })

        queueMicrotask(() => {
          emitSelection()
        })
      }, TEXT_MODE_ONCHANGE_DELAY)
    )

    useEffect(() => {
      const view = editorViewRef.current
      if (!hostRef.current || view) {
        return
      }

      const state = EditorState.create({
        doc: editorDisabled ? '' : displayText,
        selection: isValidTextSelection(props.selection, displayText.length)
          ? EditorSelection.fromJSON(props.selection)
          : undefined,
        extensions: [
          keymap.of([indentWithTab]),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...completionKeymap,
          ]),
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightSpecialChars(),
          history(),
          foldGutter(),
          drawSelection(),
          dropCursor(),
          EditorState.allowMultipleSelections.of(true),
          indentOnInput(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          bracketMatching(),
          closeBrackets(),
          autocompletion(),
          rectangularSelection(),
          crosshairCursor(),
          highlightActiveLine(),
          jsonLang(),
          search({ top: true }),
          EditorView.lineWrapping,
          lintGutter(),
          linterCompartmentRef.current.of(
            linter(
              () =>
                toDiagnostics(
                  runValidation(editorViewRef.current?.state.doc.toString() ?? '', false)
                ),
              {
                delay: TEXT_MODE_ONCHANGE_DELAY,
              }
            )
          ),
          readOnlyCompartmentRef.current.of(EditorState.readOnly.of(props.readOnly)),
          tabSizeCompartmentRef.current.of(EditorState.tabSize.of(props.tabSize)),
          indentCompartmentRef.current.of(createIndent(props.indentation)),
          EditorView.domEventHandlers({
            focus: () => propsRef.current.onFocus?.(),
            blur: () => {
              flushChangesRef.current.flush()
              propsRef.current.onBlur?.()
            },
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              if (suppressDocumentChangeRef.current) {
                suppressDocumentChangeRef.current = false
              } else {
                flushChangesRef.current()
              }
            }

            if (update.selectionSet) {
              if (syncSelectionRef.current) {
                syncSelectionRef.current = false
              } else if (!update.docChanged) {
                emitSelection()
              }
            }

            updateSearchState()
            updateUndoRedo()
          }),
        ],
      })

      editorViewRef.current = new EditorView({
        state,
        parent: hostRef.current,
      })

      updateUndoRedo()
      runValidation(displayText, true)

      return () => {
        flushChangesRef.current.flush()
        flushChangesRef.current.cancel()
        editorViewRef.current?.destroy()
        editorViewRef.current = null
      }
    }, [])

    useEffect(() => {
      if (editorViewRef.current) {
        editorViewRef.current.dispatch({
          effects: linterCompartmentRef.current.reconfigure(
            linter(
              () =>
                toDiagnostics(
                  runValidation(editorViewRef.current?.state.doc.toString() ?? '', false)
                ),
              { delay: TEXT_MODE_ONCHANGE_DELAY }
            )
          ),
        })
        runValidation(displayText, true)
      }
    }, [displayText, props.validator, props.parser, props.validationParser])

    useEffect(() => {
      const view = editorViewRef.current
      if (!view) {
        return
      }

      view.dispatch({
        effects: [
          readOnlyCompartmentRef.current.reconfigure(EditorState.readOnly.of(props.readOnly)),
          tabSizeCompartmentRef.current.reconfigure(EditorState.tabSize.of(props.tabSize)),
          indentCompartmentRef.current.reconfigure(createIndent(props.indentation)),
        ],
      })
    }, [props.indentation, props.readOnly, props.tabSize])

    useEffect(() => {
      if (!isContentEqual(latestExternalContentRef.current, props.content)) {
        latestExternalContentRef.current = props.content
        applyContent(props.content, { emitChange: false, resetAskToFormat: true })
      }
    }, [props.content, props.indentation, props.parser, normalization])

    useEffect(() => {
      const nextSelection = props.selection
      if (latestExternalSelectionRef.current !== nextSelection) {
        latestExternalSelectionRef.current = nextSelection
        applySelection(nextSelection)
      }
    }, [props.selection])

    useEffect(() => {
      if (!editorDisabled) {
        replaceEditorDocument(displayText)
        runValidation(displayText, true)
      }
    }, [displayText, editorDisabled])

    useImperativeHandle(
      forwardedRef,
      () => ({
        get: () => contentRef.current,
        set: (newContent) => {
          latestExternalContentRef.current = newContent
          applyContent(newContent, { emitChange: false, resetAskToFormat: true })
        },
        update: (updatedContent) => {
          latestExternalContentRef.current = updatedContent
          applyContent(updatedContent, { emitChange: false, resetAskToFormat: true })
        },
        patch: (operations) => {
          const currentText = getText(
            contentRef.current,
            propsRef.current.indentation,
            propsRef.current.parser
          )

          try {
            const previousJson = propsRef.current.parser.parse(currentText)
            const json = immutableJSONPatch(previousJson, operations)
            const undoPatch = revertJSONPatch(previousJson, operations)
            const nextContent: Content = {
              text:
                propsRef.current.parser.stringify(json, null, propsRef.current.indentation) ?? '',
            }
            const patchResult: JSONPatchResult = {
              json,
              previousJson,
              undo: undoPatch,
              redo: operations,
            }

            applyContent(nextContent, {
              emitChange: true,
              patchResult,
              resetAskToFormat: false,
            })

            return patchResult
          } catch {
            throw new Error('Cannot apply patch: current document contains invalid JSON')
          }
        },
        select: (newSelection) => {
          latestExternalSelectionRef.current = newSelection
          applySelection(newSelection)
        },
        expand: () => {},
        collapse: () => {},
        transform: () => {},
        validate: () => {
          return runValidation(
            normalization.escapeValue(
              getText(contentRef.current, propsRef.current.indentation, propsRef.current.parser)
            ),
            true
          )
        },
        acceptAutoRepair: () => {
          if (!validationState.isRepairable) {
            return contentRef.current
          }

          const repaired = jsonrepair(
            getText(contentRef.current, propsRef.current.indentation, propsRef.current.parser)
          )
          const nextContent: Content = { text: repaired }
          applyContent(nextContent, { emitChange: true, resetAskToFormat: false })
          return nextContent
        },
        scrollTo: async (path) => {
          const location = findTextLocation(displayText, path)
          if (location.from !== undefined && location.to !== undefined) {
            applySelection(
              {
                type: SelectionType.text,
                ranges: [{ anchor: location.from, head: location.to }],
                main: 0,
              },
              true
            )
            editorViewRef.current?.focus()
          }
        },
        findElement: () => editorViewRef.current?.dom ?? hostRef.current ?? undefined,
        focus: () => {
          editorViewRef.current?.focus()
        },
        refresh: () => {
          editorViewRef.current?.requestMeasure()
          runValidation(editorViewRef.current?.state.doc.toString() ?? displayText, true)
        },
        updateProps: () => {},
        destroy: () => {
          flushChangesRef.current.flush()
          flushChangesRef.current.cancel()
          editorViewRef.current?.destroy()
          editorViewRef.current = null
        },
      }),
      [displayText, normalization, validationState.isRepairable]
    )

    const handleFormat = () => {
      if (props.readOnly) {
        return
      }

      try {
        const json = props.parser.parse(rawText)
        applyContent(
          { text: props.parser.stringify(json, null, props.indentation) ?? '' },
          { emitChange: true, resetAskToFormat: false }
        )
      } catch (error) {
        props.onError?.(error as Error)
      }
    }

    const handleCompact = () => {
      if (props.readOnly) {
        return
      }

      try {
        const json = props.parser.parse(rawText)
        applyContent(
          { text: props.parser.stringify(json) ?? '' },
          { emitChange: true, resetAskToFormat: false }
        )
      } catch (error) {
        props.onError?.(error as Error)
      }
    }

    const handleRepair = () => {
      if (props.readOnly) {
        return
      }

      try {
        applyContent({ text: jsonrepair(rawText) }, { emitChange: true, resetAskToFormat: false })
      } catch (error) {
        props.onError?.(error as Error)
      }
    }

    const handleToggleSearch = () => {
      const view = editorViewRef.current
      if (!view) {
        return
      }

      if (view.dom.querySelector('.cm-search')) {
        closeSearchPanel(view)
      } else {
        openSearchPanel(view)
      }

      updateSearchState()
    }

    const handleSelectValidationError = (error: ValidationError) => {
      const location = toRichValidationError(displayText, error)
      if (location.from === undefined || location.to === undefined) {
        return
      }

      applySelection(
        {
          type: SelectionType.text,
          ranges: [{ anchor: location.from, head: location.to }],
          main: 0,
        },
        true
      )
      editorViewRef.current?.focus()
    }

    const handleSelectParseError = () => {
      if (validationState.parseError?.position === undefined) {
        return
      }

      const position = validationState.parseError.position
      applySelection(
        {
          type: SelectionType.text,
          ranges: [{ anchor: position, head: position }],
          main: 0,
        },
        true
      )
      editorViewRef.current?.focus()
    }

    const menuItems = buildMenuItems({
      readOnly: props.readOnly,
      mode: props.mode,
      canUndo,
      canRedo,
      canFormat: rawText.length > 0,
      searchOpen,
      validationState,
      onUndo: () => {
        const view = editorViewRef.current
        if (view) {
          undo(view)
          updateUndoRedo()
        }
      },
      onRedo: () => {
        const view = editorViewRef.current
        if (view) {
          redo(view)
          updateUndoRedo()
        }
      },
      onFormat: handleFormat,
      onCompact: handleCompact,
      onToggleSearch: handleToggleSearch,
      onRepair: handleRepair,
      onChangeMode: props.onChangeMode,
    })
    const renderedMenuItems =
      props.onRenderMenu?.([...menuItems], {
        mode: Mode.text,
        modal: false,
        readOnly: props.readOnly,
      }) ?? menuItems

    const cursorSummary = getCursorSummary(selectionState, displayText)

    return (
      <div className='jse-native-text-mode'>
        {props.mainMenuBar && (
          <div className='jse-native-text-toolbar'>
            <Space wrap size={4}>
              {renderedMenuItems.map((item, index) => renderMenuItem(item, index))}
            </Space>
          </div>
        )}

        {editorDisabled && (
          <Alert
            type='error'
            showIcon
            icon={<WarningOutlined />}
            message='当前文档过大，默认不在 text mode 中直接打开。'
            description={`限制 ${formatSize(props.maxDocumentSizeTextMode, 1024)}，当前约 ${formatSize(rawText.length, 1024)}。`}
            action={
              <Space wrap>
                <Button size='small' onClick={() => setAcceptTooLarge(true)}>
                  继续打开
                </Button>
                <Button size='small' onClick={() => props.onChangeMode?.(Mode.tree)}>
                  切到 tree mode
                </Button>
              </Space>
            }
          />
        )}

        <div className={`jse-native-text-editor-shell${editorDisabled ? ' is-hidden' : ''}`}>
          <div ref={hostRef} className='jse-native-text-editor' />
        </div>

        {editorDisabled && (
          <div className='jse-native-text-preview'>
            <pre>{truncate(rawText, MAX_CHARACTERS_TEXT_PREVIEW)}</pre>
          </div>
        )}

        {!editorDisabled && validationState.parseError && (
          <Alert
            type='error'
            showIcon
            message={validationState.parseError.message}
            action={
              <Space wrap>
                {validationState.isRepairable && !props.readOnly && (
                  <Button size='small' icon={<ToolOutlined />} onClick={handleRepair}>
                    自动修复
                  </Button>
                )}
                <Button size='small' icon={<EyeOutlined />} onClick={handleSelectParseError}>
                  定位
                </Button>
              </Space>
            }
          />
        )}

        {!editorDisabled &&
          !validationState.parseError &&
          props.askToFormat &&
          !askToFormatDismissed &&
          needsFormatting(rawText) && (
            <Alert
              type='info'
              showIcon
              message='检测到紧凑 JSON，是否格式化后再编辑？'
              action={
                <Space wrap>
                  <Button size='small' icon={<ExpandOutlined />} onClick={handleFormat}>
                    格式化
                  </Button>
                  <Button size='small' onClick={() => setAskToFormatDismissed(true)}>
                    忽略
                  </Button>
                </Space>
              }
            />
          )}

        {!editorDisabled && validationState.validationErrors.length > 0 && (
          <Alert
            type={mapAlertType(validationState.validationErrors)}
            showIcon
            message={`发现 ${validationState.validationErrors.length} 条校验提示`}
            description={
              <Space direction='vertical' size={4} className='jse-native-text-errors'>
                {validationState.validationErrors.slice(0, 5).map((error, index) => (
                  <Button
                    key={`${JSON.stringify(error.path)}-${index}`}
                    type='link'
                    onClick={() => handleSelectValidationError(error)}
                  >
                    {error.message}
                  </Button>
                ))}
              </Space>
            }
          />
        )}

        {props.statusBar && !editorDisabled && (
          <Flex justify='space-between' className='jse-native-text-status'>
            <Typography.Text type='secondary'>{cursorSummary}</Typography.Text>
            <Typography.Text type='secondary'>
              {rawText.length.toLocaleString()} chars
            </Typography.Text>
          </Flex>
        )}
      </div>
    )
  }
)

function buildMenuItems({
  readOnly,
  mode,
  canUndo,
  canRedo,
  canFormat,
  searchOpen,
  validationState,
  onUndo,
  onRedo,
  onFormat,
  onCompact,
  onToggleSearch,
  onRepair,
  onChangeMode,
}: {
  readOnly: boolean
  mode: Mode
  canUndo: boolean
  canRedo: boolean
  canFormat: boolean
  searchOpen: boolean
  validationState: ValidationUiState
  onUndo: () => void
  onRedo: () => void
  onFormat: () => void
  onCompact: () => void
  onToggleSearch: () => void
  onRepair: () => void
  onChangeMode?: (mode: Mode) => void
}): MenuItem[] {
  const items: MenuItem[] = [
    {
      type: 'button',
      text: 'text',
      title: 'Switch to text mode',
      className: mode === Mode.text ? 'is-selected' : undefined,
      onClick: () => onChangeMode?.(Mode.text),
    },
    {
      type: 'button',
      text: 'tree',
      title: 'Switch to tree mode',
      onClick: () => onChangeMode?.(Mode.tree),
    },
    {
      type: 'button',
      text: 'table',
      title: 'Switch to table mode',
      onClick: () => onChangeMode?.(Mode.table),
    },
    { type: 'separator' },
    {
      type: 'button',
      text: 'Undo',
      title: 'Undo',
      disabled: readOnly || !canUndo,
      onClick: onUndo,
    },
    {
      type: 'button',
      text: 'Redo',
      title: 'Redo',
      disabled: readOnly || !canRedo,
      onClick: onRedo,
    },
    {
      type: 'button',
      text: 'Format',
      title: 'Format JSON',
      disabled: readOnly || !canFormat,
      onClick: onFormat,
    },
    {
      type: 'button',
      text: 'Compact',
      title: 'Compact JSON',
      disabled: readOnly || !canFormat,
      onClick: onCompact,
    },
    {
      type: 'button',
      text: searchOpen ? 'Close Search' : 'Search',
      title: 'Toggle search panel',
      onClick: onToggleSearch,
    },
  ]

  if (validationState.isRepairable && !readOnly) {
    items.push({
      type: 'button',
      text: 'Repair',
      title: 'Auto repair JSON',
      onClick: onRepair,
    })
  }

  return items
}

function renderMenuItem(item: MenuItem, index: number) {
  if (item.type === 'separator') {
    return <Divider key={`separator-${index}`} type='vertical' className='jse-native-divider' />
  }

  if (item.type === 'space') {
    return <span key={`space-${index}`} className='jse-native-space' />
  }

  return (
    <Button
      key={`button-${index}`}
      size='small'
      disabled={item.disabled}
      className={item.className}
      onClick={() => item.onClick(new MouseEvent('click'))}
    >
      {item.icon ? <FontAwesomeIcon icon={item.icon} /> : iconForTextButton(item.text)}
      <span>{item.text ?? item.title ?? 'Action'}</span>
    </Button>
  )
}

function iconForTextButton(text?: string) {
  switch (text) {
    case 'Undo':
      return <UndoOutlined />
    case 'Redo':
      return <RedoOutlined />
    case 'Format':
      return <ExpandOutlined />
    case 'Compact':
      return <CompressOutlined />
    case 'Search':
    case 'Close Search':
      return <SearchOutlined />
    case 'Repair':
      return <ToolOutlined />
    default:
      return null
  }
}

function mapSeverity(severity: ValidationSeverity): Diagnostic['severity'] {
  switch (severity) {
    case ValidationSeverity.warning:
      return 'warning'
    case ValidationSeverity.info:
      return 'info'
    default:
      return 'error'
  }
}

function mapAlertType(errors: ValidationError[]): 'info' | 'warning' | 'error' {
  if (errors.some((error) => error.severity === ValidationSeverity.error)) {
    return 'error'
  }

  if (errors.some((error) => error.severity === ValidationSeverity.warning)) {
    return 'warning'
  }

  return 'info'
}

function isValidTextSelection(
  selection: JSONEditorSelection | undefined,
  textLength: number
): boolean {
  if (!isTextSelection(selection)) {
    return false
  }

  return selection.ranges.every((range) => range.anchor <= textLength && range.head <= textLength)
}

function getCursorSummary(selection: JSONEditorSelection | undefined, text: string): string {
  if (!isTextSelection(selection) || selection.ranges.length === 0) {
    return 'Ln 1, Col 1'
  }

  const mainRange = selection.ranges[selection.main] ?? selection.ranges[0]
  const position = Math.max(mainRange.head, 0)
  const before = text.slice(0, position)
  const lines = before.split('\n')
  const line = lines.length
  const column = (lines.at(-1)?.length ?? 0) + 1

  return `Ln ${line}, Col ${column}`
}
