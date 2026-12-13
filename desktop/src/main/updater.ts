import { autoUpdater, UpdateInfo, ProgressInfo } from 'electron-updater'
import { BrowserWindow } from 'electron'
import { is } from '@electron-toolkit/utils'

let updateWindow: BrowserWindow | null = null

export function initUpdater(win: BrowserWindow): void {
  updateWindow = win

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  if (is.dev) {
    // In dev mode electron-updater looks for dev-app-update.yml instead of contacting GitHub
    autoUpdater.forceDevUpdateConfig = true
  }

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    updateWindow?.webContents.send('update:available', {
      version: info.version,
      releaseNotes: info.releaseNotes ?? null,
    })
  })

  autoUpdater.on('update-not-available', () => {
    updateWindow?.webContents.send('update:not-available')
  })

  autoUpdater.on('download-progress', (progress: ProgressInfo) => {
    updateWindow?.webContents.send('update:progress', {
      percent: Math.round(progress.percent),
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total,
    })
  })

  autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
    updateWindow?.webContents.send('update:downloaded', { version: info.version })
  })

  autoUpdater.on('error', (err: Error) => {
    updateWindow?.webContents.send('update:error', { message: err.message })
  })

  // Check on startup — wait 10 seconds so the app feels snappy first
  setTimeout(() => {
    autoUpdater.checkForUpdatesAndNotify().catch(() => {
      // Silently ignore network errors on startup
    })
  }, 10_000)
}

export function checkForUpdates(): void {
  autoUpdater.checkForUpdatesAndNotify().catch((err: Error) => {
    updateWindow?.webContents.send('update:error', { message: err.message })
  })
}

export function installUpdate(): void {
  autoUpdater.quitAndInstall(false, true)
}
