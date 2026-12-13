import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.NODE_ENV = 'test';

import prisma from '../src/config/prisma.mjs';
import {
  getBillCreditBalance,
  purchaseBillPack,
  assertAndConsumeBillCredit,
  getBillCreditLedger,
} from '../src/services/billCredit.service.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

test('1. All Prisma migration files exist in order and contain zero UTF-8 BOMs', () => {
  const migDir = path.join(backendRoot, 'prisma/migrations');
  const expected = [
    '20261124000000_init_baseline',
    '20261125185000_add_subscription_orders',
    '20261127224000_add_whatsapp_models',
    '20261213000000_add_bill_credit_models',
  ];
  for (const name of expected) {
    const sqlPath = path.join(migDir, name, 'migration.sql');
    assert.ok(fs.existsSync(sqlPath), `Missing migration: ${name}`);
    const content = fs.readFileSync(sqlPath, 'utf8');
    assert.notEqual(content.charCodeAt(0), 0xFEFF, `${name}/migration.sql must not have UTF-8 BOM`);
  }
});

test('2. Free plan grants 100 included credits, purchaseBillPack adds 500, and duplicate paymentReference is idempotent', async () => {
  const bizId = `biz-bc-${Date.now()}`;
  const userId = `usr-bc-${Date.now()}`;

  const initial = await getBillCreditBalance(bizId, userId);
  assert.equal(initial.includedCredits, 100);
  assert.equal(initial.totalRemaining, 100);

  const afterPack = await purchaseBillPack({
    businessId: bizId,
    userId,
    paymentReference: `pay_pack_${Date.now()}`,
    amount: 499,
  });
  assert.equal(afterPack.purchasedCredits, 500);
  assert.equal(afterPack.totalRemaining, 600);

  // Duplicate paymentReference must NOT double-credit
  const dupRef = `pay_dup_${Date.now()}`;
  const first = await purchaseBillPack({ businessId: bizId, userId, paymentReference: dupRef, amount: 499 });
  const second = await purchaseBillPack({ businessId: bizId, userId, paymentReference: dupRef, amount: 499 });
  assert.equal(first.purchasedCredits, 1000);
  assert.equal(second.purchasedCredits, 1000, 'Duplicate paymentReference must not double-credit');

  const ledger = await getBillCreditLedger(bizId, userId);
  assert.ok(ledger.length >= 2);
});

test('3. Concurrent assertAndConsumeBillCredit cannot consume the last remaining credit twice', async () => {
  const bizId = `biz-conc-${Date.now()}`;
  const userId = `usr-conc-${Date.now()}`;

  const bal = await getBillCreditBalance(bizId, userId);

  // Atomic CAS transaction adapter mirroring PostgreSQL updateMany semantics
  let row = { id: bal.id, includedCredits: 100, includedUsed: 99, purchasedCredits: 0, purchasedUsed: 0 };
  const casTx = {
    billCreditBalance: {
      findUnique: async () => ({ ...row }),
      updateMany: async ({ where, data }) => {
        if (where.includedUsed !== undefined && row.includedUsed !== where.includedUsed) {
          return { count: 0 };
        }
        if (where.purchasedUsed !== undefined && row.purchasedUsed !== where.purchasedUsed) {
          return { count: 0 };
        }
        // Yield once to force true async interleaving between concurrent callers
        await Promise.resolve();
        if (where.includedUsed !== undefined && row.includedUsed !== where.includedUsed) {
          return { count: 0 };
        }
        if (data.includedUsed?.increment) row.includedUsed += data.includedUsed.increment;
        if (data.purchasedUsed?.increment) row.purchasedUsed += data.purchasedUsed.increment;
        return { count: 1 };
      },
    },
    billCreditLedger: {
      create: async ({ data }) => data,
    },
  };

  const results = await Promise.allSettled([
    assertAndConsumeBillCredit({ businessId: bizId, userId, invoiceNumber: 'INV-C1', tx: casTx }),
    assertAndConsumeBillCredit({ businessId: bizId, userId, invoiceNumber: 'INV-C2', tx: casTx }),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1, 'Exactly one concurrent invoice should consume the last credit');
  assert.equal(rejected.length, 1, 'Second concurrent invoice must fail when last credit is consumed');
  assert.equal(row.includedUsed, 100);
});
