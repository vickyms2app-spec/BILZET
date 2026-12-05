import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const clerkAuthPath = path.resolve(
  process.cwd(),
  'bilzet-app-main/BILZET-main/BILZET_frontend/src/components/auth/ClerkAuth.jsx'
);

test('ClerkAuth uses standardized signIn.authenticateWithRedirect(oauth_google) and AuthenticateWithRedirectCallback', () => {
  const src = fs.readFileSync(clerkAuthPath, 'utf8');
  assert.ok(src.includes('signIn?.authenticateWithRedirect'), 'Uses signIn.authenticateWithRedirect');
  assert.ok(src.includes('OAUTH_STRATEGY = "oauth_google"'), 'Uses oauth_google strategy');
  assert.ok(src.includes('OAUTH_CALLBACK_PATH = "/sso-callback"'), 'Uses relative /sso-callback path');
  assert.ok(src.includes('<AuthenticateWithRedirectCallback'), 'Uses official AuthenticateWithRedirectCallback');
  assert.ok(src.includes('inFlightRef'), 'Prevents duplicate OAuth requests');
  assert.ok(src.includes('isEmbeddedWebView'), 'Detects embedded mobile WebViews');
  assert.ok(!src.includes('window.location.origin}/sso-callback'), 'Does not manually construct origin callback URL');
});
