import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import { Download, RefreshCw, X } from 'lucide-react'

type UpdateState =
  | { phase: 'idle' }
  | { phase: 'available'; version: string }
  | { phase: 'downloading'; percent: number }
  | { phase: 'ready'; version: string }
  | { phase: 'error'; message: string }

export default function UpdateNotification() {
  const [state, setState] = useState<UpdateState>({ phase: 'idle' })
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const on = window.electron?.ipcRenderer
    const handlers: Array<[string, (...args: unknown[]) => void]> = [
      ['update:available', (_: unknown, data: unknown) => {
        const d = data as { version: string }
        setState({ phase: 'available', version: d.version })
        setDismissed(false)
      }],
      ['update:progress', (_: unknown, data: unknown) => {
        setState({ phase: 'downloading', percent: (data as { percent: number }).percent })
      }],
      ['update:downloaded', (_: unknown, data: unknown) => {
        const d = data as { version: string }
        setState({ phase: 'ready', version: d.version })
        setDismissed(false)
      }],
      ['update:error', (_: unknown, data: unknown) => {
        setState({ phase: 'error', message: (data as { message: string }).message })
      }],
    ]
    if (!on) return
    handlers.forEach(([ch, fn]) => on.on(ch as string, fn as Parameters<typeof on.on>[1]))
    return () => {
      handlers.forEach(([ch, fn]) => on.removeListener(ch as string, fn as Parameters<typeof on.removeListener>[1]))
    }
  }, [])

  if (dismissed || state.phase === 'idle' || state.phase === 'downloading') return null

  const toastSx = {
    position: 'fixed' as const,
    bottom: 16,
    right: 16,
    zIndex: 2000,
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
    px: 2,
    py: 1.25,
    bgcolor: 'background.paper',
    border: '1px solid',
    borderRadius: 1,
    boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
  }

  if (state.phase === 'available') {
    return (
      <Box sx={{ ...toastSx, borderColor: 'divider' }}>
        <Download size={15} style={{ color: '#888', flexShrink: 0 }} />
        <Typography variant="caption" color="text.primary">
          Update <strong>{state.version}</strong> downloading…
        </Typography>
        <IconButton size="small" onClick={() => setDismissed(true)} sx={{ color: 'text.disabled', p: 0.25, ml: 0.5 }}>
          <X size={14} />
        </IconButton>
      </Box>
    )
  }

  if (state.phase === 'ready') {
    return (
      <Box sx={{ ...toastSx, borderColor: '#2a2a2a' }}>
        <RefreshCw size={15} style={{ color: '#888', flexShrink: 0 }} />
        <Typography variant="caption" color="text.primary">
          <strong>{state.version}</strong> ready — restart to install
        </Typography>
        <Button
          size="small"
          variant="contained"
          onClick={() => window.api.app.installUpdate()}
          sx={{ ml: 1, fontSize: '0.6875rem', py: 0.25, px: 1.5 }}
        >
          Restart
        </Button>
        <IconButton size="small" onClick={() => setDismissed(true)} sx={{ color: 'text.disabled', p: 0.25 }}>
          <X size={14} />
        </IconButton>
      </Box>
    )
  }

  if (state.phase === 'error') {
    return (
      <Box sx={{ ...toastSx, borderColor: '#d32f2f' }}>
        <Typography variant="caption" color="error.main">Update failed: {state.message}</Typography>
        <IconButton size="small" onClick={() => setState({ phase: 'idle' })} sx={{ color: 'text.disabled', p: 0.25 }}>
          <X size={14} />
        </IconButton>
      </Box>
    )
  }

  return null
}
