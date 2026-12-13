import { Router, Response } from 'express'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'
import { logAudit } from '../lib/audit'
import { getSocketServer } from '../socket'

const router = Router()

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const devices = await prisma.authorizedDevice.findMany({
    where: { hostId: req.device!.id },
    include: { client: { select: { platform: true, lastSeenAt: true } } },
    orderBy: { createdAt: 'desc' },
  })

  res.json({
    success: true,
    data: devices.map((d) => ({
      id: d.id,
      hostId: d.hostId,
      clientId: d.clientId,
      clientName: d.clientName,
      clientRustdeskId: d.clientRustdeskId,
      isActive: d.isActive,
      createdAt: d.createdAt.toISOString(),
      revokedAt: d.revokedAt?.toISOString() ?? null,
      lastConnectedAt: d.lastConnectedAt?.toISOString() ?? null,
    })),
  })
})

router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params
  const hostId = req.device!.id

  const auth = await prisma.authorizedDevice.findUnique({
    where: { id },
    include: { client: { select: { name: true } } },
  })

  if (!auth || auth.hostId !== hostId || !auth.isActive) {
    res.status(404).json({ success: false, error: 'Authorization not found' })
    return
  }

  await prisma.authorizedDevice.update({
    where: { id },
    data: { isActive: false, revokedAt: new Date() },
  })

  const activeSessions = await prisma.session.findMany({
    where: { hostId, clientId: auth.clientId, status: 'active' },
  })

  for (const session of activeSessions) {
    const now = new Date()
    await prisma.session.update({
      where: { id: session.id },
      data: {
        status: 'terminated',
        endedAt: now,
        durationSeconds: Math.round((now.getTime() - session.startedAt.getTime()) / 1000),
      },
    })
  }

  await logAudit(
    hostId,
    'authorization_revoked',
    `Revoked access for "${auth.clientName}"`,
    req.ip
  )

  const io = getSocketServer()
  io.to(`device:${auth.clientId}`).emit('authorization:revoked', {
    authorizationId: id,
    hostName: req.device!.name,
  })

  for (const session of activeSessions) {
    io.to(`device:${auth.clientId}`).emit('session:ended', { sessionId: session.id })
  }

  res.json({ success: true })
})

router.post('/revoke-all', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const hostId = req.device!.id

  const auths = await prisma.authorizedDevice.findMany({
    where: { hostId, isActive: true },
  })

  await prisma.authorizedDevice.updateMany({
    where: { hostId, isActive: true },
    data: { isActive: false, revokedAt: new Date() },
  })

  const activeSessions = await prisma.session.findMany({
    where: { hostId, status: 'active' },
  })

  for (const session of activeSessions) {
    const now = new Date()
    await prisma.session.update({
      where: { id: session.id },
      data: {
        status: 'terminated',
        endedAt: now,
        durationSeconds: Math.round((now.getTime() - session.startedAt.getTime()) / 1000),
      },
    })
  }

  await logAudit(hostId, 'authorization_revoked', 'All device authorizations revoked', req.ip)

  const io = getSocketServer()
  for (const auth of auths) {
    io.to(`device:${auth.clientId}`).emit('authorization:revoked', {
      authorizationId: auth.id,
      hostName: req.device!.name,
    })
  }

  for (const session of activeSessions) {
    io.to(`device:${session.clientId}`).emit('session:ended', { sessionId: session.id })
  }

  res.json({ success: true, data: { revokedCount: auths.length } })
})

export default router
