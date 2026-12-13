import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from './store/useStore'
import { useSocket } from './hooks/useSocket'
import { useApi } from './hooks/useApi'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import PairingRequestModal from './components/PairingRequestModal'
import Dashboard from './pages/Dashboard'
import MyDevices from './pages/MyDevices'
import Connect from './pages/Connect'
import AuthorizedDevices from './pages/AuthorizedDevices'
import ActiveSessions from './pages/ActiveSessions'
import Security from './pages/Security'
import Settings from './pages/Settings'
import Setup from './pages/Setup'

export default function App() {
  const { token, device, pendingRequests, setRustdeskInstalled } = useStore()
  const [appReady, setAppReady] = useState(false)
  const navigate = useNavigate()

  useSocket()

  useEffect(() => {
    async function init() {
      const result = await window.api.rustdesk.isInstalled()
      setRustdeskInstalled(result.data ?? false)
      setAppReady(true)
    }
    init()
  }, [])

  if (!appReady) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />
          </div>
          <p className="text-slate-400">Starting RemoteLink...</p>
        </div>
      </div>
    )
  }

  if (!token || !device) {
    return (
      <div className="flex h-full flex-col bg-slate-950">
        <TitleBar />
        <div className="flex-1 overflow-hidden">
          <Routes>
            <Route path="/setup" element={<Setup />} />
            <Route path="*" element={<Navigate to="/setup" replace />} />
          </Routes>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col bg-slate-950">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {pendingRequests.map((req) => (
        <PairingRequestModal key={req.requestId} request={req} />
      ))}
    </div>
  )
}
