import type { PairingRequest, Session } from './types'

export interface ServerToClientEvents {
  'pairing:new_request': (request: PairingRequest) => void
  'pairing:approved': (data: { sessionId: string }) => void
  'pairing:rejected': (data: { requestId: string; reason?: string }) => void
  'pairing:expired': (data: { requestId: string }) => void
  'session:started': (session: Pick<Session, 'id' | 'hostId' | 'clientId' | 'startedAt'>) => void
  'session:ended': (data: { sessionId: string }) => void
  'authorization:revoked': (data: { authorizationId: string; hostName: string }) => void
  'device:status': (data: { deviceId: string; online: boolean }) => void
  'error': (data: { code: string; message: string }) => void
}

export interface ClientToServerEvents {
  'device:identify': (data: { deviceId: string; token: string }) => void
  'pairing:respond': (data: { requestId: string; approved: boolean }) => void
  'session:end': (data: { sessionId: string }) => void
  'ping': () => void
}

export interface InterServerEvents {
  ping: () => void
}

export interface SocketData {
  deviceId: string
  deviceName: string
  authenticated: boolean
}
