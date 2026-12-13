import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma'
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '@remotelink/shared'

let io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> | null = null

// No-op facade used when Socket.IO is not initialised (Vercel serverless).
// All .to().emit() calls become silent no-ops so REST route handlers don't throw.
const noop = {
  to: (_room: string) => ({ emit: (_event: string, _data: unknown) => {} }),
} as unknown as Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>

export function getSocketServer() {
  return io ?? noop
}

export function createSocketServer(httpServer: HttpServer) {
  io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
    httpServer,
    {
      cors: {
        origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
        credentials: true,
      },
      pingTimeout: 30000,
      pingInterval: 10000,
    }
  )

  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token as string
    if (!token) {
      next(new Error('No token provided'))
      return
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { deviceId: string }
      const device = await prisma.device.findUnique({
        where: { id: payload.deviceId },
        select: { id: true, name: true },
      })

      if (!device) {
        next(new Error('Device not found'))
        return
      }

      socket.data.deviceId = device.id
      socket.data.deviceName = device.name
      socket.data.authenticated = true
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', async (socket) => {
    const { deviceId, deviceName } = socket.data
    console.log(`Device connected: ${deviceName} (${deviceId})`)

    socket.join(`device:${deviceId}`)

    await prisma.device.update({
      where: { id: deviceId },
      data: { lastSeenAt: new Date() },
    })

    socket.on('ping', () => {
      socket.emit('device:status', { deviceId, online: true })
    })

    socket.on('session:end', async ({ sessionId }) => {
      const session = await prisma.session.findUnique({ where: { id: sessionId } })
      if (!session || (session.hostId !== deviceId && session.clientId !== deviceId)) return
      if (session.status !== 'active') return

      const now = new Date()
      await prisma.session.update({
        where: { id: sessionId },
        data: {
          status: 'ended',
          endedAt: now,
          durationSeconds: Math.round((now.getTime() - session.startedAt.getTime()) / 1000),
        },
      })

      const otherDeviceId = session.hostId === deviceId ? session.clientId : session.hostId
      io!.to(`device:${otherDeviceId}`).emit('session:ended', { sessionId })
    })

    // WebRTC signaling relay — forward each signal to the other peer in the session room
    socket.on('signal:join', ({ sessionId }) => {
      socket.join(`session:${sessionId}`)
      socket.to(`session:${sessionId}`).emit('signal:peer-joined', { sessionId })
    })

    socket.on('signal:offer', (data) => {
      socket.to(`session:${data.sessionId}`).emit('signal:offer', data)
    })

    socket.on('signal:answer', (data) => {
      socket.to(`session:${data.sessionId}`).emit('signal:answer', data)
    })

    socket.on('signal:ice', (data) => {
      socket.to(`session:${data.sessionId}`).emit('signal:ice', data)
    })

    socket.on('disconnect', () => {
      console.log(`Device disconnected: ${deviceName} (${deviceId})`)
    })
  })

  return io
}
