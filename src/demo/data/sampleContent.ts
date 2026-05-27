import type { Content } from 'vanilla-jsoneditor'

import type { ExampleKey } from '@/demo/routes/exampleCatalog'

export const defaultJson = {
  array: [1, 2, 3],
  boolean: true,
  color: '#82b92c',
  null: null,
  number: 123,
  object: { a: 'b', c: 'd' },
  string: 'Hello World',
}

export const customRendererJson = {
  username: 'John',
  password: 'secret...',
  gender: 'male',
  evaluate: '2 + 3',
}

export const schema = {
  title: 'Employee',
  description: 'Object containing employee details',
  type: 'object',
  properties: {
    firstName: { type: 'string', title: 'First Name', description: 'The given name.' },
    lastName: { type: 'string', title: 'Last Name', description: 'The family name.' },
    gender: { title: 'Gender', enum: ['male', 'female'] },
    availableToHire: { type: 'boolean', default: false },
    age: { description: 'Age in years', type: 'integer', minimum: 0 },
    job: { $ref: 'job' },
  },
  required: ['firstName', 'lastName'],
} as const

export const schemaDefinitions = {
  job: {
    title: 'Job description',
    type: 'object',
    required: ['address'],
    properties: {
      company: { type: 'string' },
      role: { type: 'string', default: 'Software Developer' },
      address: { type: 'string' },
      salary: { type: 'number', minimum: 120 },
    },
  },
} as const

export function getInitialContent(exampleKey: ExampleKey): Content {
  switch (exampleKey) {
    case 'custom-json-parser':
      return {
        text: `{
  "using": "Lossless JSON Parser",
  "formatted number": 4.0,
  "long": 9123372036854000123,
  "large": 1e500,
  "small": 1e-500
}`,
      }
    case 'json-schema-validation':
      return {
        json: {
          firstName: 'John',
          lastName: 'Doe',
          gender: null,
          age: '28',
          availableToHire: true,
          job: {
            company: 'freelance',
            role: 'developer',
            salary: 100,
          },
        },
      }
    case 'custom-value-renderer':
      return { json: structuredClone(customRendererJson) }
    default:
      return { json: structuredClone(defaultJson) }
  }
}
