import { useState, useEffect, useRef } from 'react'
import { Cable, ArrowRight, Loader2, CheckCircle2, XCircle, Clock, Copy, ExternalLink } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'
import { useApi } from '@renderer/hooks/useApi'
import type { PairingStatusResponse } from '@remotelink/shared'

type Status = 'idle' | 'requesting' | 'waiting' | 'approved' | 'rejected' | 'error'

interface ConnectionInfo {
  rustdeskHostId: string
  rustdeskPassword: string
  serverHost: string
}

export default function Connect() {
  const { device } = useStore()
  const api = useApi()
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [requestId, setRequestId] = useState<string | null>(null)
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(null)
  const [copied, setCopied] = useState<'id' | 'pass' | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Poll for approval while waiting
  useEffect(() => {
    if (status !== 'waiting' || !requestId) return

    async function poll() {
      try {
        const result = await api.getPairingStatus(requestId!)
        if (!result.success || !result.data) return

        const data = result.data as PairingStatusResponse
        if (data.status === 'approved' && data.connectionInfo) {
          setConnectionInfo(data.connectionInfo)
          setStatus('approved')
        } else if (data.status === 'rejected') {
          setStatus('rejected')
        }
      } catch {
        // network blip — keep polling
      }
    }

    poll()
    pollRef.current = setInterval(poll, 2500)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [status, requestId])

  async function handleConnect() {
    const trimmed = code.replace(/\s/g, '')
    if (trimmed.length !== 6 || !/^\d{6}$/.test(trimmed)) {
      setErrorMsg('Please enter a valid 6-digit code')
      return
    }

    setStatus('requesting')
    setErrorMsg('')

    try {
      const result = await api.requestConnection(trimmed, device!.name, device!.rustdeskId || 'web-client')

      if (!result.success) {
        setErrorMsg(result.error || 'Failed to send connection request')
        setStatus('error')
        return
      }

      setRequestId(result.data?.requestId ?? null)
      setStatus('waiting')
    } catch {
      setErrorMsg('Could not reach the server. Check your connection.')
      setStatus('error')
    }
  }

  function handleCodeInput(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 6)
    setCode(digits)
    if (errorMsg) setErrorMsg('')
  }

  function reset() {
    setCode('')
    setStatus('idle')
    setErrorMsg('')
    setRequestId(null)
    setConnectionInfo(null)
    if (pollRef.current) clearInterval(pollRef.current)
  }

  async function copyToClipboard(text: string, field: 'id' | 'pass') {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(field)
      setTimeout(() => setCopied(null), 2000)
    } catch {}
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Connect to PC</h1>
        <p className="text-sm text-slate-400">Enter the pairing code from the host computer</p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        {status === 'idle' || status === 'error' ? (
          <div className="space-y-5">
            <div className="text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/20">
                <Cable className="h-8 w-8 text-brand-400" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100">Enter Pairing Code</h2>
              <p className="mt-1 text-sm text-slate-400">
                Ask the host to generate a code in RemoteLink
              </p>
            </div>

            <div>
              <input
                value={code}
                onChange={(e) => handleCodeInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && handleConnect()}
                placeholder="000000"
                maxLength={6}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-4 text-center text-4xl font-mono font-bold tracking-[0.4em] text-slate-100 placeholder-slate-700 focus:border-brand-500 focus:outline-none"
                autoFocus
              />
              {errorMsg && (
                <p className="mt-2 text-center text-xs text-red-400">{errorMsg}</p>
              )}
            </div>

            <button
              onClick={handleConnect}
              disabled={code.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Connect
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-4 space-y-2">
              <p className="text-xs font-medium text-slate-300">How it works:</p>
              <ol className="space-y-1.5 text-xs text-slate-400 list-decimal list-inside">
                <li>Ask the host to open RemoteLink → My Devices → Generate Pairing Code</li>
                <li>Enter the 6-digit code shown on their screen</li>
                <li>The host must approve your connection request</li>
                <li>You will receive their RustDesk ID and password to connect manually</li>
              </ol>
            </div>
          </div>
        ) : status === 'requesting' ? (
          <div className="py-12 text-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-brand-400 mx-auto" />
            <p className="font-medium text-slate-200">Sending connection request...</p>
            <p className="text-sm text-slate-400">Validating pairing code</p>
          </div>
        ) : status === 'waiting' ? (
          <div className="py-12 text-center space-y-4">
            <div className="relative mx-auto h-16 w-16">
              <div className="absolute inset-0 rounded-full border-4 border-amber-500/20" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-amber-500" />
              <Clock className="absolute inset-0 m-auto h-7 w-7 text-amber-400" />
            </div>
            <p className="font-medium text-slate-200">Waiting for host approval...</p>
            <p className="text-sm text-slate-400">
              The host will see a notification to approve your request
            </p>
            <p className="text-xs text-slate-500">Checking for approval every few seconds</p>
            <button
              onClick={reset}
              className="text-xs text-slate-500 hover:text-slate-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : status === 'approved' && connectionInfo ? (
          <div className="py-6 space-y-6">
            <div className="text-center space-y-2">
              <CheckCircle2 className="h-14 w-14 text-emerald-400 mx-auto" />
              <p className="font-medium text-slate-200">Connection approved!</p>
              <p className="text-sm text-slate-400">
                Open RustDesk and connect using the credentials below
              </p>
            </div>

            <div className="space-y-3">
              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-slate-400">Host RustDesk ID</p>
                  <button
                    onClick={() => copyToClipboard(connectionInfo.rustdeskHostId, 'id')}
                    className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <Copy className="h-3 w-3" />
                    {copied === 'id' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="text-xl font-mono font-bold text-slate-100 tracking-wider">
                  {connectionInfo.rustdeskHostId}
                </p>
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-800 p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-slate-400">One-time Password</p>
                  <button
                    onClick={() => copyToClipboard(connectionInfo.rustdeskPassword, 'pass')}
                    className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <Copy className="h-3 w-3" />
                    {copied === 'pass' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="text-xl font-mono font-bold text-slate-100 tracking-wider">
                  {connectionInfo.rustdeskPassword}
                </p>
              </div>

              {connectionInfo.serverHost && (
                <div className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
                  <p className="text-xs text-slate-500">
                    RustDesk server: <span className="text-slate-400">{connectionInfo.serverHost}</span>
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => window.api.shell.openExternal('rustdesk://')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Open RustDesk
            </button>

            <button
              onClick={reset}
              className="w-full text-xs text-slate-500 hover:text-slate-400 transition-colors"
            >
              Connect to another device
            </button>
          </div>
        ) : (
          <div className="py-12 text-center space-y-4">
            <XCircle className="h-16 w-16 text-red-400 mx-auto" />
            <p className="font-medium text-slate-200">Connection rejected</p>
            <p className="text-sm text-slate-400">The host declined your connection request</p>
            <button
              onClick={reset}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
