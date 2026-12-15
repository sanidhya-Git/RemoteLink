import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid2'
import LinearProgress from '@mui/material/LinearProgress'
import { Monitor, RefreshCw, Copy, Hash } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'
import type { GeneratePairingCodeResponse } from '@remotelink/shared'

export default function MyDevices() {
  const { device } = useStore()
  const api = useApi()
  const [pairingCode, setPairingCode] = useState<GeneratePairingCodeResponse | null>(null)
  const [timeLeft, setTimeLeft] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!pairingCode) return
    const expiry = new Date(pairingCode.expiresAt).getTime()
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.round((expiry - Date.now()) / 1000))
      setTimeLeft(remaining)
      if (remaining === 0) { setPairingCode(null); clearInterval(tick) }
    }, 1000)
    return () => clearInterval(tick)
  }, [pairingCode])

  async function generateCode() {
    setGenerating(true)
    try {
      const result = await api.generatePairingCode()
      if (result.success && result.data) {
        const data = result.data as GeneratePairingCodeResponse
        setPairingCode(data)
        const expiry = new Date(data.expiresAt).getTime()
        const secs = Math.round((expiry - Date.now()) / 1000)
        setTimeLeft(secs)
        setTotalTime(secs)
      }
    } finally {
      setGenerating(false)
    }
  }

  function copyCode() {
    if (pairingCode) {
      navigator.clipboard.writeText(pairingCode.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function formatTime(s: number) {
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
  }

  const progressPct = totalTime > 0 ? (timeLeft / totalTime) * 100 : 0

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={700}>My Devices</Typography>
        <Typography variant="caption" color="text.secondary">
          Manage this device and generate pairing codes
        </Typography>
      </Box>

      {/* Device info card */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Monitor size={26} style={{ color: '#888' }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={600}>{device?.name}</Typography>
              <Typography variant="caption" color="text.secondary">{device?.platform} · Registered</Typography>
            </Box>
          </Box>

          <Grid container spacing={1.5}>
            {[
              { label: 'Device ID', value: `${device?.id.slice(0, 12)}…`, mono: true },
              { label: 'Platform', value: device?.platform ?? '—' },
              { label: 'Registered', value: device?.createdAt ? new Date(device.createdAt).toLocaleDateString() : '—' },
              { label: 'Last Active', value: device?.lastSeenAt ? new Date(device.lastSeenAt).toLocaleDateString() : 'Just now' },
            ].map(({ label, value, mono }) => (
              <Grid size={6} key={label}>
                <Box sx={{ bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1, p: 1.25, border: '1px solid #1e1e1e' }}>
                  <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled', mb: 0.25 }}>{label}</Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontFamily: mono ? 'monospace' : undefined, fontWeight: 500, color: 'text.primary' }}
                  >
                    {value}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Pairing code card */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box>
              <Typography variant="body2" fontWeight={600}>Pairing Code</Typography>
              <Typography variant="caption" color="text.secondary">
                Generate a 6-digit code for another PC to connect
              </Typography>
            </Box>
            <Hash size={18} style={{ color: '#444' }} />
          </Box>

          {pairingCode ? (
            <Box>
              <Box
                sx={{
                  bgcolor: 'rgba(255,255,255,0.03)',
                  border: '1px solid #2a2a2a',
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  mb: 2,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: { xs: '1.75rem', sm: '2.5rem' },
                    fontWeight: 700,
                    letterSpacing: '0.3em',
                    lineHeight: 1,
                  }}
                >
                  {pairingCode.code}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Share this code with the person who wants to connect
                </Typography>
              </Box>

              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">Expires in</Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: timeLeft < 60 ? 'error.main' : 'text.secondary', fontWeight: timeLeft < 60 ? 600 : 400 }}
                  >
                    {formatTime(timeLeft)}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={progressPct}
                  sx={{
                    height: 4,
                    borderRadius: 2,
                    bgcolor: '#1e1e1e',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: timeLeft < 60 ? 'error.main' : '#fff',
                      borderRadius: 2,
                    },
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<Copy size={14} />}
                  onClick={copyCode}
                  fullWidth
                  sx={{ borderColor: '#2a2a2a', color: 'text.secondary' }}
                >
                  {copied ? 'Copied!' : 'Copy Code'}
                </Button>
                <Button
                  variant="contained"
                  startIcon={<RefreshCw size={14} />}
                  onClick={generateCode}
                  disabled={generating}
                  fullWidth
                >
                  New Code
                </Button>
              </Box>
            </Box>
          ) : (
            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={generating ? undefined : <Hash size={16} />}
              onClick={generateCode}
              disabled={generating}
            >
              {generating ? 'Generating…' : 'Generate Pairing Code'}
            </Button>
          )}
        </CardContent>
      </Card>
    </Box>
  )
}
