import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';

import prisma from '../src/config/prisma.mjs';
import { getDashboardStats } from '../src/controllers/dashboard.controller.mjs';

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

const BIZ_A = 'd1111111-1111-4111-8111-111111111111';
const BIZ_B = 'd2222222-2222-4222-8222-222222222222';

const ownerA = { id: 'u-dash-a', role: 'OWNER', businessId: BIZ_A, isSuperAdmin: false };
const ownerB = { id: 'u-dash-b', role: 'OWNER', businessId: BIZ_B, isSuperAdmin: false };
const unassignedUser = { id: 'u-dash-none', role: 'NONE', businessId: null, isSuperAdmin: false };
const superAdmin = { id: 'u-dash-sa', role: 'SUPER_ADMIN', businessId: null, isSuperAdmin: true };

test('Setup: seed two independent businesses with distinct products and suppliers', async () => {
  await prisma.business.create({ data: { id: BIZ_A, name: 'Dash Store A', state: 'Tamil Nadu' } });
  await prisma.business.create({ data: { id: BIZ_B, name: 'Dash Store B', state: 'Karnataka' } });

  // Product A1: stock 10, purchasePrice 50 => valuation 500, low stock (10 <= 15)
  await prisma.product.create({
    data: {
      name: 'Product A1',
      sku: 'SKU-A1',
      stock: 10,
      minimumStock: 15,
      purchasePrice: 50,
      sellingPrice: 80,
      isActive: true,
      businessId: BIZ_A,
    },
  });

  // Product B1: stock 20, purchasePrice 200 => valuation 4000, low stock (20 <= 25)
  await prisma.product.create({
    data: {
      name: 'Product B1',
      sku: 'SKU-B1',
      stock: 20,
      minimumStock: 25,
      purchasePrice: 200,
      sellingPrice: 300,
      isActive: true,
      businessId: BIZ_B,
    },
  });

  await prisma.supplier.create({
    data: { name: 'Supplier A1', phone: '9111111111', isActive: true, businessId: BIZ_A },
  });
  await prisma.supplier.create({
    data: { name: 'Supplier B1', phone: '9222222221', isActive: true, businessId: BIZ_B },
  });
  await prisma.supplier.create({
    data: { name: 'Supplier B2', phone: '9222222222', isActive: true, businessId: BIZ_B },
  });
});

test('1-6. Business A dashboard only shows Business A products, suppliers, valuation, and low-stock items', async () => {
  const resA = await runMiddleware(getDashboardStats, {
    user: ownerA,
    query: { range: 'today' },
    headers: {},
  });

  assert.equal(resA.statusCode, 200);
  const data = resA.body.data;
  assert.equal(data.totalProducts, 1);
  assert.equal(data.totalSuppliers, 1);
  assert.equal(data.inventoryValuation, 500);
  assert.equal(data.lowStockProducts, 1);
  assert.equal(data.lowStockProductsList.length, 1);
  assert.equal(data.lowStockProductsList[0].name, 'Product A1');
  assert.equal(data.lowStockProductsList[0].sku, 'SKU-A1');
  assert.equal(data.lowStockProductsList.some((p) => p.name === 'Product B1'), false);
});

test('1-6. Business B dashboard only shows Business B products, suppliers, valuation, and low-stock items', async () => {
  const resB = await runMiddleware(getDashboardStats, {
    user: ownerB,
    query: { range: 'today' },
    headers: {},
  });

  assert.equal(resB.statusCode, 200);
  const data = resB.body.data;
  assert.equal(data.totalProducts, 1);
  assert.equal(data.totalSuppliers, 2);
  assert.equal(data.inventoryValuation, 4000);
  assert.equal(data.lowStockProducts, 1);
  assert.equal(data.lowStockProductsList.length, 1);
  assert.equal(data.lowStockProductsList[0].name, 'Product B1');
  assert.equal(data.lowStockProductsList[0].sku, 'SKU-B1');
  assert.equal(data.lowStockProductsList.some((p) => p.name === 'Product A1'), false);
});

test('7. Unauthorized / unassigned user fails closed and forged query.businessId or storeId is rejected', async () => {
  const resNone = await runMiddleware(getDashboardStats, {
    user: unassignedUser,
    query: { businessId: BIZ_B },
    headers: {},
  });
  assert.equal(resNone.statusCode, 200);
  assert.equal(resNone.body.data.totalProducts, 0);
  assert.equal(resNone.body.data.totalSuppliers, 0);
  assert.equal(resNone.body.data.inventoryValuation, 0);
  assert.deepEqual(resNone.body.data.lowStockProductsList, []);

  await assert.rejects(
    () =>
      runMiddleware(getDashboardStats, {
        user: ownerA,
        query: { businessId: BIZ_B },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );

  await assert.rejects(
    () =>
      runMiddleware(getDashboardStats, {
        user: ownerA,
        query: { storeId: BIZ_B },
        headers: {},
      }),
    (err) => err.statusCode === 403
  );
});

test('8. Super Admin scoped via x-business-id sees only the selected store without cross-tenant leakage', async () => {
  const resSaA = await runMiddleware(getDashboardStats, {
    user: superAdmin,
    query: { range: 'today' },
    headers: { 'x-business-id': BIZ_A },
  });
  assert.equal(resSaA.statusCode, 200);
  assert.equal(resSaA.body.data.totalProducts, 1);
  assert.equal(resSaA.body.data.totalSuppliers, 1);
  assert.equal(resSaA.body.data.inventoryValuation, 500);
  assert.equal(resSaA.body.data.lowStockProductsList[0].name, 'Product A1');
});
