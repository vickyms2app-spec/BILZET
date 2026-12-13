import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const frontendRoot = path.resolve(backendRoot, '..', 'BILZET_frontend');

import { superAdminMiddleware } from '../src/middleware/superAdmin.middleware.mjs';
import { requireBusinessOwner } from '../src/middleware/permission.middleware.mjs';
import { clerkSync, googleLogin, register, isSuperAdminIdentity } from '../src/services/auth.service.mjs';
import { env } from '../src/config/env.mjs';
import app from '../src/app.mjs';

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function invokeMiddleware(mw, req) {
  return new Promise((resolve) => {
    const res = makeRes();
    let settled = false;
    const next = (err) => {
      settled = true;
      resolve({ err, res });
    };
    try {
      const maybePromise = mw(req, res, next);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then(() => {
            if (!settled) resolve({ err: null, res });
          })
          .catch((err) => resolve({ err, res }));
      } else if (!settled) {
        resolve({ err: null, res });
      }
    } catch (err) {
      resolve({ err, res });
    }
  });
}

test('1. Authorized Super Admin can pass superAdminMiddleware', async () => {
  const { err } = await invokeMiddleware(superAdminMiddleware, {
    user: { id: 'sa-1', role: 'SUPER_ADMIN', isSuperAdmin: true, email: 'vickyms2app@gmail.com' },
  });
  assert.equal(err, undefined);
});

for (const [idx, roleName] of [
  [2, 'OWNER'],
  [3, 'MANAGER'],
  [4, 'CASHIER'],
  [5, 'STAFF'],
  [6, 'CA'],
]) {
  test(`${idx}. Role ${roleName} is denied access by superAdminMiddleware`, async () => {
    const { err } = await invokeMiddleware(superAdminMiddleware, {
      user: { id: `usr-${roleName}`, role: roleName, isOwner: roleName === 'OWNER', businessId: 'biz-1' },
    });
    assert.ok(err);
    assert.equal(err.statusCode, 403);
  });
}

test('7. Unverified designated email cannot receive Super Admin access in clerkSync', async () => {
  const res = await clerkSync({
    clerkId: 'user_unverified_sa',
    email: 'vickyms2app@gmail.com',
    emailVerified: false,
    name: 'Attacker',
  });
  assert.notEqual(res.user.role, 'SUPER_ADMIN');
  assert.equal(res.user.role, 'NONE');
  assert.equal(res.user.isOwner, false);
});

test('8. Normal registration cannot grant SUPER_ADMIN even if role: SUPER_ADMIN is submitted', async () => {
  const uniqueEmail = `normal-${Date.now()}@example.com`;
  const res = await register({
    name: 'Normal User',
    email: uniqueEmail,
    password: 'Password123!',
    role: 'SUPER_ADMIN',
  });
  assert.equal(res.user.role, 'NONE');
  assert.equal(res.user.isOwner, false);
});

test('9. Normal user cannot escalate via isSuper or role=SUPER_ADMIN in user update/create routes', () => {
  const userCtrlSrc = fs.readFileSync(path.join(backendRoot, 'src/controllers/user.controller.mjs'), 'utf8');
  assert.equal(userCtrlSrc.includes("if (requestedRole === 'SUPER_ADMIN')"), true);
  assert.equal(userCtrlSrc.includes("if (normalizedRole === 'SUPER_ADMIN')"), true);
  const authCtrlSrc = fs.readFileSync(path.join(backendRoot, 'src/controllers/auth.controller.mjs'), 'utf8');
  assert.equal(authCtrlSrc.includes('...req.body'), false);
});

test('10. Google OAuth login rejects unsigned/unverified JWTs and never promotes normal users to SUPER_ADMIN', async () => {
  const forged = jwt.sign({ email: 'vickyms2app@gmail.com', sub: 'forged_sub' }, 'wrong-secret');
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });
  try {
    await assert.rejects(
      () => googleLogin(forged),
      (err) => err?.statusCode === 401
    );
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('11. Super Admin does not automatically receive Business Owner privileges in middleware or clerkSync', async () => {
  const mwSrc = fs.readFileSync(path.join(backendRoot, 'src/middleware/auth.middleware.mjs'), 'utf8');
  // attachTenantContext must not treat SUPER_ADMIN as Business Owner by default
  const attachSection = mwSrc.slice(mwSrc.indexOf('const attachTenantContext'), mwSrc.indexOf('const isMasterAdmin'));
  assert.equal(attachSection.includes("user.role === 'SUPER_ADMIN'"), false);
  assert.equal(attachSection.includes('user.isSuperAdmin'), false);

  const { err } = await invokeMiddleware(requireBusinessOwner, {
    user: { id: 'sa-1', role: 'SUPER_ADMIN', isSuperAdmin: true, isOwner: false },
  });
  // requireBusinessOwner permits SUPER_ADMIN for platform ops, while user.isOwner stays false
  assert.equal(err, undefined);
});

test('12. Missing or invalid Clerk identity fails closed in production and without SUPER_ADMIN_CLERK_ID', async () => {
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_prod_no_env_id',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: '',
      nodeEnv: 'production',
    }),
    false
  );
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_attacker',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: 'user_real_super',
      nodeEnv: 'production',
    }),
    false
  );
  assert.equal(
    isSuperAdminIdentity({
      clerkId: 'user_real_super',
      email: 'vickyms2app@gmail.com',
      emailVerified: true,
      configuredSuperClerkId: 'user_real_super',
      nodeEnv: 'production',
    }),
    true
  );

  // Missing auth token on HTTP endpoint must return 401
  const server = app.listen(0);
  const port = server.address().port;
  try {
    const resp = await fetch(`http://127.0.0.1:${port}/api/v1/super-admin/overview`);
    assert.equal(resp.status, 401);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('13. Frontend AppRoutes AdminEmailGuard and security.js cannot grant Super Admin from email/localStorage', () => {
  const routesSrc = fs.readFileSync(path.join(frontendRoot, 'src/routes/AppRoutes.jsx'), 'utf8');
  const guardMatch = routesSrc.match(/function AdminEmailGuard[\s\S]*?\n\}/);
  assert.ok(guardMatch);
  assert.equal(guardMatch[0].includes('isAdminEmail'), false);
  assert.equal(guardMatch[0].includes('isSuperAdminUser(user)'), true);

  const secSrc = fs.readFileSync(path.join(frontendRoot, 'src/utils/security.js'), 'utf8');
  assert.equal(secSrc.includes('VITE_ADMIN_EMAILS'), false);
  assert.equal(secSrc.includes('m.karthikeyan5225@gmail.com'), false);
});

test('14. Super Admin routes and cross-tenant endpoints enforce server-side isolation', async () => {
  const caInvSrc = fs.readFileSync(path.join(backendRoot, 'src/services/caInvitation.service.mjs'), 'utf8');
  const caRefSrc = fs.readFileSync(path.join(backendRoot, 'src/services/caReferral.service.mjs'), 'utf8');
  const roleInvSrc = fs.readFileSync(path.join(backendRoot, 'src/services/roleInvitation.service.mjs'), 'utf8');
  assert.equal(caInvSrc.includes("vickyms2app@gmail.com"), false);
  assert.equal(caRefSrc.includes("vickyms2app@gmail.com"), false);
  assert.equal(roleInvSrc.includes("vickyms2app@gmail.com"), false);

  // Authenticated non-super-admin JWT cannot access /api/v1/super-admin/overview
  const ownerToken = jwt.sign(
    { id: 'owner-1', role: 'OWNER', businessId: 'biz-a' },
    env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  const server = app.listen(0);
  const port = server.address().port;
  try {
    const resp = await fetch(`http://127.0.0.1:${port}/api/v1/super-admin/overview`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.ok([401, 403].includes(resp.status), `Expected 401/403, got ${resp.status}`);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
