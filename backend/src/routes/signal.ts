import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'

const router = Router()

const postSchema = z.object({
  type: z.enum(['ready', 'offer', 'answer', 'ice']),
  payload: z.string().max(65536),
})

// POST /api/signal/:sessionId — store a signal for the other peer to pick up
router.post('/:sessionId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const sessionId = String(req.params.sessionId)
  const result = postSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: result.error.issues[0].message })
    return
  }

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { hostId: true, clientId: true, status: true },
  })

  if (!session) {
    res.status(404).json({ success: false, error: 'Session not found' })
    return
  }

  const deviceId = req.device!.id
  if (session.hostId !== deviceId && session.clientId !== deviceId) {
    res.status(403).json({ success: false, error: 'Not part of this session' })
    return
  }

  const from = session.hostId === deviceId ? 'host' : 'client'

  await prisma.signal.create({
    data: { sessionId, from, type: result.data.type, payload: result.data.payload },
  })

  res.json({ success: true })
})

// GET /api/signal/:sessionId?from=host|client — consume unconsumed signals from one side
router.get('/:sessionId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const sessionId = String(req.params.sessionId)
  const from = String(req.query.from ?? '')

  if (from !== 'host' && from !== 'client') {
    res.status(400).json({ success: false, error: 'from must be host or client' })
    return
  }

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { hostId: true, clientId: true },
  })

  if (!session) {
    res.status(404).json({ success: false, error: 'Session not found' })
    return
  }

  const deviceId = req.device!.id
  if (session.hostId !== deviceId && session.clientId !== deviceId) {
    res.status(403).json({ success: false, error: 'Not part of this session' })
    return
  }

  const myRole = session.hostId === deviceId ? 'host' : 'client'
  if (from === myRole) {
    res.status(400).json({ success: false, error: 'Cannot read your own signals' })
    return
  }

  const signals = await prisma.signal.findMany({
    where: { sessionId, from, consumed: false },
    orderBy: { createdAt: 'asc' },
    select: { id: true, type: true, payload: true },
  })

  if (signals.length > 0) {
    await prisma.signal.updateMany({
      where: { id: { in: signals.map((s) => s.id) } },
      data: { consumed: true },
    })
  }

  // Best-effort cleanup of old signals (> 10 min) to keep the table small
  prisma.signal
    .deleteMany({
      where: { sessionId, createdAt: { lt: new Date(Date.now() - 10 * 60 * 1000) } },
    })
    .catch(() => {})

  res.json({ success: true, data: signals })
})

export default router
