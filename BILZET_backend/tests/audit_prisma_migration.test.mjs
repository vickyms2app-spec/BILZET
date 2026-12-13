import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

import prisma from '../src/config/prisma.mjs';
import { recordAudit } from '../src/middleware/audit.middleware.mjs';
import { getAuditLogs } from '../src/services/audit.service.mjs';

test('1. recordAudit persists Prisma UUIDs cleanly without ObjectId CastError and preserves businessId', async () => {
  const user = { id: '550e8400-e29b-41d4-a716-446655440000', businessId: 'biz-audit-1' };
  const entry = await recordAudit({
    user,
    action: 'CREATE_PAYMENT',
    entity: 'Payment',
    entityId: 'paym-ba5ec2c5-uuid',
    description: 'Collected payment',
    metadata: { amount: 250 },
  });

  assert.ok(entry);
  assert.equal(entry.businessId, 'biz-audit-1');
  assert.equal(entry.userId, '550e8400-e29b-41d4-a716-446655440000');
  assert.equal(entry.entityId, 'paym-ba5ec2c5-uuid');
});

test('2. recordAudit redacts sensitive keys (passwords, tokens, secrets, signatures)', async () => {
  const entry = await recordAudit({
    user: { id: 'usr-redact', businessId: 'biz-audit-1' },
    action: 'AUTH_EVENT',
    entity: 'User',
    entityId: 'usr-redact',
    metadata: {
      password: 'plain-password',
      accessToken: 'jwt-token',
      razorpaySignature: 'sig-123',
      nested: { clientSecret: 'sec-456', safeField: 'ok' },
    },
  });

  assert.equal(entry.changes.password, '[REDACTED]');
  assert.equal(entry.changes.accessToken, '[REDACTED]');
  assert.equal(entry.changes.razorpaySignature, '[REDACTED]');
  assert.equal(entry.changes.nested.clientSecret, '[REDACTED]');
  assert.equal(entry.changes.nested.safeField, 'ok');
});

test('3. getAuditLogs scopes results by businessId via Prisma', async () => {
  await recordAudit({
    user: { id: 'usr-b', businessId: 'biz-audit-2' },
    action: 'OTHER_BIZ_ACTION',
    entity: 'Product',
    entityId: 'prod-b',
  });

  const resA = await getAuditLogs({}, { id: 'usr-a', role: 'OWNER', businessId: 'biz-audit-1' });
  assert.ok(resA.logs.length >= 1);
  assert.ok(resA.logs.every((l) => l.businessId === 'biz-audit-1'));
});

test('4. No active controller, route, service, or middleware imports Mongoose or ../models/', () => {
  const activeDirs = ['controllers', 'routes', 'services', 'middleware'];
  for (const dir of activeDirs) {
    const fullDir = path.join(backendRoot, 'src', dir);
    for (const file of fs.readdirSync(fullDir)) {
      if (!file.endsWith('.mjs')) continue;
      const content = fs.readFileSync(path.join(fullDir, file), 'utf8');
      assert.equal(
        /from\s+['"]mongoose['"]|from\s+['"].*models\//.test(content),
        false,
        `Active file src/${dir}/${file} must not import mongoose or ../models/`
      );
    }
  }
});
