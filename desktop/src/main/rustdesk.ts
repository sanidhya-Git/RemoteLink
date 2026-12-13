import { spawn, execFile } from 'child_process'
import { existsSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import { promisify } from 'util'
import os from 'os'

const execFileAsync = promisify(execFile)

const DEFAULT_PATHS = [
  'C:\\Program Files\\RustDesk\\rustdesk.exe',
  'C:\\Program Files (x86)\\RustDesk\\rustdesk.exe',
  join(os.homedir(), 'AppData', 'Local', 'Programs', 'RustDesk', 'rustdesk.exe'),
]

export class RustDeskManager {
  private execPath: string
  private serverProcess: ReturnType<typeof spawn> | null = null

  constructor() {
    this.execPath = this.detectPath()
  }

  private detectPath(): string {
    for (const p of DEFAULT_PATHS) {
      if (existsSync(p)) return p
    }
    return DEFAULT_PATHS[0]
  }

  getExecutablePath(): string {
    return this.execPath
  }

  setExecutablePath(path: string): void {
    this.execPath = path
  }

  async isInstalled(): Promise<boolean> {
    return existsSync(this.execPath)
  }

  async getId(): Promise<string> {
    if (!(await this.isInstalled())) {
      throw new Error(`RustDesk not found at: ${this.execPath}`)
    }

    const { stdout } = await execFileAsync(this.execPath, ['--get-id'], {
      timeout: 10000,
    })

    const id = stdout.trim().replace(/[^0-9]/g, '')
    if (!id || id.length < 6) {
      throw new Error(`Failed to get RustDesk ID. Output: "${stdout.trim()}"`)
    }

    return id
  }

  async setPassword(password: string): Promise<void> {
    if (!(await this.isInstalled())) {
      throw new Error(`RustDesk not found at: ${this.execPath}`)
    }

    await execFileAsync(this.execPath, ['--password', password], { timeout: 10000 })
  }

  async configureServer(serverHost: string): Promise<void> {
    const configDir = join(
      process.env.APPDATA || os.homedir(),
      'RustDesk',
      'config'
    )

    mkdirSync(configDir, { recursive: true })

    const configPath = join(configDir, 'RustDesk.toml')
    const config = `[options]
custom-rendezvous-server = "${serverHost}"
relay-server = "${serverHost}"
api-server = ""
key = ""
`
    writeFileSync(configPath, config, 'utf-8')
  }

  async startServer(): Promise<void> {
    if (!(await this.isInstalled())) {
      throw new Error(`RustDesk not found at: ${this.execPath}`)
    }

    if (this.serverProcess) {
      return
    }

    this.serverProcess = spawn(this.execPath, ['--server'], {
      detached: false,
      stdio: 'ignore',
    })

    this.serverProcess.on('exit', (code) => {
      console.log(`RustDesk server exited with code ${code}`)
      this.serverProcess = null
    })

    this.serverProcess.on('error', (err) => {
      console.error('RustDesk server error:', err)
      this.serverProcess = null
    })

    await new Promise((resolve) => setTimeout(resolve, 2000))
  }

  async connect(hostId: string, password: string, serverHost?: string): Promise<void> {
    if (!(await this.isInstalled())) {
      throw new Error(`RustDesk not found at: ${this.execPath}`)
    }

    if (serverHost) {
      await this.configureServer(serverHost)
    }

    const args = ['--connect', hostId]
    if (password) {
      args.push('--password', password)
    }

    const child = spawn(this.execPath, args, {
      detached: true,
      stdio: 'ignore',
    })

    child.unref()
  }

  cleanup(): void {
    if (this.serverProcess) {
      this.serverProcess.kill()
      this.serverProcess = null
    }
  }
}
