import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  credentials: {
    save: (key: string, value: string) => ipcRenderer.invoke('credentials:save', key, value),
    load: (key: string) => ipcRenderer.invoke('credentials:load', key),
    delete: (key: string) => ipcRenderer.invoke('credentials:delete', key),
  },
  dialog: {
    openFile: () => ipcRenderer.invoke('dialog:open-file'),
  },
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:open-external', url),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:get-version'),
    checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
    installUpdate: () => ipcRenderer.invoke('app:install-update'),
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },
  desktop: {
    getSources: () => ipcRenderer.invoke('desktop:get-sources'),
  },
  input: {
    mouseMove: (x: number, y: number) => ipcRenderer.invoke('input:mouse-move', x, y),
    mouseDown: (button: string) => ipcRenderer.invoke('input:mouse-down', button),
    mouseUp: (button: string) => ipcRenderer.invoke('input:mouse-up', button),
    mouseClick: (button: string) => ipcRenderer.invoke('input:mouse-click', button),
    keyTap: (key: string, modifiers: string[]) => ipcRenderer.invoke('input:key-tap', key, modifiers),
    keyDown: (key: string) => ipcRenderer.invoke('input:key-down', key),
    keyUp: (key: string) => ipcRenderer.invoke('input:key-up', key),
    scroll: (x: number, y: number) => ipcRenderer.invoke('input:scroll', x, y),
  },
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}

export type API = typeof api
