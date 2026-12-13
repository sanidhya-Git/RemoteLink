import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'
import { logAudit } from '../lib/audit'
import { getSocketServer } from '../socket'

const router = Router()

function generatePairingCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

router.post('/generate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const deviceId = req.device!.id
  const expiryMinutes = parseInt(process.env.PAIRING_CODE_EXPIRY_MINUTES || '5', 10)

  await prisma.pairingCode.updateMany({
    where: { hostId: deviceId, usedAt: null, expiresAt: { gt: new Date() } },
    data: { expiresAt: new Date() },
  })

  let code: string
  let attempts = 0
  do {
    code = generatePairingCode()
    const existing = await prisma.pairingCode.findUnique({ where: { code } })
    if (!existing || existing.expiresAt < new Date()) break
    attempts++
  } while (attempts < 10)

  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000)
  const pairingCode = await prisma.pairingCode.create({
    data: { code, hostId: deviceId, expiresAt },
  })

  await logAudit(deviceId, 'pairing_code_generated', `Code ${code} generated`, req.ip)

  res.json({
    success: true,
    data: {
      code: pairingCode.code,
      expiresAt: pairingCode.expiresAt.toISOString(),
    },
  })
})

const requestSchema = z.object({
  code: z.string().length(6).regex(/^\d{6}$/),
  clientName: z.string().min(1).max(64).trim(),
  clientRustdeskId: z.string().min(1).max(32).trim(),
})

router.post('/request', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const result = requestSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: result.error.issues[0].message })
    return
  }

  const { code, clientName, clientRustdeskId } = result.data
  const clientId = req.device!.id

  const pairingCode = await prisma.pairingCode.findUnique({ where: { code } })
  if (!pairingCode || pairingCode.expiresAt < new Date() || pairingCode.usedAt) {
    res.status(400).json({ success: false, error: 'Invalid or expired pairing code' })
    return
  }

  if (pairingCode.hostId === clientId) {
    res.status(400).json({ success: false, error: 'Cannot connect to yourself' })
    return
  }

  const existingRequest = await prisma.pairingRequest.findFirst({
    where: { pairingCodeId: pairingCode.id, clientId, status: 'pending' },
  })

  if (existingRequest) {
    res.json({ success: true, data: { requestId: existingRequest.id, status: 'pending' } })
    return
  }

  const pairingRequest = await prisma.pairingRequest.create({
    data: { pairingCodeId: pairingCode.id, clientId },
  })

  await logAudit(clientId, 'pairing_requested', `Requested connection to host`, req.ip)

  const io = getSocketServer()
  io.to(`device:${pairingCode.hostId}`).emit('pairing:new_request', {
    requestId: pairingRequest.id,
    clientId,
    clientName,
    clientPlatform: req.device!.name,
    requestedAt: pairingRequest.createdAt.toISOString(),
  })

  res.json({
    success: true,
    data: { requestId: pairingRequest.id, status: 'pending' },
  })
})

const approveSchema = z.object({
  requestId: z.string(),
  rememberDevice: z.boolean().default(false),
  rustdeskPassword: z.string().min(6),
  clientName: z.string().min(1).max(64).trim(),
  clientRustdeskId: z.string().min(1).max(32).trim(),
})

router.post('/approve', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const result = approveSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: result.error.issues[0].message })
    return
  }

  const { requestId, rememberDevice, rustdeskPassword, clientName, clientRustdeskId } = result.data
  const hostId = req.device!.id

  const pairingRequest = await prisma.pairingRequest.findUnique({
    where: { id: requestId },
    include: { pairingCode: true },
  })

  if (!pairingRequest || pairingRequest.pairingCode.hostId !== hostId) {
    res.status(404).json({ success: false, error: 'Request not found' })
    return
  }

  if (pairingRequest.status !== 'pending') {
    res.status(400).json({ success: false, error: 'Request already resolved' })
    return
  }

  const session = await prisma.session.create({
    data: { hostId, clientId: pairingRequest.clientId, status: 'active' },
  })

  // Store connection info so web clients can retrieve it via GET /status/:requestId
  // instead of relying on the Socket.IO push (which requires a persistent server).
  await prisma.pairingRequest.update({
    where: { id: requestId },
    data: {
      status: 'approved',
      resolvedAt: new Date(),
      connectionHostId: req.device!.rustdeskId,
      connectionPass: rustdeskPassword,
      connectionServer: process.env.RUSTDESK_SERVER_HOST || '',
    },
  })

  await prisma.pairingCode.update({
    where: { id: pairingRequest.pairingCodeId },
    data: { usedAt: new Date() },
  })

  if (rememberDevice) {
    await prisma.authorizedDevice.upsert({
      where: { hostId_clientId: { hostId, clientId: pairingRequest.clientId } },
      create: {
        hostId,
        clientId: pairingRequest.clientId,
        clientName,
        clientRustdeskId,
        isActive: true,
        lastConnectedAt: new Date(),
      },
      update: {
        isActive: true,
        revokedAt: null,
        clientName,
        clientRustdeskId,
        lastConnectedAt: new Date(),
      },
    })
    await logAudit(hostId, 'authorization_granted', `Authorized "${clientName}"`, req.ip)
  }

  await logAudit(hostId, 'pairing_approved', `Approved connection from "${clientName}"`, req.ip)
  await logAudit(pairingRequest.clientId, 'pairing_approved', `Connection approved by host`, req.ip)

  const io = getSocketServer()
  io.to(`device:${pairingRequest.clientId}`).emit('pairing:approved', {
    rustdeskHostId: req.device!.rustdeskId,
    rustdeskPassword,
    sessionId: session.id,
    serverHost: process.env.RUSTDESK_SERVER_HOST || 'localhost',
  })

  res.json({ success: true, data: { sessionId: session.id } })
})

router.post('/reject', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({ requestId: z.string() })
  const result = schema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: 'Invalid request' })
    return
  }

  const { requestId } = result.data
  const hostId = req.device!.id

  const pairingRequest = await prisma.pairingRequest.findUnique({
    where: { id: requestId },
    include: { pairingCode: true },
  })

  if (!pairingRequest || pairingRequest.pairingCode.hostId !== hostId) {
    res.status(404).json({ success: false, error: 'Request not found' })
    return
  }

  if (pairingRequest.status !== 'pending') {
    res.status(400).json({ success: false, error: 'Request already resolved' })
    return
  }

  await prisma.pairingRequest.update({
    where: { id: requestId },
    data: { status: 'rejected', resolvedAt: new Date() },
  })

  await logAudit(hostId, 'pairing_rejected', 'Connection request rejected', req.ip)

  const io = getSocketServer()
  io.to(`device:${pairingRequest.clientId}`).emit('pairing:rejected', {
    requestId,
    reason: 'The host declined your connection request',
  })

  res.json({ success: true })
})

router.get('/pending', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const requests = await prisma.pairingRequest.findMany({
    where: {
      pairingCode: { hostId: req.device!.id },
      status: 'pending',
      createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) },
    },
    include: { client: { select: { name: true, platform: true } } },
    orderBy: { createdAt: 'desc' },
  })

  res.json({
    success: true,
    data: requests.map((r) => ({
      requestId: r.id,
      clientId: r.clientId,
      clientName: r.client.name,
      clientPlatform: r.client.platform,
      requestedAt: r.createdAt.toISOString(),
    })),
  })
})

// Polling endpoint for web clients that cannot receive Socket.IO push events.
// Returns the current status of a pairing request and, once approved, the
// RustDesk connection info needed to launch the session.
router.get('/status/:requestId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { requestId } = req.params
  const clientId = req.device!.id

  const pairingRequest = await prisma.pairingRequest.findUnique({
    where: { id: requestId },
  })

  if (!pairingRequest || pairingRequest.clientId !== clientId) {
    res.status(404).json({ success: false, error: 'Request not found' })
    return
  }

  const response: Record<string, unknown> = { status: pairingRequest.status }

  if (pairingRequest.status === 'approved' && pairingRequest.connectionHostId) {
    response.connectionInfo = {
      rustdeskHostId: pairingRequest.connectionHostId,
      rustdeskPassword: pairingRequest.connectionPass,
      serverHost: pairingRequest.connectionServer,
    }
  }

  res.json({ success: true, data: response })
})

export default router
