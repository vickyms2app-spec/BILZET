import prisma from '../config/prisma.mjs';

/**
 * Persistent in-app notification helper backed by PostgreSQL `notifications` table.
 * Stores `link`, `businessId`, `dedupeKey`, and `metadata` inside `Notification.data` (Json).
 * Supports an optional Prisma transaction client `tx` for atomic persistence.
 */
export async function notifyUser({
  userId,
  email = null,
  businessId = null,
  title,
  message,
  type = 'SYSTEM',
  link = '/join-team',
  metadata = {},
  tx = null,
  dedupeKey = null,
}) {
  if (!userId || !title || !message) return null;
  const db = tx || prisma;
  try {
    if (dedupeKey) {
      const existing = await db.notification.findFirst({
        where: {
          userId,
          type,
          data: { path: ['dedupeKey'], equals: dedupeKey },
        },
        select: { id: true },
      });
      if (existing) {
        return existing;
      }
    }

    const payload = {
      ...(metadata && typeof metadata === 'object' ? metadata : {}),
      ...(link ? { link } : {}),
      ...(businessId ? { businessId } : {}),
      ...(dedupeKey ? { dedupeKey } : {}),
    };

    return await db.notification.create({
      data: {
        userId,
        email: email ? String(email).toLowerCase().trim() : null,
        title,
        message,
        type,
        data: payload,
        isRead: false,
      },
    });
  } catch (err) {
    console.warn('[EcosystemNotify] Failed to create user notification:', err?.message);
    if (tx) throw err;
    return null;
  }
}

export async function notifySuperAdmins({
  title,
  message,
  type = 'ADMIN_ALERT',
  link = '/admin?tab=ecosystem',
  metadata = {},
  tx = null,
  dedupeKey = null,
}) {
  const db = tx || prisma;
  try {
    const admins = await db.user.findMany({
      where: { role: 'SUPER_ADMIN', isActive: true },
      select: { id: true, email: true },
    });
    if (!admins.length) {
      console.warn('[EcosystemNotify] No active SUPER_ADMIN user found to notify.');
      return [];
    }
    const results = [];
    for (const admin of admins) {
      const created = await notifyUser({
        userId: admin.id,
        email: admin.email || null,
        title,
        message,
        type,
        link,
        metadata,
        tx,
        dedupeKey,
      });
      if (created) results.push(created);
    }
    return results;
  } catch (err) {
    console.warn('[EcosystemNotify] Failed to notify super admins:', err?.message);
    if (tx) throw err;
    return [];
  }
}

export async function recordAdminAudit({ userId, businessId = null, action, entityType, entityId, details = {} }) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId: userId || null,
        businessId,
        action,
        entityType,
        entityId: entityId || null,
        details,
      },
    });
  } catch (err) {
    console.warn('[EcosystemNotify] Failed to record audit log:', err?.message);
    return null;
  }
}
