import prisma from '../config/prisma.mjs';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.mjs';

/**
 * Records a history entry ONLY when a user successfully creates or adds a record.
 * Deduplicates by (action, entity, entityId) to prevent duplicate history on retries.
 */
export const recordCreationHistory = async ({
  prismaClient = prisma,
  userId = null,
  businessId = null,
  action,
  entity,
  entityId,
  details = {},
}) => {
  if (!action || !entity || !entityId) {
    return null;
  }

  try {
    const existing = await prismaClient.auditLog.findFirst({
      where: {
        action,
        entity,
        entityId: String(entityId),
      },
      select: { id: true },
    });

    if (existing) {
      return existing;
    }

    return await prismaClient.auditLog.create({
      data: {
        userId: userId || null,
        action,
        entity,
        entityId: String(entityId),
        changes: {
          eventType: action,
          businessId: businessId || null,
          ...details,
          recordedAt: new Date().toISOString(),
        },
      },
    });
  } catch (err) {
    console.warn('[AuditService] recordCreationHistory notice:', err?.message);
    return null;
  }
};

export const getAuditLogs = async (query = {}, user = null) => {
  const { page, limit, skip } = getPaginationParams(query);
  const where = {};

  if (user && user.role !== 'SUPER_ADMIN' && !user.isSuperAdmin) {
    if (user.businessId) {
      where.businessId = user.businessId;
    }
  } else if (query.businessId) {
    where.businessId = query.businessId;
  }

  if (query.action) where.action = query.action;
  if (query.entity) where.entity = query.entity;
  if (query.userId) where.userId = query.userId;
  if (query.startDate || query.endDate) {
    where.createdAt = {};
    if (query.startDate) where.createdAt.gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs,
    meta: buildPaginationMeta(total, page, limit),
  };
};

export default {
  getAuditLogs,
  recordCreationHistory,
};
