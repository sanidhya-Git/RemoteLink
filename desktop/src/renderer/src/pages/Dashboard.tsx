import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid2'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Chip from '@mui/material/Chip'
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
      const [statsRes, auditRes] = await Promise.all([api.getDashboard(), api.getAuditLog(10)])
      if (statsRes.success) setStats(statsRes.data as DashboardStats)
      if (auditRes.success) setAuditLogs(auditRes.data as AuditLog[])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function formatAction(action: string) {
    return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }

  const statCards = [
    { label: 'Authorized Devices', value: stats?.totalAuthorizedDevices ?? '—', icon: Shield, color: '#fff' },
    { label: 'Active Sessions', value: stats?.activeSessions ?? '—', icon: Activity, color: '#388e3c' },
    { label: 'Total Sessions', value: stats?.totalSessions ?? '—', icon: Clock, color: '#777' },
    {
      label: 'Pending Requests',
      value: pendingRequests.length,
      icon: AlertCircle,
      color: pendingRequests.length > 0 ? '#f57c00' : '#444',
    },
  ]

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      {/* Page header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3, gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700}>Dashboard</Typography>
          <Typography variant="caption" color="text.secondary">
            Welcome back,{' '}
            <Box component="span" sx={{ color: 'text.primary' }}>{device?.name}</Box>
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Chip
            size="small"
            label={isConnectedToServer ? 'Connected' : 'Offline'}
            sx={{
              bgcolor: isConnectedToServer ? 'rgba(56,142,60,0.12)' : 'rgba(211,47,47,0.12)',
              color: isConnectedToServer ? '#388e3c' : '#d32f2f',
              border: '1px solid',
              borderColor: isConnectedToServer ? 'rgba(56,142,60,0.3)' : 'rgba(211,47,47,0.3)',
              height: 24,
            }}
          />
          <Button
            size="small"
            variant="outlined"
            onClick={load}
            disabled={loading}
            startIcon={
              <RefreshCw
                size={13}
                style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
              />
            }
            sx={{ borderColor: '#2a2a2a', color: 'text.secondary', fontSize: '0.75rem', display: { xs: 'none', sm: 'inline-flex' } }}
          >
            Refresh
          </Button>
          <IconButton
            size="small"
            onClick={load}
            disabled={loading}
            sx={{ display: { xs: 'inline-flex', sm: 'none' }, color: 'text.secondary' }}
          >
            <RefreshCw size={15} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </IconButton>
        </Box>
      </Box>

      {/* Stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Grid size={{ xs: 6, sm: 3 }} key={label}>
            <Card>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Typography variant="caption" color="text.secondary">{label}</Typography>
                  <Box sx={{ p: 0.75, bgcolor: 'rgba(255,255,255,0.04)', borderRadius: 1 }}>
                    <Icon size={14} style={{ color }} />
                  </Box>
                </Box>
                <Typography variant="h4" fontWeight={700} sx={{ lineHeight: 1 }}>
                  {value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Device info + Recent activity */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Card>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 2 }}>This Device</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    bgcolor: 'rgba(255,255,255,0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Monitor size={20} style={{ color: '#888' }} />
                </Box>
                <Box>
                  <Typography variant="body2" fontWeight={500}>{device?.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{device?.platform}</Typography>
                </Box>
              </Box>
              <Box
                sx={{
                  bgcolor: 'rgba(255,255,255,0.03)',
                  borderRadius: 1,
                  p: 1.5,
                  border: '1px solid #1e1e1e',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Device ID</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                    {device?.id.slice(0, 12)}…
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Unattended Access</Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: stats?.unattendedAccessEnabled ? '#388e3c' : '#555', fontWeight: 500 }}
                  >
                    {stats?.unattendedAccessEnabled ? 'Enabled' : 'Disabled'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <Card>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 2 }}>Recent Activity</Typography>
              {auditLogs.length === 0 ? (
                <Typography variant="caption" color="text.secondary">No recent activity</Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {auditLogs.slice(0, 6).map((log) => (
                    <Box key={log.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                      <Box
                        sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: '#333', mt: 0.75, flexShrink: 0 }}
                      />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatAction(log.action)}
                        </Typography>
                        {log.details && (
                          <Typography
                            color="text.secondary"
                            sx={{
                              display: 'block',
                              fontSize: '0.625rem',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {log.details}
                          </Typography>
                        )}
                        <Typography sx={{ fontSize: '0.5625rem', color: 'text.disabled' }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  )
}
