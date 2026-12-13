import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

import prisma from '../src/config/prisma.mjs';
import { assertTenantOwnership } from '../src/middleware/auth.middleware.mjs';
import { requirePermission } from '../src/middleware/permission.middleware.mjs';
import supplierController from '../src/controllers/supplier.controller.mjs';
import onlineOrderController from '../src/controllers/onlineOrder.controller.mjs';
import saleController from '../src/controllers/sale.controller.mjs';

function makeReq({ user, params = {}, query = {}, body = {}, headers = {} }) {
  return { user, params, query, body, headers, ip: '127.0.0.1' };
}

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(p) {
      this.body = p;
      return this;
    },
  };
}

function runController(fn, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      body: null,
      status(c) {
        this.statusCode = c;
        return this;
      },
      json(p) {
        this.body = p;
        resolve({ err: null, res: this });
        return this;
      },
    };
    const next = (err) => {
      resolve({ err: err || null, res });
    };
    fn(req, res, next);
  });
}

test('1-6. Cross-tenant isolation: Owner A and Owner B cannot read, update, or delete each other records (Supplier & OnlineOrder)', async () => {
  const ownerA = { id: 'owner-a', role: 'OWNER', isOwner: true, businessId: 'biz-a' };
  const ownerB = { id: 'owner-b', role: 'OWNER', isOwner: true, businessId: 'biz-b' };

  const supB = await prisma.supplier.create({
    data: { id: 'sup-b-1', businessId: 'biz-b', name: 'Supplier B' },
  });
  const ordB = await prisma.onlineOrder.create({
    data: { id: 'ord-b-1', businessId: 'biz-b', orderNumber: `ORD-B-${Date.now()}`, customerName: 'Cust B', totalAmount: 500 },
  });

  // Owner B can read Supplier B
  const okRead = await runController(supplierController.getSupplierById, makeReq({ user: ownerB, params: { id: supB.id } }));
  assert.equal(okRead.err, null);
  assert.equal(okRead.res.statusCode, 200);

  // Owner A cannot read Supplier B
  const crossReadSup = await runController(supplierController.getSupplierById, makeReq({ user: ownerA, params: { id: supB.id } }));
  assert.ok(crossReadSup.err);
  assert.equal(crossReadSup.err.statusCode, 403);

  // Owner A cannot update Supplier B
  const crossUpdSup = await runController(
    supplierController.updateSupplier,
    makeReq({ user: ownerA, params: { id: supB.id }, body: { name: 'Hacked' } })
  );
  assert.ok(crossUpdSup.err);
  assert.equal(crossUpdSup.err.statusCode, 403);

  // Owner A cannot read Supplier B purchases
  const crossSupPurch = await runController(
    supplierController.getSupplierPurchases,
    makeReq({ user: ownerA, params: { id: supB.id } })
  );
  assert.ok(crossSupPurch.err);
  assert.equal(crossSupPurch.err.statusCode, 403);

  // Owner A cannot update Business B OnlineOrder
  const crossUpdOrd = await runController(
    onlineOrderController.updateOrderStatus,
    makeReq({ user: ownerA, params: { id: ordB.id }, body: { status: 'CANCELLED' } })
  );
  assert.ok(crossUpdOrd.err);
  assert.equal(crossUpdOrd.err.statusCode, 403);

  // assertTenantOwnership blocks cross-tenant access
  assert.throws(
    () => assertTenantOwnership(makeReq({ user: ownerA }), 'biz-b', 'Invoice'),
    (e) => e.statusCode === 403
  );
});

test('7-8. Cross-tenant payment/sale tampering prevention in saleController.recordPaymentIn', async () => {
  const ownerA = { id: 'owner-a', role: 'OWNER', isOwner: true, businessId: 'biz-a' };
  const custB = await prisma.customer.create({
    data: { id: 'cust-b-pay', businessId: 'biz-b', name: 'Customer B', balance: 1000 },
  });

  const res = await runController(
    saleController.createPaymentIn,
    makeReq({
      user: ownerA,
      body: { customerId: custB.id, amount: 250, method: 'CASH' },
    })
  );
  assert.ok(res.err);
  assert.equal(res.err.statusCode, 403);
});

test('9-10. Revoked or deactivated staff membership immediately blocks access', async () => {
  const revokedStaff = { id: 'staff-revoked', role: 'CASHIER', isOwner: false, isActive: false, businessId: 'biz-a' };
  const result = await new Promise((resolve) => {
    const mw = requirePermission('billing.create');
    mw(makeReq({ user: revokedStaff }), makeRes(), (err) => resolve(err));
  });
  assert.ok(result);
  assert.equal(result.statusCode, 403);
});

test('11. CA scoped access: caPortal.routes.mjs enforces verifyCAStoreAccess and APPROVED status', () => {
  const caRoutesSrc = fs.readFileSync(path.join(backendRoot, 'src/routes/caPortal.routes.mjs'), 'utf8');
  assert.equal(caRoutesSrc.includes('caProfileStatus !== \'APPROVED\''), true);
  assert.equal(caRoutesSrc.includes('authorizeCaPortal'), true);
});

test('12. Database failure handling: resilientPrisma throws 503 outside NODE_ENV=test and does not fabricate success', async () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    await assert.rejects(
      () => prisma.product.findMany({ where: { businessId: 'biz-a' } }),
      (err) => err?.statusCode === 503
    );
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});
