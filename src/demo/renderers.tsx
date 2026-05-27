import { LockOutlined } from '@ant-design/icons'
import { Button, Input, Space, Typography } from 'antd'
import { type JSONPath, compileJSONPointer } from 'immutable-json-patch'
import { useState } from 'react'
import type { OnJSONSelect, OnPatch, OnSelect, ValueNormalization } from 'vanilla-jsoneditor'
import { createEditValueSelection, createValueSelection } from 'vanilla-jsoneditor'

import { createReactValueAction } from '@/lib/createReactValueAction'

interface ReadonlyPasswordProps {
  value: unknown
  path: JSONPath
  readOnly: boolean
  onSelect: OnJSONSelect
}

function ReadonlyPasswordValue({ value, path, readOnly, onSelect }: ReadonlyPasswordProps) {
  const hiddenValue = '*'.repeat(Math.max(String(value).length, 3))

  return (
    // biome-ignore lint/a11y/useSemanticElements: intentional pattern - double-click handler, not a button
    <div
      role='button'
      tabIndex={-1}
      className='jse-value jse-react-password'
      onDoubleClick={(event) => {
        if (!readOnly) {
          event.preventDefault()
          event.stopPropagation()
          onSelect(createEditValueSelection(path))
        }
      }}
    >
      <LockOutlined /> {hiddenValue}
    </div>
  )
}

interface EvaluatorActionProps {
  value: unknown
  path: JSONPath
  readOnly: boolean
  onSelect: OnJSONSelect
}

function EvaluatorValue({ value, path, readOnly, onSelect }: EvaluatorActionProps) {
  const expr = String(value)
  const result = expr
    .split('+')
    .map((part) => Number(part.trim()))
    .filter((part) => !Number.isNaN(part))
    .reduce((sum, part) => sum + part, 0)

  return (
    <Typography.Text
      className='jse-value jse-react-evaluator'
      onDoubleClick={(event) => {
        if (!readOnly) {
          event.preventDefault()
          event.stopPropagation()
          onSelect(createEditValueSelection(path))
        }
      }}
    >
      {`The result of "${expr}" is "${result}" (double-click to edit)`}
    </Typography.Text>
  )
}

interface EditableValueInputProps {
  value: unknown
  path: JSONPath
  enforceString: boolean
  normalization: ValueNormalization
  onSelect: OnSelect
  onPatch: OnPatch
  focus: () => void
}

function convertInputValue(rawValue: string, enforceString: boolean): unknown {
  if (enforceString) {
    return rawValue
  }

  if (rawValue === '') {
    return ''
  }

  const trimmedValue = rawValue.trim()
  if (trimmedValue === 'null') {
    return null
  }

  if (trimmedValue === 'true') {
    return true
  }

  if (trimmedValue === 'false') {
    return false
  }

  const numericValue = Number(rawValue)
  if (!Number.isNaN(numericValue)) {
    return numericValue
  }

  return rawValue
}

function EditableValueInput({
  value,
  path,
  enforceString,
  normalization,
  onSelect,
  onPatch,
  focus,
}: EditableValueInputProps) {
  const [inputValue, setInputValue] = useState(() => normalization.escapeValue(value))

  const apply = () => {
    const nextValue = convertInputValue(normalization.unescapeValue(inputValue), enforceString)

    onPatch([
      {
        op: 'replace',
        path: compileJSONPointer(path),
        value: nextValue,
      },
    ])
    focus()
  }

  const cancel = () => {
    onSelect(createValueSelection(path))
    focus()
  }

  return (
    <Space.Compact className='jse-react-editor-inline'>
      <Input
        autoFocus
        className='jse-value jse-react-inline-input'
        value={inputValue}
        onChange={(event) => setInputValue(event.target.value)}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Enter') {
            apply()
          }
          if (event.key === 'Escape') {
            cancel()
          }
        }}
      />
      <Button type='primary' danger onClick={apply}>
        Apply
      </Button>
      <Button onClick={cancel}>Cancel</Button>
    </Space.Compact>
  )
}

export const readonlyPasswordAction =
  createReactValueAction<ReadonlyPasswordProps>(ReadonlyPasswordValue)
export const evaluatorAction = createReactValueAction<EvaluatorActionProps>(EvaluatorValue)
export const editableValueInputAction =
  createReactValueAction<EditableValueInputProps>(EditableValueInput)
