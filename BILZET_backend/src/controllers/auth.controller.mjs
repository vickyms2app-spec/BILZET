import { asyncHandler } from '../utils/asyncHandler.mjs';
import { sendResponse } from '../utils/apiResponse.mjs';
import { ApiError } from '../utils/ApiError.mjs';
import authService from '../services/auth.service.mjs';
import { getActiveSubscription } from '../services/subscription.service.mjs';
import prisma from '../config/prisma.mjs';
import { getAuth, verifyToken } from '@clerk/express';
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
  const dbUser = userId
    ? await prisma.user.findUnique({ where: { id: userId } })
    : req.user;

  const enriched = await authService.enrichUserWithSubscription(dbUser || req.user);
  if (req.user?.clerkId) {
    enriched.clerkId = req.user.clerkId;
  } else if (dbUser?.googleId) {
    enriched.clerkId = dbUser.googleId;
  }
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

  try {
    const auth = getAuth(req);
    if (auth?.userId) {
      verifiedClerkId = auth.userId;
      verifiedEmail = auth.sessionClaims?.email || auth.sessionClaims?.email_address || null;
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
      }
    } catch (_) {}
  }

  if (!verifiedClerkId) {
    throw ApiError.unauthorized('Valid Clerk session token is required');
  }

  const payload = {
    ...req.body,
    clerkId: verifiedClerkId,
    ...(verifiedEmail ? { email: verifiedEmail } : {}),
  };

  const result = await authService.clerkSync(payload);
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

