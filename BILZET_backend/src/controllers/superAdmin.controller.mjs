import bcrypt from 'bcryptjs';
import prisma from '../config/prisma.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import dealerOfferService from '../services/dealerOffer.service.mjs';

export const getOverviewStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalCustomers,
      totalSales,
      salesAggregate,
      subscriptions,
      recentUsers,
      appConfig,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.customer.count(),
      prisma.sale.count(),
      prisma.sale.aggregate({
        _sum: { grandTotal: true },
      }),
      prisma.subscription.findMany(),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.appConfig.findUnique({ where: { id: 'global-config' } }),
    ]);

    // Calculate subscription breakdown
    let mrr = 0;
    const tierCounts = { FREE: 0, PRO: 0, ENTERPRISE: 0 };
    subscriptions.forEach((s) => {
      const tier = (s.planTier || 'FREE').toUpperCase();
      if (tierCounts[tier] !== undefined) {
        tierCounts[tier]++;
      }
      if (s.status === 'ACTIVE') {
        mrr += Number(s.amount || 0);
      }
    });

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        suspendedUsers: totalUsers - activeUsers,
        totalCustomers,
        totalSales,
        totalRevenue: Number(salesAggregate._sum.grandTotal || 0),
        mrr,
        tierCounts,
        recentUsers,
        appConfig: appConfig || {
          maintenanceMode: false,
          announcementText: null,
          announcementType: 'info',
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 20, status = '', role = '', membership = '' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const take = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * take;

    const where = {};
    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { email: { contains: search.trim(), mode: 'insensitive' } },
        { phone: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }
    if (status === 'active') where.isActive = true;
    if (status === 'suspended') where.isActive = false;
    if (role && role.trim()) {
      where.role = String(role).trim().toUpperCase();
    }
    if (membership === 'owner') {
      where.isOwner = true;
    } else if (membership === 'member') {
      where.businessMemberships = { some: { status: 'ACTIVE' } };
    } else if (membership === 'ca') {
      where.caProfile = { isNot: null };
    } else if (membership === 'dealer') {
      where.dealerProfile = { isNot: null };
    } else if (membership === 'unassigned') {
      where.businessId = null;
      where.isOwner = false;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          googleId: true,
          role: true,
          isOwner: true,
          businessId: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          businessMemberships: {
            select: {
              id: true,
              role: true,
              status: true,
              business: { select: { id: true, name: true } },
            },
          },
          caProfile: {
            select: { id: true, firmName: true, icaiMembershipNo: true, status: true },
          },
          dealerProfile: {
            select: { id: true, businessName: true, partnerCategory: true, partnerCode: true, status: true },
          },
          subscriptions: {
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: { sales: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        users: users.map((u) => ({
          ...u,
          _id: u.id,
          activeSubscription: u.subscriptions?.[0] || null,
          salesCount: u._count.sales,
        })),
        pagination: {
          total,
          page: pageNum,
          limit: take,
          totalPages: Math.ceil(total / take) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) throw ApiError.notFound('User not found.');

    if (targetUser.email.toLowerCase() === 'vickyms2app@gmail.com') {
      throw ApiError.badRequest('The master super admin account cannot be suspended.');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
      select: { id: true, name: true, email: true, isActive: true },
    });

    res.json({
      success: true,
      message: `User account ${updated.isActive ? 'activated' : 'suspended'} successfully.`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { recordAdminAudit, notifyUser } = await import('../utils/ecosystemNotify.mjs');
    const { id } = req.params;
    const { role, reason } = req.body;
    const newRole = String(role || '').trim().toUpperCase();
    const cleanReason = String(reason || '').trim();

    if (!cleanReason) {
      return res.status(400).json({ success: false, message: 'A reason is required for manual role changes.' });
    }
    const allowedRoles = ['NONE', 'STAFF', 'CASHIER', 'MANAGER', 'CA', 'ADMIN', 'OWNER', 'BUSINESS_OWNER', 'DEALER'];
    if (!allowedRoles.includes(newRole)) {
      return res.status(400).json({ success: false, message: `Role '${newRole}' is not allowed for manual assignment.` });
    }

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) throw ApiError.notFound('User not found.');
    if (targetUser.role === 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, message: 'Super Admin platform role cannot be modified here.' });
    }

    const previousRole = targetUser.role;
    const updated = await prisma.user.update({
      where: { id },
      data: { role: newRole },
      select: { id: true, name: true, email: true, role: true },
    });

    await recordAdminAudit({
      userId: req.user?.id,
      action: 'MANUAL_ROLE_CHANGE',
      entityType: 'User',
      entityId: targetUser.id,
      details: {
        previousRole,
        newRole,
        adminId: req.user?.id,
        adminEmail: req.user?.email,
        reason: cleanReason,
        timestamp: new Date().toISOString(),
      },
    });

    await notifyUser({
      userId: targetUser.id,
      title: 'Workspace Role Updated',
      message: `An administrator updated your role from ${previousRole} to ${newRole}. Reason: ${cleanReason}`,
      type: 'ROLE_CHANGE',
      link: '/join-team',
    });

    res.json({
      success: true,
      message: `User role updated from ${previousRole} to ${newRole}.`,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      throw ApiError.badRequest('New password must be at least 6 characters long.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

export const getSubscriptions = async (req, res, next) => {
  try {
    const now = new Date();
    const [subscriptions, businesses] = await Promise.all([
      prisma.subscription.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, role: true },
          },
        },
      }),
      prisma.business.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          ownerId: true,
          name: true,
          email: true,
          createdAt: true,
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              subscriptions: {
                orderBy: { createdAt: 'desc' },
              },
            },
          },
          subscriptionOrders: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
    ]);

    const subsByUserId = new Map();
    for (const s of subscriptions) {
      if (!s?.userId) continue;
      const list = subsByUserId.get(s.userId) || [];
      list.push(s);
      subsByUserId.set(s.userId, list);
    }

    const businessSubscriptions = businesses.map((b) => {
      const ownerSubs =
        Array.isArray(b.owner?.subscriptions) && b.owner.subscriptions.length > 0
          ? b.owner.subscriptions
          : subsByUserId.get(b.owner?.id || b.ownerId) || [];
      const orders = Array.isArray(b.subscriptionOrders) ? b.subscriptionOrders : [];
      const latestSub = ownerSubs[0] || null;
      const latestPaidOrder = orders.find((o) => o.status === 'PAID') || orders[0] || null;

      const rawTier = latestSub?.planTier || latestPaidOrder?.planTier || 'FREE';
      const planTier = String(rawTier).toUpperCase();
      const planName =
        latestSub?.planName ||
        (planTier === 'PREMIUM'
          ? 'Premium Suite'
          : planTier === 'PRO'
          ? 'Pro Business'
          : planTier === 'ENTERPRISE'
          ? 'Enterprise Business'
          : planTier === 'TRIAL'
          ? 'Trial Plan'
          : 'Free Starter');

      const amount = Number(latestSub?.amount ?? latestPaidOrder?.amount ?? 0);
      const startDate = latestSub?.startDate || latestSub?.createdAt || latestPaidOrder?.createdAt || null;
      const expiresAt = latestSub?.expiresAt || latestSub?.endDate || null;

      let status = latestSub?.status
        ? String(latestSub.status).toUpperCase()
        : latestPaidOrder?.status === 'PAID'
        ? 'ACTIVE'
        : 'NOT_SUBSCRIBED';

      if (status === 'ACTIVE' && expiresAt && new Date(expiresAt) < now) {
        status = 'EXPIRED';
      }

      const paymentStatus = latestSub?.paymentStatus
        ? String(latestSub.paymentStatus).toUpperCase()
        : latestPaidOrder?.status
        ? String(latestPaidOrder.status).toUpperCase()
        : amount > 0
        ? 'PAID'
        : 'FREE';

      const history = [
        ...ownerSubs.map((s) => ({
          id: s.id,
          type: 'SUBSCRIPTION',
          planTier: s.planTier,
          planName: s.planName,
          amount: Number(s.amount || 0),
          status:
            s.status === 'ACTIVE' && (s.expiresAt || s.endDate) && new Date(s.expiresAt || s.endDate) < now
              ? 'EXPIRED'
              : s.status,
          paymentStatus: s.paymentStatus || (Number(s.amount || 0) > 0 ? 'PAID' : 'FREE'),
          paymentMethod: s.paymentMethod || null,
          paymentReference: s.paymentReference || null,
          startDate: s.startDate || s.createdAt,
          expiresAt: s.expiresAt || s.endDate || null,
          createdAt: s.createdAt,
        })),
        ...orders.map((o) => ({
          id: o.id,
          type: 'ORDER',
          orderId: o.orderId,
          paymentId: o.paymentId,
          planTier: o.planTier,
          planName: `${o.planTier} Order`,
          amount: Number(o.amount || 0),
          status: o.status,
          paymentStatus: o.status,
          paymentMethod: 'RAZORPAY',
          paymentReference: o.paymentId || o.orderId,
          startDate: o.createdAt,
          expiresAt: null,
          createdAt: o.createdAt,
        })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return {
        id: latestSub?.id || b.id,
        subscriptionId: latestSub?.id || null,
        businessId: b.id,
        businessName: b.name || 'Unnamed Business',
        registeredEmail: b.email || b.owner?.email || 'N/A',
        ownerName: b.owner?.name || 'N/A',
        ownerPhone: b.owner?.phone || null,
        planTier,
        planName,
        billingCycle: latestSub?.billingCycle || 'ANNUAL',
        amount,
        startDate,
        expiresAt,
        status,
        paymentStatus,
        hasSubscribed: Boolean(latestSub || latestPaidOrder?.status === 'PAID'),
        history,
      };
    });

    const stats = {
      totalRegisteredBusinesses: businessSubscriptions.length,
      totalSubscribedBusinesses: businessSubscriptions.filter((b) => b.hasSubscribed).length,
      activeSubscriptions: businessSubscriptions.filter((b) => b.status === 'ACTIVE').length,
      expiredSubscriptions: businessSubscriptions.filter((b) => b.status === 'EXPIRED').length,
      trialSubscriptions: businessSubscriptions.filter(
        (b) => b.status === 'TRIAL' || b.planTier === 'TRIAL'
      ).length,
    };

    res.json({
      success: true,
      data: {
        stats,
        businesses: businessSubscriptions,
        subscriptions: subscriptions.map((s) => ({
          ...s,
          _id: s.id,
          user: s.user ? { ...s.user, _id: s.user.id } : null,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateSubscription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { planName, planTier, status, billingCycle, amount, maxSubUsers, expiresAt } = req.body;

    const data = {};
    if (planName !== undefined) data.planName = planName;
    if (planTier !== undefined) data.planTier = planTier;
    if (status !== undefined) data.status = status;
    if (billingCycle !== undefined) data.billingCycle = billingCycle;
    if (amount !== undefined) data.amount = amount;
    if (maxSubUsers !== undefined) data.maxSubUsers = parseInt(maxSubUsers, 10) || 0;
    if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;

    const updated = await prisma.subscription.update({
      where: { id },
      data,
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    res.json({
      success: true,
      message: 'Subscription updated successfully.',
      data: { subscription: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const getAllCustomers = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const take = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * take;

    const where = {};
    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { phone: { contains: search.trim(), mode: 'insensitive' } },
        { email: { contains: search.trim(), mode: 'insensitive' } },
        { gstin: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        customers: customers.map((c) => ({ ...c, _id: c.id })),
        pagination: {
          total,
          page: pageNum,
          limit: take,
          totalPages: Math.ceil(total / take) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAppConfig = async (req, res, next) => {
  try {
    let config = await prisma.appConfig.findUnique({
      where: { id: 'global-config' },
    });
    if (!config) {
      config = await prisma.appConfig.create({
        data: {
          id: 'global-config',
          maintenanceMode: false,
          announcementText: null,
          announcementType: 'info',
        },
      });
    }

    res.json({
      success: true,
      data: { appConfig: config },
    });
  } catch (err) {
    next(err);
  }
};

export const updateAppConfig = async (req, res, next) => {
  try {
    const { maintenanceMode, announcementText, announcementType } = req.body;

    const data = {};
    if (maintenanceMode !== undefined) data.maintenanceMode = Boolean(maintenanceMode);
    if (announcementText !== undefined) data.announcementText = announcementText;
    if (announcementType !== undefined) data.announcementType = announcementType;

    const updated = await prisma.appConfig.upsert({
      where: { id: 'global-config' },
      create: {
        id: 'global-config',
        ...data,
      },
      update: data,
    });

    res.json({
      success: true,
      message: 'Global platform configuration updated.',
      data: { appConfig: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const getDealerOffers = async (req, res, next) => {
  try {
    const offers = await dealerOfferService.listOffers({ activeOnly: false });
    res.json({
      success: true,
      data: { offers },
    });
  } catch (err) {
    next(err);
  }
};

export const createDealerOffer = async (req, res, next) => {
  try {
    const offer = await dealerOfferService.createOffer(req.body, req.user);
    res.status(201).json({
      success: true,
      message: 'Dealer offer created successfully.',
      data: { offer },
    });
  } catch (err) {
    next(err);
  }
};

export const updateDealerOffer = async (req, res, next) => {
  try {
    const offer = await dealerOfferService.updateOffer(req.params.id, req.body);
    res.json({
      success: true,
      message: 'Dealer offer updated successfully.',
      data: { offer },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteDealerOffer = async (req, res, next) => {
  try {
    const result = await dealerOfferService.deleteOffer(req.params.id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
};

// ─── ECOSYSTEM & PARTNER MANAGEMENT ──────────────────────────────────────────

export const getEcosystemOverview = async (req, res, next) => {
  try {
    const { ensureDefaultPartnerCategories } = await import('./ecosystem.controller.mjs');
    const [
      businesses,
      businessApplications,
      caApplications,
      dealerApplications,
      partnerCategories,
      referrals,
      commissions,
      payouts,
      auditLogs,
    ] = await Promise.all([
      prisma.business.findMany({
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.businessRegistrationApplication.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.caProfile.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.dealerProfile.findMany({ orderBy: { createdAt: 'desc' } }),
      ensureDefaultPartnerCategories(),
      prisma.partnerReferral.findMany({
        include: { dealerProfile: { select: { businessName: true, partnerCode: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.partnerCommission.findMany({
        include: { dealerProfile: { select: { businessName: true, partnerCode: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.partnerPayout.findMany({
        include: { dealerProfile: { select: { businessName: true, partnerCode: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    res.json({
      success: true,
      data: {
        businesses: businesses.map((b) => ({
          ...b,
          subscriptions: b.owner?.subscriptions || [],
        })),
        businessApplications,
        caApplications,
        dealerApplications: dealerApplications.map((d) => ({
          ...d,
          commissionRate: Number(d.commissionRate || 0),
        })),
        partnerCategories: partnerCategories.map((c) => ({
          ...c,
          defaultCommissionRate: Number(c.defaultCommissionRate || 0),
        })),
        referrals,
        commissions: commissions.map((c) => ({
          ...c,
          subscriptionAmount: Number(c.subscriptionAmount || 0),
          commissionRate: Number(c.commissionRate || 0),
          amount: Number(c.amount || 0),
        })),
        payouts: payouts.map((p) => ({
          ...p,
          amount: Number(p.amount || 0),
        })),
        auditLogs,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const reviewBusinessApplication = async (req, res, next) => {
  try {
    const { notifyUser, recordAdminAudit } = await import('../utils/ecosystemNotify.mjs');
    const { status, rejectionReason, additionalInfoRequest, internalNote } = req.body;
    const targetStatus = String(status || '').trim().toUpperCase();
    if (!['APPROVED', 'REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED', 'SUSPENDED', 'PENDING'].includes(targetStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid business application status.' });
    }
    if (targetStatus === 'REJECTED' && !String(rejectionReason || '').trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }
    if (targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' && !String(additionalInfoRequest || '').trim()) {
      return res.status(400).json({ success: false, message: 'Please specify what additional information is required.' });
    }

    const appRecord = await prisma.businessRegistrationApplication.findUnique({
      where: { id: req.params.id },
    });
    if (!appRecord) {
      return res.status(404).json({ success: false, message: 'Business application not found.' });
    }

    if (targetStatus === 'APPROVED') {
      if (appRecord.approvedBusinessId) {
        return res.status(409).json({ success: false, message: 'Business is already approved and provisioned.' });
      }

      const result = await prisma.$transaction(async (tx) => {
        const newBiz = await tx.business.create({
          data: {
            ownerId: appRecord.userId,
            name: appRecord.businessName,
            businessType: appRecord.businessCategory || 'RETAIL',
            gstin: appRecord.gstin || null,
            phone: appRecord.phone,
            email: appRecord.ownerEmail,
            address: appRecord.address,
            state: appRecord.state,
          },
        });

        await tx.businessMember.upsert({
          where: { userId_businessId: { userId: appRecord.userId, businessId: newBiz.id } },
          update: { role: 'BUSINESS_OWNER', status: 'ACTIVE' },
          create: {
            userId: appRecord.userId,
            businessId: newBiz.id,
            role: 'BUSINESS_OWNER',
            status: 'ACTIVE',
          },
        });

        const ownerUser = await tx.user.findUnique({ where: { id: appRecord.userId } });
        if (ownerUser) {
          await tx.user.update({
            where: { id: ownerUser.id },
            data: {
              businessId: ownerUser.businessId || newBiz.id,
              isOwner: true,
              role: ownerUser.role === 'NONE' ? 'ADMIN' : ownerUser.role,
            },
          });
        }

        const planTier = ['FREE', 'PRO', 'PREMIUM', 'ENTERPRISE'].includes(appRecord.subscriptionPlan)
          ? appRecord.subscriptionPlan
          : 'FREE';
        await tx.subscription.create({
          data: {
            userId: appRecord.userId,
            planTier,
            planName: planTier === 'FREE' ? 'Free Starter' : `${planTier} Plan`,
            status: 'ACTIVE',
            isActive: true,
          },
        });

        let attributedDealer = null;
        if (appRecord.referringPartnerCode) {
          const dealer = await tx.dealerProfile.findUnique({
            where: { partnerCode: appRecord.referringPartnerCode },
          });
          if (dealer && dealer.status === 'APPROVED') {
            attributedDealer = dealer;
            await tx.dealerBusinessRelationship.upsert({
              where: {
                dealerProfileId_businessId: { dealerProfileId: dealer.id, businessId: newBiz.id },
              },
              update: { status: 'ACTIVE' },
              create: {
                dealerProfileId: dealer.id,
                businessId: newBiz.id,
                status: 'ACTIVE',
                notes: `Attributed via application ${appRecord.applicationRef}`,
              },
            });

            await tx.partnerReferral.create({
              data: {
                dealerProfileId: dealer.id,
                referralCode: dealer.partnerCode,
                customerName: appRecord.ownerName,
                referredEmail: appRecord.ownerEmail,
                referredPhone: appRecord.phone,
                referredUserId: appRecord.userId,
                referredBusinessId: newBiz.id,
                businessName: newBiz.name,
                subscriptionPlan: planTier,
                subscriptionStatus: 'ACTIVE',
                status: 'REGISTERED',
              },
            });
          }
        }

        const updatedApp = await tx.businessRegistrationApplication.update({
          where: { id: appRecord.id },
          data: {
            status: 'APPROVED',
            approvedBusinessId: newBiz.id,
            internalNote: internalNote !== undefined ? String(internalNote).trim() : appRecord.internalNote,
            rejectionReason: null,
            additionalInfoRequest: null,
            reviewedById: req.user?.id || null,
            reviewedAt: new Date(),
            approvedAt: new Date(),
          },
        });

        return { updatedApp, newBiz, attributedDealer };
      });

      await recordAdminAudit({
        userId: req.user?.id,
        businessId: result.newBiz.id,
        action: 'BUSINESS_APPLICATION_APPROVED',
        entityType: 'BusinessRegistrationApplication',
        entityId: appRecord.id,
        details: { applicationRef: appRecord.applicationRef, businessId: result.newBiz.id },
      });

      await notifyUser({
        userId: appRecord.userId,
        businessId: result.newBiz.id,
        title: 'Business Approved & Activated',
        message: `Your business "${result.newBiz.name}" (${appRecord.applicationRef}) has been approved!`,
        type: 'BUSINESS_APPROVED',
        link: '/dashboard',
      });

      if (result.attributedDealer) {
        await notifyUser({
          userId: result.attributedDealer.userId,
          title: 'Referred Business Approved',
          message: `${result.newBiz.name} registered with your partner code and has been approved.`,
          type: 'DEALER_REFERRAL',
          link: '/dealer-connect',
        });
      }

      return res.json({
        success: true,
        message: 'Business application approved and workspace activated.',
        data: { application: result.updatedApp, business: result.newBiz },
      });
    }

    const updatedApp = await prisma.businessRegistrationApplication.update({
      where: { id: appRecord.id },
      data: {
        status: targetStatus,
        rejectionReason: targetStatus === 'REJECTED' ? String(rejectionReason).trim() : null,
        additionalInfoRequest:
          targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' ? String(additionalInfoRequest).trim() : null,
        internalNote: internalNote !== undefined ? String(internalNote).trim() : appRecord.internalNote,
        reviewedById: req.user?.id || null,
        reviewedAt: new Date(),
      },
    });

    await recordAdminAudit({
      userId: req.user?.id,
      action: `BUSINESS_APPLICATION_${targetStatus}`,
      entityType: 'BusinessRegistrationApplication',
      entityId: appRecord.id,
      details: { applicationRef: appRecord.applicationRef, status: targetStatus },
    });

    await notifyUser({
      userId: appRecord.userId,
      title: `Business Application ${targetStatus.replace(/_/g, ' ')}`,
      message:
        targetStatus === 'REJECTED'
          ? `Your business application (${appRecord.applicationRef}) was rejected: ${rejectionReason}`
          : targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED'
          ? `Additional information requested for ${appRecord.businessName}: ${additionalInfoRequest}`
          : `Status updated for ${appRecord.businessName}: ${targetStatus}`,
      type: 'BUSINESS_STATUS',
      link: '/join-team',
    });

    res.json({
      success: true,
      message: `Business application marked as ${targetStatus}.`,
      data: { application: updatedApp },
    });
  } catch (err) {
    next(err);
  }
};

export const reviewCaApplication = async (req, res, next) => {
  try {
    const { notifyUser, recordAdminAudit } = await import('../utils/ecosystemNotify.mjs');
    const { status, rejectionReason, additionalInfoRequest, internalNote } = req.body;
    const targetStatus = String(status || '').trim().toUpperCase();
    if (!['APPROVED', 'REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED', 'SUSPENDED', 'PENDING'].includes(targetStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid CA status.' });
    }
    if (targetStatus === 'REJECTED' && !String(rejectionReason || '').trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }
    if (targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' && !String(additionalInfoRequest || '').trim()) {
      return res.status(400).json({ success: false, message: 'Additional information details are required.' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.caProfile.update({
        where: { id: req.params.id },
        data: {
          status: targetStatus,
          rejectionReason: targetStatus === 'REJECTED' ? String(rejectionReason).trim() : null,
          additionalInfoRequest:
            targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' ? String(additionalInfoRequest).trim() : null,
          ...(internalNote !== undefined && { internalNote: String(internalNote).trim() }),
          reviewedById: req.user?.id || null,
          reviewedAt: new Date(),
          ...(targetStatus === 'APPROVED' ? { approvedAt: new Date() } : {}),
        },
      });

      if (targetStatus === 'APPROVED' && profile.userId) {
        const caUser = await tx.user.findUnique({
          where: { id: profile.userId },
          select: { id: true, role: true },
        });
        if (caUser && (!caUser.role || caUser.role === 'NONE' || caUser.role === 'UNASSIGNED')) {
          await tx.user.update({
            where: { id: caUser.id },
            data: { role: 'CA' },
          });
        }
      }

      return profile;
    });

    await recordAdminAudit({
      userId: req.user?.id,
      action: `CA_APPLICATION_${targetStatus}`,
      entityType: 'CaProfile',
      entityId: updated.id,
      details: { firmName: updated.firmName, status: targetStatus },
    });

    await notifyUser({
      userId: updated.userId,
      title: `CA Connect ${targetStatus.replace(/_/g, ' ')}`,
      message:
        targetStatus === 'APPROVED'
          ? 'Your CA / Tax Consultant profile has been approved! CA Workspace is now active.'
          : targetStatus === 'REJECTED'
          ? `Your CA application was rejected: ${rejectionReason}`
          : targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED'
          ? `Additional information requested for CA Connect: ${additionalInfoRequest}`
          : `Your CA Connect status is now ${targetStatus}.`,
      type: 'CA_STATUS',
      link: targetStatus === 'APPROVED' ? '/ca-portal' : '/join-team',
    });

    res.json({
      success: true,
      message: `CA application marked as ${targetStatus}.`,
      data: { caProfile: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const reviewDealerApplication = async (req, res, next) => {
  try {
    const { notifyUser, recordAdminAudit } = await import('../utils/ecosystemNotify.mjs');
    const { status, rejectionReason, additionalInfoRequest, internalNote, commissionRate } = req.body;
    const targetStatus = String(status || '').trim().toUpperCase();
    if (!['APPROVED', 'REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED', 'SUSPENDED', 'PENDING'].includes(targetStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid dealer status.' });
    }
    if (targetStatus === 'REJECTED' && !String(rejectionReason || '').trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }
    if (targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' && !String(additionalInfoRequest || '').trim()) {
      return res.status(400).json({ success: false, message: 'Additional information details are required.' });
    }

    const updated = await prisma.dealerProfile.update({
      where: { id: req.params.id },
      data: {
        status: targetStatus,
        rejectionReason: targetStatus === 'REJECTED' ? String(rejectionReason).trim() : null,
        additionalInfoRequest:
          targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED' ? String(additionalInfoRequest).trim() : null,
        ...(internalNote !== undefined && { internalNote: String(internalNote).trim() }),
        reviewedById: req.user?.id || null,
        reviewedAt: new Date(),
        ...(targetStatus === 'APPROVED' ? { approvedAt: new Date() } : {}),
        ...(commissionRate !== undefined && !isNaN(Number(commissionRate))
          ? { commissionRate: Number(commissionRate) }
          : {}),
      },
    });

    await recordAdminAudit({
      userId: req.user?.id,
      action: `DEALER_APPLICATION_${targetStatus}`,
      entityType: 'DealerProfile',
      entityId: updated.id,
      details: { businessName: updated.businessName, status: targetStatus },
    });

    await notifyUser({
      userId: updated.userId,
      title: `Dealer Connect ${targetStatus.replace(/_/g, ' ')}`,
      message:
        targetStatus === 'APPROVED'
          ? 'Your Dealer Connect application has been approved! Dealer Workspace is now active.'
          : targetStatus === 'REJECTED'
          ? `Your Dealer application was rejected: ${rejectionReason}`
          : targetStatus === 'ADDITIONAL_INFORMATION_REQUIRED'
          ? `Additional information requested for Dealer Connect: ${additionalInfoRequest}`
          : `Your Dealer Connect status is now ${targetStatus}.`,
      type: 'DEALER_STATUS',
      link: targetStatus === 'APPROVED' ? '/dealer-connect' : '/join-team',
    });

    res.json({
      success: true,
      message: `Dealer application marked as ${targetStatus}.`,
      data: {
        dealerProfile: {
          ...updated,
          commissionRate: Number(updated.commissionRate || 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updatePartnerCategoryConfig = async (req, res, next) => {
  try {
    const { label, description, defaultCommissionRate, isActive } = req.body;
    if (label && String(label).toLowerCase().includes('software reseller')) {
      return res.status(400).json({
        success: false,
        message: 'Software Reseller is not an allowed partner category.',
      });
    }

    const updated = await prisma.partnerCategoryConfig.update({
      where: { id: req.params.id },
      data: {
        ...(label !== undefined && { label: String(label).trim() }),
        ...(description !== undefined && { description: String(description).trim() }),
        ...(defaultCommissionRate !== undefined && !isNaN(Number(defaultCommissionRate))
          ? { defaultCommissionRate: Number(defaultCommissionRate) }
          : {}),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    res.json({
      success: true,
      message: 'Partner category updated successfully.',
      data: {
        category: {
          ...updated,
          defaultCommissionRate: Number(updated.defaultCommissionRate || 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updatePartnerCommissionStatus = async (req, res, next) => {
  try {
    const targetStatus = String(req.body.status || '').trim().toUpperCase();
    if (!['PENDING', 'APPROVED', 'PAID', 'CANCELLED'].includes(targetStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid commission status.' });
    }
    const updated = await prisma.partnerCommission.update({
      where: { id: req.params.id },
      data: { status: targetStatus },
    });
    res.json({
      success: true,
      message: `Commission marked as ${targetStatus}.`,
      data: { commission: { ...updated, amount: Number(updated.amount || 0) } },
    });
  } catch (err) {
    next(err);
  }
};

export const processPartnerPayout = async (req, res, next) => {
  try {
    const targetStatus = String(req.body.status || '').trim().toUpperCase();
    if (!['REQUESTED', 'APPROVED', 'PAID', 'REJECTED'].includes(targetStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid payout status.' });
    }
    const updated = await prisma.partnerPayout.update({
      where: { id: req.params.id },
      data: {
        status: targetStatus,
        ...(req.body.adminNote !== undefined && { adminNote: String(req.body.adminNote).trim() }),
        ...(targetStatus === 'PAID' || targetStatus === 'REJECTED' ? { processedAt: new Date() } : {}),
      },
    });
    res.json({
      success: true,
      message: `Payout request marked as ${targetStatus}.`,
      data: { payout: { ...updated, amount: Number(updated.amount || 0) } },
    });
  } catch (err) {
    next(err);
  }
};

export const getPlatformDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      suspendedAccounts,
      totalBusinesses,
      activeBusinesses,
      pendingBusinessApplications,
      pendingDealerApplications,
      pendingCaApplications,
      subscriptions,
      subscriptionOrders,
      payouts,
      commissions,
      recentBizApps,
      recentDealerApps,
      recentCaApps,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: false } }),
      prisma.business.count(),
      prisma.business.count({ where: { owner: { isActive: true } } }),
      prisma.businessRegistrationApplication.count({ where: { status: 'PENDING' } }),
      prisma.dealerProfile.count({ where: { status: 'PENDING' } }),
      prisma.caProfile.count({ where: { status: 'PENDING' } }),
      prisma.subscription.findMany({
        select: { id: true, planTier: true, status: true, amount: true, paymentStatus: true, expiresAt: true },
      }),
      prisma.subscriptionOrder.findMany({
        select: { id: true, amount: true, status: true, planTier: true, createdAt: true },
      }),
      prisma.partnerPayout.findMany({
        select: { id: true, amount: true, status: true },
      }),
      prisma.partnerCommission.findMany({
        select: { id: true, amount: true, status: true },
      }),
      prisma.businessRegistrationApplication.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: { id: true, businessName: true, ownerName: true, ownerEmail: true, status: true, createdAt: true },
      }),
      prisma.dealerProfile.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: { id: true, businessName: true, ownerName: true, email: true, partnerCategory: true, status: true, createdAt: true },
      }),
      prisma.caProfile.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: { id: true, firmName: true, fullName: true, email: true, icaiMembershipNo: true, status: true, createdAt: true },
      }),
      prisma.auditLog.findMany({
        take: 12,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
    ]);

    const subscriptionOverview = {
      free: 0,
      pro: 0,
      premium: 0,
      expired: 0,
      activeCount: 0,
      paidCount: 0,
      pendingCount: 0,
    };
    let subscriptionRevenue = 0;

    for (const s of subscriptions) {
      const tier = String(s.planTier || 'FREE').toUpperCase();
      const st = String(s.status || '').toUpperCase();
      if (st === 'EXPIRED' || (s.expiresAt && new Date(s.expiresAt) < new Date())) {
        subscriptionOverview.expired++;
      } else if (st === 'ACTIVE') {
        subscriptionOverview.activeCount++;
      }
      if (tier === 'FREE') subscriptionOverview.free++;
      else if (tier === 'PRO') subscriptionOverview.pro++;
      else if (tier === 'PREMIUM' || tier === 'ENTERPRISE') subscriptionOverview.premium++;

      const paySt = String(s.paymentStatus || '').toUpperCase();
      if (paySt === 'PAID') subscriptionOverview.paidCount++;
      else subscriptionOverview.pendingCount++;

      if (st === 'ACTIVE' && paySt === 'PAID') {
        subscriptionRevenue += Number(s.amount || 0);
      }
    }

    const paidOrders = subscriptionOrders.filter((o) => o.status === 'PAID');
    const failedOrders = subscriptionOrders.filter((o) => o.status === 'FAILED');
    const totalPaymentsAmount = paidOrders.reduce((acc, o) => acc + Number(o.amount || 0) / 100, 0);

    const pendingPayoutsList = payouts.filter((p) => p.status === 'PENDING' || p.status === 'REQUESTED');
    const pendingPayoutsAmount = pendingPayoutsList.reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const approvedCommissionsAmount = commissions
      .filter((c) => c.status === 'APPROVED' || c.status === 'PAID')
      .reduce((acc, c) => acc + Number(c.amount || 0), 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalBusinesses,
          activeBusinesses,
          pendingBusinessApplications,
          pendingDealerApplications,
          pendingCaApplications,
          activeSubscriptions: subscriptionOverview.activeCount,
          totalPayments: paidOrders.length,
          totalPaymentsAmount,
          pendingPayouts: pendingPayoutsList.length,
          pendingPayoutsAmount,
          suspendedAccounts,
        },
        recentRegistrations: {
          businesses: recentBizApps.map((b) => ({ ...b, email: b.ownerEmail })),
          dealers: recentDealerApps,
          cas: recentCaApps,
        },
        subscriptionOverview,
        financialOverview: {
          successfulPayments: paidOrders.length,
          failedPayments: failedOrders.length,
          totalPaymentsAmount,
          subscriptionRevenue,
          pendingPayoutsAmount,
          approvedCommissionsAmount,
        },
        platformActivity: recentAuditLogs,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getBusinesses = async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    const where = {};
    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { gstin: { contains: search.trim(), mode: 'insensitive' } },
        { owner: { email: { contains: search.trim(), mode: 'insensitive' } } },
        { owner: { name: { contains: search.trim(), mode: 'insensitive' } } },
      ];
    }
    if (status === 'active') where.owner = { isActive: true };
    if (status === 'suspended') where.owner = { isActive: false };

    const businesses = await prisma.business.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            isActive: true,
            subscriptions: { take: 1, orderBy: { createdAt: 'desc' } },
          },
        },
        dealerRelationships: {
          include: {
            dealerProfile: { select: { id: true, businessName: true, partnerCode: true } },
          },
        },
        _count: { select: { businessMembers: true } },
      },
    });

    res.json({
      success: true,
      data: {
        businesses: businesses.map((b) => ({
          id: b.id,
          name: b.name,
          businessType: b.businessType,
          gstin: b.gstin,
          phone: b.phone,
          email: b.email,
          state: b.state,
          createdAt: b.createdAt,
          owner: b.owner
            ? {
                id: b.owner.id,
                name: b.owner.name,
                email: b.owner.email,
                phone: b.owner.phone,
                isActive: b.owner.isActive,
              }
            : null,
          subscription: b.owner?.subscriptions?.[0] || null,
          accountStatus: b.owner?.isActive ? 'ACTIVE' : 'SUSPENDED',
          referrals: b.dealerRelationships || [],
          membersCount: b._count?.businessMembers || 0,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateBusinessStatus = async (req, res, next) => {
  try {
    const { isActive, reason } = req.body;
    const { recordAdminAudit } = await import('../utils/ecosystemNotify.mjs');
    const biz = await prisma.business.findUnique({
      where: { id: req.params.id },
      include: { owner: { select: { id: true, email: true, isActive: true } } },
    });
    if (!biz) return res.status(404).json({ success: false, message: 'Business not found.' });

    const nextActive = Boolean(isActive);
    const updatedOwner = await prisma.user.update({
      where: { id: biz.ownerId },
      data: { isActive: nextActive },
      select: { id: true, email: true, isActive: true },
    });

    await recordAdminAudit({
      userId: req.user?.id,
      businessId: biz.id,
      action: nextActive ? 'BUSINESS_REACTIVATED' : 'BUSINESS_SUSPENDED',
      entityType: 'Business',
      entityId: biz.id,
      details: {
        businessName: biz.name,
        ownerId: biz.ownerId,
        previousStatus: biz.owner?.isActive ? 'ACTIVE' : 'SUSPENDED',
        newStatus: nextActive ? 'ACTIVE' : 'SUSPENDED',
        reason: reason || null,
      },
    });

    res.json({
      success: true,
      message: `Business ${nextActive ? 'reactivated' : 'suspended'} successfully.`,
      data: { businessId: biz.id, isActive: updatedOwner.isActive },
    });
  } catch (err) {
    next(err);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const where = {};
    if (status && ['CREATED', 'PAID', 'FAILED'].includes(String(status).toUpperCase())) {
      where.status = String(status).toUpperCase();
    }

    const orders = await prisma.subscriptionOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
        business: { select: { id: true, name: true } },
      },
    });

    res.json({
      success: true,
      data: {
        payments: orders.map((o) => ({
          id: o.id,
          orderId: o.orderId,
          paymentId: o.paymentId,
          businessId: o.businessId,
          businessName: o.business?.name || null,
          userId: o.userId,
          userEmail: o.user?.email || null,
          planTier: o.planTier,
          amount: Number(o.amount || 0) / 100,
          currency: o.currency || 'INR',
          status: o.status,
          provider: 'RAZORPAY',
          createdAt: o.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const { action = '', limit = 100 } = req.query;
    const where = {};
    if (action && action.trim()) {
      where.action = { contains: action.trim(), mode: 'insensitive' };
    }

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Math.max(1, parseInt(limit, 10) || 100)),
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        business: { select: { id: true, name: true } },
      },
    });

    res.json({ success: true, data: { logs } });
  } catch (err) {
    next(err);
  }
};

export default {
  getOverviewStats,
  getPlatformDashboard,
  getUsers,
  updateUserStatus,
  updateUserRole,
  resetUserPassword,
  getBusinesses,
  updateBusinessStatus,
  getSubscriptions,
  updateSubscription,
  getPayments,
  getAuditLogs,
  getAllCustomers,
  getAppConfig,
  updateAppConfig,
  getDealerOffers,
  createDealerOffer,
  updateDealerOffer,
  deleteDealerOffer,
  getEcosystemOverview,
  reviewBusinessApplication,
  reviewCaApplication,
  reviewDealerApplication,
  updatePartnerCategoryConfig,
  updatePartnerCommissionStatus,
  processPartnerPayout,
};
