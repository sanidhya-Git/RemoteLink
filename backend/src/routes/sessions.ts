import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'
import { logAudit } from '../lib/audit'
import { getSocketServer } from '../socket'

const router = Router()

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const sessions = await prisma.session.findMany({
    where: { hostId: req.device!.id },
    include: {
      host: { select: { name: true } },
      client: { select: { name: true, rustdeskId: true } },
    },
    orderBy: { startedAt: 'desc' },
    take: 100,
  })

  res.json({
    success: true,
    data: sessions.map((s) => ({
      id: s.id,
      hostId: s.hostId,
      clientId: s.clientId,
      hostName: s.host.name,
      clientName: s.client.name,
      status: s.status,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.endedAt?.toISOString() ?? null,
      durationSeconds: s.durationSeconds,
    })),
  })
})

router.get('/active', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const sessions = await prisma.session.findMany({
    where: {
      OR: [{ hostId: req.device!.id }, { clientId: req.device!.id }],
      status: 'active',
    },
    include: {
      host: { select: { name: true } },
      client: { select: { name: true } },
    },
    orderBy: { startedAt: 'desc' },
  })

  res.json({
    success: true,
    data: sessions.map((s) => ({
      id: s.id,
      hostId: s.hostId,
      clientId: s.clientId,
      hostName: s.host.name,
      clientName: s.client.name,
      status: s.status,
      startedAt: s.startedAt.toISOString(),
      endedAt: null,
      durationSeconds: null,
    })),
  })
})

router.post('/:id/end', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params
  const deviceId = req.device!.id

  const session = await prisma.session.findUnique({ where: { id } })
  if (!session) {
    res.status(404).json({ success: false, error: 'Session not found' })
    return
  }

  if (session.hostId !== deviceId && session.clientId !== deviceId) {
    res.status(403).json({ success: false, error: 'Unauthorized' })
    return
  }

  if (session.status !== 'active') {
    res.status(400).json({ success: false, error: 'Session is not active' })
    return
  }

  const now = new Date()
  const durationSeconds = Math.round((now.getTime() - session.startedAt.getTime()) / 1000)

  const updated = await prisma.session.update({
    where: { id },
    data: { status: 'ended', endedAt: now, durationSeconds },
  })

  await logAudit(deviceId, 'session_ended', `Session ${id} ended`, req.ip)

  const io = getSocketServer()
  const otherDeviceId = session.hostId === deviceId ? session.clientId : session.hostId
  io.to(`device:${otherDeviceId}`).emit('session:ended', { sessionId: id })

  res.json({
    success: true,
    data: {
      id: updated.id,
      status: updated.status,
      endedAt: updated.endedAt?.toISOString(),
      durationSeconds: updated.durationSeconds,
    },
  })
})

export default router
