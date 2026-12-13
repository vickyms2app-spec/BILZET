import prisma from '../config/prisma.mjs';

const SENSITIVE_KEY_RE = /(password|secret|token|signature|authorization|cookie|key|credential)/i;

function sanitizeAuditMetadata(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeAuditMetadata);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object') {
      out[k] = sanitizeAuditMetadata(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Helper to log audit events from controllers or services using Prisma (PostgreSQL).
 * Supports Prisma UUID / string identifiers, preserves tenant ownership, and redacts secrets.
 */
export const recordAudit = async ({
  req = null,
  user = null,
  action,
  entity,
  entityId = null,
  description = null,
  metadata = {},
}) => {
  try {
    const resolvedUser = user || req?.user || null;
    const userId = resolvedUser?.id || resolvedUser?._id || null;
    const businessId = resolvedUser?.businessId || null;
    const ipAddress =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.ip ||
      req?.socket?.remoteAddress ||
      '';
    const userAgent = req?.headers?.['user-agent'] || '';

    return await prisma.auditLog.create({
      data: {
        businessId: businessId ? String(businessId) : null,
        userId: userId ? String(userId) : null,
        action: String(action || 'UNKNOWN_ACTION'),
        entity: String(entity || 'System'),
        entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
        changes: {
          ...(description ? { description } : {}),
          ...(userAgent ? { userAgent } : {}),
          ...sanitizeAuditMetadata(metadata || {}),
        },
        ipAddress: ipAddress || null,
      },
    });
  } catch (error) {
    console.error('[AuditLog] Failed to record audit log:', error?.message || error);
    return null;
  }
};

export default recordAudit;
