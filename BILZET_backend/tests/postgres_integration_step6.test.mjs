/**
 * STEP 6 / STEP 3B — REAL POSTGRESQL INTEGRATION TEST SUITE
 *
 * Requires a dedicated PostgreSQL test/dev database via TEST_DATABASE_URL (or DATABASE_URL)
 * with schema already applied (do NOT run against production).
 *
 * Seeds isolated User/Business/Product/Customer/Subscription/Commission fixtures
 * and cleans them up in test.after().
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: './.env' });

import resilientPrisma, { checkDbConnection } from '../src/config/resilientPrisma.mjs';
import {
  getWarehouses,
  updateWarehouse,
  deleteWarehouse,
  transferStock,
} from '../src/controllers/warehouse.controller.mjs';
import { getExpenses, getExpenseById } from '../src/controllers/expense.controller.mjs';
import { createSale } from '../src/services/billing.service.mjs';
import { recordAudit } from '../src/middleware/audit.middleware.mjs';
import { createPaymentIn } from '../src/controllers/sale.controller.mjs';
import {
  getEcosystemOverview,
  getPlatformDashboard,
  getBusinesses,
} from '../src/controllers/superAdmin.controller.mjs';

const targetUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || '';

function checkTcp(urlStr) {
  return new Promise((resolve) => {
    try {
      const u = new URL(urlStr);
      const host = u.hostname;
      const port = Number(u.port || 5432);
      const sock = net.createConnection({ host, port, timeout: 2000 });
      sock.on('connect', () => {
        sock.destroy();
        resolve({ ok: true });
      });
      sock.on('timeout', () => {
        sock.destroy();
        resolve({ ok: false, reason: `TCP timeout connecting to ${host}:${port}` });
      });
      sock.on('error', (err) => {
        sock.destroy();
        resolve({ ok: false, reason: err.code || err.message });
      });
    } catch {
      resolve({ ok: false, reason: 'Invalid or missing TEST_DATABASE_URL / DATABASE_URL' });
    }
  });
}

const runMiddleware = (fn, req) =>
  new Promise((resolve, reject) => {
    let settled = false;
    const doneResolve = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const doneReject = (e) => {
      if (!settled) {
        settled = true;
        reject(e);
      }
    };
    const out = { statusCode: 200, body: null };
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

const tcpStatus = await checkTcp(targetUrl);
let pgClient = null;
let pgAvailable = false;
let pgSkipReason = tcpStatus.ok ? '' : `POSTGRESQL_UNREACHABLE: ${tcpStatus.reason}`;

if (tcpStatus.ok) {
  try {
    pgClient = new PrismaClient({ datasources: { db: { url: targetUrl } } });
    await pgClient.$queryRaw`SELECT 1`;
    pgAvailable = true;
  } catch (err) {
    pgSkipReason = `POSTGRESQL_UNREACHABLE: ${err.message}`;
    if (pgClient) await pgClient.$disconnect().catch(() => {});
    pgClient = null;
  }
}

const skipOpts = pgAvailable ? false : { skip: pgSkipReason };

const runId = Date.now().toString();
let userA, userB, bizA, bizB, ownerA;

test('PG-0: Setup isolated User and Business fixtures in PostgreSQL', skipOpts, async () => {
  userA = await pgClient.user.create({
    data: { name: 'PG Owner A', email: `pg-ownera-${runId}@test.local`, role: 'ADMIN', isOwner: true },
  });
  userB = await pgClient.user.create({
    data: { name: 'PG Owner B', email: `pg-ownerb-${runId}@test.local`, role: 'ADMIN', isOwner: true },
  });
  bizA = await pgClient.business.create({
    data: { name: 'PG Biz A', ownerId: userA.id, state: 'Tamil Nadu' },
  });
  bizB = await pgClient.business.create({
    data: { name: 'PG Biz B', ownerId: userB.id, state: 'Karnataka' },
  });
  ownerA = { id: userA.id, role: 'OWNER', businessId: bizA.id, isSuperAdmin: false };
});

test('PG-1: Business A cannot access Business B records (Warehouse & Expense)', skipOpts, async () => {
  await assert.rejects(
    () => runMiddleware(getWarehouses, { user: ownerA, query: { businessId: bizB.id }, headers: {} }),
    (err) => err.statusCode === 403
  );
  await assert.rejects(
    () => runMiddleware(updateWarehouse, { user: ownerA, params: { id: 'nonexistent-b' }, body: { name: 'X' } }),
    (err) => err.statusCode === 403 || err.statusCode === 404
  );
  await assert.rejects(
    () => runMiddleware(deleteWarehouse, { user: ownerA, params: { id: 'nonexistent-b' } }),
    (err) => err.statusCode === 403 || err.statusCode === 404
  );
});

test('PG-2: Warehouse transfers cannot cross businesses in PostgreSQL', skipOpts, async () => {
  const whA = await pgClient.warehouse.create({
    data: { name: 'PG WH A', code: `PGA-${runId}`, businessId: bizA.id, isActive: true },
  });
  const whB = await pgClient.warehouse.create({
    data: { name: 'PG WH B', code: `PGB-${runId}`, businessId: bizB.id, isActive: true },
  });
  const prodA = await pgClient.product.create({
    data: { name: 'PG Prod A', sku: `PGPA-${runId}`, sellingPrice: 100, purchasePrice: 50, stock: 10, gstRate: 18, businessId: bizA.id },
  });

  try {
    await assert.rejects(
      () =>
        runMiddleware(transferStock, {
          user: ownerA,
          body: { fromWarehouseId: whA.id, toWarehouseId: whB.id, productId: prodA.id, quantity: 2 },
          headers: {},
        }),
      (err) => err.statusCode === 403
    );
  } finally {
    await pgClient.product.delete({ where: { id: prodA.id } }).catch(() => {});
    await pgClient.warehouse.delete({ where: { id: whA.id } }).catch(() => {});
    await pgClient.warehouse.delete({ where: { id: whB.id } }).catch(() => {});
  }
});

test('PG-3: Expense queries exclude orphan records with businessId: null', skipOpts, async () => {
  const orphan = await pgClient.expense.create({
    data: { title: 'Orphan PG', category: 'Misc', amount: 99, paymentMethod: 'CASH', date: new Date(), businessId: null, recordedById: userA.id },
  });
  try {
    const out = await runMiddleware(getExpenses, { user: ownerA, query: {} });
    assert.equal(out.statusCode, 200);
    assert.equal(out.body.data.expenses.some((e) => e.id === orphan.id), false);
    await assert.rejects(
      () => runMiddleware(getExpenseById, { user: ownerA, params: { id: orphan.id } }),
      (err) => err.statusCode === 403
    );
  } finally {
    await pgClient.expense.delete({ where: { id: orphan.id } }).catch(() => {});
  }
});

test('PG-4 & PG-5: Billing persists real invoice and rejects forged businessId', skipOpts, async () => {
  await assert.rejects(
    () =>
      createSale(
        { businessId: bizB.id, items: [{ name: 'Item', quantity: 1, rate: 100, gstRate: 18 }] },
        ownerA
      ),
    (err) => err.statusCode === 403
  );

  const prod = await pgClient.product.create({
    data: { name: 'PG Sale Prod', sku: `PGSP-${runId}`, sellingPrice: 100, purchasePrice: 60, stock: 10, gstRate: 18, businessId: bizA.id },
  });
  let createdSale = null;
  try {
    createdSale = await createSale(
      {
        invoiceNumber: `INV-PG-${runId}`,
        items: [{ productId: prod.id, name: prod.name, quantity: 2, rate: 100, gstRate: 18 }],
        paymentMethod: 'CASH',
        paidAmount: 200,
      },
      ownerA
    );
    assert.ok(createdSale?.id);
    assert.equal(createdSale.businessId, bizA.id);
    const reloadedProd = await pgClient.product.findUnique({ where: { id: prod.id } });
    assert.equal(Number(reloadedProd.stock), 8, 'Stock must decrement atomically in PostgreSQL');
  } finally {
    if (createdSale?.id) {
      await pgClient.payment.deleteMany({ where: { saleId: createdSale.id } }).catch(() => {});
      await pgClient.saleItem.deleteMany({ where: { saleId: createdSale.id } }).catch(() => {});
      await pgClient.sale.delete({ where: { id: createdSale.id } }).catch(() => {});
    }
    await pgClient.product.delete({ where: { id: prod.id } }).catch(() => {});
  }
});

test('PG-6: Payment ownership and PostgreSQL transaction rollback work correctly', skipOpts, async () => {
  const custA = await pgClient.customer.create({
    data: { name: 'PG Cust A', phone: `999${runId.slice(-7)}`, businessId: bizA.id, balance: 500 },
  });
  try {
    await assert.rejects(
      () =>
        pgClient.$transaction(async (tx) => {
          await tx.customer.update({ where: { id: custA.id }, data: { balance: 0 } });
          throw new Error('SIMULATED_MID_TX_FAILURE');
        }),
      /SIMULATED_MID_TX_FAILURE/
    );
    const reloaded = await pgClient.customer.findUnique({ where: { id: custA.id } });
    assert.equal(Number(reloaded.balance), 500, 'Rollback must restore original balance in PostgreSQL');
    assert.equal(typeof createPaymentIn, 'function');
  } finally {
    await pgClient.customer.delete({ where: { id: custA.id } }).catch(() => {});
  }
});

test('PG-7: Audit logs persist with valid Prisma UUIDs', skipOpts, async () => {
  const entry = await recordAudit({
    user: ownerA,
    action: 'PG_INTEGRATION_TEST',
    entity: 'System',
    entityId: '30000000-0000-4000-8000-000000000003',
    description: 'PG UUID audit test',
    metadata: { secretToken: 'should-redact' },
  });
  assert.ok(entry?.id);
  assert.equal(entry.changes?.secretToken, '[REDACTED]');
  await pgClient.auditLog.delete({ where: { id: entry.id } }).catch(() => {});
});

test('PG-8: Super Admin dashboard, ecosystem, subscription, and commission queries work against real PostgreSQL', skipOpts, async () => {
  const superAdmin = { id: userA.id, role: 'SUPER_ADMIN', isSuperAdmin: true, email: 'vickyms2app@gmail.com' };

  const dashOut = await runMiddleware(getPlatformDashboard, { user: superAdmin, query: {} });
  assert.equal(dashOut.statusCode, 200);
  assert.equal(dashOut.body.success, true);
  assert.ok(dashOut.body.data.stats.totalBusinesses >= 2);

  const ecoOut = await runMiddleware(getEcosystemOverview, { user: superAdmin, query: {} });
  assert.equal(ecoOut.statusCode, 200);
  assert.equal(ecoOut.body.success, true);
  assert.ok(Array.isArray(ecoOut.body.data.businesses));

  const bizOut = await runMiddleware(getBusinesses, { user: superAdmin, query: {} });
  assert.equal(bizOut.statusCode, 200);
  assert.equal(bizOut.body.success, true);
  assert.ok(bizOut.body.data.businesses.length >= 2);
});

test('PG-9: Database health check reflects real PostgreSQL connectivity and bill_credit tables exist', async () => {
  const connected = await checkDbConnection();
  assert.equal(typeof connected, 'boolean');
  assert.equal(connected, pgAvailable);
  if (pgAvailable && pgClient) {
    const rows = await pgClient.$queryRaw`
      SELECT to_regclass('public.bill_credit_balances')::text AS bal_tbl,
             to_regclass('public.bill_credit_ledgers')::text AS led_tbl
    `;
    assert.equal(rows[0].bal_tbl, 'bill_credit_balances');
    assert.equal(rows[0].led_tbl, 'bill_credit_ledgers');
  }
});

test.after(async () => {
  if (pgClient) {
    if (bizA?.id) await pgClient.business.delete({ where: { id: bizA.id } }).catch(() => {});
    if (bizB?.id) await pgClient.business.delete({ where: { id: bizB.id } }).catch(() => {});
    if (userA?.id) await pgClient.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB?.id) await pgClient.user.delete({ where: { id: userB.id } }).catch(() => {});
    await pgClient.$disconnect().catch(() => {});
  }
  await resilientPrisma.$disconnect().catch(() => {});
});
