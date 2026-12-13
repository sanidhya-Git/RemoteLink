import { prisma } from './prisma'
import type { AuditAction } from '@remotelink/shared'

export async function logAudit(
  deviceId: string,
  action: AuditAction,
  details?: string,
  ipAddress?: string
) {
  await prisma.auditLog.create({
    data: { deviceId, action, details: details ?? null, ipAddress: ipAddress ?? null },
  })
}
