import { useStore } from '../store/useStore'
import type {
  ApiResponse,
  GeneratePairingCodeResponse,
  RequestConnectionResponse,
  PairingStatusResponse,
  DashboardStats,
  AuthorizedDevice,
  Session,
  AuditLog,
} from '@remotelink/shared'

export function useApi() {
  const { token, settings } = useStore()

  async function request<T>(
    path: string,
    options?: RequestInit
  ): Promise<ApiResponse<T>> {
    const response = await fetch(`${settings.backendUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options?.headers,
      },
    })
    return response.json() as Promise<ApiResponse<T>>
  }

  return {
    getMe: () => request('/api/devices/me'),
    updateMe: (data: { name?: string; unattendedAccess?: boolean }) =>
      request('/api/devices/me', { method: 'PATCH', body: JSON.stringify(data) }),
    getDashboard: () => request<DashboardStats>('/api/devices/dashboard'),

    generatePairingCode: () =>
      request<GeneratePairingCodeResponse>('/api/pairing/generate', { method: 'POST' }),
    requestConnection: (code: string, clientName: string, clientRustdeskId: string) =>
      request<RequestConnectionResponse>('/api/pairing/request', {
        method: 'POST',
        body: JSON.stringify({ code, clientName, clientRustdeskId }),
      }),
    approveConnection: (
      requestId: string,
      rememberDevice: boolean,
      rustdeskPassword: string,
      clientName: string,
      clientRustdeskId: string
    ) =>
      request('/api/pairing/approve', {
        method: 'POST',
        body: JSON.stringify({ requestId, rememberDevice, rustdeskPassword, clientName, clientRustdeskId }),
      }),
    rejectConnection: (requestId: string) =>
      request('/api/pairing/reject', { method: 'POST', body: JSON.stringify({ requestId }) }),
    getPairingStatus: (requestId: string) =>
      request<PairingStatusResponse>(`/api/pairing/status/${requestId}`),
    getPendingRequests: () => request('/api/pairing/pending'),

    getActiveSessions: () => request<Session[]>('/api/sessions/active'),
    getSessions: () => request<Session[]>('/api/sessions'),
    endSession: (sessionId: string) =>
      request(`/api/sessions/${sessionId}/end`, { method: 'POST' }),

    getAuthorizedDevices: () => request<AuthorizedDevice[]>('/api/authorized'),
    revokeAuthorization: (id: string) => request(`/api/authorized/${id}`, { method: 'DELETE' }),
    revokeAll: () => request('/api/authorized/revoke-all', { method: 'POST' }),

    getAuditLog: (limit?: number) =>
      request<AuditLog[]>(`/api/audit${limit ? `?limit=${limit}` : ''}`),
  }
}
