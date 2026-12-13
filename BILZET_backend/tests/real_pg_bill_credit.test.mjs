import test from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: './.env' });

import resilientPrisma from '../src/config/resilientPrisma.mjs';
import {
  getBillCreditBalance,
  purchaseBillPack,
  assertAndConsumeBillCredit,
  getBillCreditLedger,
} from '../src/services/billCredit.service.mjs';

const pg = new PrismaClient();
const runId = Date.now().toString();
let userA, userB, bizA, bizB;

test('1. Generated Prisma Client exposes billCreditBalance and billCreditLedger and seeds isolated tenants', async () => {
  assert.equal(typeof pg.billCreditBalance?.findFirst, 'function');
  assert.equal(typeof pg.billCreditLedger?.findMany, 'function');

  userA = await pg.user.create({
    data: { name: 'BC Owner A', email: `bc-a-${runId}@test.local`, role: 'ADMIN', isOwner: true },
  });
  userB = await pg.user.create({
    data: { name: 'BC Owner B', email: `bc-b-${runId}@test.local`, role: 'ADMIN', isOwner: true },
  });
  bizA = await pg.business.create({ data: { name: 'BC Biz A', ownerId: userA.id } });
  bizB = await pg.business.create({ data: { name: 'BC Biz B', ownerId: userB.id } });
});

test('2-4. Free plan 100-credit allowance, bill consumption persistence, and restart persistence', async () => {
  const initial = await getBillCreditBalance(bizA.id, userA.id);
  assert.equal(initial.includedCredits, 100);
  assert.equal(initial.totalRemaining, 100);

  const consumed = await pg.$transaction((tx) =>
    assertAndConsumeBillCredit({
      businessId: bizA.id,
      userId: userA.id,
      invoiceNumber: `INV-BC-1-${runId}`,
      tx,
    })
  );
  assert.equal(consumed.allowed, true);
  assert.equal(consumed.remainingCredits, 99);

  // Simulate backend restart with a fresh PrismaClient reading PostgreSQL
  const freshPg = new PrismaClient();
  try {
    const row = await freshPg.billCreditBalance.findUnique({ where: { businessId: bizA.id } });
    assert.equal(row.includedUsed, 1);
    assert.equal(row.includedCredits - row.includedUsed, 99);
  } finally {
    await freshPg.$disconnect();
  }
});

test('5-6. Additional 500-bill pack purchase and DB-enforced duplicate paymentReference protection', async () => {
  const payRef = `rzp_pack_${runId}`;
  // Concurrent duplicate webhook/request race with identical paymentReference
  const [r1, r2] = await Promise.all([
    purchaseBillPack({ businessId: bizA.id, userId: userA.id, paymentReference: payRef, amount: 499 }),
    purchaseBillPack({ businessId: bizA.id, userId: userA.id, paymentReference: payRef, amount: 499 }),
  ]);

  const after = await getBillCreditBalance(bizA.id, userA.id);
  assert.equal(after.purchasedCredits, 500, 'Concurrent duplicate payment must only credit once (500, not 1000)');
  assert.equal(after.totalRemaining, 599);

  // Direct DB unique constraint check (P2002)
  await assert.rejects(
    () =>
      pg.billCreditLedger.create({
        data: {
          businessId: bizA.id,
          userId: userA.id,
          type: 'PACK_PURCHASE',
          amount: 500,
          balanceAfter: 1099,
          referenceId: payRef,
          paymentReference: payRef,
        },
      }),
    (err) => err.code === 'P2002'
  );
  assert.ok(r1 && r2);
});

test('7-8. Concurrent bill consumption on last remaining credit and insufficient credit rejection in PostgreSQL', async () => {
  // Set Biz A to exactly 1 remaining credit (includedUsed = 99, purchasedUsed = 500)
  await pg.billCreditBalance.update({
    where: { businessId: bizA.id },
    data: { includedUsed: 99, purchasedUsed: 500 },
  });

  const results = await Promise.allSettled([
    pg.$transaction((tx) =>
      assertAndConsumeBillCredit({ businessId: bizA.id, userId: userA.id, invoiceNumber: `INV-RACE-1-${runId}`, tx })
    ),
    pg.$transaction((tx) =>
      assertAndConsumeBillCredit({ businessId: bizA.id, userId: userA.id, invoiceNumber: `INV-RACE-2-${runId}`, tx })
    ),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1, 'Exactly 1 concurrent PostgreSQL tx should succeed');
  assert.equal(rejected.length, 1, 'Second concurrent PostgreSQL tx must fail');

  // Next attempt at 0 remaining must reject with 403 BILL_LIMIT_EXCEEDED
  await assert.rejects(
    () =>
      pg.$transaction((tx) =>
        assertAndConsumeBillCredit({ businessId: bizA.id, userId: userA.id, invoiceNumber: `INV-EMPTY-${runId}`, tx })
      ),
    (err) => err.statusCode === 403 && err.code === 'BILL_LIMIT_EXCEEDED'
  );
});

test('9-10. Transaction rollback restores credit balance and Business B remains isolated', async () => {
  // Give Biz A 10 credits back
  await pg.billCreditBalance.update({
    where: { businessId: bizA.id },
    data: { includedUsed: 90, purchasedUsed: 500 },
  });

  await assert.rejects(
    () =>
      pg.$transaction(async (tx) => {
        await assertAndConsumeBillCredit({
          businessId: bizA.id,
          userId: userA.id,
          invoiceNumber: `INV-RB-${runId}`,
          tx,
        });
        throw new Error('SIMULATED_SALE_FAILURE');
      }),
    /SIMULATED_SALE_FAILURE/
  );

  const afterRb = await getBillCreditBalance(bizA.id, userA.id);
  assert.equal(afterRb.totalRemaining, 10, 'Rolled-back transaction must restore credit balance');

  // Tenant isolation: Business B has its own independent 100-credit allowance and ledger
  const balB = await getBillCreditBalance(bizB.id, userB.id);
  assert.equal(balB.totalRemaining, 100);
  const ledgerB = await getBillCreditLedger(bizB.id, userB.id);
  assert.equal(ledgerB.some((e) => e.businessId === bizA.id), false);
});

test.after(async () => {
  if (bizA?.id) await pg.business.delete({ where: { id: bizA.id } }).catch(() => {});
  if (bizB?.id) await pg.business.delete({ where: { id: bizB.id } }).catch(() => {});
  if (userA?.id) await pg.user.delete({ where: { id: userA.id } }).catch(() => {});
  if (userB?.id) await pg.user.delete({ where: { id: userB.id } }).catch(() => {});
  await pg.$disconnect().catch(() => {});
  await resilientPrisma.$disconnect().catch(() => {});
});
