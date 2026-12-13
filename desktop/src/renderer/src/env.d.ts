/// <reference types="vite/client" />

// API type is inlined here (not imported from preload) so this declaration
// compiles in both the Electron renderer context and the Vercel web build,
// where the preload module and the electron package are not present.
type ApiResult<T = void> = { success: boolean; data?: T; error?: string }

type API = {
  credentials: {
    save: (key: string, value: string) => Promise<ApiResult>
    load: (key: string) => Promise<ApiResult<string | null>>
    delete: (key: string) => Promise<ApiResult>
  }
  dialog: {
    openFile: () => Promise<ApiResult<string | null>>
  }
  shell: {
    openExternal: (url: string) => Promise<ApiResult>
  }
  app: {
    getVersion: () => Promise<ApiResult<string>>
    checkForUpdates: () => Promise<ApiResult>
    installUpdate: () => Promise<ApiResult>
  }
  window: {
    minimize: () => Promise<ApiResult>
    maximize: () => Promise<ApiResult>
    close: () => Promise<ApiResult>
  }
  desktop: {
    getSources: () => Promise<ApiResult<Array<{ id: string; name: string; thumbnail: string }>>>
  }
  input: {
    mouseMove: (x: number, y: number) => Promise<ApiResult>
    mouseDown: (button: string) => Promise<ApiResult>
    mouseUp: (button: string) => Promise<ApiResult>
    mouseClick: (button: string) => Promise<ApiResult>
    keyTap: (key: string, modifiers: string[]) => Promise<ApiResult>
    keyDown: (key: string) => Promise<ApiResult>
    keyUp: (key: string) => Promise<ApiResult>
    scroll: (x: number, y: number) => Promise<ApiResult>
  }
}

declare global {
  interface Window {
    api: API
    electron: {
      ipcRenderer: {
        invoke(channel: string, ...args: unknown[]): Promise<unknown>
        on(channel: string, listener: (...args: unknown[]) => void): void
        removeListener(channel: string, listener: (...args: unknown[]) => void): void
      }
    }
  }
}

// export {} makes this a module file so declare global correctly augments
// the Window interface across the entire compilation.
export {}
