import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '@remotelink/shared'
import { useStore } from '../store/useStore'

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socket: AppSocket | null = null

export function getSocket(): AppSocket | null {
  return socket
}

export function useSocket() {
  const { token, settings, setConnectedToServer, addPendingRequest, removePendingRequest } =
    useStore()
  const initialized = useRef(false)

  useEffect(() => {
    if (!token || initialized.current) return
    initialized.current = true

    socket = io(settings.backendUrl, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: Infinity,
    }) as AppSocket

    socket.on('connect', () => {
      setConnectedToServer(true)
    })

    socket.on('disconnect', () => {
      setConnectedToServer(false)
    })

    socket.on('pairing:new_request', (request) => {
      addPendingRequest(request)
    })

    socket.on('pairing:approved', ({ sessionId }) => {
      console.log('Pairing approved, session:', sessionId)
      // Phase 3 will initiate WebRTC signaling here
    })

    socket.on('pairing:rejected', ({ requestId }) => {
      removePendingRequest(requestId)
    })

    socket.on('session:ended', ({ sessionId }) => {
      console.log('Session ended:', sessionId)
    })

    socket.on('authorization:revoked', ({ hostName }) => {
      console.warn(`Authorization revoked by ${hostName}`)
    })

    return () => {
      socket?.disconnect()
      socket = null
      initialized.current = false
    }
  }, [token, settings.backendUrl])

  return socket
}
