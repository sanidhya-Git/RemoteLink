import { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { RustDeskManager } from './rustdesk'
import { CredentialStore } from './credentials'
import { createWindow } from './window'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let rustdesk: RustDeskManager | null = null
let credentials: CredentialStore | null = null

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.remotelink.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  credentials = new CredentialStore()
  rustdesk = new RustDeskManager()

  mainWindow = createWindow()

  setupIpcHandlers()
  setupTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow()
    } else {
      mainWindow?.show()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    rustdesk?.cleanup()
  }
})

app.on('before-quit', () => {
  rustdesk?.cleanup()
})

function setupTray() {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open RemoteLink', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ])

  tray.setToolTip('RemoteLink')
  tray.setContextMenu(contextMenu)
  tray.on('double-click', () => mainWindow?.show())
}

function setupIpcHandlers() {
  ipcMain.handle('rustdesk:get-id', async () => {
    try {
      const id = await rustdesk!.getId()
      return { success: true, data: id }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('rustdesk:start-server', async () => {
    try {
      await rustdesk!.startServer()
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('rustdesk:set-password', async (_event, password: string) => {
    try {
      await rustdesk!.setPassword(password)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('rustdesk:connect', async (_event, hostId: string, password: string, serverHost: string) => {
    try {
      await rustdesk!.connect(hostId, password, serverHost)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('rustdesk:configure-server', async (_event, serverHost: string) => {
    try {
      await rustdesk!.configureServer(serverHost)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('rustdesk:is-installed', async () => {
    return { success: true, data: await rustdesk!.isInstalled() }
  })

  ipcMain.handle('rustdesk:get-path', () => {
    return { success: true, data: rustdesk!.getExecutablePath() }
  })

  ipcMain.handle('rustdesk:set-path', (_event, path: string) => {
    rustdesk!.setExecutablePath(path)
    return { success: true }
  })

  ipcMain.handle('credentials:save', async (_event, key: string, value: string) => {
    try {
      await credentials!.save(key, value)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('credentials:load', async (_event, key: string) => {
    try {
      const value = await credentials!.load(key)
      return { success: true, data: value }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('credentials:delete', async (_event, key: string) => {
    try {
      await credentials!.delete(key)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('dialog:open-file', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: 'Select RustDesk Executable',
      filters: [{ name: 'Executables', extensions: ['exe'] }],
      properties: ['openFile'],
    })
    return { success: true, data: result.filePaths[0] ?? null }
  })

  ipcMain.handle('shell:open-external', async (_event, url: string) => {
    await shell.openExternal(url)
    return { success: true }
  })

  ipcMain.handle('app:get-version', () => {
    return { success: true, data: app.getVersion() }
  })

  ipcMain.handle('window:minimize', () => mainWindow?.minimize())
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.handle('window:close', () => mainWindow?.hide())
}
