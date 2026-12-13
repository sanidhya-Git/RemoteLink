/**
 * Browser-compatible polyfill for the Electron preload bridge (window.api).
 *
 * When React components call window.api.rustdesk.*, window.api.credentials.*,
 * window.api.dialog.*, etc., they hit these implementations instead of the
 * Electron IPC bridge.
 *
 * Rules:
 *  - Credentials  → localStorage (token survives page reload)
 *  - RustDesk ops → silent no-ops with { success: false } so the UI degrades
 *    gracefully (shows "RustDesk not installed" state, manual ID entry works)
 *  - Window controls → no-ops
 *  - shell.openExternal → window.open
 */

type ApiResult<T = undefined> = T extends undefined
  ? { success: boolean; error?: string }
  : { success: boolean; data?: T; error?: string }

const noop = async (): Promise<ApiResult> => ({ success: false, error: 'Not available in browser' })

const browserApi = {
  rustdesk: {
    isInstalled: async (): Promise<ApiResult<boolean>> => ({ success: true, data: false }),
    getId: async (): Promise<ApiResult<string>> => ({
      success: false,
      error: 'RustDesk is not available in browser — enter your ID manually',
    }),
    startServer: noop,
    setPassword: async (_password: string): Promise<ApiResult> => ({ success: true }),
    connect: async (_hostId: string, _password: string, _serverHost: string): Promise<ApiResult> => {
      // Real RustDesk connection is not possible from the browser.
      // The web Connect page shows the host ID + password for manual use.
      return { success: true }
    },
    configureServer: async (_serverHost: string): Promise<ApiResult> => ({ success: true }),
    getPath: async (): Promise<ApiResult<string>> => ({ success: true, data: '' }),
    setPath: async (_path: string): Promise<ApiResult> => ({ success: true }),
  },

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
  },

  window: {
    minimize: noop,
    maximize: noop,
    close: noop,
  },
}

// Attach to window so all renderer components find it at window.api.*
;(window as unknown as Record<string, unknown>).api = browserApi

export type { browserApi as BrowserApi }
