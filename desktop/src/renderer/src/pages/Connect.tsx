import { useState, useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import InputBase from '@mui/material/InputBase'
import { useNavigate } from 'react-router-dom'
import { Cable, ArrowRight, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useApi } from '../hooks/useApi'

type Status = 'idle' | 'requesting' | 'waiting' | 'approved' | 'rejected' | 'error'

export default function Connect() {
  const { device } = useStore()
  const api = useApi()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const requestIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (status !== 'waiting') return
    let active = true

    async function poll() {
      if (!active || !requestIdRef.current) return
      try {
        const result = await api.getPairingStatus(requestIdRef.current)
        if (!active) return
        if (result.success && result.data) {
          if (result.data.status === 'approved' && result.data.sessionId) {
            setStatus('approved')
            navigate(`/remote-desktop/${result.data.sessionId}?role=client`, { replace: true })
          } else if (result.data.status === 'rejected') {
            setStatus('rejected')
          }
        }
      } catch {}
    }

    poll()
    const id = setInterval(poll, 3000)
    return () => { active = false; clearInterval(id) }
  }, [status])

  async function handleConnect() {
    const trimmed = code.replace(/\s/g, '')
    if (trimmed.length !== 6 || !/^\d{6}$/.test(trimmed)) {
      setErrorMsg('Please enter a valid 6-digit code')
      return
    }
    setStatus('requesting')
    setErrorMsg('')
    try {
      const result = await api.requestConnection(trimmed, device!.name)
      if (!result.success || !result.data) {
        setErrorMsg(result.error || 'Failed to send connection request')
        setStatus('error')
        return
      }
      requestIdRef.current = result.data.requestId
      setStatus('waiting')
    } catch {
      setErrorMsg('Could not reach the server. Check your connection.')
      setStatus('error')
    }
  }

  function handleCodeInput(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 6)
    setCode(digits)
    if (errorMsg) setErrorMsg('')
  }

  function reset() {
    setCode('')
    setStatus('idle')
    setErrorMsg('')
    requestIdRef.current = null
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" fontWeight={700}>Connect to PC</Typography>
        <Typography variant="caption" color="text.secondary">
          Enter the pairing code from the host computer
        </Typography>
      </Box>

      <Card>
        <CardContent sx={{ p: 3 }}>
          {status === 'idle' || status === 'error' ? (
            <Box>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    width: 64,
                    height: 64,
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.05)',
                    border: '1px solid #2a2a2a',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 2,
                  }}
                >
                  <Cable size={28} style={{ color: '#888' }} />
                </Box>
                <Typography variant="subtitle1" fontWeight={600}>Enter Pairing Code</Typography>
                <Typography variant="caption" color="text.secondary">
                  Ask the host to generate a code in RemoteLink
                </Typography>
              </Box>

              <Box
                sx={{
                  border: '1px solid #2a2a2a',
                  borderRadius: 1.5,
                  overflow: 'hidden',
                  mb: 1,
                  '&:focus-within': { borderColor: '#fff' },
                }}
              >
                <InputBase
                  value={code}
                  onChange={(e) => handleCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && handleConnect()}
                  placeholder="000000"
                  inputProps={{ maxLength: 6 }}
                  autoFocus
                  sx={{
                    width: '100%',
                    px: 2,
                    py: 1.5,
                    fontFamily: 'monospace',
                    fontSize: '2.25rem',
                    fontWeight: 700,
                    letterSpacing: '0.4em',
                    textAlign: 'center',
                    color: 'text.primary',
                    '& input': { textAlign: 'center' },
                  }}
                />
              </Box>

              {errorMsg && (
                <Typography variant="caption" color="error" sx={{ display: 'block', textAlign: 'center', mb: 1.5 }}>
                  {errorMsg}
                </Typography>
              )}

              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={handleConnect}
                disabled={code.length !== 6}
                endIcon={<ArrowRight size={16} />}
                sx={{ mb: 2.5 }}
              >
                Connect
              </Button>

              <Box
                sx={{
                  p: 2,
                  bgcolor: 'rgba(255,255,255,0.02)',
                  border: '1px solid #1e1e1e',
                  borderRadius: 1,
                }}
              >
                <Typography variant="caption" fontWeight={500} sx={{ display: 'block', mb: 1 }}>
                  How it works:
                </Typography>
                <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
                  {[
                    'Ask the host to open RemoteLink → My Devices → Generate Pairing Code',
                    'Enter the 6-digit code shown on their screen',
                    'The host must approve your connection request',
                    'Remote screen sharing will begin automatically',
                  ].map((step, i) => (
                    <Typography key={i} component="li" variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>
                      {step}
                    </Typography>
                  ))}
                </Box>
              </Box>
            </Box>
          ) : status === 'requesting' ? (
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  border: '3px solid #2a2a2a',
                  borderTopColor: '#fff',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                  mx: 'auto',
                  mb: 2,
                }}
              />
              <Typography variant="subtitle2" fontWeight={500}>Sending connection request…</Typography>
              <Typography variant="caption" color="text.secondary">Validating pairing code</Typography>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </Box>
          ) : status === 'waiting' ? (
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <Box sx={{ position: 'relative', width: 64, height: 64, mx: 'auto', mb: 2 }}>
                <Box sx={{ position: 'absolute', inset: 0, border: '4px solid rgba(245,124,0,0.2)', borderRadius: '50%' }} />
                <Box sx={{ position: 'absolute', inset: 0, border: '4px solid transparent', borderTopColor: '#f57c00', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={24} style={{ color: '#f57c00' }} />
                </Box>
              </Box>
              <Typography variant="subtitle2" fontWeight={500}>Waiting for host approval…</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                The host will see a notification to approve your request
              </Typography>
              <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 2 }}>
                Checking for approval every few seconds
              </Typography>
              <Button variant="text" size="small" onClick={reset} sx={{ color: 'text.disabled', fontSize: '0.75rem' }}>
                Cancel
              </Button>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </Box>
          ) : status === 'approved' ? (
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <CheckCircle2 size={64} style={{ color: '#388e3c', marginBottom: 16 }} />
              <Typography variant="subtitle1" fontWeight={600}>Connection approved!</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Remote streaming session is being established…
              </Typography>
              <Button variant="outlined" size="small" onClick={reset} sx={{ borderColor: '#2a2a2a', color: 'text.secondary' }}>
                Connect Again
              </Button>
            </Box>
          ) : (
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <XCircle size={64} style={{ color: '#d32f2f', marginBottom: 16 }} />
              <Typography variant="subtitle1" fontWeight={600}>Connection rejected</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                The host declined your connection request
              </Typography>
              <Button variant="contained" onClick={reset}>Try Again</Button>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  )
}
