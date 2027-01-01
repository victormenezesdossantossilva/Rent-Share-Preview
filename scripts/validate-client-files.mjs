// Local build check. Return file categories only, never configuration values.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const privateName = /^(?:\.env(?:\..+)?|\.dev\.vars(?:\..+)?|id_(?:rsa|dsa|ecdsa|ed25519)|.+\.(?:pem|p12|pfx|key))$/i;
const clientText = /\.(?:js|mjs|html|svg|webmanifest|json|css|map|txt|xml)$/i;
const privileged = [
  /\bsb_secret_[\w-]{12,}/,
  /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/,
  /\b(?:SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|CLOUDFLARE_API_TOKEN|VAPID_PRIVATE_KEY)\b/i
];

export function clientFileIssue(name, source) {
  if (privateName.test(name)) return 'private filename';
  if (privileged.some(pattern => pattern.test(source))) return 'server configuration';
  if (name === 'app.js' && !/\bconst\s+SUPA_KEY\s*=\s*['"]sb_publishable_[\w-]+['"]\s*;/.test(source)) {
    return 'expected a publishable client key';
  }
  return null;
}

export function verifyClientFiles() {
  let checked = 0;
  const failures = [];
  function visit(dir) {
    for (const entry of readdirSync(dir, {withFileTypes:true})) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (dir !== root || ['assets', '.well-known'].includes(entry.name)) visit(path);
        continue;
      }
      if (!entry.isFile() || (!clientText.test(entry.name) && !privateName.test(entry.name))) continue;
      const source = privateName.test(entry.name) ? '' : readFileSync(path, 'utf8');
      const issue = clientFileIssue(entry.name, source);
      if (issue) failures.push(issue === 'private filename' ? issue : relative(root, path) + ' (' + issue + ')');
      checked++;
    }
  }
  visit(root);
  if (failures.length) throw new Error('Review static client files before publishing: ' + failures.join(', '));
  return checked;
}
