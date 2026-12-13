import { useEffect, useState } from 'react'
import { Lock, Shield, AlertTriangle, FileText, Eye, EyeOff } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { AuditLog } from '@remotelink/shared'

export default function Security() {
  const { device } = useStore()
  const api = useApi()
  const [unattendedAccess, setUnattendedAccess] = useState(false)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [showDetails, setShowDetails] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const [meRes, auditRes] = await Promise.all([
        api.getMe(),
        api.getAuditLog(50),
      ])
      if (meRes.success && meRes.data) {
        setUnattendedAccess((meRes.data as any).unattendedAccess ?? false)
      }
      if (auditRes.success) setAuditLogs(auditRes.data as AuditLog[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function toggleUnattendedAccess() {
    setToggling(true)
    try {
      const result = await api.updateMe({ unattendedAccess: !unattendedAccess })
      if (result.success) {
        setUnattendedAccess(!unattendedAccess)
      }
    } finally {
      setToggling(false)
    }
  }

  function formatAction(action: string): string {
    return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }

  function getActionColor(action: string): string {
    if (action.includes('revoked') || action.includes('rejected') || action.includes('terminated')) {
      return 'text-red-400'
    }
    if (action.includes('approved') || action.includes('granted') || action.includes('established')) {
      return 'text-emerald-400'
    }
    if (action.includes('requested') || action.includes('generated')) {
      return 'text-amber-400'
    }
    return 'text-slate-400'
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Security</h1>
        <p className="text-sm text-slate-400">Control access and review activity</p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Shield className="h-4 w-4 text-brand-400" />
          Access Control
        </h2>

        <div className="flex items-center justify-between p-4 rounded-lg border border-slate-700 bg-slate-800/50">
          <div>
            <p className="text-sm font-medium text-slate-200">Unattended Access</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Allow authorized devices to connect without your approval
            </p>
          </div>
          <button
            onClick={toggleUnattendedAccess}
            disabled={toggling}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              unattendedAccess ? 'bg-brand-600' : 'bg-slate-700'
            } disabled:opacity-50`}
          >
            <div
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                unattendedAccess ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {unattendedAccess && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-400">
              Unattended access is enabled. Authorized devices can connect to your computer
              even when you are not present. Ensure you trust all authorized devices.
            </p>
          </div>
        )}

        <div className="p-4 rounded-lg border border-slate-700 bg-slate-800/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-200">Disable All Remote Access</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Temporarily block all incoming connection requests
              </p>
            </div>
            <button className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20 transition-colors">
              Coming Soon
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <FileText className="h-4 w-4 text-brand-400" />
            Audit Log
          </h2>
          <span className="text-xs text-slate-500">{auditLogs.length} events</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        ) : auditLogs.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-8">No audit events yet</p>
        ) : (
          <div className="space-y-1 max-h-80 overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 rounded-lg p-2 hover:bg-slate-800/50 transition-colors cursor-pointer"
                onClick={() => setShowDetails(showDetails === log.id ? null : log.id)}
              >
                <div className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-600" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-medium ${getActionColor(log.action)}`}>
                      {formatAction(log.action)}
                    </span>
                    <span className="flex-shrink-0 text-[10px] text-slate-600">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {showDetails === log.id && log.details && (
                    <p className="mt-0.5 text-xs text-slate-500">{log.details}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
