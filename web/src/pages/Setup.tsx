import { useState } from 'react'
import { Monitor } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'

export default function Setup() {
  const { setDevice, setToken, settings, setSettings } = useStore()

  const [deviceName, setDeviceName] = useState(settings.deviceName || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleRegister() {
    if (!deviceName.trim()) {
      setError('Please enter a device name')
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

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
            <p className="text-xs text-red-400">{error}</p>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">Device Name</label>
          <input
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
            placeholder="e.g. My Browser, Work Chrome"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
          />
        </div>

        <button
          onClick={handleRegister}
          disabled={loading || !deviceName.trim()}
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
