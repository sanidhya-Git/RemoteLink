import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import { useStore } from './store/useStore'
import { useSocket } from './hooks/useSocket'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import PairingRequestModal from './components/PairingRequestModal'
import UpdateNotification from './components/UpdateNotification'
import Dashboard from './pages/Dashboard'
import MyDevices from './pages/MyDevices'
import Connect from './pages/Connect'
import AuthorizedDevices from './pages/AuthorizedDevices'
import ActiveSessions from './pages/ActiveSessions'
import Security from './pages/Security'
import Settings from './pages/Settings'
import Setup from './pages/Setup'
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
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.default' }}>
        <TitleBar />
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          <Routes>
            <Route path="/setup" element={<Setup />} />
            <Route path="*" element={<Navigate to="/setup" replace />} />
          </Routes>
        </Box>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.default' }}>
      <TitleBar />
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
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
      </Box>

      {pendingRequests.map((req) => (
        <PairingRequestModal key={req.requestId} request={req} />
      ))}
      <UpdateNotification />
    </Box>
  )
}
