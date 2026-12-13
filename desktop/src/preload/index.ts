import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  rustdesk: {
    getId: () => ipcRenderer.invoke('rustdesk:get-id'),
    startServer: () => ipcRenderer.invoke('rustdesk:start-server'),
    setPassword: (password: string) => ipcRenderer.invoke('rustdesk:set-password', password),
    connect: (hostId: string, password: string, serverHost: string) =>
      ipcRenderer.invoke('rustdesk:connect', hostId, password, serverHost),
    configureServer: (serverHost: string) =>
      ipcRenderer.invoke('rustdesk:configure-server', serverHost),
    isInstalled: () => ipcRenderer.invoke('rustdesk:is-installed'),
    getPath: () => ipcRenderer.invoke('rustdesk:get-path'),
    setPath: (path: string) => ipcRenderer.invoke('rustdesk:set-path', path),
  },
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
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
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
