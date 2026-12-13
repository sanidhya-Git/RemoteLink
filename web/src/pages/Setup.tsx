import { useState } from 'react'
import { Monitor, Info } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'

export default function Setup() {
  const { setDevice, setToken, settings, setSettings } = useStore()

  const [deviceName, setDeviceName] = useState(settings.deviceName || '')
  const [rustdeskId, setRustdeskId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleRegister() {
    if (!deviceName.trim() || !rustdeskId.trim()) {
      setError('Please fill in all fields')
      return
    }

    setLoading(true)
    setError('')

    try {
      setSettings({ deviceName: deviceName.trim() })

      const baseUrl = settings.backendUrl
      const response = await fetch(`${baseUrl}/api/devices/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: deviceName.trim(),
          rustdeskId: rustdeskId.trim(),
          platform: 'web',
        }),
      })

      const result = await response.json()

      if (!result.success) {
        setError(result.error || 'Registration failed')
        return
      }

      await window.api.credentials.save('deviceToken', result.data.token)
      setToken(result.data.token)
      setDevice(result.data.device)
    } catch {
      setError('Cannot connect to the backend. Check your network connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-8 bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600">
            <Monitor className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-100">Set Up RemoteLink</h1>
          <p className="mt-1 text-sm text-slate-400">Register this browser as a device</p>
        </div>

        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-300">Web client — limited functionality</p>
              <p className="text-xs text-blue-400/80 mt-1">
                The web client can manage devices and request connections. To <em>host</em> a remote
                desktop session you need the Windows desktop app. Remote desktop connections require
                RustDesk installed on the host machine.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
            <p className="text-xs text-red-400">{error}</p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Device Name</label>
            <input
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="e.g. My Browser, Work Chrome"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Your RustDesk ID
            </label>
            <input
              value={rustdeskId}
              onChange={(e) => setRustdeskId(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 123456789"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Open RustDesk on your Windows machine — your ID is shown on the main screen.
              Required to allow others to connect to you.
            </p>
          </div>
        </div>

        <button
          onClick={handleRegister}
          disabled={loading || !deviceName.trim() || !rustdeskId.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          {loading ? 'Registering...' : 'Register & Continue'}
        </button>
      </div>
    </div>
  )
}
