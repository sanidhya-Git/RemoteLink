import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import { useStore } from '@renderer/store/useStore'
import { useSocket } from '@renderer/hooks/useSocket'
import Sidebar from '@renderer/components/Sidebar'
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
      <Sidebar />
      <Box component="main" sx={{ flex: 1, overflowY: 'auto' }}>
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
