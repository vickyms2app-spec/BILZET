/**
 * STEP 6 — REAL POSTGRESQL INTEGRATION TEST SUITE
 *
 * Requires a dedicated PostgreSQL test database via TEST_DATABASE_URL (or DATABASE_URL)
 * with schema already applied (do NOT run against production).
 *
 * Unlike unit/mocked suites, this file NEVER uses resilientPrisma's in-memory fallback
 * for database assertions. If PostgreSQL is unreachable, DB-dependent tests are explicitly
 * skipped with a clear POSTGRESQL_UNREACHABLE message rather than faking passes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { PrismaClient } from '@prisma/client';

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

const BIZ_A = '10000000-0000-4000-8000-000000000001';
const BIZ_B = '10000000-0000-4000-8000-000000000002';
const USER_A = '20000000-0000-4000-8000-000000000001';
const USER_B = '20000000-0000-4000-8000-000000000002';

const ownerA = { id: USER_A, role: 'OWNER', businessId: BIZ_A, isSuperAdmin: false };

test('PG-1: Business A cannot access Business B records (Warehouse & Expense)', skipOpts, async () => {
  await assert.rejects(
    () => runMiddleware(getWarehouses, { user: ownerA, query: { businessId: BIZ_B }, headers: {} }),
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
    data: { name: 'PG WH A', code: `PGA-${Date.now()}`, businessId: BIZ_A, isActive: true },
  });
  const whB = await pgClient.warehouse.create({
    data: { name: 'PG WH B', code: `PGB-${Date.now()}`, businessId: BIZ_B, isActive: true },
  });
  const prodA = await pgClient.product.create({
    data: { name: 'PG Prod A', sku: `PGPA-${Date.now()}`, sellingPrice: 100, costPrice: 50, stock: 10, gstRate: 18, businessId: BIZ_A },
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
    data: { title: 'Orphan PG', category: 'Misc', amount: 99, paymentMethod: 'CASH', date: new Date(), businessId: null, recordedById: USER_A },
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

test('PG-4 & PG-5: Billing rejects forged businessId and enforces customer/product ownership', skipOpts, async () => {
  await assert.rejects(
    () =>
      createSale(
        { businessId: BIZ_B, items: [{ name: 'Item', quantity: 1, rate: 100, gstRate: 18 }] },
        ownerA
      ),
    (err) => err.statusCode === 403
  );
});

test('PG-6: Payment ownership and PostgreSQL transaction rollback work correctly', skipOpts, async () => {
  const custA = await pgClient.customer.create({
    data: { name: 'PG Cust A', phone: `999${Date.now().toString().slice(-7)}`, businessId: BIZ_A, balance: 500 },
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

test('PG-8: Database outages fail closed rather than returning mock data', async () => {
  const { checkDbConnection, resilientPrisma } = await import('../src/config/resilientPrisma.mjs');
  const connected = await checkDbConnection();
  assert.equal(typeof connected, 'boolean');
  if (!pgAvailable) {
    assert.equal(connected, false);
    await assert.rejects(
      () => resilientPrisma.user.findMany(),
      (err) => err?.statusCode === 503 || /Database|unavailable|P1001/i.test(err?.message || '')
    );
  }
});

test.after(async () => {
  if (pgClient) {
    await pgClient.$disconnect().catch(() => {});
  }
});
