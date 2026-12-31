import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import superAdminMiddleware from '../src/middleware/superAdmin.middleware.mjs';
import { getSubscriptions } from '../src/controllers/superAdmin.controller.mjs';
import prisma from '../src/config/prisma.mjs';

function makeApp(user) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.user = user;
    next();
  });
  app.get('/api/v1/super-admin/subscriptions', superAdminMiddleware, getSubscriptions);
  app.get('/api/v1/ca-connect/accountants', superAdminMiddleware, (_req, res) => {
    res.json({ success: true });
  });
  app.use((err, _req, res, _next) => {
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  });
  return app;
}

async function request(app, path) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    const body = await res.json();
    return { status: res.status, body };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Business Owner and non-SuperAdmin roles are blocked (403) from Super Admin subscription and CA Connect endpoints', async () => {
  for (const role of ['ADMIN', 'OWNER', 'MANAGER', 'CASHIER', 'STAFF', 'CA']) {
    const app = makeApp({ id: 'u1', role, isSuperAdmin: false, businessId: 'b1' });
    const subRes = await request(app, '/api/v1/super-admin/subscriptions');
    assert.equal(subRes.status, 403, `Expected 403 for role ${role} on subscriptions`);

    const caRes = await request(app, '/api/v1/ca-connect/accountants');
    assert.equal(caRes.status, 403, `Expected 403 for role ${role} on ca-connect`);
  }
});

test('Super Admin receives business-wise subscription stats, details, and history', async () => {
  const u1 = await prisma.user.create({
    data: {
      name: 'Owner One',
      email: 'owner1@test.com',
      phone: '9999999991',
      role: 'ADMIN',
      isOwner: true,
    },
  });
  const u2 = await prisma.user.create({
    data: {
      name: 'Owner Two',
      email: 'owner2@test.com',
      phone: '9999999992',
      role: 'ADMIN',
      isOwner: true,
    },
  });

  await prisma.business.create({
    data: {
      name: 'Alpha Mart',
      email: 'alpha@test.com',
      ownerId: u1.id,
    },
  });
  await prisma.business.create({
    data: {
      name: 'Beta Store',
      email: 'beta@test.com',
      ownerId: u2.id,
    },
  });

  await prisma.subscription.create({
    data: {
      userId: u1.id,
      planTier: 'PRO',
      planName: 'Pro Business',
      amount: 2499,
      status: 'ACTIVE',
      paymentStatus: 'PAID',
      paymentMethod: 'RAZORPAY',
      paymentReference: 'pay_123',
      startDate: new Date('2026-01-01T00:00:00Z'),
      expiresAt: new Date('2027-12-31T00:00:00Z'),
    },
  });
  await prisma.subscription.create({
    data: {
      userId: u2.id,
      planTier: 'TRIAL',
      planName: 'Trial Plan',
      amount: 0,
      status: 'TRIAL',
      paymentStatus: 'FREE',
      startDate: new Date('2026-02-01T00:00:00Z'),
      expiresAt: new Date('2026-02-15T00:00:00Z'),
    },
  });

  const app = makeApp({ id: 'sa-1', role: 'SUPER_ADMIN', isSuperAdmin: true });
  const res = await request(app, '/api/v1/super-admin/subscriptions');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.data.stats.totalRegisteredBusinesses >= 2);
  assert.ok(res.body.data.stats.totalSubscribedBusinesses >= 2);
  assert.ok(res.body.data.stats.activeSubscriptions >= 1);
  assert.ok(res.body.data.stats.trialSubscriptions >= 1);

  const alpha = res.body.data.businesses.find((b) => b.businessName === 'Alpha Mart');
  assert.ok(alpha, 'Expected Alpha Mart in business subscription list');
  assert.equal(alpha.registeredEmail, 'alpha@test.com');
  assert.equal(alpha.planTier, 'PRO');
  assert.equal(alpha.status, 'ACTIVE');
  assert.equal(alpha.paymentStatus, 'PAID');
  assert.ok(Array.isArray(alpha.history) && alpha.history.length >= 1);
});
