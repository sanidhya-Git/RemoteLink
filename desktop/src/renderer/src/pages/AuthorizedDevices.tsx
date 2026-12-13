import { useEffect, useState } from 'react'
import { ShieldCheck, Trash2, RefreshCw, Monitor, AlertTriangle } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { AuthorizedDevice } from '@remotelink/shared'

export default function AuthorizedDevices() {
  const { setAuthorizedDevices, authorizedDevices } = useStore()
  const api = useApi()
  const [loading, setLoading] = useState(true)
  const [revoking, setRevoking] = useState<string | null>(null)
  const [revokingAll, setRevokingAll] = useState(false)
  const [showRevokeAll, setShowRevokeAll] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const result = await api.getAuthorizedDevices()
      if (result.success) setAuthorizedDevices(result.data as AuthorizedDevice[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function revoke(id: string) {
    setRevoking(id)
    try {
      const result = await api.revokeAuthorization(id)
      if (result.success) {
        setAuthorizedDevices(authorizedDevices.filter((d) => d.id !== id))
      }
    } finally {
      setRevoking(null)
    }
  }

  async function revokeAll() {
    setRevokingAll(true)
    try {
      const result = await api.revokeAll()
      if (result.success) {
        setAuthorizedDevices([])
        setShowRevokeAll(false)
      }
    } finally {
      setRevokingAll(false)
    }
  }

  const activeDevices = authorizedDevices.filter((d) => d.isActive)
  const revokedDevices = authorizedDevices.filter((d) => !d.isActive)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Authorized Devices</h1>
          <p className="text-sm text-slate-400">Devices with saved access to this computer</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-700 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {activeDevices.length > 0 && (
            <button
              onClick={() => setShowRevokeAll(true)}
              className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Revoke All
            </button>
          )}
        </div>
      </div>

      {showRevokeAll && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-300">Revoke all device access?</p>
              <p className="text-xs text-red-400/80 mt-1">
                This will immediately terminate all active sessions and prevent future reconnections.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={revokeAll}
                  disabled={revokingAll}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 transition-colors disabled:opacity-50"
                >
                  {revokingAll && <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  {revokingAll ? 'Revoking...' : 'Revoke All Access'}
                </button>
                <button
                  onClick={() => setShowRevokeAll(false)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : activeDevices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900 p-12 text-center">
          <ShieldCheck className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-400">No authorized devices</p>
          <p className="text-sm text-slate-500 mt-1">
            Devices will appear here when you approve a connection with "Remember this device"
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeDevices.map((device) => (
            <div
              key={device.id}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/20">
                    <Monitor className="h-5 w-5 text-brand-400" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-100">{device.clientName}</p>
                    <p className="text-xs text-slate-500">
                      RustDesk ID: {device.clientRustdeskId}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => revoke(device.id)}
                  disabled={revoking === device.id}
                  className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                >
                  {revoking === device.id ? (
                    <div className="h-3 w-3 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                  Revoke Access
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3">
                <div>
                  <p className="text-[10px] text-slate-500">Authorized</p>
                  <p className="text-xs text-slate-300">
                    {new Date(device.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Last Connected</p>
                  <p className="text-xs text-slate-300">
                    {device.lastConnectedAt
                      ? new Date(device.lastConnectedAt).toLocaleDateString()
                      : 'Never'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Status</p>
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Active
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {revokedDevices.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-medium text-slate-500">Revoked Devices</h2>
          <div className="space-y-2">
            {revokedDevices.map((device) => (
              <div
                key={device.id}
                className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 opacity-60"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-400 line-through">{device.clientName}</span>
                  </div>
                  <span className="text-xs text-slate-600">
                    Revoked {device.revokedAt ? new Date(device.revokedAt).toLocaleDateString() : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
