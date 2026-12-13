import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Alert from '@mui/material/Alert'
import { Monitor } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'

export default function Setup() {
  const { setDevice, setToken, settings, setSettings } = useStore()
  const [deviceName, setDeviceName] = useState(settings.deviceName || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleRegister() {
    if (!deviceName.trim()) {
      setError('Please enter a device name')
      return
    }
    setLoading(true)
    setError('')
    try {
      setSettings({ deviceName: deviceName.trim() })
      const response = await fetch(`${settings.backendUrl}/api/devices/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: deviceName.trim(), platform: 'web' }),
      })
      const result = await response.json()
      if (!result.success) {
        setError(result.error || 'Registration failed')
        return
      }
      await window.api.credentials.save('deviceToken', result.data.token)
      setToken(result.data.token)
      setDevice(result.data.device)
    } catch {
      setError('Cannot connect to the backend. Check your network connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        p: 4,
        bgcolor: 'background.default',
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 400 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box
            sx={{
              display: 'inline-flex',
              width: 64,
              height: 64,
              borderRadius: 2,
              bgcolor: '#fff',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 2,
            }}
          >
            <Monitor size={32} style={{ color: '#000' }} />
          </Box>
          <Typography variant="h5" fontWeight={700}>Set Up RemoteLink</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            Register this browser as a device
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2, bgcolor: 'rgba(211,47,47,0.08)', border: '1px solid rgba(211,47,47,0.3)', color: '#f44336' }}>
            <Typography variant="caption">{error}</Typography>
          </Alert>
        )}

        <TextField
          label="Device Name"
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
          placeholder="e.g. My Browser, Work Chrome"
          fullWidth
          sx={{ mb: 2 }}
          autoFocus
        />

        <Button
          variant="contained"
          fullWidth
          size="large"
          onClick={handleRegister}
          disabled={loading || !deviceName.trim()}
        >
          {loading ? 'Registering…' : 'Register & Continue'}
        </Button>
      </Box>
    </Box>
  )
}
