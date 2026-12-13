/// <reference types="vite/client" />

// API type is inlined here (not imported from preload) so this declaration
// compiles in both the Electron renderer context and the Vercel web build,
// where the preload module and the electron package are not present.
type ApiResult<T = void> = { success: boolean; data?: T; error?: string }

type API = {
  rustdesk: {
    isInstalled: () => Promise<ApiResult<boolean>>
    getId: () => Promise<ApiResult<string>>
    startServer: () => Promise<ApiResult>
    setPassword: (password: string) => Promise<ApiResult>
    connect: (hostId: string, password: string, serverHost: string) => Promise<ApiResult>
    configureServer: (serverHost: string) => Promise<ApiResult>
    getPath: () => Promise<ApiResult<string>>
    setPath: (path: string) => Promise<ApiResult>
  }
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
  }
  window: {
    minimize: () => Promise<ApiResult>
    maximize: () => Promise<ApiResult>
    close: () => Promise<ApiResult>
  }
}

declare global {
  interface Window {
    api: API
    electron: {
      ipcRenderer: {
        invoke(channel: string, ...args: unknown[]): Promise<unknown>
      }
    }
  }
}

// export {} makes this a module file so declare global correctly augments
// the Window interface across the entire compilation.
export {}
