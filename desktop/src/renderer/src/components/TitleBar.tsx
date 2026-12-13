import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Minus, Square, X, Wifi, WifiOff } from 'lucide-react'
import { useStore } from '../store/useStore'

export default function TitleBar() {
  const { isConnectedToServer, pendingRequests } = useStore()

  return (
    <Box
      className="drag-region"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 36,
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        px: 1.5,
        flexShrink: 0,
      }}
    >
      {/* Left: logo + app name */}
      <Box className="no-drag" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          sx={{
            width: 20,
            height: 20,
            bgcolor: '#fff',
            borderRadius: 0.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography sx={{ fontSize: '0.625rem', fontWeight: 700, color: '#000', lineHeight: 1 }}>
            R
          </Typography>
        </Box>
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'text.primary' }}>
          RemoteLink
        </Typography>
        {pendingRequests.length > 0 && (
          <Box
            sx={{
              bgcolor: '#f57c00',
              color: '#fff',
              borderRadius: '50%',
              width: 16,
              height: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.5rem',
              fontWeight: 700,
            }}
          >
            {pendingRequests.length}
          </Box>
        )}
      </Box>

      {/* Right: connection status + window controls */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {isConnectedToServer
            ? <Wifi size={11} style={{ color: '#388e3c' }} />
            : <WifiOff size={11} style={{ color: '#d32f2f' }} />}
          <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled' }}>
            {isConnectedToServer ? 'Connected' : 'Offline'}
          </Typography>
        </Box>

        <Box className="no-drag" sx={{ display: 'flex' }}>
          <Box
            component="button"
            onClick={() => window.api.window.minimize()}
            sx={btnSx}
          >
            <Minus size={11} />
          </Box>
          <Box
            component="button"
            onClick={() => window.api.window.maximize()}
            sx={btnSx}
          >
            <Square size={11} />
          </Box>
          <Box
            component="button"
            onClick={() => window.api.window.close()}
            sx={{ ...btnSx, '&:hover': { bgcolor: '#d32f2f', color: '#fff' } }}
          >
            <X size={12} />
          </Box>
        </Box>
      </Box>
    </Box>
  )
}

const btnSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 36,
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  color: '#555',
  transition: 'background 0.15s, color 0.15s',
  '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#ccc' },
} as const
