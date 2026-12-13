import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '@renderer/store/useStore'
import { useSocket } from '@renderer/hooks/useSocket'
import Sidebar from '@renderer/components/Sidebar'
import Dashboard from '@renderer/pages/Dashboard'
import MyDevices from '@renderer/pages/MyDevices'
import AuthorizedDevices from '@renderer/pages/AuthorizedDevices'
import ActiveSessions from '@renderer/pages/ActiveSessions'
import Security from '@renderer/pages/Security'
// Web-specific pages replace Electron IPC-dependent versions
import Setup from './pages/Setup'
import Connect from './pages/Connect'
import Settings from './pages/Settings'
import RemoteDesktop from './pages/RemoteDesktop'

export default function App() {
  const { token, device, pendingNavigation, setPendingNavigation } = useStore()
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
      <div className="flex min-h-screen flex-col bg-slate-950">
        <Routes>
          <Route path="/setup" element={<Setup />} />
          <Route path="*" element={<Navigate to="/setup" replace />} />
        </Routes>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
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
      </main>
    </div>
  )
}
