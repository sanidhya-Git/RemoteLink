import { useState, useEffect } from 'react'
import { Monitor, Server, AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
export default function Setup() {
  const { setDevice, setToken, settings, setSettings, setRustdeskInstalled, rustdeskInstalled } =
    useStore()
  const api = useApi()

  const [step, setStep] = useState<'check' | 'configure' | 'register'>('check')
  const [deviceName, setDeviceName] = useState(settings.deviceName || '')
  const [rustdeskId, setRustdeskId] = useState('')
  const [backendUrl, setBackendUrl] = useState(settings.backendUrl)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rustdeskPath, setRustdeskPath] = useState('')
  const [gettingId, setGettingId] = useState(false)

  useEffect(() => {
    checkRustdesk()
  }, [])

  async function checkRustdesk() {
    const pathResult = await window.api.rustdesk.getPath()
    setRustdeskPath(pathResult.data || '')

    const installed = await window.api.rustdesk.isInstalled()
    setRustdeskInstalled(installed.data ?? false)

    if (installed.data) {
      setStep('configure')
      getRustdeskId()
    }
  }

  async function getRustdeskId() {
    setGettingId(true)
    try {
      const result = await window.api.rustdesk.getId()
      if (result.success && result.data) {
        setRustdeskId(result.data)
      }
    } catch {
    } finally {
      setGettingId(false)
    }
  }

  async function handleBrowse() {
    const result = await window.api.dialog.openFile()
    if (result.data) {
      await window.api.rustdesk.setPath(result.data)
      setRustdeskPath(result.data)
      const installed = await window.api.rustdesk.isInstalled()
      setRustdeskInstalled(installed.data ?? false)
      if (installed.data) {
        setStep('configure')
        getRustdeskId()
      }
    }
  }

  async function handleRegister() {
    if (!deviceName.trim() || !rustdeskId.trim()) {
      setError('Please fill in all fields')
      return
    }

    setLoading(true)
    setError('')

    try {
      setSettings({ backendUrl, deviceName: deviceName.trim() })

      const response = await fetch(`${backendUrl}/api/devices/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: deviceName.trim(),
          rustdeskId: rustdeskId.trim(),
          platform: 'windows',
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

      await window.api.rustdesk.startServer()
    } catch (err) {
      setError(`Cannot connect to backend at ${backendUrl}. Is the server running?`)
    } finally {
      setLoading(false)
    }
  }

  if (step === 'check') {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600">
              <Monitor className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-100">Setup RemoteLink</h1>
            <p className="mt-1 text-sm text-slate-400">First, install RustDesk for screen sharing</p>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-300">RustDesk not found</p>
                <p className="text-xs text-amber-400/80 mt-1">
                  RustDesk must be installed to enable remote desktop functionality.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => window.api.shell.openExternal('https://github.com/rustdesk/rustdesk/releases/latest')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Download RustDesk
            </button>
            <button
              onClick={handleBrowse}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Browse for rustdesk.exe
            </button>
            <button
              onClick={() => { setRustdeskInstalled(true); setStep('configure') }}
              className="text-xs text-slate-500 hover:text-slate-400 transition-colors w-full text-center"
            >
              I already have it installed → continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600">
            <Server className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-100">Configure RemoteLink</h1>
          <p className="mt-1 text-sm text-slate-400">Set up your device to get started</p>
        </div>

        {rustdeskId && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <div>
              <p className="text-xs text-emerald-300 font-medium">RustDesk ID: {rustdeskId}</p>
              <p className="text-[10px] text-emerald-400/70">RustDesk detected and ready</p>
            </div>
          </div>
        )}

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
              placeholder="e.g. Home PC, Work Laptop"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">RustDesk ID</label>
            <div className="flex gap-2">
              <input
                value={rustdeskId}
                onChange={(e) => setRustdeskId(e.target.value)}
                placeholder="e.g. 123456789"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
              />
              <button
                onClick={getRustdeskId}
                disabled={gettingId}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs text-slate-400 hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                {gettingId ? '...' : 'Auto'}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Backend URL</label>
            <input
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="http://localhost:3001"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-brand-500 focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              URL of the RemoteLink backend server
            </p>
          </div>
        </div>

        <button
          onClick={handleRegister}
          disabled={loading || !deviceName.trim() || !rustdeskId.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : null}
          {loading ? 'Registering...' : 'Register & Continue'}
        </button>
      </div>
    </div>
  )
}
