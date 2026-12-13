import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cable, ArrowRight, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'

type Status = 'idle' | 'requesting' | 'waiting' | 'approved' | 'rejected' | 'error'

export default function Connect() {
  const { device } = useStore()
  const api = useApi()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const requestIdRef = useRef<string | null>(null)

  // Poll for pairing approval while waiting
  useEffect(() => {
    if (status !== 'waiting') return
    let active = true

    async function poll() {
      if (!active || !requestIdRef.current) return
      try {
        const result = await api.getPairingStatus(requestIdRef.current)
        if (!active) return
        if (result.success && result.data) {
          if (result.data.status === 'approved' && result.data.sessionId) {
            setStatus('approved')
            navigate(`/remote-desktop/${result.data.sessionId}?role=client`, { replace: true })
          } else if (result.data.status === 'rejected') {
            setStatus('rejected')
          }
        }
      } catch {}
    }

    poll()
    const id = setInterval(poll, 3000)
    return () => { active = false; clearInterval(id) }
  }, [status])

  async function handleConnect() {
    const trimmed = code.replace(/\s/g, '')
    if (trimmed.length !== 6 || !/^\d{6}$/.test(trimmed)) {
      setErrorMsg('Please enter a valid 6-digit code')
      return
    }

    setStatus('requesting')
    setErrorMsg('')

    try {
      const result = await api.requestConnection(trimmed, device!.name)

      if (!result.success || !result.data) {
        setErrorMsg(result.error || 'Failed to send connection request')
        setStatus('error')
        return
      }

      requestIdRef.current = result.data.requestId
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
    requestIdRef.current = null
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
                <li>Remote screen sharing will begin automatically</li>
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
            <button
              onClick={reset}
              className="text-xs text-slate-500 hover:text-slate-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : status === 'approved' ? (
          <div className="py-12 text-center space-y-4">
            <CheckCircle2 className="h-16 w-16 text-emerald-400 mx-auto" />
            <p className="font-medium text-slate-200">Connection approved!</p>
            <p className="text-sm text-slate-400">Remote streaming session is being established...</p>
            <button
              onClick={reset}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Connect Again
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
