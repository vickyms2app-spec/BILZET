import test from 'node:test';
import assert from 'node:assert/strict';
import { getWorkspaceRedirectPath } from '../src/utils/workspaceRouter.js';

test('1. Super Admin with all flags set redirects to /admin', () => {
  const dest = getWorkspaceRedirectPath({
    role: 'SUPER_ADMIN',
    platformRole: 'SUPER_ADMIN',
    isSuperAdmin: true,
    isOwner: false,
    businessId: null,
  });
  assert.equal(dest, '/admin');
});

test('2. Super Admin with missing platformRole and isSuperAdmin false redirects to /admin', () => {
  const dest = getWorkspaceRedirectPath({
    role: 'SUPER_ADMIN',
    isSuperAdmin: false,
    isOwner: false,
    businessId: null,
  });
  assert.equal(dest, '/admin');
});

test('3. Super Admin with null businessId redirects to /admin regardless of which Super Admin flag is set', () => {
  assert.equal(
    getWorkspaceRedirectPath({ platformRole: 'SUPER_ADMIN', businessId: null, isOwner: false }),
    '/admin'
  );
  assert.equal(
    getWorkspaceRedirectPath({ isSuperAdmin: true, businessId: null, isOwner: false }),
    '/admin'
  );
});

test('4. Ordinary unassigned user still redirects to /join-team', () => {
  assert.equal(
    getWorkspaceRedirectPath({ role: 'NONE', isOwner: false, businessId: null }),
    '/join-team'
  );
  assert.equal(
    getWorkspaceRedirectPath({ role: 'STAFF', isOwner: false, businessId: null }),
    '/join-team'
  );
});

test('5. Business Owner still redirects to /dashboard', () => {
  assert.equal(
    getWorkspaceRedirectPath({
      role: 'ADMIN',
      platformRole: 'STANDARD_USER',
      isOwner: true,
      businessId: 'biz-123',
    }),
    '/dashboard'
  );
});
