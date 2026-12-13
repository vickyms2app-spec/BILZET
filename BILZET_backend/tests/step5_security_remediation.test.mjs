import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.NODE_ENV = 'test';

import prisma from '../src/config/prisma.mjs';
import {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  transferStock,
  getStockTransfers,
} from '../src/controllers/warehouse.controller.mjs';
import {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
} from '../src/controllers/expense.controller.mjs';
import { createSale } from '../src/services/billing.service.mjs';
import { recordAudit } from '../src/middleware/audit.middleware.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const runMiddleware = (fn, req) =>
  new Promise((resolve, reject) => {
    let settled = false;
    const doneResolve = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const doneReject = (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };
    const out = { statusCode: null, body: null };
    const res = {
      status(code) {
        out.statusCode = code;
        return res;
      },
      json(payload) {
        out.body = payload;
        doneResolve(out);
        return res;
      },
    };
    const next = (err) => {
      if (err) doneReject(err);
      else doneResolve(out);
    };
    Promise.resolve(fn(req, res, next)).catch(doneReject);
  });

const BIZ_A = '11111111-1111-4111-8111-111111111111';
const BIZ_B = '22222222-2222-4222-8222-222222222222';
const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SUPER_ADMIN_ID = '99999999-9999-4999-8999-999999999999';
const PROD_A = '33333333-3333-4333-8333-333333333331';
const PROD_B = '33333333-3333-4333-8333-333333333332';

const ownerA = { id: USER_A, role: 'OWNER', businessId: BIZ_A, isSuperAdmin: false };
const ownerB = { id: USER_B, role: 'OWNER', businessId: BIZ_B, isSuperAdmin: false };
const userNoBiz = { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: 'OWNER', businessId: null, isSuperAdmin: false };
const superAdmin = { id: SUPER_ADMIN_ID, role: 'SUPER_ADMIN', businessId: null, isSuperAdmin: true };

// Seed isolated test records in in-memory Prisma test store
let whA1, whA2, whB1, expA, expB, expNull, custB;

test('Setup: seed multi-tenant test fixtures', async () => {
  await prisma.business.create({ data: { id: BIZ_A, name: 'Store A', state: 'Tamil Nadu' } });
  await prisma.business.create({ data: { id: BIZ_B, name: 'Store B', state: 'Karnataka' } });

  whA1 = await prisma.warehouse.create({ data: { name: 'A1', code: 'WHA1', businessId: BIZ_A, isActive: true } });
  whA2 = await prisma.warehouse.create({ data: { name: 'A2', code: 'WHA2', businessId: BIZ_A, isActive: true } });
  whB1 = await prisma.warehouse.create({ data: { name: 'B1', code: 'WHB1', businessId: BIZ_B, isActive: true } });

  await prisma.product.create({
    data: { id: PROD_A, name: 'Prod A', sku: 'PA-1', sellingPrice: 100, costPrice: 60, stock: 50, gstRate: 18, businessId: BIZ_A },
  });
  await prisma.product.create({
    data: { id: PROD_B, name: 'Prod B', sku: 'PB-1', sellingPrice: 200, costPrice: 120, stock: 50, gstRate: 18, businessId: BIZ_B },
  });

  await prisma.warehouseStock.create({
    data: { warehouseId: whA1.id, productId: PROD_A, quantity: 20 },
  });

  expA = await prisma.expense.create({
    data: { title: 'Rent A', category: 'Rent', amount: 500, paymentMethod: 'CASH', date: new Date(), businessId: BIZ_A, recordedById: USER_A },
  });
  expB = await prisma.expense.create({
    data: { title: 'Rent B', category: 'Rent', amount: 1000, paymentMethod: 'CASH', date: new Date(), businessId: BIZ_B, recordedById: USER_B },
  });
  expNull = await prisma.expense.create({
    data: { title: 'Orphan Null', category: 'Misc', amount: 250, paymentMethod: 'CASH', date: new Date(), businessId: null, recordedById: USER_A },
  });

  custB = await prisma.customer.create({
    data: { name: 'Cust B', phone: '9000000002', businessId: BIZ_B, state: 'Karnataka', balance: 0 },
  });
});

// ───────────────────────────────────────────────────────────────────────────
// 1. WAREHOUSE TENANT ISOLATION
// ───────────────────────────────────────────────────────────────────────────

test('Warehouse: getWarehouses scopes to authenticated businessId and rejects forged query.businessId', async () => {
  const resA = await runMiddleware(getWarehouses, {
    user: ownerA,
    query: {},
    headers: {},
  });
  assert.equal(resA.statusCode, 200);
  const listA = resA.body.data.warehouses;
  assert.ok(listA.length >= 2);
  assert.ok(listA.every((w) => w.businessId === BIZ_A));

  await assert.rejects(
    () =>
      runMiddleware(getWarehouses, {
        user: ownerA,
        query: { businessId: BIZ_B },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      runMiddleware(getWarehouses, {
        user: userNoBiz,
        query: {},
        headers: {},
      }),
    (err) => err.statusCode === 403
  );
});

test('Warehouse: createWarehouse rejects forged body.businessId and assigns verified businessId', async () => {
  await assert.rejects(
    () =>
      runMiddleware(createWarehouse, {
        user: ownerA,
        body: { name: 'Godown B', code: 'GDB', businessId: BIZ_B },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  const out = await runMiddleware(createWarehouse, {
    user: ownerA,
    body: { name: 'Godown A3', code: 'GDA3' },
    headers: {},
  });
  assert.equal(out.statusCode, 201);
  assert.equal(out.body.data.warehouse.businessId, BIZ_A);
});

test('Warehouse: updateWarehouse and deleteWarehouse enforce tenant ownership', async () => {
  await assert.rejects(
    () =>
      runMiddleware(updateWarehouse, {
        user: ownerA,
        params: { id: whB1.id },
        body: { name: 'Hacked' },
      }),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      runMiddleware(deleteWarehouse, {
        user: ownerA,
        params: { id: whB1.id },
      }),
    (err) => err.statusCode === 403
  );

  const okUpdate = await runMiddleware(updateWarehouse, {
    user: ownerA,
    params: { id: whA2.id },
    body: { name: 'A2 Renamed' },
  });
  assert.equal(okUpdate.statusCode, 200);
  assert.equal(okUpdate.body.data.warehouse.name, 'A2 Renamed');
});

test('Warehouse: transferStock blocks cross-business transfers and allows same-business transfers', async () => {
  // Cross-business destination rejected
  await assert.rejects(
    () =>
      runMiddleware(transferStock, {
        user: ownerA,
        body: {
          fromWarehouseId: whA1.id,
          toWarehouseId: whB1.id,
          productId: PROD_A,
          quantity: 5,
        },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  // Forged body.businessId rejected
  await assert.rejects(
    () =>
      runMiddleware(transferStock, {
        user: ownerA,
        body: {
          fromWarehouseId: whA1.id,
          toWarehouseId: whA2.id,
          productId: PROD_A,
          quantity: 5,
          businessId: BIZ_B,
        },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  // Super admin also cannot transfer across different businesses
  await assert.rejects(
    () =>
      runMiddleware(transferStock, {
        user: superAdmin,
        body: {
          fromWarehouseId: whA1.id,
          toWarehouseId: whB1.id,
          productId: PROD_A,
          quantity: 5,
        },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  // Valid same-business transfer succeeds
  const ok = await runMiddleware(transferStock, {
    user: ownerA,
    body: {
      fromWarehouseId: whA1.id,
      toWarehouseId: whA2.id,
      productId: PROD_A,
      quantity: 5,
    },
    headers: {},
  });
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.body.data.transfer.businessId, BIZ_A);
});

test('Warehouse: getStockTransfers scopes strictly to businessId and rejects forged query.businessId', async () => {
  const ok = await runMiddleware(getStockTransfers, {
    user: ownerA,
    query: {},
    headers: {},
  });
  assert.equal(ok.statusCode, 200);
  assert.ok(ok.body.data.transfers.every((t) => t.businessId === BIZ_A));

  await assert.rejects(
    () =>
      runMiddleware(getStockTransfers, {
        user: ownerA,
        query: { businessId: BIZ_B },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );
});

// ───────────────────────────────────────────────────────────────────────────
// 2. EXPENSE TENANT ISOLATION
// ───────────────────────────────────────────────────────────────────────────

test('Expense: getExpenses excludes businessId: null and Business B records, and rejects forged query.businessId', async () => {
  const out = await runMiddleware(getExpenses, {
    user: ownerA,
    query: {},
  });
  assert.equal(out.statusCode, 200);
  const ids = out.body.data.expenses.map((e) => e.id);
  assert.ok(ids.includes(expA.id));
  assert.equal(ids.includes(expB.id), false, 'Must not expose Business B expense');
  assert.equal(ids.includes(expNull.id), false, 'Must not expose businessId: null orphan expense');

  await assert.rejects(
    () =>
      runMiddleware(getExpenses, {
        user: ownerA,
        query: { businessId: BIZ_B },
      }),
    (err) => err.statusCode === 403
  );

  // Super Admin can optionally filter by query.businessId
  const adminRes = await runMiddleware(getExpenses, {
    user: superAdmin,
    query: { businessId: BIZ_B },
  });
  assert.equal(adminRes.statusCode, 200);
  assert.ok(adminRes.body.data.expenses.every((e) => e.businessId === BIZ_B));
});

test('Expense: getExpenseById, createExpense, updateExpense, deleteExpense enforce tenant isolation', async () => {
  // Forged businessId on create rejected
  await assert.rejects(
    () =>
      runMiddleware(createExpense, {
        user: ownerA,
        body: { title: 'Paper', category: 'Office', amount: 100, businessId: BIZ_B },
      }),
    (err) => err.statusCode === 403
  );

  // Cross-tenant get, update, delete rejected
  await assert.rejects(
    () => runMiddleware(getExpenseById, { user: ownerA, params: { id: expB.id } }),
    (err) => err.statusCode === 403
  );
  await assert.rejects(
    () =>
      runMiddleware(updateExpense, {
        user: ownerA,
        params: { id: expB.id },
        body: { title: 'Tampered' },
      }),
    (err) => err.statusCode === 403
  );
  await assert.rejects(
    () => runMiddleware(deleteExpense, { user: ownerA, params: { id: expB.id } }),
    (err) => err.statusCode === 403
  );

  // Own-tenant create succeeds with verified businessId
  const created = await runMiddleware(createExpense, {
    user: ownerA,
    body: { title: 'Printer Paper', category: 'Office', amount: 100 },
  });
  assert.equal(created.statusCode, 201);
  assert.equal(created.body.data.expense.businessId, BIZ_A);
});

// ───────────────────────────────────────────────────────────────────────────
// 3. BILLING TENANT RESOLUTION
// ───────────────────────────────────────────────────────────────────────────

test('Billing: createSale rejects missing user.businessId and forged saleData.businessId for ordinary users', async () => {
  await assert.rejects(
    () =>
      createSale(
        {
          businessId: BIZ_B,
          items: [{ name: 'Item 1', quantity: 1, rate: 100, gstRate: 18 }],
        },
        userNoBiz
      ),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      createSale(
        {
          businessId: BIZ_B,
          items: [{ name: 'Item 1', quantity: 1, rate: 100, gstRate: 18 }],
        },
        ownerA
      ),
    (err) => err.statusCode === 403
  );
});

test('Billing: createSale rejects cross-tenant customerId and productId', async () => {
  await assert.rejects(
    () =>
      createSale(
        {
          customerId: custB.id,
          items: [{ name: 'Item 1', quantity: 1, rate: 100, gstRate: 18 }],
        },
        ownerA
      ),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      createSale(
        {
          items: [
            {
              productId: PROD_B,
              name: 'Prod B',
              quantity: 1,
              rate: 200,
              gstRate: 18,
            },
          ],
        },
        ownerA
      ),
    (err) => err.statusCode === 403
  );
});

// ───────────────────────────────────────────────────────────────────────────
// 4. AUDIT LOGGING PRISMA UUID + REDACTION
// ───────────────────────────────────────────────────────────────────────────

test('Audit: recordAudit handles Prisma UUIDs and redacts sensitive fields', async () => {
  const entry = await recordAudit({
    user: ownerA,
    action: 'CREATE_EXPENSE',
    entity: 'Expense',
    entityId: '55555555-5555-4555-8555-555555555555',
    description: 'Test audit',
    metadata: {
      amount: 100,
      password: 'secret-password',
      apiKey: 'rzp_live_secret',
      token: 'jwt-token',
    },
  });

  assert.ok(entry);
  assert.equal(entry.userId, USER_A);
  assert.equal(entry.businessId, BIZ_A);
  assert.equal(entry.entityId, '55555555-5555-4555-8555-555555555555');
  assert.equal(entry.changes.amount, 100);
  assert.equal(entry.changes.password, '[REDACTED]');
  assert.equal(entry.changes.apiKey, '[REDACTED]');
  assert.equal(entry.changes.token, '[REDACTED]');
});

// ───────────────────────────────────────────────────────────────────────────
// 5. FRONTEND SMSMARKETING & MOCKDATA CLEANUP VERIFICATION
// ───────────────────────────────────────────────────────────────────────────

test('Frontend: SmsMarketing.jsx uses neutral loading state and mockData.js is removed', () => {
  const smsPath = path.resolve(__dirname, '../../BILZET_frontend/src/pages/SmsMarketing.jsx');
  const mockDataPath = path.resolve(__dirname, '../../BILZET_frontend/src/api/mockData.js');

  assert.equal(fs.existsSync(mockDataPath), false, 'mockData.js should be removed');

  const smsSrc = fs.readFileSync(smsPath, 'utf8');
  assert.equal(
    smsSrc.includes('provider: "Simulated Sandbox Gateway"'),
    false,
    'SmsMarketing.jsx must not hardcode Simulated Sandbox Gateway in initial state'
  );
  assert.ok(smsSrc.includes('providerStatusLoading'), 'SmsMarketing.jsx should track providerStatusLoading');
  assert.ok(smsSrc.includes('providerStatusError'), 'SmsMarketing.jsx should track providerStatusError');
  assert.ok(smsSrc.includes('Checking gateway status...'), 'SmsMarketing.jsx should show neutral loading message');
});
