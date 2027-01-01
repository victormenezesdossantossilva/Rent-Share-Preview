import assert from 'node:assert/strict';
import {clientFileIssue} from './validate-client-files.mjs';

// Synthetic markers, with no service configuration or external requests.
const fixture = 'local_only_fixture';
for (const name of ['.env', '.dev.vars.preview', 'sample.pem', 'test.p12', 'id_ed25519']) {
  assert.equal(clientFileIssue(name, ''), 'private filename');
}
for (const marker of ['sb_secret_' + fixture, 'SUPABASE_SERVICE_ROLE_KEY', '-----BEGIN PRIVATE KEY-----']) {
  assert.equal(clientFileIssue('panel.js', marker), 'server configuration');
}
assert.equal(clientFileIssue('app.js', 'const SUPA_KEY=unknown;'), 'expected a publishable client key');
assert.equal(clientFileIssue('app.js', "const SUPA_KEY='sb_publishable_" + fixture + "';"), null);
assert.equal(clientFileIssue('guide.html', 'Public guide'), null);
