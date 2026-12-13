import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const frontendRoot = path.resolve(backendRoot, '..', 'BILZET_frontend');

test('Designated Super Admin email is strictly vickyms2app@gmail.com without pattern/domain matching', async () => {
  const { isAdminEmail, DESIGNATED_SUPER_ADMIN_EMAIL } = await import('../src/services/auth.service.mjs');
  assert.equal(DESIGNATED_SUPER_ADMIN_EMAIL, 'vickyms2app@gmail.com');
  assert.equal(isAdminEmail('vickyms2app@gmail.com'), true);
  assert.equal(isAdminEmail('VICKYMS2APP@GMAIL.COM'), true);
  assert.equal(isAdminEmail('admin@bilzet.com'), false);
  assert.equal(isAdminEmail('user@bilzet.app'), false);
  assert.equal(isAdminEmail('attacker_admin@gmail.com'), false);
  assert.equal(isAdminEmail('m.karthikeyan5225@gmail.com'), false);
});

test('auth.service.mjs has no password-overwrite on failed login, no admin auto-provision, and no hardcoded fallback user', () => {
  const src = fs.readFileSync(path.join(backendRoot, 'src/services/auth.service.mjs'), 'utf8');
  assert.equal(src.includes('Update admin password to the entered password'), false);
  assert.equal(src.includes('Admin auto-provision'), false);
  assert.equal(src.includes('Karthi Kevan'), false);
  assert.equal(src.includes('fallback_access_token'), false);
});

test('auth.controller.mjs clerkSync does not trust req.body.email and checks Clerk verification', () => {
  const src = fs.readFileSync(path.join(backendRoot, 'src/controllers/auth.controller.mjs'), 'utf8');
  assert.equal(src.includes('...req.body'), false);
  assert.equal(src.includes('emailVerified'), true);
  assert.equal(src.includes('createClerkClient'), true);
});

test('env.mjs has no hardcoded JWT, Clerk, or Razorpay secret defaults and defaults ALLOW_MOCK_EMAIL to false', () => {
  const src = fs.readFileSync(path.join(backendRoot, 'src/config/env.mjs'), 'utf8');
  assert.equal(src.includes('bilzet_super_secure_jwt_secret_key'), false);
  assert.equal(src.includes('sk_test_alCaCb1Zy67kRtR6zaGbUibJWm2kjo34eFPLTu5fcu'), false);
  assert.equal(src.includes('bilzet_rzp_secret_key_2026'), false);
  assert.equal(src.includes('bilzet_webhook_secret_2026'), false);
  assert.equal(src.includes("ALLOW_MOCK_EMAIL: z.string().optional().default('false')"), true);
});

test('app.mjs CORS does not allow arbitrary *.vercel.app wildcard origins', async () => {
  const appSrc = fs.readFileSync(path.join(backendRoot, 'src/app.mjs'), 'utf8');
  assert.equal(appSrc.includes("endsWith('.vercel.app')"), false);
  const { isTrustedOrigin } = await import('../src/app.mjs');
  assert.equal(isTrustedOrigin('https://bilzet.in'), true);
  assert.equal(isTrustedOrigin('https://www.bilzet.in'), true);
  assert.equal(isTrustedOrigin('https://evil-attacker.vercel.app'), false);
});

test('resilientPrisma.mjs restricts in-memory fallback to NODE_ENV === test', () => {
  const src = fs.readFileSync(path.join(backendRoot, 'src/config/resilientPrisma.mjs'), 'utf8');
  assert.equal(src.includes("process.env.NODE_ENV === 'test'"), true);
  assert.equal(src.includes('createDbUnavailableError'), true);
});

test('sms.service.mjs and email.service.mjs do not fake success in production', () => {
  const smsSrc = fs.readFileSync(path.join(backendRoot, 'src/services/sms.service.mjs'), 'utf8');
  const emailSrc = fs.readFileSync(path.join(backendRoot, 'src/services/email.service.mjs'), 'utf8');
  assert.equal(smsSrc.includes('BLZET-DEMO'), false);
  assert.equal(smsSrc.includes('Simulated Sandbox Gateway'), false);
  assert.equal(emailSrc.includes("process.env.NODE_ENV !== 'production' && process.env.ALLOW_MOCK_EMAIL === 'true'"), true);
});

test('subscription.routes.mjs /switch and razorpay.service.mjs enforce payment verification and order ownership', () => {
  const subSrc = fs.readFileSync(path.join(backendRoot, 'src/routes/subscription.routes.mjs'), 'utf8');
  const rzpSrc = fs.readFileSync(path.join(backendRoot, 'src/services/razorpay.service.mjs'), 'utf8');
  assert.equal(subSrc.includes('Verified Razorpay payment is required to upgrade to a paid plan.'), true);
  assert.equal(rzpSrc.includes('Order does not belong to the active business.'), true);
  assert.equal(rzpSrc.includes("existingOrder.status === 'PAID'"), true);
});

test('Frontend api/index.js and Dashboard.jsx do not import mockData', () => {
  const apiSrc = fs.readFileSync(path.join(frontendRoot, 'src/api/index.js'), 'utf8');
  const dashSrc = fs.readFileSync(path.join(frontendRoot, 'src/pages/Dashboard.jsx'), 'utf8');
  assert.equal(apiSrc.includes('./mockData'), false);
  assert.equal(dashSrc.includes('../api/mockData'), false);
});
