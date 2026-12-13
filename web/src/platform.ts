/**
 * Browser-compatible polyfill for the Electron preload bridge (window.api).
 *
 * When React components call window.api.credentials.*, window.api.dialog.*,
 * etc., they hit these implementations instead of the Electron IPC bridge.
 *
 * Rules:
 *  - Credentials  → localStorage (token survives page reload)
 *  - Window controls → no-ops
 *  - shell.openExternal → window.open
 *  - desktop/input → not available in browser
 */

type ApiResult<T = undefined> = T extends undefined
  ? { success: boolean; error?: string }
  : { success: boolean; data?: T; error?: string }

const noop = async (): Promise<ApiResult> => ({ success: false, error: 'Not available in browser' })

const browserApi = {
  credentials: {
    save: async (key: string, value: string): Promise<ApiResult> => {
      try {
        localStorage.setItem(`remotelink:${key}`, value)
        return { success: true }
      } catch {
        return { success: false, error: 'localStorage unavailable' }
      }
    },
    load: async (key: string): Promise<ApiResult<string | null>> => {
      return { success: true, data: localStorage.getItem(`remotelink:${key}`) }
    },
    delete: async (key: string): Promise<ApiResult> => {
      localStorage.removeItem(`remotelink:${key}`)
      return { success: true }
    },
  },

  dialog: {
    openFile: async (): Promise<ApiResult<string | null>> => ({ success: true, data: null }),
  },

  shell: {
    openExternal: async (url: string): Promise<ApiResult> => {
      window.open(url, '_blank', 'noopener,noreferrer')
      return { success: true }
    },
  },

  app: {
    getVersion: async (): Promise<ApiResult<string>> => ({ success: true, data: '1.0.0-web' }),
    checkForUpdates: noop,
    installUpdate: noop,
  },

  window: {
    minimize: noop,
    maximize: noop,
    close: noop,
  },

  // Screen capture is not available in a browser context
  desktop: {
    getSources: async (): Promise<ApiResult<Array<{ id: string; name: string; thumbnail: string }>>> => ({
      success: false,
      error: 'Screen capture not available in browser',
      data: [],
    }),
  },

  // Input injection is not available in a browser context
  input: {
    mouseMove: noop,
    mouseDown: noop,
    mouseUp: noop,
    mouseClick: noop,
    keyTap: noop,
    keyDown: noop,
    keyUp: noop,
    scroll: noop,
  },
}

// Attach to window so all renderer components find it at window.api.*
;(window as unknown as Record<string, unknown>).api = browserApi

export type { browserApi as BrowserApi }
