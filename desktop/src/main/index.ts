import { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, dialog, desktopCapturer } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { CredentialStore } from './credentials'
import { createWindow } from './window'
import * as input from './input'
import { initUpdater, checkForUpdates, installUpdate } from './updater'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let credentials: CredentialStore | null = null

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.remotelink.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  credentials = new CredentialStore()

  mainWindow = createWindow()

  setupIpcHandlers()
  setupTray()
  initUpdater(mainWindow)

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
    app.quit()
  }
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
      title: 'Select File',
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

  // Screen capture source list (used as fallback; primary path uses setDisplayMediaRequestHandler)
  ipcMain.handle('desktop:get-sources', async () => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 320, height: 180 },
      })
      return {
        success: true,
        data: sources.map((s) => ({
          id: s.id,
          name: s.name,
          thumbnail: s.thumbnail.toDataURL(),
        })),
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // Input injection — called from renderer during a remote session (host role)
  ipcMain.handle('input:mouse-move', (_e, x: number, y: number) => {
    input.mouseMove(x, y)
    return { success: true }
  })
  ipcMain.handle('input:mouse-down', (_e, button: string) => {
    input.mouseDown(button)
    return { success: true }
  })
  ipcMain.handle('input:mouse-up', (_e, button: string) => {
    input.mouseUp(button)
    return { success: true }
  })
  ipcMain.handle('input:mouse-click', (_e, button: string) => {
    input.mouseClick(button)
    return { success: true }
  })
  ipcMain.handle('input:key-tap', (_e, key: string, modifiers: string[]) => {
    input.keyTap(key, modifiers)
    return { success: true }
  })
  ipcMain.handle('input:key-down', (_e, key: string) => {
    input.keyDown(key)
    return { success: true }
  })
  ipcMain.handle('input:key-up', (_e, key: string) => {
    input.keyUp(key)
    return { success: true }
  })
  ipcMain.handle('input:scroll', (_e, x: number, y: number) => {
    input.scrollMouse(x, y)
    return { success: true }
  })

  // Auto-updater
  ipcMain.handle('app:check-for-updates', () => {
    checkForUpdates()
    return { success: true }
  })
  ipcMain.handle('app:install-update', () => {
    installUpdate()
    return { success: true }
  })
}
