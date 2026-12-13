import { Router, Response } from 'express'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthenticatedRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const take = Math.min(parseInt((req.query.limit as string) || '50', 10), 200)

  const logs = await prisma.auditLog.findMany({
    where: { deviceId: req.device!.id },
    orderBy: { createdAt: 'desc' },
    take,
    select: {
      id: true,
      action: true,
      details: true,
      ipAddress: true,
      createdAt: true,
      device: { select: { name: true } },
    },
  })

  res.json({
    success: true,
    data: logs.map((l) => ({
      id: l.id,
      deviceId: req.device!.id,
      deviceName: l.device.name,
      action: l.action,
      details: l.details,
      ipAddress: l.ipAddress,
      createdAt: l.createdAt.toISOString(),
    })),
  })
})

export default router
