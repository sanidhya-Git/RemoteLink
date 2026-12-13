import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { v4 as uuidv4 } from 'uuid'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'
import { logAudit } from '../lib/audit'

const router = Router()

const registerSchema = z.object({
  name: z.string().min(1).max(64).trim(),
  rustdeskId: z.string().min(1).max(32).trim(),
  platform: z.string().default('windows'),
})

router.post('/register', async (req: Request, res: Response) => {
  const result = registerSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: result.error.issues[0].message })
    return
  }

  const { name, rustdeskId, platform } = result.data

  const rawToken = uuidv4() + '-' + uuidv4()
  const tokenHash = await bcrypt.hash(rawToken, 12)

  const existing = await prisma.device.findUnique({ where: { rustdeskId } })
  let device

  if (existing) {
    device = await prisma.device.update({
      where: { id: existing.id },
      data: { name, platform, tokenHash, lastSeenAt: new Date() },
    })
  } else {
    device = await prisma.device.create({
      data: { name, rustdeskId, platform, tokenHash },
    })
    await logAudit(device.id, 'device_registered', `Device "${name}" registered`, req.ip)
  }

  const jwtToken = jwt.sign(
    { deviceId: device.id },
    process.env.JWT_SECRET!,
    { expiresIn: '365d' }
  )

  res.json({
    success: true,
    data: {
      device: {
        id: device.id,
        name: device.name,
        rustdeskId: device.rustdeskId,
        platform: device.platform,
        createdAt: device.createdAt.toISOString(),
        lastSeenAt: device.lastSeenAt?.toISOString() ?? null,
      },
      token: jwtToken,
    },
  })
})

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const device = await prisma.device.findUnique({
    where: { id: req.device!.id },
    select: {
      id: true,
      name: true,
      rustdeskId: true,
      platform: true,
      unattendedAccess: true,
      createdAt: true,
      lastSeenAt: true,
    },
  })

  if (!device) {
    res.status(404).json({ success: false, error: 'Device not found' })
    return
  }

  res.json({ success: true, data: device })
})

router.patch('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    name: z.string().min(1).max(64).trim().optional(),
    unattendedAccess: z.boolean().optional(),
  })

  const result = schema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ success: false, error: result.error.issues[0].message })
    return
  }

  if (result.data.unattendedAccess !== undefined) {
    await logAudit(
      req.device!.id,
      result.data.unattendedAccess ? 'unattended_access_enabled' : 'unattended_access_disabled',
      undefined,
      req.ip
    )
  }

  const device = await prisma.device.update({
    where: { id: req.device!.id },
    data: result.data,
    select: {
      id: true,
      name: true,
      rustdeskId: true,
      platform: true,
      unattendedAccess: true,
      createdAt: true,
      lastSeenAt: true,
    },
  })

  res.json({ success: true, data: device })
})

router.get('/dashboard', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const deviceId = req.device!.id

  const [authorizedCount, activeSessionsCount, totalSessions, device, currentPairingCode] =
    await Promise.all([
      prisma.authorizedDevice.count({ where: { hostId: deviceId, isActive: true } }),
      prisma.session.count({ where: { hostId: deviceId, status: 'active' } }),
      prisma.session.count({ where: { hostId: deviceId } }),
      prisma.device.findUnique({ where: { id: deviceId }, select: { unattendedAccess: true } }),
      prisma.pairingCode.findFirst({
        where: { hostId: deviceId, usedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
      }),
    ])

  res.json({
    success: true,
    data: {
      totalAuthorizedDevices: authorizedCount,
      activeSessions: activeSessionsCount,
      totalSessions,
      unattendedAccessEnabled: device?.unattendedAccess ?? false,
      currentPairingCode: currentPairingCode
        ? {
            id: currentPairingCode.id,
            code: currentPairingCode.code,
            hostId: currentPairingCode.hostId,
            expiresAt: currentPairingCode.expiresAt.toISOString(),
            usedAt: currentPairingCode.usedAt?.toISOString() ?? null,
            createdAt: currentPairingCode.createdAt.toISOString(),
          }
        : null,
    },
  })
})

export default router
