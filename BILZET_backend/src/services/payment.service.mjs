import prisma from '../config/prisma.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import { round2 } from '../utils/calculations.mjs';
import { AUDIT_ACTIONS } from '../utils/constants.mjs';
import { recordAudit } from '../middleware/audit.middleware.mjs';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.mjs';
import { requireTenantId, assertTenantOwnership } from '../middleware/auth.middleware.mjs';

const resolveAuthorizedBusinessId = (user, suppliedBusinessId = null) => {
  if (!user) {
    throw ApiError.unauthorized('Authentication required');
  }
  const isSuperAdmin = user.role === 'SUPER_ADMIN' || Boolean(user.isSuperAdmin);
  const activeBusinessId = requireTenantId({ user });

  if (suppliedBusinessId && !isSuperAdmin && suppliedBusinessId !== activeBusinessId) {
    throw ApiError.forbidden('Access denied: businessId does not match your authorized workspace');
  }

  return isSuperAdmin && suppliedBusinessId ? suppliedBusinessId : activeBusinessId;
};

/**
 * Collects credit payment from a customer (tenant-isolated, transactional Prisma).
 */
export const collectCreditPayment = async (paymentData, user, context = {}) => {
  const { customerId, saleId, amount, method, referenceNumber, notes, businessId: suppliedBusinessId } = paymentData || {};
  const activeBusinessId = resolveAuthorizedBusinessId(user, suppliedBusinessId);

  const paymentAmount = round2(Number(amount));
  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw ApiError.badRequest('Payment amount must be greater than zero');
  }

  const selectedMethod = String(method || 'CASH').toUpperCase();

  return await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }
    assertTenantOwnership({ user }, customer.businessId, 'Customer');

    const currentBalance = round2(Number(customer.balance || 0));
    if (currentBalance <= 0) {
      throw ApiError.badRequest(`Customer '${customer.name}' has no outstanding credit balance`);
    }
    if (paymentAmount > currentBalance) {
      throw ApiError.badRequest(
        `Payment amount (₹${paymentAmount}) exceeds customer's outstanding credit (₹${currentBalance})`
      );
    }

    let targetSale = null;
    if (saleId) {
      targetSale = await tx.sale.findUnique({ where: { id: saleId } });
      if (!targetSale) {
        throw ApiError.notFound('Sale not found');
      }
      assertTenantOwnership({ user }, targetSale.businessId, 'Sale');
    }

    const payment = await tx.payment.create({
      data: {
        businessId: customer.businessId || activeBusinessId,
        customerId: customer.id,
        saleId: saleId || null,
        amount: paymentAmount,
        method: selectedMethod,
        transactionId: referenceNumber || null,
        note: notes || `Credit payment received from ${customer.name}`,
      },
    });

    const updatedCustomer = await tx.customer.update({
      where: { id: customer.id },
      data: { balance: { decrement: paymentAmount } },
    });

    if (targetSale) {
      const newPaid = round2(Number(targetSale.paidAmount || 0) + paymentAmount);
      const grand = round2(Number(targetSale.grandTotal || 0));
      const status = newPaid >= grand ? 'PAID' : 'PARTIAL';
      await tx.sale.update({
        where: { id: targetSale.id },
        data: { paidAmount: newPaid, paymentStatus: status },
      });
    }

    try {
      await recordAudit({
        user,
        action: AUDIT_ACTIONS.CREATE_PAYMENT,
        entity: 'Payment',
        entityId: payment.id,
        description: `Collected ₹${paymentAmount} credit payment from customer '${customer.name}'`,
        metadata: {
          customerId: customer.id,
          amount: paymentAmount,
          remainingCredit: Number(updatedCustomer.balance || 0),
        },
        req: context.req,
      });
    } catch (_) {}

    return {
      payment: { ...payment, _id: payment.id },
      remainingCredit: round2(Number(updatedCustomer.balance || 0)),
    };
  });
};

/**
 * Pays outstanding balance to a supplier (tenant-isolated, transactional Prisma).
 */
export const makeSupplierPayment = async (paymentData, user, context = {}) => {
  const { supplierId, amount, method, referenceNumber, notes, businessId: suppliedBusinessId } = paymentData || {};
  const activeBusinessId = resolveAuthorizedBusinessId(user, suppliedBusinessId);

  const payAmount = round2(Number(amount));
  if (!Number.isFinite(payAmount) || payAmount <= 0) {
    throw ApiError.badRequest('Payment amount must be greater than zero');
  }

  const selectedMethod = String(method || 'CASH').toUpperCase();

  return await prisma.$transaction(async (tx) => {
    const supplier = await tx.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier) {
      throw ApiError.notFound('Supplier not found');
    }
    assertTenantOwnership({ user }, supplier.businessId, 'Supplier');

    const payment = await tx.payment.create({
      data: {
        businessId: supplier.businessId || activeBusinessId,
        amount: payAmount,
        method: selectedMethod,
        transactionId: referenceNumber || null,
        note: notes || `Settlement payment to supplier ${supplier.name} (${supplier.id})`,
      },
    });

    const updatedSupplier = await tx.supplier.update({
      where: { id: supplier.id },
      data: { balance: { decrement: payAmount } },
    });

    try {
      await recordAudit({
        user,
        action: AUDIT_ACTIONS.CREATE_PAYMENT,
        entity: 'Payment',
        entityId: payment.id,
        description: `Paid ₹${payAmount} to supplier '${supplier.name}'`,
        metadata: {
          supplierId: supplier.id,
          amount: payAmount,
          remainingBalance: Number(updatedSupplier.balance || 0),
        },
        req: context.req,
      });
    } catch (_) {}

    return {
      payment: { ...payment, _id: payment.id },
      remainingBalance: round2(Number(updatedSupplier.balance || 0)),
    };
  });
};

/**
 * Lists tenant-scoped payments with filters and pagination (Prisma).
 */
export const getPayments = async (query = {}, user = null) => {
  const activeBusinessId = resolveAuthorizedBusinessId(user, query.businessId || null);
  const { page, limit, skip } = getPaginationParams(query);

  const where = {
    ...(activeBusinessId ? { businessId: activeBusinessId } : {}),
  };

  if (query.customerId) where.customerId = query.customerId;
  if (query.saleId) where.saleId = query.saleId;
  if (query.method) where.method = String(query.method).toUpperCase();
  if (query.startDate || query.endDate) {
    where.createdAt = {};
    if (query.startDate) where.createdAt.gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        sale: { select: { id: true, invoiceNumber: true } },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    payments: payments.map((p) => ({ ...p, _id: p.id, amount: Number(p.amount || 0) })),
    meta: buildPaginationMeta(total, page, limit),
  };
};

export default {
  collectCreditPayment,
  makeSupplierPayment,
  getPayments,
};
