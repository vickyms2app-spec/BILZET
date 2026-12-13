import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.NODE_ENV = 'test';

import {
  isSuperAdminIdentity,
  clerkSync,
} from '../src/services/auth.service.mjs';
import { superAdminMiddleware } from '../src/middleware/superAdmin.middleware.mjs';
import { requirePermission } from '../src/middleware/permission.middleware.mjs';
import { getWorkspaceRedirectPath } from '../../BILZET_frontend/src/utils/workspaceRouter.js';

const runMw = (fn, req) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; resolve(this); return this; },
    };
    Promise.resolve(fn(req, res, (err) => (err ? reject(err) : resolve(res)))).catch(reject);
  });

test('1. Super Admin identity verification enforces exact email, verified status, and SUPER_ADMIN_CLERK_ID', () => {
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_super_1',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: 'user_super_1',
      nodeEnv: 'production',
    }),
    true
  );

  // Unverified email rejected
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_super_1',
      email: 'vickyms2app@gmail.com',
      emailVerified: false,
      configuredSuperClerkId: 'user_super_1',
      nodeEnv: 'production',
    }),
    false
  );

  // Wrong Clerk ID rejected in production
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_attacker',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: 'user_super_1',
      nodeEnv: 'production',
    }),
    false
  );

  // Missing SUPER_ADMIN_CLERK_ID fails closed in production
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_super_1',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: null,
      nodeEnv: 'production',
    }),
    false
  );
});

test('2. Seven-role workspace routing maps every role to its authorized route without auto-assigning Business Owner', () => {
  // 1. Super Admin -> /admin (even if businessId is present without isOwner)
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'SUPER_ADMIN',
      platformRole: 'SUPER_ADMIN',
      isSuperAdmin: true,
      isOwner: false,
      businessId: null,
    }),
    '/admin'
  );

  // 2. Business Owner -> /dashboard
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'ADMIN',
      isOwner: true,
      businessId: 'biz-1',
    }),
    '/dashboard'
  );

  // 3. Unassigned / Dealer applicant (no store yet) -> /join-team (not /dashboard)
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'NONE',
      isOwner: false,
      businessId: null,
    }),
    '/join-team'
  );

  // 4. Approved CA -> /ca-portal
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'CA',
      hasApprovedCaProfile: true,
      isOwner: false,
    }),
    '/ca-portal'
  );

  // 5. Manager -> /dashboard
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'MANAGER',
      isOwner: false,
      businessId: 'biz-1',
    }),
    '/dashboard'
  );

  // 6. Staff -> /staff-dashboard
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'STAFF',
      isOwner: false,
      businessId: 'biz-1',
    }),
    '/staff-dashboard'
  );

  // 7. Cashier -> /billing
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'CASHIER',
      isOwner: false,
      businessId: 'biz-1',
    }),
    '/billing'
  );
});

test('3. Backend RBAC blocks non-Super-Admin from superAdminMiddleware and enforces granular permissions', async () => {
  for (const role of ['ADMIN', 'MANAGER', 'CASHIER', 'STAFF', 'CA', 'NONE']) {
    await assert.rejects(
      () => runMw(superAdminMiddleware, { user: { id: 'u-1', role, isSuperAdmin: false } }),
      (err) => err.statusCode === 403
    );
  }

  // Super Admin passes
  await runMw(superAdminMiddleware, {
    user: { id: 'u-sa', role: 'SUPER_ADMIN', isSuperAdmin: true, email: 'vickyms2app@gmail.com' },
  });

  // Cashier denied inventory.create
  const invCreateMw = requirePermission('inventory.create');
  await assert.rejects(
    () =>
      runMw(invCreateMw, {
        user: {
          id: 'u-cashier',
          role: 'CASHIER',
          isOwner: false,
          businessId: 'biz-1',
          effectivePermissions: { 'billing.create': true, 'inventory.create': false },
        },
      }),
    (err) => err.statusCode === 403
  );
});

test('4. clerkSync never promotes ordinary Google OAuth user to SUPER_ADMIN or OWNER', async () => {
  const res = await clerkSync({
    clerkId: `clk_norm_${Date.now()}`,
    email: `normal-${Date.now()}@gmail.com`,
    emailVerified: true,
    name: 'Normal User',
  });
  assert.equal(res.user.role, 'NONE');
  assert.equal(Boolean(res.user.isOwner), false);
  assert.equal(Boolean(res.user.isSuperAdmin), false);
  assert.equal(res.user.platformRole, 'STANDARD_USER');
});

test('5. Clerk config normalizes hardcoded /dashboard redirect to / so ClerkAuthSync enforces role routing', () => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clerkCfgPath = path.resolve(__dirname, '../../BILZET_frontend/src/config/clerk.js');
  const src = fs.readFileSync(clerkCfgPath, 'utf8');
  assert.ok(src.includes('normalizePostAuthRedirect'), 'clerk.js must normalize post-auth redirects');
  assert.ok(src.includes('if (!val || val === "/dashboard") return "/";'), 'clerk.js must not force /dashboard over role routing');
});

test('6. clerkSync clears stale businessId on Super Admin and auth middleware never auto-assigns owner', async () => {
  const res = await clerkSync({
    clerkId: process.env.SUPER_ADMIN_CLERK_ID || 'user_super_test_id',
    email: 'vickyms2app@gmail.com',
    emailVerified: true,
    name: 'Super Admin',
  });
  assert.equal(res.user.role, 'SUPER_ADMIN');
  assert.equal(res.user.isSuperAdmin, true);
  assert.equal(Boolean(res.user.isOwner), false);
  assert.equal(res.user.businessId || null, null);
  assert.equal(res.user.workspaceRole, null);
  assert.equal(res.user.platformRole, 'SUPER_ADMIN');

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const mwSrc = fs.readFileSync(path.resolve(__dirname, '../src/middleware/auth.middleware.mjs'), 'utf8');
  assert.ok(mwSrc.includes('if (!effectiveBusinessId && !isMasterAdmin)'), 'auth.middleware must not auto-link businesses for SUPER_ADMIN');
  assert.ok(mwSrc.includes('isOwner && !isMasterAdmin'), 'auth.middleware must never mark SUPER_ADMIN as Business Owner');
});
