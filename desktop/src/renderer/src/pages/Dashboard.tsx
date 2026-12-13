import { useEffect, useState } from 'react'
import { Monitor, Activity, Shield, Clock, AlertCircle, RefreshCw } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { DashboardStats, AuditLog } from '@remotelink/shared'

export default function Dashboard() {
  const { device, pendingRequests, isConnectedToServer } = useStore()
  const api = useApi()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [statsRes, auditRes] = await Promise.all([
        api.getDashboard(),
        api.getAuditLog(10),
      ])
      if (statsRes.success) setStats(statsRes.data as DashboardStats)
      if (auditRes.success) setAuditLogs(auditRes.data as AuditLog[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const statCards = [
    {
      label: 'Authorized Devices',
      value: stats?.totalAuthorizedDevices ?? '—',
      icon: Shield,
      color: 'text-brand-400',
      bg: 'bg-brand-500/10',
    },
    {
      label: 'Active Sessions',
      value: stats?.activeSessions ?? '—',
      icon: Activity,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Total Sessions',
      value: stats?.totalSessions ?? '—',
      icon: Clock,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
    },
    {
      label: 'Pending Requests',
      value: pendingRequests.length,
      icon: AlertCircle,
      color: pendingRequests.length > 0 ? 'text-amber-400' : 'text-slate-500',
      bg: pendingRequests.length > 0 ? 'bg-amber-500/10' : 'bg-slate-800',
    },
  ]

  function formatAction(action: string): string {
    return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Dashboard</h1>
          <p className="text-sm text-slate-400">
            Welcome back, <span className="text-slate-200">{device?.name}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            isConnectedToServer
              ? 'bg-emerald-500/10 text-emerald-400'
              : 'bg-red-500/10 text-red-400'
          }`}>
            <div className={`h-1.5 w-1.5 rounded-full ${isConnectedToServer ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {isConnectedToServer ? 'Server Connected' : 'Server Offline'}
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">{label}</p>
              <div className={`rounded-lg p-2 ${bg}`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-100">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="mb-4 text-sm font-semibold text-slate-200">This Device</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/20">
                <Monitor className="h-5 w-5 text-brand-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-100">{device?.name}</p>
                <p className="text-xs text-slate-500">{device?.platform}</p>
              </div>
            </div>
            <div className="rounded-lg bg-slate-800 p-3 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-xs text-slate-500">RustDesk ID</span>
                <span className="text-xs font-mono text-slate-300">{device?.rustdeskId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-slate-500">Device ID</span>
                <span className="text-xs font-mono text-slate-300">{device?.id.slice(0, 12)}...</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-slate-500">Unattended Access</span>
                <span className={`text-xs font-medium ${stats?.unattendedAccessEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {stats?.unattendedAccessEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="mb-4 text-sm font-semibold text-slate-200">Recent Activity</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No recent activity</p>
          ) : (
            <div className="space-y-2">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <div className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-300 truncate">{formatAction(log.action)}</p>
                    {log.details && (
                      <p className="text-[10px] text-slate-500 truncate">{log.details}</p>
                    )}
                    <p className="text-[10px] text-slate-600">
                      {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
