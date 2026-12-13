export interface Device {
  id: string
  name: string
  rustdeskId: string
  platform: string
  createdAt: string
  lastSeenAt: string | null
}

export interface PairingCode {
  id: string
  code: string
  hostId: string
  expiresAt: string
  usedAt: string | null
  createdAt: string
}

export interface AuthorizedDevice {
  id: string
  hostId: string
  clientId: string
  clientName: string
  clientRustdeskId: string
  isActive: boolean
  createdAt: string
  revokedAt: string | null
  lastConnectedAt: string | null
}

export interface Session {
  id: string
  hostId: string
  clientId: string
  hostName: string
  clientName: string
  startedAt: string
  endedAt: string | null
  status: SessionStatus
  durationSeconds: number | null
}

export type SessionStatus = 'active' | 'ended' | 'terminated'

export interface AuditLog {
  id: string
  deviceId: string
  deviceName: string
  action: AuditAction
  details: string | null
  ipAddress: string | null
  createdAt: string
}

export type AuditAction =
  | 'device_registered'
  | 'pairing_code_generated'
  | 'pairing_requested'
  | 'pairing_approved'
  | 'pairing_rejected'
  | 'connection_established'
  | 'session_ended'
  | 'authorization_granted'
  | 'authorization_revoked'
  | 'unattended_access_enabled'
  | 'unattended_access_disabled'

export interface PairingRequest {
  requestId: string
  clientId: string
  clientName: string
  clientPlatform: string
  requestedAt: string
}

export interface ConnectionInfo {
  rustdeskHostId: string
  rustdeskPassword: string
  sessionId: string
  serverHost: string
}

export interface ApiResponse<T = void> {
  success: boolean
  data?: T
  error?: string
}

export interface RegisterDeviceRequest {
  name: string
  rustdeskId: string
  platform: string
}

export interface RegisterDeviceResponse {
  device: Device
  token: string
}

export interface GeneratePairingCodeResponse {
  code: string
  expiresAt: string
}

export interface RequestConnectionRequest {
  code: string
  clientName: string
  clientRustdeskId: string
}

export interface RequestConnectionResponse {
  requestId: string
  status: 'pending'
}

export interface PairingStatusResponse {
  status: 'pending' | 'approved' | 'rejected'
  connectionInfo?: {
    rustdeskHostId: string
    rustdeskPassword: string
    serverHost: string
  }
}

export interface ApproveConnectionRequest {
  requestId: string
  rememberDevice: boolean
  rustdeskPassword: string
}

export interface DashboardStats {
  totalAuthorizedDevices: number
  activeSessions: number
  totalSessions: number
  unattendedAccessEnabled: boolean
  currentPairingCode: PairingCode | null
}
