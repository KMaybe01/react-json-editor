import type { ComponentType } from 'react'
import { type Root, createRoot } from 'react-dom/client'
import type { Action } from 'svelte/action'

export function createReactValueAction<TProps extends object>(
  Component: ComponentType<TProps>
): Action<HTMLElement, Record<string, unknown>> {
  return (node, initialProps) => {
    let root: Root | null = createRoot(node)
    let props = initialProps as TProps

    const render = () => {
      root?.render(<Component {...props} />)
    }

    render()

    return {
      update(updatedProps) {
        props = updatedProps as TProps
        render()
      },
      destroy() {
        root?.unmount()
        root = null
      },
    }
  }
}
