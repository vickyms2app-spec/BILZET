import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import authService from '../services/auth.service.mjs';
import { getActiveSubscription } from '../services/subscription.service.mjs';
import prisma from '../config/prisma.mjs';
import { getAuth, verifyToken, createClerkClient } from '@clerk/express';
import { env } from '../config/env.mjs';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body, { req });
  return sendResponse(res, 201, result, 'User registered successfully');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await authService.login(email, password, { req });
    return sendResponse(res, 200, result, 'Login successful');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('[authController.login unexpected error]:', err);
    throw ApiError.unauthorized('Invalid email or password. Please verify your credentials or click "Create Account".');
  }
});

export const getMe = asyncHandler(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const [dbUser, caProfile] = userId
    ? await Promise.all([
        prisma.user.findUnique({ where: { id: userId } }),
        prisma.caProfile.findUnique({
          where: { userId },
          select: { id: true, status: true, firmName: true, icaiMembershipNo: true },
        }).catch(() => null),
      ])
    : [req.user, null];

  const hasApprovedCaProfile = caProfile?.status === 'APPROVED';
  const isDbSuper = dbUser?.role === 'SUPER_ADMIN';
  const rawRole = isDbSuper
    ? 'SUPER_ADMIN'
    : req.user?.role && req.user.role !== 'NONE'
    ? req.user.role
    : dbUser?.role || 'NONE';
  const effectiveRole =
    hasApprovedCaProfile && (!rawRole || rawRole === 'NONE' || rawRole === 'UNASSIGNED')
      ? 'CA'
      : rawRole;

  const baseUser = dbUser
    ? {
        ...dbUser,
        businessId: req.user?.businessId ?? dbUser.businessId ?? null,
        role: effectiveRole,
        isOwner: Boolean(req.user?.isOwner ?? dbUser.isOwner),
        isSuperAdmin: isDbSuper || Boolean(req.user?.isSuperAdmin),
      }
    : req.user;

  const enriched = await authService.enrichUserWithSubscription(baseUser);
  const resolvedClerkId = req.user?.clerkId || dbUser?.googleId || enriched.id;
  const platformRole = isDbSuper || enriched.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'STANDARD_USER';
  const workspaceRole = enriched.businessId
    ? (enriched.isOwner ? 'BUSINESS_OWNER' : (enriched.role !== 'SUPER_ADMIN' ? enriched.role : 'BUSINESS_OWNER'))
    : (enriched.role && enriched.role !== 'NONE' && enriched.role !== 'SUPER_ADMIN' ? enriched.role : null);

  enriched.clerkId = resolvedClerkId;
  enriched.clerkUserId = resolvedClerkId;
  enriched.platformRole = platformRole;
  enriched.workspaceRole = workspaceRole;
  enriched.caProfile = caProfile || null;
  enriched.hasApprovedCaProfile = hasApprovedCaProfile;
  enriched.activeWorkspace =
    platformRole === 'SUPER_ADMIN'
      ? { type: 'SUPER_ADMIN', role: 'SUPER_ADMIN' }
      : enriched.businessId
      ? { type: 'BUSINESS', businessId: enriched.businessId, role: workspaceRole }
      : hasApprovedCaProfile
      ? { type: 'CA', role: 'CA', caProfileId: caProfile.id, status: caProfile.status }
      : null;

  return sendResponse(res, 200, { user: enriched }, 'Current user profile fetched successfully');
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const tokens = await authService.refreshAccessToken(refreshToken);
  return sendResponse(res, 200, tokens, 'Token refreshed successfully');
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user?._id);
  return sendResponse(res, 200, {}, 'Logged out successfully');
});

export const google = asyncHandler(async (req, res) => {
  const { credential } = req.body;
  const result = await authService.googleLogin(credential, { req });
  return sendResponse(res, 200, result, 'Google login successful');
});

export const clerkSync = asyncHandler(async (req, res) => {
  let verifiedClerkId = null;
  let verifiedEmail = null;
  let emailVerified = false;

  try {
    const auth = getAuth(req);
    if (auth?.userId) {
      verifiedClerkId = auth.userId;
      verifiedEmail = auth.sessionClaims?.email || auth.sessionClaims?.email_address || null;
      emailVerified = Boolean(auth.sessionClaims?.email_verified);
    }
  } catch (_) {}

  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!verifiedClerkId && token) {
    try {
      const verified = await verifyToken(token, {
        secretKey: env.CLERK_SECRET_KEY,
        publishableKey: env.CLERK_PUBLISHABLE_KEY,
      });
      if (verified?.sub) {
        verifiedClerkId = verified.sub;
        verifiedEmail = verified.email || verified.email_address || verifiedEmail;
        emailVerified = Boolean(verified.email_verified ?? emailVerified);
      }
    } catch (_) {}
  }

  if (!verifiedClerkId) {
    throw ApiError.unauthorized('Valid Clerk session token is required');
  }

  // Fetch authoritative email & verification status from Clerk Backend API if not in session claims
  if ((!verifiedEmail || !emailVerified) && env.CLERK_SECRET_KEY) {
    try {
      const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });
      const clerkUserData = await clerk.users.getUser(verifiedClerkId);
      const primaryObj =
        clerkUserData?.emailAddresses?.find((e) => e.id === clerkUserData.primaryEmailAddressId) ||
        clerkUserData?.emailAddresses?.[0];
      if (primaryObj?.emailAddress) {
        verifiedEmail = primaryObj.emailAddress;
        emailVerified = primaryObj?.verification?.status === 'verified';
      }
    } catch (clerkFetchErr) {
      console.warn('[clerkSync] Unable to fetch Clerk user record:', clerkFetchErr?.message);
    }
  }

  if (!verifiedEmail) {
    throw ApiError.unauthorized('Verified Clerk email address is required');
  }

  const payload = {
    name: req.body?.name,
    avatar: req.body?.avatar,
    phone: req.body?.phone,
    clerkId: verifiedClerkId,
    email: verifiedEmail,
    emailVerified,
  };

  let result;
  try {
    result = await authService.clerkSync(payload);
  } catch (err) {
    console.error('[authController.clerkSync error]:', {
      code: err?.code,
      message: err?.message,
      clerkId: verifiedClerkId,
    });
    throw err;
  }
  return sendResponse(res, 200, result, 'Clerk user identity synchronized successfully');
});

export default {
  register,
  login,
  google,
  clerkSync,
  getMe,
  refresh,
  logout
};

