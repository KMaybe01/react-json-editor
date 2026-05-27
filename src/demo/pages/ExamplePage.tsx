import { CopyOutlined, ReloadOutlined } from '@ant-design/icons'
import { faCopy } from '@fortawesome/free-regular-svg-icons'
import { faCalculator } from '@fortawesome/free-solid-svg-icons'
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Input,
  Row,
  Select,
  Space,
  Typography,
  message,
} from 'antd'
import { parse, stringify } from 'lossless-json'
import { useMemo, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import type {
  ContextMenuItem,
  JSONEditorPropsOptional,
  MenuButton,
  MenuItem,
  MenuSeparator,
  RenderValueProps,
  ValidationError,
} from 'vanilla-jsoneditor'
import {
  EnumValue,
  Mode,
  ReadonlyValue,
  ValidationSeverity,
  createAjvValidator,
  renderJSONSchemaEnum,
  renderValue,
  toTextContent,
} from 'vanilla-jsoneditor'

import { defaultJson, schema, schemaDefinitions } from '@/demo/data/sampleContent'
import { editableValueInputAction, evaluatorAction, readonlyPasswordAction } from '@/demo/renderers'
import { type ExampleKey, exampleCatalog } from '@/demo/routes/exampleCatalog'
import { useDemoStore } from '@/demo/stores/useDemoStore'
import { ReactJsonEditor } from '@/lib'
import type { ReactJsonEditorHandle } from '@/lib'

const genderOptions = [
  { value: null, text: '-' },
  { value: 'male', text: 'Male' },
  { value: 'female', text: 'Female' },
  { value: 'other', text: 'Other' },
]

const losslessJsonParser = { parse, stringify }
const schemaValidator = createAjvValidator({ schema, schemaDefinitions })

function customValidator(): ValidationError[] {
  return [
    {
      path: ['number'],
      message: 'Demo validator: `number` should be below 100',
      severity: ValidationSeverity.warning,
    },
  ]
}

function getPreviewText(exampleKey: ExampleKey, contentText: string) {
  if (exampleKey === 'custom-json-parser') {
    return contentText
  }

  return contentText.length > 400 ? `${contentText.slice(0, 400)}...` : contentText
}

export function ExamplePage() {
  const { exampleKey } = useParams<{ exampleKey: ExampleKey }>()
  const [messageApi, contextHolder] = message.useMessage()
  const example = exampleCatalog.find((item) => item.key === exampleKey)
  const theme = useDemoStore((state) => state.theme)
  const fontSize = useDemoStore((state) => state.fontSize)
  const setTheme = useDemoStore((state) => state.setTheme)
  const setFontSize = useDemoStore((state) => state.setFontSize)
  const content = useDemoStore((state) => (example ? state.contents[example.key] : { text: '' }))
  const setContent = useDemoStore((state) => state.setContent)
  const resetContent = useDemoStore((state) => state.resetContent)
  const editorRef = useRef<ReactJsonEditorHandle | null>(null)

  const editorProps = useMemo<JSONEditorPropsOptional>(() => {
    if (!example) {
      return { content: { text: '' } }
    }

    const baseProps: JSONEditorPropsOptional = {
      content,
      mode: Mode.tree,
      onChange: (updatedContent) => {
        setContent(example.key, updatedContent)
      },
    }

    switch (example.key) {
      case 'custom-menu-buttons': {
        const customCopyButton: MenuButton = {
          type: 'button',
          onClick: async () => {
            await navigator.clipboard.writeText(toTextContent(content).text)
            messageApi.success('文档已复制到剪贴板')
          },
          icon: faCopy,
          title: 'Copy document to clipboard',
          className: 'custom-copy-button',
        }

        baseProps.onRenderMenu = (items: MenuItem[]) => {
          const separator: MenuSeparator = { type: 'separator' }
          const head = items.slice(0, Math.max(items.length - 1, 0))
          const tail = items.slice(Math.max(items.length - 1, 0))
          return [...head, separator, customCopyButton, ...tail]
        }
        break
      }
      case 'custom-context-menu-buttons':
        baseProps.onRenderContextMenu = (items: ContextMenuItem[]) => [
          ...items,
          { type: 'separator' },
          {
            type: 'row',
            items: [
              {
                type: 'button',
                onClick: () => {
                  const size = toTextContent(content).text.length
                  messageApi.info(`当前文档大小为 ${size} 字节`)
                },
                icon: faCalculator,
                text: 'Calculate size',
                title: 'Calculate the size of the document',
              },
            ],
          },
        ]
        break
      case 'custom-dynamic-styling':
        baseProps.onClassName = (path, value) => {
          const pointer = JSON.stringify(path)
          if (pointer === '["object","c"]' || pointer === '["string"]') {
            return 'custom-class-highlight'
          }

          if (value === true || value === false) {
            return 'custom-class-boolean'
          }

          return undefined
        }
        break
      case 'custom-json-parser':
        baseProps.parser = losslessJsonParser
        break
      case 'custom-validation':
        baseProps.validator = customValidator
        break
      case 'json-schema-validation':
        baseProps.validator = schemaValidator
        baseProps.onRenderValue = (props: RenderValueProps) => {
          return renderJSONSchemaEnum(props, schema, schemaDefinitions) || renderValue(props)
        }
        break
      case 'custom-value-renderer':
        baseProps.onRenderValue = (props: RenderValueProps) => {
          const key = props.path[props.path.length - 1]

          if (key === 'password' && !props.isEditing) {
            return [
              {
                action: readonlyPasswordAction,
                props: {
                  value: props.value,
                  path: props.path,
                  readOnly: props.readOnly,
                  onSelect: props.onSelect,
                },
              },
            ]
          }

          if (key === 'gender') {
            return [
              {
                component: EnumValue,
                props: {
                  ...props,
                  options: genderOptions,
                },
              },
            ]
          }

          if (key === 'evaluate' && !props.isEditing) {
            return [
              {
                action: evaluatorAction,
                props: {
                  value: props.value,
                  path: props.path,
                  readOnly: props.readOnly,
                  onSelect: props.onSelect,
                },
              },
            ]
          }

          return renderValue(props)
        }
        break
      case 'custom-value-renderer-2':
        baseProps.onRenderValue = (props: RenderValueProps) => {
          if (props.isEditing && !props.readOnly) {
            return [
              {
                action: editableValueInputAction,
                props: {
                  value: props.value,
                  path: props.path,
                  enforceString: props.enforceString,
                  normalization: props.normalization,
                  onSelect: props.onSelect,
                  onPatch: props.onPatch,
                  focus: props.focus,
                },
              },
            ]
          }

          return [
            {
              component: ReadonlyValue,
              props: {
                ...props,
              },
            },
          ]
        }
        break
      default:
        break
    }

    return baseProps
  }, [content, example, messageApi, setContent])

  if (!example) {
    return (
      <Card>
        <Empty description='未找到对应示例' />
      </Card>
    )
  }

  const wrapperClassName = [
    theme,
    fontSize,
    example.key === 'custom-theme-color' ? 'custom-pink-theme' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Space direction='vertical' size={16} className='page-stack'>
      {contextHolder}
      <Flex justify='space-between' align='start' gap={16}>
        <div>
          <Typography.Title level={2}>{example.title}</Typography.Title>
          <Typography.Paragraph>{example.description}</Typography.Paragraph>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => resetContent(example.key)}>
            重置内容
          </Button>
          <Button
            icon={<CopyOutlined />}
            onClick={async () => {
              await navigator.clipboard.writeText(toTextContent(content).text)
              messageApi.success('文档已复制到剪贴板')
            }}
          >
            复制 JSON
          </Button>
        </Space>
      </Flex>

      {example.key === 'switch-themes' && (
        <Card>
          <Space size={16} wrap>
            <span>主题</span>
            <Select
              value={theme}
              style={{ width: 180 }}
              options={[
                { value: 'jse-theme-default', label: 'default' },
                { value: 'jse-theme-dark', label: 'dark' },
                { value: 'jse-theme-big', label: 'big' },
              ]}
              onChange={setTheme}
            />
            <span>字号</span>
            <Select
              value={fontSize}
              style={{ width: 180 }}
              options={[
                { value: 'jse-font-small', label: 'small' },
                { value: 'jse-font-normal', label: 'normal' },
                { value: 'jse-font-large', label: 'large' },
              ]}
              onChange={setFontSize}
            />
            <Button onClick={() => void editorRef.current?.refresh()}>刷新编辑器</Button>
          </Space>
        </Card>
      )}

      {example.key === 'use-methods' && (
        <Card>
          <Space wrap>
            <Button onClick={() => void editorRef.current?.expand([], () => true)}>
              Expand All
            </Button>
            <Button onClick={() => void editorRef.current?.expand([], () => false)}>
              Collapse All
            </Button>
            <Button onClick={() => void editorRef.current?.focus()}>Focus</Button>
            <Button
              onClick={() => {
                const result = editorRef.current?.validate()
                messageApi.info(result ? '存在校验信息，请查看编辑器提示' : '当前内容校验通过')
              }}
            >
              Validate
            </Button>
            <Button
              onClick={() => {
                void editorRef.current?.set({ json: structuredClone(defaultJson) })
              }}
            >
              Set Default JSON
            </Button>
          </Space>
        </Card>
      )}

      <Row gutter={16} align='stretch'>
        <Col span={16}>
          <Card className='editor-card' styles={{ body: { padding: 0 } }}>
            <div className={`editor-viewport ${wrapperClassName}`}>
              <ReactJsonEditor ref={editorRef} {...editorProps} />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Space direction='vertical' size={16} className='side-stack'>
            <Card title='当前内容'>
              <Input.TextArea
                value={getPreviewText(example.key, toTextContent(content).text)}
                rows={18}
                readOnly
              />
            </Card>
            <Card title='说明'>
              <Descriptions column={1} size='small'>
                <Descriptions.Item label='示例键'>{example.key}</Descriptions.Item>
                <Descriptions.Item label='主题类'>{theme}</Descriptions.Item>
                <Descriptions.Item label='字号类'>{fontSize}</Descriptions.Item>
              </Descriptions>
            </Card>
            {(example.key === 'custom-value-renderer' ||
              example.key === 'custom-value-renderer-2') && (
              <Alert
                type='info'
                showIcon
                message='这两个示例通过 React action 桥接到 vanilla-jsoneditor 的 value renderer 体系。'
              />
            )}
            <Button type='link'>
              <Link to='/'>返回首页</Link>
            </Button>
          </Space>
        </Col>
      </Row>
    </Space>
  )
}
