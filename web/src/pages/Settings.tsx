import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { Monitor, CheckCircle2 } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'
import { useApi } from '@renderer/hooks/useApi'

export default function Settings() {
  const { settings, setSettings, device } = useStore()
  const api = useApi()
  const [form, setForm] = useState({ deviceName: device?.name || '' })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    try {
      setSettings({ deviceName: form.deviceName })
      if (form.deviceName !== device?.name) {
        await api.updateMe({ name: form.deviceName })
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={700}>Settings</Typography>
        <Typography variant="caption" color="text.secondary">Configure RemoteLink</Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Monitor size={15} style={{ color: '#888' }} />
            <Typography variant="body2" fontWeight={600}>Device</Typography>
          </Box>
          <TextField
            label="Device Name"
            value={form.deviceName}
            onChange={(e) => setForm((f) => ({ ...f, deviceName: e.target.value }))}
            fullWidth
          />
        </CardContent>
      </Card>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving}
          startIcon={saved ? <CheckCircle2 size={16} /> : undefined}
        >
          {saved ? 'Saved!' : saving ? 'Saving…' : 'Save Settings'}
        </Button>
      </Box>
    </Box>
  )
}
