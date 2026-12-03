import test from 'node:test';
import assert from 'node:assert/strict';
import prisma, { rawPrisma } from '../src/config/prisma.mjs';
import ecosystemController from '../src/controllers/ecosystem.controller.mjs';
import superAdminController from '../src/controllers/superAdmin.controller.mjs';
import supportController, { assertTicketAccess } from '../src/controllers/support.controller.mjs';
import { superAdminMiddleware } from '../src/middleware/superAdmin.middleware.mjs';

function runHandler(handler, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        resolve(this);
        return this;
      },
    };
    Promise.resolve(handler(req, res, (err) => {
      if (err) reject(err);
    })).catch(reject);
  });
}

test('Business Ecosystem: Clerk User ID isolation, duplicate prevention, pending gate & admin approval', async () => {
  const orig = {
    caFindUnique: prisma.caProfile.findUnique,
    caCreate: prisma.caProfile.create,
    caUpdate: prisma.caProfile.update,
    dealerFindUnique: prisma.dealerProfile.findUnique,
    dealerCreate: prisma.dealerProfile.create,
    dealerUpdate: prisma.dealerProfile.update,
    catUpsert: prisma.partnerCategoryConfig.upsert,
    catFindMany: prisma.partnerCategoryConfig.findMany,
  };

  const caStore = new Map();
  const dealerStore = new Map();

  prisma.partnerCategoryConfig.upsert = async ({ create }) => create;
  prisma.partnerCategoryConfig.findMany = async () => [
    { id: 'cat-1', code: 'RETAIL_STORE_OWNER', label: 'Retail Store Owner', defaultCommissionRate: 10, isActive: true },
    { id: 'cat-2', code: 'HARDWARE_STORE_OWNER', label: 'Hardware Store Owner', defaultCommissionRate: 12, isActive: true },
  ];

  prisma.caProfile.findUnique = async ({ where }) => {
    if (where.userId) return caStore.get(where.userId) || null;
    for (const v of caStore.values()) if (v.id === where.id) return v;
    return null;
  };
  prisma.caProfile.create = async ({ data }) => {
    const rec = { id: `ca-${caStore.size + 1}`, ...data };
    caStore.set(data.userId, rec);
    return rec;
  };
  prisma.caProfile.update = async ({ where, data }) => {
    const existing = where.userId
      ? caStore.get(where.userId)
      : Array.from(caStore.values()).find((v) => v.id === where.id);
    const updated = { ...existing, ...data };
    caStore.set(updated.userId, updated);
    return updated;
  };

  prisma.dealerProfile.findUnique = async ({ where }) => {
    if (where.userId) return dealerStore.get(where.userId) || null;
    for (const v of dealerStore.values()) if (v.id === where.id) return v;
    return null;
  };
  prisma.dealerProfile.create = async ({ data }) => {
    const rec = { id: `dlr-${dealerStore.size + 1}`, ...data };
    dealerStore.set(data.userId, rec);
    return rec;
  };
  prisma.dealerProfile.update = async ({ where, data }) => {
    const existing = where.userId
      ? dealerStore.get(where.userId)
      : Array.from(dealerStore.values()).find((v) => v.id === where.id);
    const updated = { ...existing, ...data };
    dealerStore.set(updated.userId, updated);
    return updated;
  };

  try {
    const userB = { id: 'user_002', googleId: 'user_002', email: 'userb@gmail.com', name: 'CA User B', role: 'NONE' };
    const userC = { id: 'user_003', googleId: 'user_003', email: 'userc@gmail.com', name: 'Dealer User C', role: 'NONE' };

    // 1. CA Connect registration tied to Clerk User ID
    const caRes = await runHandler(ecosystemController.applyCaConnect, {
      user: userB,
      body: { fullName: 'CA User B', firmName: 'B & Co', icaiMembershipNo: 'ICAI12345', phone: '9876543210' },
    });
    assert.equal(caRes.statusCode, 201);
    assert.equal(caRes.body.data.caProfile.status, 'PENDING');
    assert.equal(caRes.body.data.caProfile.clerkUserId, 'user_002');

    // 2. Duplicate CA registration prevented
    await assert.rejects(
      () =>
        runHandler(ecosystemController.applyCaConnect, {
          user: userB,
          body: { fullName: 'CA User B', firmName: 'B & Co', icaiMembershipNo: 'ICAI12345', phone: '9876543210' },
        }),
      (err) => err.statusCode === 409
    );

    // 3. Software Reseller strictly rejected for Dealer Connect
    await assert.rejects(
      () =>
        runHandler(ecosystemController.applyDealerConnect, {
          user: userC,
          body: { ownerName: 'User C', businessName: 'C Hardware', partnerCategory: 'SOFTWARE_RESELLER', phone: '9999999999' },
        }),
      (err) => err.statusCode === 400
    );

    // 4. Valid Hardware Store Owner application -> PENDING
    const dlrRes = await runHandler(ecosystemController.applyDealerConnect, {
      user: userC,
      body: { ownerName: 'User C', businessName: 'C Hardware', partnerCategory: 'HARDWARE_STORE_OWNER', phone: '9999999999' },
    });
    assert.equal(dlrRes.statusCode, 201);
    assert.equal(dlrRes.body.data.dealerProfile.status, 'PENDING');

    // 5. Pending Dealer cannot access approved-only Dealer Dashboard
    await assert.rejects(
      () => runHandler(ecosystemController.getDealerDashboard, { user: userC }),
      (err) => err.statusCode === 403
    );

    // 6. Admin approves CA & Dealer applications
    const adminUser = { id: 'admin_1', email: 'admin@bilzet.com', role: 'SUPER_ADMIN' };
    const caApproveRes = await runHandler(superAdminController.reviewCaApplication, {
      user: adminUser,
      params: { id: caRes.body.data.caProfile.id },
      body: { status: 'APPROVED' },
    });
    assert.equal(caApproveRes.body.data.caProfile.status, 'APPROVED');

    const dlrApproveRes = await runHandler(superAdminController.reviewDealerApplication, {
      user: adminUser,
      params: { id: dlrRes.body.data.dealerProfile.id },
      body: { status: 'APPROVED' },
    });
    assert.equal(dlrApproveRes.body.data.dealerProfile.status, 'APPROVED');
  } finally {
    prisma.caProfile.findUnique = orig.caFindUnique;
    prisma.caProfile.create = orig.caCreate;
    prisma.caProfile.update = orig.caUpdate;
    prisma.dealerProfile.findUnique = orig.dealerFindUnique;
    prisma.dealerProfile.create = orig.dealerCreate;
    prisma.dealerProfile.update = orig.dealerUpdate;
    prisma.partnerCategoryConfig.upsert = orig.catUpsert;
    prisma.partnerCategoryConfig.findMany = orig.catFindMany;
  }
});

test('Phase 12 Security & Approval: superAdminMiddleware rejects email-only spoofing & Support IDOR blocks cross-user access', async () => {
  // 1. Even if email === vickyms2app@gmail.com, role !== SUPER_ADMIN must be rejected (403)
  assert.throws(
    () =>
      superAdminMiddleware(
        { user: { id: 'spoof-1', email: 'vickyms2app@gmail.com', role: 'NONE', isSuperAdmin: false } },
        {},
        () => {}
      ),
    (err) => err.statusCode === 403
  );

  // 2. DB-verified SUPER_ADMIN is allowed
  let passed = false;
  superAdminMiddleware(
    { user: { id: 'admin-1', email: 'vickyms2app@gmail.com', role: 'SUPER_ADMIN', isSuperAdmin: true } },
    {},
    () => {
      passed = true;
    }
  );
  assert.equal(passed, true);

  // 3. Support Ticket Anti-IDOR
  const privateTicket = {
    id: 'tck-1',
    ticketRef: 'TCK-1001',
    userId: 'owner-a',
    subject: 'Private issue',
  };
  assert.throws(
    () => assertTicketAccess(privateTicket, { id: 'other-user-b', role: 'ADMIN' }),
    (err) => err.statusCode === 403
  );
  assert.equal(assertTicketAccess(privateTicket, { id: 'owner-a', role: 'ADMIN' }), false);
  assert.equal(assertTicketAccess(privateTicket, { id: 'admin-1', role: 'SUPER_ADMIN' }), true);
});

test('Phase 9 & 10 Role Separation: Super Admin manual role change requires reason & blocks self-elevation', async () => {
  // Missing reason -> 400
  const missingReasonRes = await runHandler(superAdminController.updateUserRole, {
    user: { id: 'admin-1', email: 'vickyms2app@gmail.com', role: 'SUPER_ADMIN' },
    params: { id: 'u-1' },
    body: { role: 'MANAGER', reason: '' },
  });
  assert.equal(missingReasonRes.statusCode, 400);

  // Disallowed role (SUPER_ADMIN) -> 400
  const disallowedRoleRes = await runHandler(superAdminController.updateUserRole, {
    user: { id: 'admin-1', email: 'vickyms2app@gmail.com', role: 'SUPER_ADMIN' },
    params: { id: 'u-1' },
    body: { role: 'SUPER_ADMIN', reason: 'Attempt elevation' },
  });
  assert.equal(disallowedRoleRes.statusCode, 400);
});
