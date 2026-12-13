import { useState } from 'react'
import { Monitor, Check, X, Shield } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { PairingRequest, ApproveConnectionResponse } from '@remotelink/shared'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'

interface Props {
  request: PairingRequest
}

export default function PairingRequestModal({ request }: Props) {
  const { removePendingRequest } = useStore()
  const api = useApi()
  const navigate = useNavigate()
  const [rememberDevice, setRememberDevice] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleApprove() {
    setLoading(true)
    try {
      const result = await api.approveConnection(request.requestId, rememberDevice, request.clientName)
      removePendingRequest(request.requestId)
      // Navigate to RemoteDesktop as host — screen capture starts there
      const data = result.data as ApproveConnectionResponse | undefined
      if (result.success && data?.sessionId) {
        navigate(`/remote-desktop/${data.sessionId}?role=host`)
      }
    } catch (err) {
      console.error('Approve failed:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleReject() {
    setLoading(true)
    try {
      await api.rejectConnection(request.requestId)
      removePendingRequest(request.requestId)
    } catch (err) {
      console.error('Reject failed:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="border-b border-slate-700 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20">
              <Monitor className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-100">Connection Request</h2>
              <p className="text-xs text-slate-400">A device wants to access your screen</p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
            <div className="flex items-center gap-3">
              <Monitor className="h-8 w-8 text-brand-400" />
              <div>
                <p className="font-medium text-slate-100">{request.clientName}</p>
                <p className="text-xs text-slate-400">
                  {request.clientPlatform} · {new Date(request.requestedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="sr-only"
              />
              <div
                className={`h-5 w-5 rounded border-2 flex items-center justify-center transition-colors ${
                  rememberDevice
                    ? 'border-brand-500 bg-brand-600'
                    : 'border-slate-600 bg-slate-800'
                }`}
              >
                {rememberDevice && <Check className="h-3 w-3 text-white" />}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-200">Remember this device</p>
              <p className="text-xs text-slate-500">Allow future connections without approval</p>
            </div>
          </label>

          <div className="rounded-lg bg-slate-800/30 border border-slate-700/50 p-3 flex gap-2">
            <Shield className="h-4 w-4 text-brand-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-slate-400">
              Approving grants this device access to your screen. Remote streaming will be established
              automatically. You can disconnect at any time from the Active Sessions panel.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-700 p-4 flex gap-3">
          <button
            onClick={handleReject}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-800 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            <X className="h-4 w-4" />
            Reject
          </button>
          <button
            onClick={handleApprove}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-500 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {loading ? 'Approving...' : 'Approve'}
          </button>
        </div>
      </div>
    </div>
  )
}
