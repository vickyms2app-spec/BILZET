import test from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/config/prisma.mjs';
import {
  getSales,
  getSaleById,
  returnSale,
  recordPayment,
  voidSale,
  getMySales,
} from '../src/services/billing.service.mjs';
import { ApiError } from '../src/utils/ApiError.mjs';

test('Phase 3 Multi-Tenant Isolation & Anti-IDOR Enforcement', async (t) => {
  const runSuffix = Date.now();
  const tenantA_Id = `busi-tenant-a-${runSuffix}`;
  const tenantB_Id = `busi-tenant-b-${runSuffix}`;

  const userTenantA = {
    id: `user-tenant-a-cashier-${runSuffix}`,
    name: 'Cashier Tenant A',
    email: `cashier-a-${runSuffix}@test.local`,
    businessId: tenantA_Id,
    role: 'CASHIER',
  };

  const userTenantB = {
    id: `user-tenant-b-cashier-${runSuffix}`,
    name: 'Cashier Tenant B',
    email: `cashier-b-${runSuffix}@test.local`,
    businessId: tenantB_Id,
    role: 'CASHIER',
  };

  const superAdminUser = {
    id: 'super-admin-01',
    name: 'Platform Super Admin',
    businessId: null,
    role: 'SUPER_ADMIN',
  };

  let saleTenantA;
  let saleTenantB;

  try {
    // 1. Seed parent User records first (required by Business.ownerId FK)
    await prisma.user.createMany({
      data: [
        { id: userTenantA.id, name: userTenantA.name, email: userTenantA.email, role: 'CASHIER' },
        { id: userTenantB.id, name: userTenantB.name, email: userTenantB.email, role: 'CASHIER' },
      ],
    });

    // 2. Seed isolated Business records for Tenant A and Tenant B
    await prisma.business.createMany({
      data: [
        { id: tenantA_Id, ownerId: userTenantA.id, name: 'Tenant A Store' },
        { id: tenantB_Id, ownerId: userTenantB.id, name: 'Tenant B Store' },
      ],
    });

    // 3. Link Users to their respective Businesses
    await prisma.user.update({ where: { id: userTenantA.id }, data: { businessId: tenantA_Id } });
    await prisma.user.update({ where: { id: userTenantB.id }, data: { businessId: tenantB_Id } });

    // 4. Seed Sale records for Tenant A and Tenant B
    saleTenantA = await prisma.sale.create({
      data: {
        id: `sale-tenant-a-${runSuffix}`,
        invoiceNumber: `INV-TENANT-A-${runSuffix}`,
        businessId: tenantA_Id,
        createdById: userTenantA.id,
        subtotal: 500,
        taxTotal: 50,
        grandTotal: 550,
        paidAmount: 550,
        status: 'COMPLETED',
      },
    });

    saleTenantB = await prisma.sale.create({
      data: {
        id: `sale-tenant-b-${runSuffix}`,
        invoiceNumber: `INV-TENANT-B-${runSuffix}`,
        businessId: tenantB_Id,
        createdById: userTenantB.id,
        subtotal: 900,
        taxTotal: 90,
        grandTotal: 990,
        paidAmount: 990,
        status: 'COMPLETED',
      },
    });

    await t.test('1. getSales filters by user.businessId', async () => {
      const listA = await getSales({}, userTenantA);
      const idsA = listA.sales.map((s) => s.id);
      assert.ok(idsA.includes(saleTenantA.id), 'Tenant A must see Tenant A invoice');
      assert.ok(!idsA.includes(saleTenantB.id), 'Tenant A must NOT see Tenant B invoice');

      const listB = await getSales({}, userTenantB);
      const idsB = listB.sales.map((s) => s.id);
      assert.ok(idsB.includes(saleTenantB.id), 'Tenant B must see Tenant B invoice');
      assert.ok(!idsB.includes(saleTenantA.id), 'Tenant B must NOT see Tenant A invoice');
    });

    await t.test('2. Anti-IDOR: Tenant A staff cannot fetch Tenant B invoice by ID', async () => {
      await assert.rejects(
        async () => {
          await getSaleById(saleTenantB.id, userTenantA);
        },
        (err) => {
          assert.ok(err instanceof ApiError);
          assert.equal(err.statusCode, 403);
          assert.match(err.message, /organization|Access denied/i);
          return true;
        }
      );
    });

    await t.test('3. Anti-IDOR: Tenant B staff cannot refund Tenant A invoice', async () => {
      await assert.rejects(
        async () => {
          await returnSale(saleTenantA.id, { reason: 'Malicious refund attempt' }, userTenantB);
        },
        (err) => {
          assert.ok(err instanceof ApiError);
          assert.equal(err.statusCode, 403);
          assert.match(err.message, /organization|Access denied/i);
          return true;
        }
      );
    });

    await t.test('4. Anti-IDOR: Tenant A staff cannot update/void Tenant B invoice', async () => {
      await assert.rejects(
        async () => {
          await recordPayment(saleTenantB.id, { amount: 100, paymentMethod: 'cash' }, userTenantA);
        },
        (err) => {
          assert.ok(err instanceof ApiError);
          assert.equal(err.statusCode, 403);
          return true;
        }
      );
      await assert.rejects(
        async () => {
          await voidSale(saleTenantB.id, 'Malicious void attempt', userTenantA);
        },
        (err) => {
          assert.ok(err instanceof ApiError);
          assert.equal(err.statusCode, 403);
          return true;
        }
      );
    });

    await t.test('5. Legitimate access: Tenant A staff can access Tenant A invoice', async () => {
      const fetched = await getSaleById(saleTenantA.id, userTenantA);
      assert.ok(fetched);
      assert.equal(fetched.id, saleTenantA.id);
      assert.equal(fetched.invoiceNumber, saleTenantA.invoiceNumber);
    });

    await t.test('6. Platform Super Admin can inspect invoices across any tenant', async () => {
      const fetchedA = await getSaleById(saleTenantA.id, superAdminUser);
      const fetchedB = await getSaleById(saleTenantB.id, superAdminUser);
      assert.equal(fetchedA.id, saleTenantA.id);
      assert.equal(fetchedB.id, saleTenantB.id);
    });

    await t.test('7. getMySales filters by user.businessId in addition to user.id', async () => {
      const mySales = await getMySales(userTenantA.id, {}, userTenantA);
      const ids = mySales.sales.map((s) => s.id);
      assert.ok(ids.includes(saleTenantA.id));
      assert.ok(!ids.includes(saleTenantB.id));
    });
  } finally {
    // Cleanup in reverse foreign-key order: Sale -> Business -> User
    await prisma.sale.deleteMany({
      where: { id: { in: [saleTenantA?.id, saleTenantB?.id].filter(Boolean) } },
    }).catch(() => {});
    await prisma.business.deleteMany({
      where: { id: { in: [tenantA_Id, tenantB_Id] } },
    }).catch(() => {});
    await prisma.user.deleteMany({
      where: { id: { in: [userTenantA.id, userTenantB.id] } },
    }).catch(() => {});
  }
});
