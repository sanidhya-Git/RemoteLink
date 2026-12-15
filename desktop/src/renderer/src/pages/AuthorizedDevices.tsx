import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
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
      if (result.success) setAuthorizedDevices(authorizedDevices.filter((d) => d.id !== id))
    } finally {
      setRevoking(null)
    }
  }

  async function revokeAll() {
    setRevokingAll(true)
    try {
      const result = await api.revokeAll()
      if (result.success) { setAuthorizedDevices([]); setShowRevokeAll(false) }
    } finally {
      setRevokingAll(false)
    }
  }

  const activeDevices = authorizedDevices.filter((d) => d.isActive)
  const revokedDevices = authorizedDevices.filter((d) => !d.isActive)

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3, gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700}>Authorized Devices</Typography>
          <Typography variant="caption" color="text.secondary">
            Devices with saved access to this computer
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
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
          {activeDevices.length > 0 && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => setShowRevokeAll(true)}
              startIcon={<Trash2 size={13} />}
              sx={{ borderColor: 'rgba(211,47,47,0.4)', color: 'error.main', '&:hover': { borderColor: 'error.main', bgcolor: 'rgba(211,47,47,0.05)' } }}
            >
              Revoke All
            </Button>
          )}
        </Box>
      </Box>

      {showRevokeAll && (
        <Alert
          severity="error"
          icon={<AlertTriangle size={18} />}
          sx={{ mb: 2, bgcolor: 'rgba(211,47,47,0.08)', border: '1px solid rgba(211,47,47,0.3)', color: '#f44336' }}
          action={
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button
                size="small"
                variant="contained"
                color="error"
                onClick={revokeAll}
                disabled={revokingAll}
                sx={{ fontSize: '0.6875rem' }}
              >
                {revokingAll ? 'Revoking…' : 'Revoke All Access'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => setShowRevokeAll(false)}
                sx={{ borderColor: '#2a2a2a', color: 'text.secondary', fontSize: '0.6875rem' }}
              >
                Cancel
              </Button>
            </Box>
          }
        >
          <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>Revoke all device access?</Typography>
          <Typography variant="caption">
            This will immediately terminate all active sessions and prevent future reconnections.
          </Typography>
        </Alert>
      )}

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
      ) : activeDevices.length === 0 ? (
        <Box
          sx={{
            border: '1px dashed #2a2a2a',
            borderRadius: 2,
            p: 8,
            textAlign: 'center',
          }}
        >
          <ShieldCheck size={48} style={{ color: '#333', marginBottom: 12 }} />
          <Typography variant="body2" color="text.secondary" fontWeight={500}>No authorized devices</Typography>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
            Devices will appear here when you approve a connection with "Remember this device"
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {activeDevices.map((device) => (
            <Card key={device.id}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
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
                      <Typography variant="body2" fontWeight={500}>{device.clientName}</Typography>
                      <Typography variant="caption" color="text.secondary">{device.clientId.slice(0, 8)}…</Typography>
                    </Box>
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => revoke(device.id)}
                    disabled={revoking === device.id}
                    startIcon={<Trash2 size={12} />}
                    sx={{ borderColor: 'rgba(211,47,47,0.3)', color: 'error.main', fontSize: '0.6875rem', '&:hover': { borderColor: 'error.main', bgcolor: 'rgba(211,47,47,0.05)' } }}
                  >
                    {revoking === device.id ? 'Revoking…' : 'Revoke'}
                  </Button>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    gap: 2,
                    pt: 1.5,
                    borderTop: '1px solid #1e1e1e',
                  }}
                >
                  {[
                    { label: 'Authorized', value: new Date(device.createdAt).toLocaleDateString() },
                    { label: 'Last Connected', value: device.lastConnectedAt ? new Date(device.lastConnectedAt).toLocaleDateString() : 'Never' },
                    { label: 'Status', value: 'Active', isStatus: true },
                  ].map(({ label, value, isStatus }) => (
                    <Box key={label}>
                      <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled' }}>{label}</Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: isStatus ? '#388e3c' : 'text.primary', fontWeight: isStatus ? 500 : 400 }}
                      >
                        {value}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {revokedDevices.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 1.5, fontWeight: 500 }}>
            Revoked Devices
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {revokedDevices.map((device) => (
              <Box
                key={device.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  p: 1.5,
                  border: '1px solid #1a1a1a',
                  borderRadius: 1,
                  opacity: 0.5,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Monitor size={15} style={{ color: '#555' }} />
                  <Typography variant="caption" sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
                    {device.clientName}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled' }}>
                  Revoked {device.revokedAt ? new Date(device.revokedAt).toLocaleDateString() : ''}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  )
}
