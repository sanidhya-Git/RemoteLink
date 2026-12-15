import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Switch from '@mui/material/Switch'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'
import { Lock, Shield, AlertTriangle, FileText } from 'lucide-react'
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
      const [meRes, auditRes] = await Promise.all([api.getMe(), api.getAuditLog(50)])
      if (meRes.success && meRes.data) {
        setUnattendedAccess((meRes.data as { unattendedAccess?: boolean }).unattendedAccess ?? false)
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
      if (result.success) setUnattendedAccess(!unattendedAccess)
    } finally {
      setToggling(false)
    }
  }

  function formatAction(action: string) {
    return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  }

  function getActionColor(action: string): string {
    if (action.includes('revoked') || action.includes('rejected') || action.includes('terminated')) return '#d32f2f'
    if (action.includes('approved') || action.includes('granted') || action.includes('established')) return '#388e3c'
    if (action.includes('requested') || action.includes('generated')) return '#f57c00'
    return '#777'
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={700}>Security</Typography>
        <Typography variant="caption" color="text.secondary">Control access and review activity</Typography>
      </Box>

      {/* Access Control */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Shield size={15} style={{ color: '#888' }} />
            <Typography variant="body2" fontWeight={600}>Access Control</Typography>
          </Box>

          {/* Unattended access toggle */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              p: 2,
              borderRadius: 1,
              border: '1px solid #2a2a2a',
              bgcolor: 'rgba(255,255,255,0.02)',
              mb: unattendedAccess ? 1.5 : 0,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={500}>Unattended Access</Typography>
              <Typography variant="caption" color="text.secondary">
                Allow authorized devices to connect without your approval
              </Typography>
            </Box>
            <Switch
              checked={unattendedAccess}
              onChange={toggleUnattendedAccess}
              disabled={toggling}
              sx={{
                '& .MuiSwitch-switchBase.Mui-checked': { color: '#fff' },
                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: '#444' },
              }}
            />
          </Box>

          {unattendedAccess && (
            <Alert
              severity="warning"
              icon={<AlertTriangle size={15} />}
              sx={{ mb: 1.5, bgcolor: 'rgba(245,124,0,0.08)', border: '1px solid rgba(245,124,0,0.3)', color: '#f57c00', '& .MuiAlert-icon': { color: '#f57c00' } }}
            >
              <Typography variant="caption">
                Unattended access is enabled. Authorized devices can connect even when you are not present.
                Ensure you trust all authorized devices.
              </Typography>
            </Alert>
          )}

          <Divider sx={{ my: 1.5 }} />

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: 1,
              border: '1px solid #2a2a2a',
              bgcolor: 'rgba(255,255,255,0.02)',
            }}
          >
            <Box>
              <Typography variant="body2" fontWeight={500}>Disable All Remote Access</Typography>
              <Typography variant="caption" color="text.secondary">
                Temporarily block all incoming connection requests
              </Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              disabled
              sx={{ borderColor: '#2a2a2a', color: 'text.disabled', fontSize: '0.6875rem' }}
            >
              Coming Soon
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Audit Log */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FileText size={15} style={{ color: '#888' }} />
              <Typography variant="body2" fontWeight={600}>Audit Log</Typography>
            </Box>
            <Typography variant="caption" color="text.disabled">{auditLogs.length} events</Typography>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <Box
                sx={{
                  width: 24,
                  height: 24,
                  border: '2px solid #2a2a2a',
                  borderTopColor: '#fff',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
            </Box>
          ) : auditLogs.length === 0 ? (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', py: 4 }}>
              No audit events yet
            </Typography>
          ) : (
            <Box sx={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              {auditLogs.map((log) => (
                <Box
                  key={log.id}
                  onClick={() => setShowDetails(showDetails === log.id ? null : log.id)}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1,
                    p: 1,
                    borderRadius: 1,
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.03)' },
                  }}
                >
                  <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: '#333', mt: 0.75, flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Typography
                        variant="caption"
                        fontWeight={500}
                        sx={{ color: getActionColor(log.action) }}
                      >
                        {formatAction(log.action)}
                      </Typography>
                      <Typography sx={{ fontSize: '0.5625rem', color: 'text.disabled', flexShrink: 0 }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </Typography>
                    </Box>
                    {showDetails === log.id && log.details && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                        {log.details}
                      </Typography>
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  )
}
