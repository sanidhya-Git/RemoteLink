import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { Menu } from 'lucide-react'
import { useStore } from '@renderer/store/useStore'
import { useSocket } from '@renderer/hooks/useSocket'
import Sidebar, { DRAWER_W } from './components/Sidebar'
import PairingRequestModal from '@renderer/components/PairingRequestModal'
import Dashboard from '@renderer/pages/Dashboard'
import MyDevices from '@renderer/pages/MyDevices'
import AuthorizedDevices from '@renderer/pages/AuthorizedDevices'
import ActiveSessions from '@renderer/pages/ActiveSessions'
import Security from '@renderer/pages/Security'
import Setup from './pages/Setup'
import Connect from './pages/Connect'
import Settings from './pages/Settings'
import RemoteDesktop from './pages/RemoteDesktop'

export default function App() {
  const { token, device, pendingRequests, pendingNavigation, setPendingNavigation } = useStore()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  useSocket()

  useEffect(() => {
    if (pendingNavigation) {
      navigate(pendingNavigation)
      setPendingNavigation(null)
    }
  }, [pendingNavigation])

  if (!token || !device) {
    return (
      <Box sx={{ height: '100vh', bgcolor: 'background.default' }}>
        <Routes>
          <Route path="/setup" element={<Setup />} />
          <Route path="*" element={<Navigate to="/setup" replace />} />
        </Routes>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}>
      {/* Mobile top bar — hidden on desktop */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          display: { xs: 'flex', md: 'none' },
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar variant="dense" sx={{ gap: 1 }}>
          <IconButton
            size="small"
            onClick={() => setMobileOpen(true)}
            sx={{ color: 'text.primary' }}
          >
            <Menu size={20} />
          </IconButton>
          <Typography variant="body2" fontWeight={700} sx={{ color: 'text.primary' }}>
            RemoteLink
          </Typography>
          {pendingRequests.length > 0 && (
            <Box
              sx={{
                ml: 'auto',
                bgcolor: '#f57c00',
                color: '#fff',
                borderRadius: '50%',
                width: 20,
                height: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.625rem',
                fontWeight: 700,
              }}
            >
              {pendingRequests.length}
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <Box
        component="main"
        sx={{
          flex: 1,
          overflowY: 'auto',
          // On mobile: push content below the fixed AppBar (48px dense toolbar)
          pt: { xs: '48px', md: 0 },
          // On desktop: account for sidebar width
          width: { xs: '100%', md: `calc(100% - ${DRAWER_W}px)` },
        }}
      >
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/my-devices" element={<MyDevices />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/authorized" element={<AuthorizedDevices />} />
          <Route path="/sessions" element={<ActiveSessions />} />
          <Route path="/security" element={<Security />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/remote-desktop/:sessionId" element={<RemoteDesktop />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>

      {pendingRequests.map((req) => (
        <PairingRequestModal key={req.requestId} request={req} />
      ))}
    </Box>
  )
}
