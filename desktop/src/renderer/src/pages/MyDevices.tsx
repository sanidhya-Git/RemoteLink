import { useEffect, useState } from 'react'
import { Monitor, RefreshCw, Copy, Hash, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { GeneratePairingCodeResponse } from '@remotelink/shared'

export default function MyDevices() {
  const { device, rustdeskInstalled } = useStore()
  const api = useApi()
  const [pairingCode, setPairingCode] = useState<GeneratePairingCodeResponse | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [serverStarted, setServerStarted] = useState(false)
  const [startingServer, setStartingServer] = useState(false)

  useEffect(() => {
    if (!pairingCode) return

    const expiry = new Date(pairingCode.expiresAt).getTime()
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.round((expiry - Date.now()) / 1000))
      setTimeLeft(remaining)
      if (remaining === 0) {
        setPairingCode(null)
        clearInterval(tick)
      }
    }, 1000)

    return () => clearInterval(tick)
  }, [pairingCode])

  async function generateCode() {
    setGenerating(true)
    try {
      const result = await api.generatePairingCode()
      if (result.success && result.data) {
        setPairingCode(result.data as GeneratePairingCodeResponse)
        const expiry = new Date((result.data as GeneratePairingCodeResponse).expiresAt).getTime()
        setTimeLeft(Math.round((expiry - Date.now()) / 1000))
      }
    } finally {
      setGenerating(false)
    }
  }

  async function startRustDeskServer() {
    setStartingServer(true)
    try {
      const result = await window.api.rustdesk.startServer()
      if (result.success) setServerStarted(true)
    } finally {
      setStartingServer(false)
    }
  }

  function copyCode() {
    if (pairingCode) {
      navigator.clipboard.writeText(pairingCode.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function formatTime(s: number) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const progressPct = pairingCode
    ? (timeLeft / ((new Date(pairingCode.expiresAt).getTime() - Date.now() + timeLeft * 1000) / 1000)) * 100
    : 0

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">My Devices</h1>
        <p className="text-sm text-slate-400">Manage this device and generate pairing codes</p>
      </div>

      {!rustdeskInstalled && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-300">RustDesk not detected</p>
            <p className="text-xs text-amber-400/80 mt-1">
              Install RustDesk to enable remote desktop. Without it, only the pairing flow works.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-500/20">
            <Monitor className="h-7 w-7 text-brand-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-100">{device?.name}</h2>
            <p className="text-sm text-slate-400">{device?.platform} · Registered</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="rounded-lg bg-slate-800 p-3">
            <p className="text-xs text-slate-500 mb-1">RustDesk ID</p>
            <p className="text-sm font-mono font-medium text-slate-200">{device?.rustdeskId}</p>
          </div>
          <div className="rounded-lg bg-slate-800 p-3">
            <p className="text-xs text-slate-500 mb-1">Platform</p>
            <p className="text-sm font-medium text-slate-200 capitalize">{device?.platform}</p>
          </div>
          <div className="rounded-lg bg-slate-800 p-3">
            <p className="text-xs text-slate-500 mb-1">Registered</p>
            <p className="text-sm text-slate-200">
              {device?.createdAt ? new Date(device.createdAt).toLocaleDateString() : '—'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-800 p-3">
            <p className="text-xs text-slate-500 mb-1">Last Active</p>
            <p className="text-sm text-slate-200">
              {device?.lastSeenAt ? new Date(device.lastSeenAt).toLocaleDateString() : 'Just now'}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={startRustDeskServer}
            disabled={startingServer || serverStarted}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            {serverStarted ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Server Running
              </>
            ) : startingServer ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
                Starting...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Start RustDesk Server
              </>
            )}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-200">Pairing Code</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate a 6-digit code for another PC to connect
            </p>
          </div>
          <Hash className="h-5 w-5 text-slate-500" />
        </div>

        {pairingCode ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-800 p-6 text-center">
              <div className="text-5xl font-mono font-bold tracking-[0.3em] text-slate-100">
                {pairingCode.code}
              </div>
              <p className="mt-3 text-sm text-slate-400">
                Share this code with the person who wants to connect
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Expires in</span>
                <span className={timeLeft < 60 ? 'text-red-400 font-medium' : ''}>
                  {formatTime(timeLeft)}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
                <div
                  className={`h-full rounded-full transition-all ${
                    timeLeft < 60 ? 'bg-red-500' : 'bg-brand-500'
                  }`}
                  style={{ width: `${Math.max(0, progressPct)}%` }}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={copyCode}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 py-2.5 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <Copy className="h-4 w-4" />
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
              <button
                onClick={generateCode}
                disabled={generating}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
                New Code
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={generateCode}
            disabled={generating}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50"
          >
            {generating ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Hash className="h-4 w-4" />
            )}
            {generating ? 'Generating...' : 'Generate Pairing Code'}
          </button>
        )}
      </div>
    </div>
  )
}
