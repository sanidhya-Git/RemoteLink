/// <reference types="vite/client" />

import type { API } from '../../preload/index'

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
