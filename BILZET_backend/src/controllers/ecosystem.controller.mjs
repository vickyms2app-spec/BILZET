import crypto from 'crypto';
import prisma from '../config/prisma.mjs';
import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import { notifySuperAdmins } from '../utils/ecosystemNotify.mjs';

export const ALLOWED_DEALER_CATEGORIES = [
  {
    code: 'RETAIL_STORE_OWNER',
    label: 'Retail Store Owner',
    description: 'Retail shops, supermarkets, pharmacies, and consumer stores partnering with BILZET.',
    defaultCommissionRate: 10,
  },
  {
    code: 'HARDWARE_STORE_OWNER',
    label: 'Hardware Store Owner',
    description: 'Hardware, electrical, building material, and POS hardware dealers partnering with BILZET.',
    defaultCommissionRate: 12,
  },
];

const VALID_DEALER_CATEGORY_CODES = new Set(ALLOWED_DEALER_CATEGORIES.map((c) => c.code));

export async function ensureDefaultPartnerCategories() {
  for (const cat of ALLOWED_DEALER_CATEGORIES) {
    await prisma.partnerCategoryConfig.upsert({
      where: { code: cat.code },
      update: {},
      create: {
        code: cat.code,
        label: cat.label,
        description: cat.description,
        defaultCommissionRate: cat.defaultCommissionRate,
        isActive: true,
      },
    });
  }
  return prisma.partnerCategoryConfig.findMany({
    where: { code: { in: Array.from(VALID_DEALER_CATEGORY_CODES) } },
    orderBy: { code: 'asc' },
  });
}

function resolveClerkIdentity(req) {
  if (!req.user || !req.user.id || req.user.id === 'anonymous') {
    throw ApiError.unauthorized('Authentication is required.');
  }
  return {
    userId: req.user.id,
    clerkUserId: req.user.googleId || req.user.id,
    email: String(req.user.email || '').trim().toLowerCase(),
    name: req.user.name || '',
  };
}

function generatePartnerCode(businessName = 'DLR') {
  const prefix = String(businessName || 'DLR')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'DLR';
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BZ-${prefix}-${rand}`;
}

function generateApplicationRef() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BIZ-APP-${Date.now().toString().slice(-6)}-${rand}`;
}

export const getMyEcosystem = asyncHandler(async (req, res) => {
  const { userId, clerkUserId, email } = resolveClerkIdentity(req);

  const [
    ownedBusinesses,
    memberships,
    businessApplications,
    caProfile,
    dealerProfile,
    partnerCategories,
    pendingRoleInvites,
    pendingCaInvites,
  ] = await Promise.all([
    prisma.business.findMany({
      where: { ownerId: userId },
      include: {
        owner: {
          select: {
            id: true,
            subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.businessMember.findMany({
      where: { userId, status: 'ACTIVE' },
      include: {
        business: {
          include: {
            owner: {
              select: {
                id: true,
                subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 },
              },
            },
          },
        },
      },
    }),
    prisma.businessRegistrationApplication.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.caProfile.findUnique({ where: { userId } }),
    prisma.dealerProfile.findUnique({ where: { userId } }),
    ensureDefaultPartnerCategories(),
    email
      ? prisma.roleInvitation.count({
          where: { recipientEmail: { equals: email, mode: 'insensitive' }, status: 'PENDING' },
        })
      : 0,
    email
      ? prisma.caInvitation.count({
          where: { email: { equals: email, mode: 'insensitive' }, status: 'PENDING' },
        })
      : 0,
  ]);

  const bizMap = new Map();
  for (const b of ownedBusinesses) {
    bizMap.set(b.id, {
      id: b.id,
      name: b.name,
      category: b.businessType,
      gstin: b.gstin,
      phone: b.phone,
      address: b.address,
      state: b.state,
      subscription: b.owner?.subscriptions?.[0] || null,
      accessRole: 'BUSINESS_OWNER',
      createdAt: b.createdAt,
    });
  }
  for (const m of memberships) {
    if (m.business && !bizMap.has(m.business.id)) {
      bizMap.set(m.business.id, {
        id: m.business.id,
        name: m.business.name,
        category: m.business.businessType,
        gstin: m.business.gstin,
        phone: m.business.phone,
        address: m.business.address,
        state: m.business.state,
        subscription: m.business.owner?.subscriptions?.[0] || null,
        accessRole: m.role || 'STAFF',
        createdAt: m.business.createdAt,
      });
    }
  }

  const businesses = Array.from(bizMap.values());
  const authorizedWorkspaces = [];

  for (const b of businesses) {
    authorizedWorkspaces.push({
      id: `biz:${b.id}`,
      type: 'BUSINESS',
      businessId: b.id,
      label: b.name,
      role: b.accessRole,
      path: b.accessRole === 'CASHIER' ? '/billing' : b.accessRole === 'STAFF' ? '/staff-dashboard' : '/dashboard',
    });
  }
  if (dealerProfile?.status === 'APPROVED') {
    authorizedWorkspaces.push({
      id: `dealer:${dealerProfile.id}`,
      type: 'DEALER',
      label: `${dealerProfile.businessName} (Dealer)`,
      role: 'DEALER',
      path: '/dealer-connect',
    });
  }
  if (caProfile?.status === 'APPROVED') {
    authorizedWorkspaces.push({
      id: `ca:${caProfile.id}`,
      type: 'CA',
      label: `${caProfile.firmName} (CA)`,
      role: 'CA',
      path: '/ca-portal',
    });
  }
  if (req.user.role === 'SUPER_ADMIN' || req.user.isSuperAdmin) {
    authorizedWorkspaces.push({
      id: 'super-admin',
      type: 'SUPER_ADMIN',
      label: 'BILZET Super Admin Console',
      role: 'SUPER_ADMIN',
      path: '/admin',
    });
  }

  return sendResponse(
    res,
    200,
    {
      account: {
        userId,
        clerkUserId,
        email,
        name: req.user.name,
        role: req.user.role,
        isOwner: Boolean(req.user.isOwner),
      },
      businesses,
      businessApplications,
      pendingInvitationsCount: Number(pendingRoleInvites || 0) + Number(pendingCaInvites || 0),
      authorizedWorkspaces,
      caProfile: caProfile
        ? {
            ...caProfile,
            experienceYears: Number(caProfile.experienceYears || 0),
          }
        : null,
      dealerProfile: dealerProfile
        ? {
            ...dealerProfile,
            commissionRate: Number(dealerProfile.commissionRate || 0),
          }
        : null,
      partnerCategories: partnerCategories.map((c) => ({
        ...c,
        defaultCommissionRate: Number(c.defaultCommissionRate || 0),
      })),
    },
    'Ecosystem profile loaded successfully'
  );
});

export const applyBusinessRegistration = asyncHandler(async (req, res) => {
  const { userId, clerkUserId, email, name } = resolveClerkIdentity(req);
  const {
    applicationId,
    businessName,
    ownerName,
    ownerEmail,
    phone,
    businessCategory,
    address,
    state,
    district,
    gstRegistered,
    gstin,
    logoUrl,
    subscriptionPlan,
    referringPartnerCode,
    documents,
  } = req.body;

  const cleanBizName = String(businessName || '').trim();
  const cleanOwnerName = String(ownerName || name || '').trim();
  const cleanEmail = String(ownerEmail || email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  const cleanAddress = String(address || '').trim();
  const cleanState = String(state || '').trim();

  if (!cleanBizName || !cleanOwnerName || !cleanPhone || !cleanAddress || !cleanState) {
    throw ApiError.badRequest('Business name, owner name, mobile number, address, and state are required.');
  }

  if (applicationId) {
    const existingApp = await prisma.businessRegistrationApplication.findFirst({
      where: { id: applicationId, userId },
    });
    if (!existingApp) {
      throw ApiError.notFound('Business registration application not found.');
    }
    if (!['REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED'].includes(existingApp.status)) {
      throw ApiError.conflict(`Cannot resubmit an application with status ${existingApp.status}.`);
    }

    const updated = await prisma.businessRegistrationApplication.update({
      where: { id: existingApp.id },
      data: {
        businessName: cleanBizName,
        ownerName: cleanOwnerName,
        ownerEmail: cleanEmail,
        phone: cleanPhone,
        businessCategory: String(businessCategory || 'RETAIL').trim(),
        address: cleanAddress,
        state: cleanState,
        district: district ? String(district).trim() : null,
        gstRegistered: Boolean(gstRegistered),
        gstin: gstin ? String(gstin).trim().toUpperCase() : null,
        logoUrl: logoUrl ? String(logoUrl).trim() : null,
        subscriptionPlan: String(subscriptionPlan || 'FREE').trim().toUpperCase(),
        referringPartnerCode: referringPartnerCode ? String(referringPartnerCode).trim().toUpperCase() : existingApp.referringPartnerCode,
        documents: Array.isArray(documents) ? documents : existingApp.documents,
        status: 'PENDING',
        rejectionReason: null,
        additionalInfoRequest: null,
        reviewedById: null,
        reviewedAt: null,
      },
    });

    await notifySuperAdmins({
      title: 'Business Application Resubmitted',
      message: `${cleanBizName} (${updated.applicationRef}) was updated and resubmitted by ${cleanOwnerName}.`,
      type: 'BUSINESS_APPLICATION',
      metadata: { applicationId: updated.id, applicationRef: updated.applicationRef },
    });

    return sendResponse(res, 200, { application: updated }, 'Business registration resubmitted for Super Admin approval');
  }

  // Prevent duplicate pending applications for the same business name
  const duplicatePending = await prisma.businessRegistrationApplication.findFirst({
    where: {
      userId,
      businessName: { equals: cleanBizName, mode: 'insensitive' },
      status: { in: ['PENDING', 'ADDITIONAL_INFORMATION_REQUIRED'] },
    },
  });
  if (duplicatePending) {
    throw ApiError.conflict(`An application for '${cleanBizName}' (${duplicatePending.applicationRef}) is already under review.`);
  }

  const created = await prisma.businessRegistrationApplication.create({
    data: {
      applicationRef: generateApplicationRef(),
      userId,
      clerkUserId,
      businessName: cleanBizName,
      ownerName: cleanOwnerName,
      ownerEmail: cleanEmail,
      phone: cleanPhone,
      businessCategory: String(businessCategory || 'RETAIL').trim(),
      address: cleanAddress,
      state: cleanState,
      district: district ? String(district).trim() : null,
      gstRegistered: Boolean(gstRegistered),
      gstin: gstin ? String(gstin).trim().toUpperCase() : null,
      logoUrl: logoUrl ? String(logoUrl).trim() : null,
      subscriptionPlan: String(subscriptionPlan || 'FREE').trim().toUpperCase(),
      referringPartnerCode: referringPartnerCode ? String(referringPartnerCode).trim().toUpperCase() : null,
      documents: Array.isArray(documents) ? documents : [],
      status: 'PENDING',
    },
  });

  await notifySuperAdmins({
    title: 'New Business Registration Application',
    message: `${cleanBizName} (${created.applicationRef}) submitted by ${cleanOwnerName} (${cleanEmail}).`,
    type: 'BUSINESS_APPLICATION',
    metadata: { applicationId: created.id, applicationRef: created.applicationRef },
  });

  return sendResponse(res, 201, { application: created }, 'Business registration submitted for Super Admin approval');
});

export const applyCaConnect = asyncHandler(async (req, res) => {
  const { userId, clerkUserId, email, name } = resolveClerkIdentity(req);
  const {
    fullName,
    designation,
    firmName,
    icaiMembershipNo,
    panNumber,
    gstin,
    phone,
    officeAddress,
    city,
    district,
    state,
    experienceYears,
    specialization,
    documents,
  } = req.body;

  const cleanFullName = String(fullName || name || '').trim();
  const cleanFirmName = String(firmName || '').trim();
  const cleanIcai = String(icaiMembershipNo || '').trim().toUpperCase();
  const cleanPhone = String(phone || '').trim();

  if (!cleanFullName || !cleanFirmName || !cleanIcai || !cleanPhone) {
    throw ApiError.badRequest(
      'Full name, firm name, ICAI / tax consultant registration number, and mobile number are required.'
    );
  }

  const existing = await prisma.caProfile.findUnique({ where: { userId } });
  if (existing) {
    if (existing.status === 'APPROVED') {
      throw ApiError.conflict('Your CA Connect profile is already approved.');
    }
    if (existing.status === 'PENDING') {
      throw ApiError.conflict('Your CA Connect application is already pending admin review.');
    }
    if (existing.status === 'SUSPENDED') {
      throw ApiError.forbidden('Your CA Connect access is currently suspended. Please contact support.');
    }

    // Rejected or Additional Info Required -> allow resubmission
    const resubmitted = await prisma.caProfile.update({
      where: { userId },
      data: {
        email,
        fullName: cleanFullName,
        designation: designation ? String(designation).trim() : existing.designation,
        firmName: cleanFirmName,
        icaiMembershipNo: cleanIcai,
        panNumber: panNumber ? String(panNumber).trim().toUpperCase() : null,
        gstin: gstin ? String(gstin).trim().toUpperCase() : null,
        phone: cleanPhone,
        officeAddress: officeAddress ? String(officeAddress).trim() : null,
        city: city ? String(city).trim() : null,
        district: district ? String(district).trim() : null,
        state: state ? String(state).trim() : null,
        experienceYears: Number(experienceYears || 0),
        specialization: specialization ? String(specialization).trim() : null,
        documents: Array.isArray(documents) ? documents : existing.documents,
        status: 'PENDING',
        rejectionReason: null,
        additionalInfoRequest: null,
        reviewedById: null,
        reviewedAt: null,
      },
    });

    await notifySuperAdmins({
      title: 'CA Application Resubmitted',
      message: `${cleanFullName} (${cleanFirmName}) resubmitted their CA Connect application.`,
      type: 'CA_APPLICATION',
      metadata: { caProfileId: resubmitted.id },
    });

    return sendResponse(res, 200, { caProfile: resubmitted }, 'CA Connect application resubmitted for review');
  }

  const created = await prisma.caProfile.create({
    data: {
      userId,
      clerkUserId,
      email,
      fullName: cleanFullName,
      designation: designation ? String(designation).trim() : 'Chartered Accountant',
      firmName: cleanFirmName,
      icaiMembershipNo: cleanIcai,
      panNumber: panNumber ? String(panNumber).trim().toUpperCase() : null,
      gstin: gstin ? String(gstin).trim().toUpperCase() : null,
      phone: cleanPhone,
      officeAddress: officeAddress ? String(officeAddress).trim() : null,
      city: city ? String(city).trim() : null,
      district: district ? String(district).trim() : null,
      state: state ? String(state).trim() : null,
      experienceYears: Number(experienceYears || 0),
      specialization: specialization ? String(specialization).trim() : null,
      documents: Array.isArray(documents) ? documents : [],
      status: 'PENDING',
    },
  });

  await notifySuperAdmins({
    title: 'New CA Connect Application',
    message: `${cleanFullName} (${cleanFirmName}) applied for CA Connect.`,
    type: 'CA_APPLICATION',
    metadata: { caProfileId: created.id },
  });

  return sendResponse(res, 201, { caProfile: created }, 'CA Connect application submitted for admin approval');
});

export const applyDealerConnect = asyncHandler(async (req, res) => {
  const { userId, clerkUserId, email, name } = resolveClerkIdentity(req);
  const {
    ownerName,
    contactPerson,
    businessName,
    partnerCategory,
    phone,
    city,
    district,
    state,
    address,
    gstin,
    documents,
  } = req.body;

  const normalizedCategory = String(partnerCategory || '').trim().toUpperCase();
  if (!VALID_DEALER_CATEGORY_CODES.has(normalizedCategory)) {
    throw ApiError.badRequest(
      'Invalid partner category. Only Retail Store Owner or Hardware Store Owner is permitted.'
    );
  }

  const cleanOwnerName = String(ownerName || name || '').trim();
  const cleanBusinessName = String(businessName || '').trim();
  const cleanPhone = String(phone || '').trim();

  if (!cleanOwnerName || !cleanBusinessName || !cleanPhone) {
    throw ApiError.badRequest('Owner name, business name, and mobile number are required.');
  }

  const categories = await ensureDefaultPartnerCategories();
  const catConfig = categories.find((c) => c.code === normalizedCategory);
  if (catConfig && !catConfig.isActive) {
    throw ApiError.badRequest('Selected partner category is currently inactive.');
  }
  const defaultRate = Number(catConfig?.defaultCommissionRate || 10);

  const existing = await prisma.dealerProfile.findUnique({ where: { userId } });
  if (existing) {
    if (existing.status === 'APPROVED') {
      throw ApiError.conflict('Your Dealer Connect profile is already approved.');
    }
    if (existing.status === 'PENDING') {
      throw ApiError.conflict('Your Dealer Connect application is already pending admin review.');
    }
    if (existing.status === 'SUSPENDED') {
      throw ApiError.forbidden('Your Dealer Connect access is currently suspended. Please contact support.');
    }

    // Rejected or Additional Info Required -> allow resubmission atomically with Super Admin notification
    const resubmitted = await prisma.$transaction(async (tx) => {
      const updatedProfile = await tx.dealerProfile.update({
        where: { userId },
        data: {
          email,
          ownerName: cleanOwnerName,
          contactPerson: contactPerson ? String(contactPerson).trim() : cleanOwnerName,
          businessName: cleanBusinessName,
          partnerCategory: normalizedCategory,
          phone: cleanPhone,
          city: city ? String(city).trim() : null,
          district: district ? String(district).trim() : null,
          state: state ? String(state).trim() : null,
          address: address ? String(address).trim() : null,
          gstin: gstin ? String(gstin).trim().toUpperCase() : null,
          documents: Array.isArray(documents) ? documents : existing.documents,
          commissionRate: defaultRate,
          status: 'PENDING',
          rejectionReason: null,
          additionalInfoRequest: null,
          reviewedById: null,
          reviewedAt: null,
        },
      });

      await notifySuperAdmins({
        tx,
        title: 'Dealer Application Resubmitted',
        message: `${cleanBusinessName} (${cleanOwnerName}) resubmitted their Dealer Connect application and is waiting for your review.`,
        type: 'DEALER_APPLICATION',
        link: `/admin?tab=ecosystem&dealerId=${updatedProfile.id}`,
        dedupeKey: `dealer-resubmit-${updatedProfile.id}-${updatedProfile.updatedAt.getTime()}`,
        metadata: {
          dealerProfileId: updatedProfile.id,
          dealerName: cleanBusinessName,
          ownerName: cleanOwnerName,
          dealerCategory: normalizedCategory,
          applicantEmail: email,
          applicationRef: updatedProfile.partnerCode,
          submittedAt: updatedProfile.updatedAt,
          status: 'PENDING',
          actionLabel: 'Open Dealer Application',
        },
      });

      return updatedProfile;
    });

    return sendResponse(res, 200, { dealerProfile: resubmitted }, 'Dealer Connect application resubmitted for review');
  }

  const created = await prisma.$transaction(async (tx) => {
    const profile = await tx.dealerProfile.create({
      data: {
        userId,
        clerkUserId,
        email,
        ownerName: cleanOwnerName,
        contactPerson: contactPerson ? String(contactPerson).trim() : cleanOwnerName,
        businessName: cleanBusinessName,
        partnerCategory: normalizedCategory,
        partnerCode: generatePartnerCode(cleanBusinessName),
        phone: cleanPhone,
        city: city ? String(city).trim() : null,
        district: district ? String(district).trim() : null,
        state: state ? String(state).trim() : null,
        address: address ? String(address).trim() : null,
        gstin: gstin ? String(gstin).trim().toUpperCase() : null,
        documents: Array.isArray(documents) ? documents : [],
        commissionRate: defaultRate,
        status: 'PENDING',
      },
    });

    await notifySuperAdmins({
      tx,
      title: 'New Dealer Application Received',
      message: `A new dealer registration application from ${cleanBusinessName} (${normalizedCategory === 'HARDWARE_STORE_OWNER' ? 'Hardware Store Owner' : 'Retail Store Owner'}) has been submitted and is waiting for your review.`,
      type: 'DEALER_APPLICATION',
      link: `/admin?tab=ecosystem&dealerId=${profile.id}`,
      dedupeKey: `dealer-app-${profile.id}`,
      metadata: {
        dealerProfileId: profile.id,
        dealerName: cleanBusinessName,
        ownerName: cleanOwnerName,
        dealerCategory: normalizedCategory,
        applicantEmail: email,
        applicationRef: profile.partnerCode,
        submittedAt: profile.createdAt,
        status: 'PENDING',
        actionLabel: 'Open Dealer Application',
      },
    });

    return profile;
  });

  return sendResponse(res, 201, { dealerProfile: created }, 'Dealer Connect application submitted for admin approval');
});

async function requireApprovedDealer(req) {
  const { userId } = resolveClerkIdentity(req);
  const profile = await prisma.dealerProfile.findUnique({ where: { userId } });
  if (!profile) {
    throw ApiError.forbidden('Dealer Connect registration is required.');
  }
  if (profile.status !== 'APPROVED') {
    throw ApiError.forbidden(`Dealer Connect access is ${profile.status.toLowerCase()}. Admin approval is required.`);
  }
  return profile;
}

export const getDealerDashboard = asyncHandler(async (req, res) => {
  const profile = await requireApprovedDealer(req);

  const [referrals, commissions, payouts, businessRelationships] = await Promise.all([
    prisma.partnerReferral.findMany({
      where: { dealerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.partnerCommission.findMany({
      where: { dealerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.partnerPayout.findMany({
      where: { dealerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.dealerBusinessRelationship.findMany({
      where: { dealerProfileId: profile.id },
      include: {
        business: {
          select: { id: true, name: true, businessType: true, state: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const totalEarned = commissions
    .filter((c) => c.status === 'APPROVED' || c.status === 'PAID')
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const pendingCommissions = commissions
    .filter((c) => c.status === 'PENDING')
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const totalPaidOrRequested = payouts
    .filter((p) => p.status !== 'REJECTED')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const availableBalance = Math.max(0, totalEarned - totalPaidOrRequested);

  return sendResponse(
    res,
    200,
    {
      profile: {
        ...profile,
        commissionRate: Number(profile.commissionRate || 0),
      },
      referralLink: `/sign-up?ref=${encodeURIComponent(profile.partnerCode)}`,
      summary: {
        totalReferrals: referrals.length,
        businessRegistrations: referrals.filter((r) => r.status === 'REGISTERED' || r.status === 'SUBSCRIBED').length,
        connectedBusinesses: businessRelationships.length,
        activeSubscriptions: referrals.filter((r) => r.status === 'SUBSCRIBED' || r.subscriptionStatus === 'ACTIVE').length,
        totalEarned,
        pendingCommissions,
        availableBalance,
      },
      referrals,
      connectedBusinesses: businessRelationships,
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
      support: {
        email: 'partners@bilzet.in',
        sla: 'Priority partner desk (Mon–Sat, 9 AM – 7 PM IST)',
        partnerCode: profile.partnerCode,
      },
    },
    'Dealer dashboard fetched successfully'
  );
});

export const createDealerReferral = asyncHandler(async (req, res) => {
  const profile = await requireApprovedDealer(req);
  const { customerName, referredEmail, referredPhone, businessName, notes } = req.body;

  const cleanName = String(customerName || '').trim();
  const cleanEmail = String(referredEmail || '').trim().toLowerCase();
  if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw ApiError.badRequest('Valid customer name and email address are required.');
  }

  const referral = await prisma.partnerReferral.create({
    data: {
      dealerProfileId: profile.id,
      referralCode: profile.partnerCode,
      customerName: cleanName,
      referredEmail: cleanEmail,
      referredPhone: referredPhone ? String(referredPhone).trim() : null,
      businessName: businessName ? String(businessName).trim() : null,
      notes: notes ? String(notes).trim() : null,
      status: 'INVITED',
    },
  });

  return sendResponse(res, 201, { referral }, 'Customer referral recorded successfully');
});

export const requestDealerPayout = asyncHandler(async (req, res) => {
  const profile = await requireApprovedDealer(req);
  const { amount, paymentMethod, payoutDetails } = req.body;

  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    throw ApiError.badRequest('Payout amount must be greater than zero.');
  }
  const cleanDetails = String(payoutDetails || '').trim();
  if (!cleanDetails) {
    throw ApiError.badRequest('UPI ID or bank account details are required.');
  }

  const [commissions, payouts] = await Promise.all([
    prisma.partnerCommission.findMany({ where: { dealerProfileId: profile.id } }),
    prisma.partnerPayout.findMany({ where: { dealerProfileId: profile.id } }),
  ]);

  const approvedTotal = commissions
    .filter((c) => c.status === 'APPROVED' || c.status === 'PAID')
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);
  const committedPayouts = payouts
    .filter((p) => p.status !== 'REJECTED')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const available = Math.max(0, approvedTotal - committedPayouts);

  if (numericAmount > available) {
    throw ApiError.badRequest(`Requested amount exceeds available approved balance (₹${available.toFixed(2)}).`);
  }

  const payout = await prisma.partnerPayout.create({
    data: {
      dealerProfileId: profile.id,
      amount: numericAmount,
      paymentMethod: paymentMethod === 'BANK_TRANSFER' ? 'BANK_TRANSFER' : 'UPI',
      payoutDetails: cleanDetails,
      status: 'REQUESTED',
    },
  });

  await notifySuperAdmins({
    title: 'Dealer Payout Requested',
    message: `${profile.businessName} requested a payout of ₹${numericAmount.toFixed(2)}.`,
    type: 'PAYOUT_REQUEST',
    metadata: { payoutId: payout.id, dealerProfileId: profile.id },
  });

  return sendResponse(res, 201, { payout }, 'Payout request submitted for admin approval');
});

export const activateCaWorkspace = asyncHandler(async (req, res) => {
  const { userId } = resolveClerkIdentity(req);
  const caProfile = await prisma.caProfile.findUnique({
    where: { userId },
  });

  if (!caProfile) {
    console.warn(`[CA Workspace] Missing CA profile for user ${userId}`);
    throw ApiError.notFound('CA profile was not found for your account. Please complete CA registration or contact support.');
  }

  if (caProfile.userId !== userId) {
    throw ApiError.forbidden('You are not authorized to access this CA profile.');
  }

  if (caProfile.status === 'PENDING') {
    throw ApiError.forbidden('Your CA Connect application is still Pending Admin Approval.');
  }
  if (caProfile.status === 'REJECTED') {
    throw ApiError.forbidden(
      caProfile.rejectionReason
        ? `Your CA application was rejected: ${caProfile.rejectionReason}`
        : 'Your CA Connect application was rejected.'
    );
  }
  if (caProfile.status === 'SUSPENDED') {
    throw ApiError.forbidden('Your CA Connect workspace access is currently suspended.');
  }
  if (caProfile.status === 'ADDITIONAL_INFORMATION_REQUIRED') {
    throw ApiError.forbidden(
      caProfile.additionalInfoRequest
        ? `Additional information required: ${caProfile.additionalInfoRequest}`
        : 'Additional information is required before opening CA Dashboard.'
    );
  }
  if (caProfile.status !== 'APPROVED') {
    throw ApiError.forbidden(`CA Connect access is not active (status: ${caProfile.status}).`);
  }

  // Safely reconcile missing User.role ('NONE'/'UNASSIGNED') for an already-approved CA
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (dbUser && (!dbUser.role || dbUser.role === 'NONE' || dbUser.role === 'UNASSIGNED')) {
    console.warn(`[CA Workspace] Reconciling missing CA role for approved CA user ${userId}`);
    await prisma.user.update({
      where: { id: userId },
      data: { role: 'CA' },
    });
  }

  return sendResponse(
    res,
    200,
    {
      caProfile,
      activeWorkspace: {
        type: 'CA',
        role: 'CA',
        caProfileId: caProfile.id,
        status: caProfile.status,
      },
      destination: '/ca-portal',
    },
    'CA Workspace activated successfully'
  );
});

export default {
  getMyEcosystem,
  applyBusinessRegistration,
  applyCaConnect,
  activateCaWorkspace,
  applyDealerConnect,
  getDealerDashboard,
  createDealerReferral,
  requestDealerPayout,
};
