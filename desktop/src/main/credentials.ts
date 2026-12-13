const SERVICE_NAME = 'RemoteLink'

export class CredentialStore {
  private keytar: typeof import('keytar') | null = null

  private async getKeytar() {
    if (!this.keytar) {
      try {
        this.keytar = await import('keytar')
      } catch {
        return null
      }
    }
    return this.keytar
  }

  async save(key: string, value: string): Promise<void> {
    const kt = await this.getKeytar()
    if (kt) {
      await kt.setPassword(SERVICE_NAME, key, value)
    } else {
      process.env[`RL_CRED_${key}`] = value
    }
  }

  async load(key: string): Promise<string | null> {
    const kt = await this.getKeytar()
    if (kt) {
      return kt.getPassword(SERVICE_NAME, key)
    }
    return process.env[`RL_CRED_${key}`] ?? null
  }

  async delete(key: string): Promise<void> {
    const kt = await this.getKeytar()
    if (kt) {
      await kt.deletePassword(SERVICE_NAME, key)
    } else {
      delete process.env[`RL_CRED_${key}`]
    }
  }
}
