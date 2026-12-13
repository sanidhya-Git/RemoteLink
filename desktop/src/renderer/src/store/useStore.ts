import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Device, Session, AuthorizedDevice, PairingRequest } from '@remotelink/shared'

interface Settings {
  backendUrl: string
  deviceName: string
  autoStart: boolean
}

interface AppState {
  device: Device | null
  token: string | null
  settings: Settings
  activeSessions: Session[]
  pendingRequests: PairingRequest[]
  authorizedDevices: AuthorizedDevice[]
  isConnectedToServer: boolean
  // Pending router navigation set by socket events; consumed and cleared by App
  pendingNavigation: string | null

  setDevice: (device: Device | null) => void
  setToken: (token: string | null) => void
  setSettings: (settings: Partial<Settings>) => void
  setActiveSessions: (sessions: Session[]) => void
  addPendingRequest: (request: PairingRequest) => void
  removePendingRequest: (requestId: string) => void
  setAuthorizedDevices: (devices: AuthorizedDevice[]) => void
  removeAuthorizedDevice: (id: string) => void
  setConnectedToServer: (connected: boolean) => void
  setPendingNavigation: (target: string | null) => void
  logout: () => void
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      device: null,
      token: null,
      settings: {
        backendUrl: import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001',
        deviceName: '',
        autoStart: false,
      },
      activeSessions: [],
      pendingRequests: [],
      authorizedDevices: [],
      isConnectedToServer: false,
      pendingNavigation: null,

      setDevice: (device) => set({ device }),
      setToken: (token) => set({ token }),
      setSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),
      setActiveSessions: (sessions) => set({ activeSessions: sessions }),
      addPendingRequest: (request) =>
        set((state) => ({
          pendingRequests: [request, ...state.pendingRequests.filter((r) => r.requestId !== request.requestId)],
        })),
      removePendingRequest: (requestId) =>
        set((state) => ({
          pendingRequests: state.pendingRequests.filter((r) => r.requestId !== requestId),
        })),
      setAuthorizedDevices: (devices) => set({ authorizedDevices: devices }),
      removeAuthorizedDevice: (id) =>
        set((state) => ({
          authorizedDevices: state.authorizedDevices.filter((d) => d.id !== id),
        })),
      setConnectedToServer: (isConnectedToServer) => set({ isConnectedToServer }),
      setPendingNavigation: (pendingNavigation) => set({ pendingNavigation }),
      logout: () => set({ device: null, token: null }),
    }),
    {
      name: 'remotelink-store',
      partialize: (state) => ({
        token: state.token,
        device: state.device,
        settings: state.settings,
      }),
    }
  )
)
