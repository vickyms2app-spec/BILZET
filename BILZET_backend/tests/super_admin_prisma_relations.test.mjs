import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Prisma } from '@prisma/client';

process.env.NODE_ENV = 'test';

import prisma from '../src/config/prisma.mjs';
import {
  getEcosystemOverview,
  getPlatformDashboard,
  getBusinesses,
} from '../src/controllers/superAdmin.controller.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

const makeRes = () => {
  const out = { statusCode: 200, body: null };
  const res = {
    status(code) {
      out.statusCode = code;
      return res;
    },
    json(payload) {
      out.body = payload;
      return res;
    },
  };
  return { res, out };
};

test('1. Prisma Business model DMMF matches all included relations in superAdmin and ecosystem controllers', () => {
  const modelsByName = new Map(Prisma.dmmf.datamodel.models.map((m) => [m.name, m]));
  const businessModel = modelsByName.get('Business');
  const userModel = modelsByName.get('User');
  const dealerRelModel = modelsByName.get('DealerBusinessRelationship');

  assert.ok(businessModel, 'Business model must exist in Prisma DMMF');
  assert.ok(userModel, 'User model must exist in Prisma DMMF');
  assert.ok(dealerRelModel, 'DealerBusinessRelationship model must exist in Prisma DMMF');

  const bizFields = new Set(businessModel.fields.map((f) => f.name));
  const userFields = new Set(userModel.fields.map((f) => f.name));
  const dealerRelFields = new Set(dealerRelModel.fields.map((f) => f.name));
  const commissionFields = new Set(modelsByName.get('PartnerCommission').fields.map((f) => f.name));
  const bizAppFields = new Set(modelsByName.get('BusinessRegistrationApplication').fields.map((f) => f.name));
  const payoutFields = new Set(modelsByName.get('PartnerPayout').fields.map((f) => f.name));

  // Confirm Business does NOT have subscriptions directly; User owns subscriptions
  assert.equal(bizFields.has('subscriptions'), false);
  assert.equal(userFields.has('subscriptions'), true);

  // Confirm PartnerCommission uses 'amount' (not 'commissionAmount')
  assert.equal(commissionFields.has('commissionAmount'), false);
  assert.ok(commissionFields.has('amount'));
  assert.ok(commissionFields.has('status'));

  // Confirm BusinessRegistrationApplication uses 'ownerEmail' (not 'email')
  assert.equal(bizAppFields.has('email'), false);
  assert.ok(bizAppFields.has('ownerEmail'));
  assert.ok(payoutFields.has('amount'));
  assert.ok(payoutFields.has('status'));

  // Confirm every relation used on Business in superAdmin.controller.mjs exists
  for (const rel of ['owner', 'dealerRelationships', 'businessMembers']) {
    assert.ok(bizFields.has(rel), `Business model must have relation '${rel}'`);
  }
  assert.ok(dealerRelFields.has('dealerProfile'), 'DealerBusinessRelationship must have dealerProfile');
});

test('2. superAdmin.controller.mjs and ecosystem.controller.mjs do not include invalid Business.subscriptions relation', () => {
  const superAdminSrc = fs.readFileSync(path.join(backendRoot, 'src/controllers/superAdmin.controller.mjs'), 'utf8');
  const ecosystemSrc = fs.readFileSync(path.join(backendRoot, 'src/controllers/ecosystem.controller.mjs'), 'utf8');

  // Verify no direct Business include has subscriptions as a sibling of owner
  assert.equal(
    /prisma\.business\.findMany\(\{\s*[^}]*include:\s*\{[^}]*owner:[^}]*\},\s*subscriptions:/s.test(superAdminSrc),
    false
  );
  assert.equal(
    /prisma\.business\.findMany\(\{\s*where:\s*\{\s*ownerId:\s*userId\s*\},\s*include:\s*\{\s*subscriptions:/s.test(ecosystemSrc),
    false
  );
  assert.equal(superAdminSrc.includes('commissionAmount'), false, 'superAdmin.controller.mjs must use amount, not commissionAmount');
});

test('3. getEcosystemOverview, getPlatformDashboard, and getBusinesses return valid 200 responses', async () => {
  const superAdminUser = { id: 'sa-test-1', role: 'SUPER_ADMIN', isSuperAdmin: true, email: 'vickyms2app@gmail.com' };
  const owner = await prisma.user.create({
    data: { name: 'Owner Test', email: `owner-${Date.now()}@test.local`, role: 'OWNER', isOwner: true },
  });
  const biz = await prisma.business.create({
    data: { name: 'Test SuperAdmin Biz', ownerId: owner.id, state: 'Tamil Nadu' },
  });
  await prisma.subscription.create({
    data: { userId: owner.id, planName: 'Pro', planTier: 'PRO', status: 'ACTIVE', amount: 999, paymentStatus: 'PAID' },
  });
  await prisma.subscriptionOrder.create({
    data: { orderId: `ord-${Date.now()}`, userId: owner.id, planTier: 'PRO', amount: 99900, status: 'PAID' },
  });
  await prisma.partnerCommission.create({
    data: { dealerProfileId: 'dp-1', amount: 250, status: 'APPROVED' },
  });
  await prisma.partnerPayout.create({
    data: { dealerProfileId: 'dp-1', amount: 100, paymentMethod: 'UPI', payoutDetails: 'upi@test', status: 'REQUESTED' },
  });
  await prisma.businessRegistrationApplication.create({
    data: {
      applicationRef: `APP-${Date.now()}`,
      userId: owner.id,
      clerkUserId: 'clk-1',
      businessName: 'App Biz',
      ownerName: 'Owner Test',
      ownerEmail: 'bizapp@test.local',
      phone: '9999999999',
      address: 'Chennai',
      state: 'Tamil Nadu',
      status: 'PENDING',
    },
  });

  // 1) getEcosystemOverview
  {
    const { res, out } = makeRes();
    let nextErr = null;
    await getEcosystemOverview({ user: superAdminUser, query: {} }, res, (e) => { nextErr = e; });
    assert.equal(nextErr, null);
    assert.equal(out.statusCode, 200);
    assert.equal(out.body.success, true);
    const found = out.body.data.businesses.find((b) => b.id === biz.id);
    assert.ok(found);
    assert.ok(Array.isArray(found.subscriptions));
  }

  // 2) getPlatformDashboard
  {
    const { res, out } = makeRes();
    let nextErr = null;
    await getPlatformDashboard({ user: superAdminUser, query: {} }, res, (e) => { nextErr = e; });
    assert.equal(nextErr, null);
    assert.equal(out.statusCode, 200);
    assert.equal(out.body.success, true);
    assert.ok(out.body.data.stats);
    assert.equal(typeof out.body.data.stats.totalBusinesses, 'number');
    assert.equal(out.body.data.stats.pendingPayoutsAmount, 100);
    assert.equal(out.body.data.financialOverview.approvedCommissionsAmount, 250);
    assert.equal(out.body.data.recentRegistrations.businesses[0].email, 'bizapp@test.local');
  }

  // 3) getBusinesses
  {
    const { res, out } = makeRes();
    let nextErr = null;
    await getBusinesses({ user: superAdminUser, query: {} }, res, (e) => { nextErr = e; });
    assert.equal(nextErr, null);
    assert.equal(out.statusCode, 200);
    assert.equal(out.body.success, true);
    assert.ok(Array.isArray(out.body.data.businesses));
  }
});
