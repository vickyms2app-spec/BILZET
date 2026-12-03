import crypto from 'crypto';
import prisma from '../config/prisma.mjs';
import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import { notifySuperAdmins, notifyUser, recordAdminAudit } from '../utils/ecosystemNotify.mjs';

const VALID_STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED'];
const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

function generateTicketRef() {
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TCK-${Date.now().toString().slice(-5)}-${rand}`;
}

export const createTicket = asyncHandler(async (req, res) => {
  const { category, subject, description, priority = 'MEDIUM', workspaceRole, businessId, attachments } = req.body;
  const cleanSubject = String(subject || '').trim();
  const cleanDesc = String(description || '').trim();
  const cleanCategory = String(category || 'General').trim();
  const normPriority = VALID_PRIORITIES.includes(String(priority).toUpperCase())
    ? String(priority).toUpperCase()
    : 'MEDIUM';

  if (!cleanSubject || !cleanDesc) {
    throw ApiError.badRequest('Subject and description are required.');
  }

  const ticket = await prisma.$transaction(async (tx) => {
    const created = await tx.supportTicket.create({
      data: {
        ticketRef: generateTicketRef(),
        userId: req.user.id,
        clerkUserId: req.user.googleId || req.user.id,
        workspaceRole: String(workspaceRole || req.user.role || 'USER'),
        businessId: businessId || req.user.businessId || null,
        category: cleanCategory,
        subject: cleanSubject,
        description: cleanDesc,
        priority: normPriority,
        status: 'OPEN',
      },
    });

    await tx.ticketMessage.create({
      data: {
        ticketId: created.id,
        senderId: req.user.id,
        senderName: req.user.name || req.user.email || 'User',
        senderRole: 'USER',
        message: cleanDesc,
        isInternal: false,
      },
    });

    if (Array.isArray(attachments) && attachments.length > 0) {
      await tx.ticketAttachment.createMany({
        data: attachments.slice(0, 5).map((a) => ({
          ticketId: created.id,
          fileName: String(a.fileName || 'attachment'),
          fileUrl: String(a.fileUrl || ''),
          mimeType: a.mimeType ? String(a.mimeType) : null,
          uploadedBy: req.user.id,
        })),
      });
    }

    return created;
  });

  await notifySuperAdmins({
    title: `New Support Ticket (${ticket.ticketRef})`,
    message: `[${normPriority}] ${cleanSubject} — ${req.user.email}`,
    type: 'SUPPORT_TICKET',
    link: '/admin?tab=support',
    metadata: { ticketId: ticket.id, ticketRef: ticket.ticketRef },
  });

  return sendResponse(res, 201, { ticket }, 'Support ticket created successfully');
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await prisma.supportTicket.findMany({
    where: { userId: req.user.id },
    include: {
      messages: { where: { isInternal: false }, orderBy: { createdAt: 'asc' } },
      attachments: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  return sendResponse(res, 200, { tickets }, 'Support tickets fetched successfully');
});

export function assertTicketAccess(ticket, user) {
  if (!ticket) {
    throw ApiError.notFound('Support ticket not found');
  }
  const isSuper = user?.role === 'SUPER_ADMIN' || Boolean(user?.isSuperAdmin);
  if (!isSuper && ticket.userId !== user?.id) {
    throw ApiError.forbidden('Access denied: You cannot access another user’s support ticket.');
  }
  return isSuper;
}

export const getTicketById = asyncHandler(async (req, res) => {
  const isSuper = req.user.role === 'SUPER_ADMIN' || Boolean(req.user.isSuperAdmin);
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: req.params.id },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      messages: {
        where: isSuper ? undefined : { isInternal: false },
        orderBy: { createdAt: 'asc' },
      },
      attachments: true,
      assignments: { orderBy: { createdAt: 'desc' } },
    },
  });

  assertTicketAccess(ticket, req.user);

  return sendResponse(res, 200, { ticket }, 'Support ticket fetched successfully');
});

export const replyToTicket = asyncHandler(async (req, res) => {
  const isSuper = req.user.role === 'SUPER_ADMIN' || Boolean(req.user.isSuperAdmin);
  const { message, isInternal = false } = req.body;
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    throw ApiError.badRequest('Reply message is required.');
  }

  const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
  if (!ticket) {
    throw ApiError.notFound('Support ticket not found');
  }
  if (!isSuper && ticket.userId !== req.user.id) {
    throw ApiError.forbidden('Access denied: You cannot reply to another user’s ticket.');
  }

  const internalFlag = isSuper ? Boolean(isInternal) : false;

  const createdMsg = await prisma.ticketMessage.create({
    data: {
      ticketId: ticket.id,
      senderId: req.user.id,
      senderName: req.user.name || req.user.email || (isSuper ? 'Super Admin' : 'User'),
      senderRole: isSuper ? 'SUPER_ADMIN' : 'USER',
      message: cleanMsg,
      isInternal: internalFlag,
    },
  });

  if (!internalFlag) {
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: isSuper ? 'WAITING_FOR_USER' : 'OPEN',
      },
    });

    if (isSuper) {
      await notifyUser({
        userId: ticket.userId,
        title: `Support Reply (${ticket.ticketRef})`,
        message: cleanMsg.slice(0, 140),
        type: 'SUPPORT_REPLY',
        link: '/support',
        metadata: { ticketId: ticket.id, ticketRef: ticket.ticketRef },
      });
    } else {
      await notifySuperAdmins({
        title: `User Reply on ${ticket.ticketRef}`,
        message: cleanMsg.slice(0, 140),
        type: 'SUPPORT_REPLY',
        link: '/admin?tab=support',
        metadata: { ticketId: ticket.id, ticketRef: ticket.ticketRef },
      });
    }
  }

  return sendResponse(res, 201, { message: createdMsg }, 'Reply posted successfully');
});

export const adminListTickets = asyncHandler(async (req, res) => {
  const { status, priority, category, role, search } = req.query;
  const where = {};
  if (status && VALID_STATUSES.includes(String(status).toUpperCase())) {
    where.status = String(status).toUpperCase();
  }
  if (priority && VALID_PRIORITIES.includes(String(priority).toUpperCase())) {
    where.priority = String(priority).toUpperCase();
  }
  if (category && category !== 'ALL') {
    where.category = String(category);
  }
  if (role && role !== 'ALL') {
    where.workspaceRole = String(role);
  }
  if (search) {
    where.OR = [
      { ticketRef: { contains: String(search), mode: 'insensitive' } },
      { subject: { contains: String(search), mode: 'insensitive' } },
    ];
  }

  const tickets = await prisma.supportTicket.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      messages: { orderBy: { createdAt: 'asc' } },
      attachments: true,
      assignments: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });

  return sendResponse(res, 200, { tickets }, 'All support tickets fetched');
});

export const adminUpdateTicket = asyncHandler(async (req, res) => {
  const { status, priority, internalNote, assignToId, assignToName } = req.body;
  const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
  if (!ticket) {
    throw ApiError.notFound('Support ticket not found');
  }

  const data = {};
  if (status && VALID_STATUSES.includes(String(status).toUpperCase())) {
    data.status = String(status).toUpperCase();
  }
  if (priority && VALID_PRIORITIES.includes(String(priority).toUpperCase())) {
    data.priority = String(priority).toUpperCase();
  }
  if (internalNote !== undefined) {
    data.internalNote = String(internalNote);
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticket.id },
    data,
  });

  if (assignToId && assignToName) {
    await prisma.ticketAssignment.create({
      data: {
        ticketId: ticket.id,
        assignedToId: String(assignToId),
        assignedToName: String(assignToName),
        assignedById: req.user.id,
      },
    });
  }

  await recordAdminAudit({
    userId: req.user.id,
    action: 'SUPPORT_TICKET_UPDATED',
    entityType: 'SupportTicket',
    entityId: ticket.id,
    details: { ticketRef: ticket.ticketRef, ...data },
  });

  if (data.status) {
    await notifyUser({
      userId: ticket.userId,
      title: `Ticket ${ticket.ticketRef} ${data.status.replace(/_/g, ' ')}`,
      message: `Your support ticket "${ticket.subject}" status is now ${data.status}.`,
      type: 'SUPPORT_STATUS',
      link: '/support',
    });
  }

  return sendResponse(res, 200, { ticket: updated }, 'Support ticket updated successfully');
});

export default {
  createTicket,
  getMyTickets,
  getTicketById,
  replyToTicket,
  adminListTickets,
  adminUpdateTicket,
};
