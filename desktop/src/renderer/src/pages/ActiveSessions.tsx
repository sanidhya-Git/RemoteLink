import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import Chip from '@mui/material/Chip'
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
      const [activeRes, histRes] = await Promise.all([api.getActiveSessions(), api.getSessions()])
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

  function formatDuration(seconds: number | null, startedAt: string) {
    const secs = seconds ?? Math.round((Date.now() - new Date(startedAt).getTime()) / 1000)
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
  }

  const displaySessions = tab === 'active' ? sessions : allSessions.filter((s) => s.status !== 'active')
  const historyCount = allSessions.filter((s) => s.status !== 'active').length

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3, gap: 1 }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>Sessions</Typography>
          <Typography variant="caption" color="text.secondary">
            {sessions.length} active session{sessions.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <Button
          size="small"
          variant="outlined"
          onClick={load}
          disabled={loading}
          startIcon={<RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />}
          sx={{ borderColor: '#2a2a2a', color: 'text.secondary', fontSize: '0.75rem' }}
        >
          Refresh
        </Button>
      </Box>

      {sessions.length > 0 && (
        <Alert
          severity="error"
          icon={false}
          sx={{ mb: 2, bgcolor: 'rgba(211,47,47,0.08)', border: '1px solid rgba(211,47,47,0.3)' }}
          action={
            <Button
              size="small"
              variant="contained"
              color="error"
              startIcon={<Square size={12} />}
              onClick={() => sessions.forEach((s) => endSession(s.id))}
              sx={{ fontSize: '0.6875rem', whiteSpace: 'nowrap' }}
            >
              Disconnect All
            </Button>
          }
        >
          <Typography variant="body2" fontWeight={600} color="error.light">
            {sessions.length} Active Remote Session{sessions.length !== 1 ? 's' : ''}
          </Typography>
          <Typography variant="caption" color="error.light" sx={{ opacity: 0.8 }}>
            Your screen is currently being accessed remotely
          </Typography>
        </Alert>
      )}

      {/* Tab switcher */}
      <Box
        sx={{
          display: 'inline-flex',
          bgcolor: 'rgba(255,255,255,0.03)',
          border: '1px solid #1e1e1e',
          borderRadius: 1,
          p: 0.5,
          mb: 2,
        }}
      >
        {(['active', 'history'] as const).map((t) => (
          <Box
            key={t}
            component="button"
            onClick={() => setTab(t)}
            sx={{
              px: 2,
              py: 0.75,
              border: 'none',
              borderRadius: 0.75,
              cursor: 'pointer',
              fontSize: '0.75rem',
              fontWeight: 500,
              transition: 'all 0.15s',
              bgcolor: tab === t ? '#fff' : 'transparent',
              color: tab === t ? '#000' : '#666',
            }}
          >
            {t === 'active' ? `Active (${sessions.length})` : `History (${historyCount})`}
          </Box>
        ))}
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              border: '2px solid #2a2a2a',
              borderTopColor: '#fff',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        </Box>
      ) : displaySessions.length === 0 ? (
        <Box sx={{ border: '1px dashed #2a2a2a', borderRadius: 2, p: 8, textAlign: 'center' }}>
          <Activity size={48} style={{ color: '#333', marginBottom: 12 }} />
          <Typography variant="body2" color="text.secondary" fontWeight={500}>
            {tab === 'active' ? 'No active sessions' : 'No session history'}
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
            {tab === 'active'
              ? 'Remote connections will appear here when active'
              : 'Past sessions will be listed here'}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {displaySessions.map((session) => {
            const isHost = session.hostId === device?.id
            const otherName = isHost ? session.clientName : session.hostName
            const isActive = session.status === 'active'

            return (
              <Card
                key={session.id}
                sx={isActive ? { border: '1px solid rgba(255,255,255,0.12)' } : {}}
              >
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 1,
                          bgcolor: isActive ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Monitor size={20} style={{ color: isActive ? '#ccc' : '#555' }} />
                      </Box>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                          <Typography variant="body2" fontWeight={500}>{otherName}</Typography>
                          <Chip
                            size="small"
                            label={session.status}
                            sx={{
                              height: 18,
                              fontSize: '0.5625rem',
                              borderRadius: 0.5,
                              bgcolor: isActive
                                ? 'rgba(56,142,60,0.15)'
                                : session.status === 'terminated'
                                ? 'rgba(211,47,47,0.15)'
                                : 'rgba(255,255,255,0.05)',
                              color: isActive
                                ? '#388e3c'
                                : session.status === 'terminated'
                                ? '#d32f2f'
                                : '#777',
                            }}
                          />
                          <Typography sx={{ fontSize: '0.5625rem', color: 'text.disabled' }}>
                            {isHost ? '(incoming)' : '(outgoing)'}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Clock size={11} style={{ color: '#555' }} />
                            <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled' }}>
                              {new Date(session.startedAt).toLocaleString()}
                            </Typography>
                          </Box>
                          <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled' }}>
                            {formatDuration(session.durationSeconds, session.startedAt)}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>

                    {isActive && isHost && (
                      <Button
                        size="small"
                        variant="contained"
                        color="error"
                        startIcon={<Square size={12} />}
                        onClick={() => endSession(session.id)}
                        disabled={ending === session.id}
                        sx={{ fontSize: '0.6875rem', flexShrink: 0 }}
                      >
                        {ending === session.id ? 'Ending…' : 'Disconnect'}
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            )
          })}
        </Box>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  )
}
