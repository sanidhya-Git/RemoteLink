import { useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { Monitor, Shield } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { PairingRequest, ApproveConnectionResponse } from '@remotelink/shared'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'

interface Props {
  request: PairingRequest
}

export default function PairingRequestModal({ request }: Props) {
  const { removePendingRequest } = useStore()
  const api = useApi()
  const navigate = useNavigate()
  const [rememberDevice, setRememberDevice] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleApprove() {
    setLoading(true)
    try {
      const result = await api.approveConnection(request.requestId, rememberDevice, request.clientName)
      removePendingRequest(request.requestId)
      const data = result.data as ApproveConnectionResponse | undefined
      if (result.success && data?.sessionId) {
        navigate(`/remote-desktop/${data.sessionId}?role=host`)
      }
    } catch (err) {
      console.error('Approve failed:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleReject() {
    setLoading(true)
    try {
      await api.rejectConnection(request.requestId)
      removePendingRequest(request.requestId)
    } catch (err) {
      console.error('Reject failed:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              bgcolor: 'rgba(245,124,0,0.12)',
              border: '1px solid rgba(245,124,0,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Monitor size={18} style={{ color: '#f57c00' }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={600} sx={{ lineHeight: 1.2 }}>
              Connection Request
            </Typography>
            <Typography variant="caption" color="text.secondary">
              A device wants to access your screen
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ pt: 1 }}>
        {/* Requesting device card */}
        <Box
          sx={{
            p: 1.5,
            mb: 2,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            bgcolor: 'rgba(255,255,255,0.02)',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          <Monitor size={28} style={{ color: '#555' }} />
          <Box>
            <Typography variant="body2" fontWeight={500}>
              {request.clientName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {request.clientPlatform} · {new Date(request.requestedAt).toLocaleTimeString()}
            </Typography>
          </Box>
        </Box>

        <FormControlLabel
          control={
            <Checkbox
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              size="small"
              sx={{ color: '#444', '&.Mui-checked': { color: '#fff' } }}
            />
          }
          label={
            <Box>
              <Typography variant="body2" fontWeight={500}>Remember this device</Typography>
              <Typography variant="caption" color="text.secondary">
                Allow future connections without approval
              </Typography>
            </Box>
          }
          sx={{ mb: 2, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { mt: 0.5 } }}
        />

        <Box
          sx={{
            p: 1.5,
            border: '1px solid #2a2a2a',
            borderRadius: 1,
            bgcolor: 'rgba(255,255,255,0.02)',
            display: 'flex',
            gap: 1,
          }}
        >
          <Shield size={15} style={{ color: '#555', flexShrink: 0, marginTop: 2 }} />
          <Typography variant="caption" color="text.secondary">
            Approving grants this device access to your screen. You can disconnect at any time from
            the Active Sessions panel.
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button
          variant="outlined"
          onClick={handleReject}
          disabled={loading}
          fullWidth
          sx={{
            borderColor: '#2a2a2a',
            color: 'text.secondary',
            '&:hover': { borderColor: '#444', bgcolor: 'rgba(255,255,255,0.03)' },
          }}
        >
          Reject
        </Button>
        <Button variant="contained" onClick={handleApprove} disabled={loading} fullWidth>
          {loading ? 'Approving…' : 'Approve'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
