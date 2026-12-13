import test from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../src/config/prisma.mjs';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.mjs';
import paymentService from '../src/services/payment.service.mjs';
import app from '../src/app.mjs';

const ownerA = { id: 'pay-owner-a', role: 'OWNER', isOwner: true, businessId: 'pay-biz-a' };
const ownerB = { id: 'pay-owner-b', role: 'OWNER', isOwner: true, businessId: 'pay-biz-b' };
const unassignedUser = { id: 'pay-unassigned', role: 'NONE', isOwner: false, businessId: null };

test('1-2. Business A reads its own payments and cannot read Business B payments', async () => {
  const custA = await prisma.customer.create({
    data: { id: 'pay-cust-a', businessId: 'pay-biz-a', name: 'Cust A', balance: 500 },
  });
  const custB = await prisma.customer.create({
    data: { id: 'pay-cust-b', businessId: 'pay-biz-b', name: 'Cust B', balance: 800 },
  });

  await paymentService.collectCreditPayment(
    { customerId: custA.id, amount: 200, method: 'CASH' },
    ownerA
  );
  await paymentService.collectCreditPayment(
    { customerId: custB.id, amount: 300, method: 'UPI' },
    ownerB
  );

  const listA = await paymentService.getPayments({}, ownerA);
  assert.ok(listA.payments.length >= 1);
  assert.ok(listA.payments.every((p) => p.businessId === 'pay-biz-a'));

  await assert.rejects(
    () => paymentService.getPayments({ businessId: 'pay-biz-b' }, ownerA),
    (err) => err?.statusCode === 403
  );
});

test('3-4. Cross-business payment creation against Business B customer is rejected and balance is untouched', async () => {
  const before = await prisma.customer.findUnique({ where: { id: 'pay-cust-b' } });

  await assert.rejects(
    () =>
      paymentService.collectCreditPayment(
        { customerId: 'pay-cust-b', amount: 100, method: 'CASH' },
        ownerA
      ),
    (err) => err?.statusCode === 403
  );

  const after = await prisma.customer.findUnique({ where: { id: 'pay-cust-b' } });
  assert.equal(Number(after.balance), Number(before.balance));
});

test('5-6. Cross-business supplier payment is rejected and Business B supplier balance is untouched', async () => {
  const supB = await prisma.supplier.create({
    data: { id: 'pay-sup-b', businessId: 'pay-biz-b', name: 'Supplier B', balance: 1200 },
  });

  await assert.rejects(
    () =>
      paymentService.makeSupplierPayment(
        { supplierId: supB.id, amount: 400, method: 'BANK_TRANSFER' },
        ownerA
      ),
    (err) => err?.statusCode === 403
  );

  const after = await prisma.supplier.findUnique({ where: { id: supB.id } });
  assert.equal(Number(after.balance), 1200);
});

test('7. Forged businessId in body is rejected even for Business A customer', async () => {
  await assert.rejects(
    () =>
      paymentService.collectCreditPayment(
        { customerId: 'pay-cust-a', businessId: 'pay-biz-b', amount: 50, method: 'CASH' },
        ownerA
      ),
    (err) => err?.statusCode === 403
  );
});

test('8. Invalid business membership (no businessId) is rejected with 403', async () => {
  await assert.rejects(
    () => paymentService.getPayments({}, unassignedUser),
    (err) => err?.statusCode === 403
  );
});

test('9-10. Unauthenticated HTTP requests to /api/v1/payments are rejected (401) and no cross-tenant PUT/DELETE routes exist', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  try {
    const getRes = await fetch(`http://127.0.0.1:${port}/api/v1/payments`);
    assert.equal(getRes.status, 401);

    const postRes = await fetch(`http://127.0.0.1:${port}/api/v1/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'pay-cust-b', amount: 100, method: 'CASH' }),
    });
    assert.equal(postRes.status, 401);

    // Unauthenticated PATCH/DELETE returns 401; authenticated PATCH/DELETE returns 404 (no update/delete endpoints exposed)
    const unauthPatchRes = await fetch(`http://127.0.0.1:${port}/api/v1/payments/some-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 1 }),
    });
    assert.equal(unauthPatchRes.status, 401);

    await prisma.user.create({
      data: { id: ownerA.id, name: 'Owner A', email: 'pay-owner-a@test.internal', role: 'OWNER', isOwner: true, businessId: 'pay-biz-a', isActive: true },
    });
    const tokenA = jwt.sign({ id: ownerA.id, role: 'OWNER', businessId: 'pay-biz-a' }, env.JWT_SECRET, { expiresIn: '5m' });
    const authPatchRes = await fetch(`http://127.0.0.1:${port}/api/v1/payments/some-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ amount: 1 }),
    });
    assert.equal(authPatchRes.status, 404);

    const authDelRes = await fetch(`http://127.0.0.1:${port}/api/v1/payments/some-id`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(authDelRes.status, 404);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
