import { useEffect, useState } from 'react'
import { Activity, Square, RefreshCw, Clock, Monitor } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { Session } from '@remotelink/shared'

export default function ActiveSessions() {
  const { device } = useStore()
  const api = useApi()
  const [sessions, setSessions] = useState<Session[]>([])
  const [allSessions, setAllSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [ending, setEnding] = useState<string | null>(null)
  const [tab, setTab] = useState<'active' | 'history'>('active')

  async function load() {
    setLoading(true)
    try {
      const [activeRes, histRes] = await Promise.all([
        api.getActiveSessions(),
        api.getSessions(),
      ])
      if (activeRes.success) setSessions(activeRes.data as Session[])
      if (histRes.success) setAllSessions(histRes.data as Session[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function endSession(sessionId: string) {
    setEnding(sessionId)
    try {
      const result = await api.endSession(sessionId)
      if (result.success) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId))
        load()
      }
    } finally {
      setEnding(null)
    }
  }

  function formatDuration(seconds: number | null, startedAt: string): string {
    const secs = seconds ?? Math.round((Date.now() - new Date(startedAt).getTime()) / 1000)
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
  }

  const displaySessions = tab === 'active' ? sessions : allSessions.filter((s) => s.status !== 'active')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Sessions</h1>
          <p className="text-sm text-slate-400">
            {sessions.length} active session{sessions.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-700 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-300">
                {sessions.length} Active Remote Session{sessions.length !== 1 ? 's' : ''}
              </p>
              <p className="text-xs text-red-400/80 mt-0.5">
                Your screen is currently being accessed remotely
              </p>
            </div>
            <button
              onClick={() => sessions.forEach((s) => endSession(s.id))}
              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-500 transition-colors"
            >
              <Square className="h-3.5 w-3.5" />
              Disconnect All
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-1 rounded-lg bg-slate-800/50 p-1 w-fit">
        <button
          onClick={() => setTab('active')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
            tab === 'active'
              ? 'bg-slate-700 text-slate-100'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Active ({sessions.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
            tab === 'history'
              ? 'bg-slate-700 text-slate-100'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          History ({allSessions.filter((s) => s.status !== 'active').length})
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      ) : displaySessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900 p-12 text-center">
          <Activity className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-400">
            {tab === 'active' ? 'No active sessions' : 'No session history'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {tab === 'active'
              ? 'Remote connections will appear here when active'
              : 'Past sessions will be listed here'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displaySessions.map((session) => {
            const isHost = session.hostId === device?.id
            const otherName = isHost ? session.clientName : session.hostName

            return (
              <div
                key={session.id}
                className={`rounded-xl border p-4 ${
                  session.status === 'active'
                    ? 'border-brand-500/30 bg-brand-500/5'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      session.status === 'active' ? 'bg-brand-500/20' : 'bg-slate-800'
                    }`}>
                      <Monitor className={`h-5 w-5 ${session.status === 'active' ? 'text-brand-400' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-100">{otherName}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          session.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : session.status === 'terminated'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-slate-700 text-slate-400'
                        }`}>
                          {session.status}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {isHost ? '(incoming)' : '(outgoing)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3 w-3" />
                          {new Date(session.startedAt).toLocaleString()}
                        </span>
                        <span className="text-xs text-slate-500">
                          Duration: {formatDuration(session.durationSeconds, session.startedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {session.status === 'active' && isHost && (
                    <button
                      onClick={() => endSession(session.id)}
                      disabled={ending === session.id}
                      className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 transition-colors disabled:opacity-50"
                    >
                      {ending === session.id ? (
                        <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <Square className="h-3 w-3" />
                      )}
                      Disconnect Now
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
