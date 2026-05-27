import type { Content } from 'vanilla-jsoneditor'
import { create } from 'zustand'

import { getInitialContent } from '@/demo/data/sampleContent'
import { type ExampleKey, exampleCatalog } from '@/demo/routes/exampleCatalog'

export type DemoTheme = 'jse-theme-default' | 'jse-theme-dark' | 'jse-theme-big'
export type DemoFontSize = 'jse-font-small' | 'jse-font-normal' | 'jse-font-large'

interface DemoState {
  theme: DemoTheme
  fontSize: DemoFontSize
  contents: Record<ExampleKey, Content>
  setTheme: (theme: DemoTheme) => void
  setFontSize: (fontSize: DemoFontSize) => void
  setContent: (exampleKey: ExampleKey, content: Content) => void
  resetContent: (exampleKey: ExampleKey) => void
}

function buildInitialContents(): Record<ExampleKey, Content> {
  return exampleCatalog.reduce(
    (acc, example) => {
      acc[example.key] = getInitialContent(example.key)
      return acc
    },
    {} as Record<ExampleKey, Content>
  )
}

export const useDemoStore = create<DemoState>((set) => ({
  theme: 'jse-theme-default',
  fontSize: 'jse-font-normal',
  contents: buildInitialContents(),
  setTheme: (theme) => set({ theme }),
  setFontSize: (fontSize) => set({ fontSize }),
  setContent: (exampleKey, content) =>
    set((state) => ({
      contents: {
        ...state.contents,
        [exampleKey]: content,
      },
    })),
  resetContent: (exampleKey) =>
    set((state) => ({
      contents: {
        ...state.contents,
        [exampleKey]: getInitialContent(exampleKey),
      },
    })),
}))
