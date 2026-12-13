import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

// Minimal browser globals so api/http.js can be imported cleanly in Node
const storageMap = new Map();
globalThis.localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
};
globalThis.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {},
};

const { http, apiError } = await import('../src/api/http.js');
const {
  productsApi,
  dashboardApi,
  smsApi,
  quotationsApi,
} = await import('../src/api/index.js');

test('1. api/index.js has no withFallback, no fake SMS SANDBOX fallback, and no random QUO fallback', () => {
  const apiSrc = fs.readFileSync(path.join(frontendRoot, 'src/api/index.js'), 'utf8');
  assert.equal(apiSrc.includes('withFallback'), false, 'withFallback must be completely removed');
  assert.equal(apiSrc.includes('creditsRemaining: 1000'), false, 'Fake SMS credits fallback must be removed');
  assert.equal(apiSrc.includes('status: "SANDBOX"'), false, 'Fake SMS SANDBOX fallback must be removed');
  assert.equal(apiSrc.includes('Math.floor(1000 + Math.random() * 9000)'), false, 'Random quotation fallback must be removed');
});

test('2. API layer returns genuine empty response on HTTP 200 and rejects on 401, 403, 500, 503, and network failure', async () => {
  const origGet = http.get;

  try {
    // Successful empty response
    http.get = async () => ({ data: { products: [], total: 0 } });
    const emptyRes = await productsApi.list();
    assert.deepEqual(emptyRes, { products: [], total: 0 });

    // HTTP 401, 403, 500, 503 must reject (not swallow errors)
    for (const status of [401, 403, 500, 503]) {
      http.get = async () => {
        const err = new Error(`HTTP ${status}`);
        err.response = { status, data: { message: `Server ${status}` } };
        throw err;
      };
      await assert.rejects(() => dashboardApi.get(), (e) => e.response?.status === status);
      await assert.rejects(() => smsApi.status(), (e) => e.response?.status === status);
      await assert.rejects(() => quotationsApi.getNextNumber(), (e) => e.response?.status === status);
    }

    // Network failure (no response object) must reject
    http.get = async () => {
      const err = new Error('Network Error');
      err.code = 'ERR_NETWORK';
      throw err;
    };
    await assert.rejects(() => productsApi.list(), (e) => e.code === 'ERR_NETWORK');
  } finally {
    http.get = origGet;
  }
});

test('3. apiError distinguishes 401, 403, 500, 503, timeout, and network failures without leaking stack traces', () => {
  assert.match(apiError({ code: 'ERR_NETWORK', message: 'Network Error' }), /Network error/i);
  assert.match(apiError({ code: 'ECONNABORTED', message: 'timeout of 25000ms exceeded' }), /timed out/i);
  assert.match(apiError({ response: { status: 401, data: {} } }), /Authentication required/i);
  assert.match(apiError({ response: { status: 403, data: {} } }), /Access denied/i);
  assert.match(apiError({ response: { status: 503, data: {} } }), /temporarily unavailable/i);
  assert.match(apiError({ response: { status: 500, data: {} } }), /Server error/i);

  const leaky = apiError({
    response: { status: 500, data: { message: 'Database failed\n    at Object.<anonymous> (/app/src/db.mjs:10:5)' } },
  });
  assert.equal(leaky, 'Database failed');
});

test('4. Admin.jsx removes hardcoded Neon DB URI and fake Connected/Fallback status', () => {
  const adminSrc = fs.readFileSync(path.join(frontendRoot, 'src/pages/Admin.jsx'), 'utf8');
  assert.equal(adminSrc.includes('ep-cool-mountain'), false, 'Hardcoded Neon URI must be removed');
  assert.equal(adminSrc.includes('Resilient In-Memory Fallback Active'), false, 'Fake fallback status must be removed');
  assert.ok(adminSrc.includes('Database status unavailable'), 'Should display Database status unavailable');
});

test('5. Billing.jsx removes random quotation number fallback and blocks saving without server sequence', () => {
  const billingSrc = fs.readFileSync(path.join(frontendRoot, 'src/pages/Billing.jsx'), 'utf8');
  assert.ok(billingSrc.includes('quotationSequenceError'), 'Billing.jsx must track quotationSequenceError');
  assert.ok(
    billingSrc.includes('Cannot save quotation') || billingSrc.includes('Unable to generate quotation number from server'),
    'Billing.jsx must block save when quotation number sequence fails'
  );
  assert.equal(
    billingSrc.includes('const fallback = `QUO-'),
    false,
    'Billing.jsx must not generate random QUO fallback on API failure'
  );
});

test('6. Dashboard.jsx removes hardcoded fake activity feed and renders ApiErrorBanner with retry', () => {
  const dashSrc = fs.readFileSync(path.join(frontendRoot, 'src/pages/Dashboard.jsx'), 'utf8');
  assert.equal(dashSrc.includes('Sri Murugan Stores'), false);
  assert.equal(dashSrc.includes('GSTR-2B Auto-Reconciled'), false);
  assert.equal(dashSrc.includes('PO-2026-042'), false);
  assert.equal(dashSrc.includes('CA Ramanathan'), false);
  assert.ok(dashSrc.includes('dashboardError'));
  assert.ok(dashSrc.includes('<ApiErrorBanner error={dashboardError} onRetry={() => refreshAllData(true)} />'));
});

test('7. Prioritized pages include explicit error and retry handling', () => {
  const pagesWithBanner = [
    'Dashboard.jsx',
    'Customers.jsx',
    'Quotations.jsx',
    'Inventory.jsx',
    'Purchases.jsx',
    'StaffManagement.jsx',
    'Reports.jsx',
    'OnlineOrders.jsx',
    'AuditLogs.jsx',
  ];
  for (const page of pagesWithBanner) {
    const src = fs.readFileSync(path.join(frontendRoot, 'src/pages', page), 'utf8');
    assert.ok(src.includes('ApiErrorBanner'), `${page} must render ApiErrorBanner`);
    assert.ok(src.includes('onRetry='), `${page} must provide retry handler`);
  }

  const prodSrc = fs.readFileSync(path.join(frontendRoot, 'src/pages/Products.jsx'), 'utf8');
  assert.ok(prodSrc.includes('productErr') && prodSrc.includes('onClick={loadProducts}'), 'Products.jsx must expose error + retry');
});
