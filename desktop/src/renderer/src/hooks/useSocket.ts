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
      console.log('Connected to RemoteLink server')
      setConnectedToServer(true)
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from RemoteLink server')
      setConnectedToServer(false)
    })

    socket.on('pairing:new_request', (request) => {
      console.log('New pairing request:', request)
      addPendingRequest(request)
    })

    socket.on('pairing:approved', (info) => {
      console.log('Pairing approved, launching RustDesk connection')
      window.api.rustdesk.connect(info.rustdeskHostId, info.rustdeskPassword, info.serverHost)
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
