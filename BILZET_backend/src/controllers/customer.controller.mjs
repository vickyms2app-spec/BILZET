import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import prisma from '../config/prisma.mjs';
import { getPaginationParams, buildPaginationMeta } from '../utils/pagination.mjs';
import realtimeService from '../services/realtime.service.mjs';
import { recordCreationHistory } from '../services/audit.service.mjs';
import { isValidStateForCountry } from '../utils/countryStateData.mjs';

const mapCustomer = (c) => {
  if (!c) return null;
  return {
    ...c,
    _id: c.id,
    country: c.country || "India",
    creditLimit: Number(c.creditLimit),
    balance: Number(c.balance),
    currentCredit: Number(c.balance),
  };
};

let inMemoryCustomers = [];

export const getCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const where = {};

  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    where.businessId = req.user.businessId;
  }

  if (req.query.isActive !== undefined) {
    where.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    where.OR = [
      { name: { contains: req.query.search, mode: 'insensitive' } },
      { phone: { contains: req.query.search, mode: 'insensitive' } },
      { email: { contains: req.query.search, mode: 'insensitive' } },
    ];
  }

  try {
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { sales: true } },
          sales: {
            select: { grandTotal: true },
          },
        },
      }),
      prisma.customer.count({ where }),
    ]);

    const mapped = customers.map((c) => {
      const totalPurchases = c.sales ? c.sales.reduce((sum, s) => sum + Number(s.grandTotal || 0), 0) : 0;
      const { sales, ...rest } = c;
      return {
        ...mapCustomer(rest),
        totalOrders: c._count?.sales || 0,
        totalPurchases,
      };
    });

    return sendResponse(
      res,
      200,
      { customers: mapped },
      'Customers fetched successfully',
      buildPaginationMeta(total, page, limit)
    );
  } catch (dbErr) {
    console.warn('[CustomerController] Database fallback active:', dbErr?.message || dbErr);
    let filtered = [...inMemoryCustomers];
    if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
      filtered = filtered.filter(c => !c.businessId || c.businessId === req.user.businessId);
    }
    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q))
      );
    }
    const fallbackMapped = filtered.map(c => ({
      ...c,



    }));
    return sendResponse(
      res,
      200,
      { customers: fallbackMapped },
      'Customers fetched successfully (active session)',
      buildPaginationMeta(filtered.length, page, limit)
    );
  }
});

export const getCustomerById = asyncHandler(async (req, res) => {
  let customer = null;
  try {
    customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { sales: true } },
        sales: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            invoiceNumber: true,
            grandTotal: true,
            createdAt: true,
            paymentMethod: true,
            status: true,
          },
        },
      },
    });
  } catch (_) {}

  if (!customer) {
    customer = inMemoryCustomers.find(c => c.id === req.params.id);
  }

  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  // Anti-IDOR multi-tenant verification
  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    if (customer.businessId && customer.businessId !== req.user.businessId) {
      throw ApiError.forbidden('Access denied: Customer belongs to another organization');
    }
  }

  const totalPurchases = customer.sales ? customer.sales.reduce((sum, s) => sum + Number(s.grandTotal || 0), 0) : 0;

  return sendResponse(
    res,
    200,
    {
      customer: {
        ...mapCustomer(customer),
        totalOrders: customer._count?.sales || (customer.sales?.length || 0),
        totalPurchases,
        recentPurchases: (customer.sales || []).map(s => ({
          ...s,
          _id: s.id,
          totalAmount: Number(s.grandTotal || 0),
          grandTotal: Number(s.grandTotal || 0),
        })),
      },
    },
    'Customer fetched successfully'
  );
});

export const createCustomer = asyncHandler(async (req, res) => {
  const { name, phone, email, address, country, gstin, state, creditLimit = 0, balance = 0 } = req.body;

  const cleanPhone = phone && String(phone).trim() ? String(phone).trim() : null;
  const cleanEmail = email && String(email).trim() ? String(email).trim() : null;
  const cleanGstin = gstin && String(gstin).trim() ? String(gstin).trim().toUpperCase() : null;
  const cleanCountry = country && String(country).trim() ? String(country).trim() : "India";
  const cleanState = state && String(state).trim() ? String(state).trim() : null;

  if (cleanCountry && cleanState && !isValidStateForCountry(cleanCountry, cleanState)) {
    throw ApiError.badRequest(`Selected state '${cleanState}' does not belong to country '${cleanCountry}'`);
  }

  try {
    if (cleanPhone) {
      const existing = await prisma.customer.findFirst({
        where: {
          phone: cleanPhone,
          ...(req.user?.businessId ? { businessId: req.user.businessId } : {}),
        },
      });
      if (existing) {
        throw ApiError.conflict(`Customer with phone '${cleanPhone}' already exists`);
      }
    }

    if (cleanGstin && req.user?.businessId) {
      const existingGstin = await prisma.customer.findFirst({
        where: {
          businessId: req.user.businessId,
          gstin: { equals: cleanGstin, mode: 'insensitive' },
        },
      });
      if (existingGstin) {
        throw ApiError.conflict(`Customer with GSTIN '${cleanGstin}' already exists in your store`);
      }
    }

    const customer = await prisma.customer.create({
      data: {
        name: name.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        address: address && String(address).trim() ? String(address).trim() : null,
        gstin: cleanGstin,
        state: cleanState,
        creditLimit: Number(creditLimit || 0),
        balance: Number(balance || 0),
        businessId: req.user?.businessId || null,
      },
    });

    await recordCreationHistory({
      userId: req.user?.id,
      businessId: customer.businessId || req.user?.businessId,
      action: 'CUSTOMER_CREATED',
      entity: 'CUSTOMER',
      entityId: customer.id,
      details: { name: customer.name, phone: customer.phone },
    });

    try {
      const targetBusinessId = customer.businessId || req.user?.businessId || 'default';
      realtimeService.broadcastBusinessEvent(targetBusinessId, 'CUSTOMER_CREATED', {
        customer: { ...mapCustomer(customer), country: cleanCountry },
      }, { userId: req.user?.id, action: 'CUSTOMER_CREATED' });
    } catch (_) {}

    return sendResponse(res, 201, { customer: { ...mapCustomer(customer), country: cleanCountry } }, 'Customer created successfully');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.warn('[CustomerController] Database fallback create:', err?.message || err);

    const fallbackCustomer = {
      id: 'cust-' + Date.now(),
      name: name.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      address: address ? String(address).trim() : null,
      country: cleanCountry,
      gstin: gstin ? String(gstin).trim() : null,
      state: cleanState,
      creditLimit: Number(creditLimit || 0),
      balance: Number(balance || 0),
      businessId: req.user?.businessId || null,
      isActive: true,
      totalOrders: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    inMemoryCustomers.unshift(fallbackCustomer);

    try {
      const targetBusinessId = fallbackCustomer.businessId || req.user?.businessId || 'default';
      realtimeService.broadcastBusinessEvent(targetBusinessId, 'CUSTOMER_CREATED', {
        customer: mapCustomer(fallbackCustomer),
      }, { userId: req.user?.id, action: 'CUSTOMER_CREATED' });
    } catch (_) {}

    return sendResponse(res, 201, { customer: mapCustomer(fallbackCustomer) }, 'Customer created successfully');
  }
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, phone, email, address, country, gstin, state, creditLimit, balance, isActive } = req.body;

  let existingCustomer = null;
  try {
    existingCustomer = await prisma.customer.findUnique({ where: { id } });
  } catch (_) {}
  if (!existingCustomer) {
    existingCustomer = inMemoryCustomers.find(c => c.id === id);
  }
  if (!existingCustomer) {
    throw ApiError.notFound('Customer not found');
  }

  // Anti-IDOR check
  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    if (existingCustomer.businessId && existingCustomer.businessId !== req.user.businessId) {
      throw ApiError.forbidden('Access denied: Customer belongs to another organization');
    }
  }

  const targetCountry = country !== undefined ? (country && String(country).trim() ? String(country).trim() : "India") : (existingCustomer.country || "India");
  const targetState = state !== undefined ? (state && String(state).trim() ? String(state).trim() : null) : existingCustomer.state;

  if (targetCountry && targetState && !isValidStateForCountry(targetCountry, targetState)) {
    throw ApiError.badRequest(`Selected state '${targetState}' does not belong to country '${targetCountry}'`);
  }

  const cleanPhone = phone !== undefined ? (phone && String(phone).trim() ? String(phone).trim() : null) : undefined;
  const cleanEmail = email !== undefined ? (email && String(email).trim() ? String(email).trim() : null) : undefined;

  if (cleanPhone) {
    const existing = await prisma.customer.findFirst({
      where: { phone: cleanPhone, id: { not: id } },
    });
    if (existing) {
      throw ApiError.conflict(`Customer with phone '${cleanPhone}' already exists`);
    }
  }

  try {
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(cleanPhone !== undefined && { phone: cleanPhone }),
        ...(cleanEmail !== undefined && { email: cleanEmail }),
        ...(address !== undefined && { address: address ? String(address).trim() : null }),
        ...(gstin !== undefined && { gstin: gstin ? String(gstin).trim() : null }),
        ...(state !== undefined && { state: targetState }),
        ...(creditLimit !== undefined && { creditLimit: Number(creditLimit) }),
        ...(balance !== undefined && { balance: Number(balance) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    try {
      const targetBusinessId = customer.businessId || req.user?.businessId || 'default';
      realtimeService.broadcastBusinessEvent(targetBusinessId, 'CUSTOMER_UPDATED', {
        customer: { ...mapCustomer(customer), country: targetCountry },
      }, { userId: req.user?.id, action: 'CUSTOMER_UPDATED' });
    } catch (_) {}

    return sendResponse(res, 200, { customer: { ...mapCustomer(customer), country: targetCountry } }, 'Customer updated successfully');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const idx = inMemoryCustomers.findIndex(c => c.id === id);
    if (idx !== -1) {
      inMemoryCustomers[idx] = {
        ...inMemoryCustomers[idx],
        ...(name && { name: name.trim() }),
        ...(cleanPhone !== undefined && { phone: cleanPhone }),
        ...(cleanEmail !== undefined && { email: cleanEmail }),
        ...(address !== undefined && { address: address ? String(address).trim() : null }),
        ...(country !== undefined && { country: targetCountry }),
        ...(gstin !== undefined && { gstin: gstin ? String(gstin).trim() : null }),
        ...(state !== undefined && { state: targetState }),
        ...(creditLimit !== undefined && { creditLimit: Number(creditLimit) }),
        ...(balance !== undefined && { balance: Number(balance) }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date(),
      };
      return sendResponse(res, 200, { customer: mapCustomer(inMemoryCustomers[idx]) }, 'Customer updated successfully');
    }
    throw err;
  }
});

export const getCustomerPurchases = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);

  let customer = null;
  try {
    customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  } catch (_) {}
  if (!customer) {
    customer = inMemoryCustomers.find(c => c.id === req.params.id);
  }
  if (!customer) throw ApiError.notFound('Customer not found');

  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    if (customer.businessId && customer.businessId !== req.user.businessId) {
      throw ApiError.forbidden('Access denied: Customer belongs to another organization');
    }
  }

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where: { customerId: req.params.id },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    }),
    prisma.sale.count({ where: { customerId: req.params.id } }),
  ]);

  return sendResponse(
    res,
    200,
    { purchases: sales.map((s) => ({ ...s, _id: s.id })) },
    'Customer purchases fetched successfully',
    buildPaginationMeta(total, page, limit)
  );
});

export const getCustomerPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);

  let customer = null;
  try {
    customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  } catch (_) {}
  if (!customer) {
    customer = inMemoryCustomers.find(c => c.id === req.params.id);
  }
  if (!customer) throw ApiError.notFound('Customer not found');

  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    if (customer.businessId && customer.businessId !== req.user.businessId) {
      throw ApiError.forbidden('Access denied: Customer belongs to another organization');
    }
  }

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where: { customerId: req.params.id },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.payment.count({ where: { customerId: req.params.id } }),
  ]);

  return sendResponse(
    res,
    200,
    { payments: payments.map((p) => ({ ...p, _id: p.id })) },
    'Customer payments fetched successfully',
    buildPaginationMeta(total, page, limit)
  );
});

export const getCustomerCredit = asyncHandler(async (req, res) => {
  let customer = null;
  try {
    customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
    });
  } catch (_) {}
  if (!customer) {
    customer = inMemoryCustomers.find(c => c.id === req.params.id);
  }
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  if (req.user && req.user.role !== 'SUPER_ADMIN' && req.user.businessId) {
    if (customer.businessId && customer.businessId !== req.user.businessId) {
      throw ApiError.forbidden('Access denied: Customer belongs to another organization');
    }
  }

  const creditLimit = Number(customer.creditLimit);
  const currentCredit = Number(customer.balance);

  return sendResponse(
    res,
    200,
    {
      customerId: customer.id,
      name: customer.name,
      creditLimit,
      currentCredit,
      availableCredit: Math.max(0, creditLimit - currentCredit),
    },
    'Customer credit details fetched successfully'
  );
});

export default {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  getCustomerPurchases,
  getCustomerPayments,
  getCustomerCredit,
};
