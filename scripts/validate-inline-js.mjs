import { verifyClientFiles } from './validate-client-files.mjs';
import './check-client-fixtures.mjs';
import { readFileSync } from "node:fs";

console.log('Static client configuration checked in ' + verifyClientFiles() + ' files.');
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appJs = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const secondaryScreensJs = readFileSync(new URL("../secondary-screens.js", import.meta.url), "utf8");
const rentApi = readFileSync(new URL("../supabase/functions/rent-share-api/index.ts", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let checked = 0;
const failures = [];

for (let i = 0; i < scripts.length; i++) {
  const attrs = scripts[i][1] || "";
  const source = scripts[i][2] || "";
  if (/\bsrc\s*=/.test(attrs) || !source.trim()) continue;
  try {
    new Function(source);
    checked++;
  } catch (error) {
    failures.push("inline script #" + i + ": " + (error instanceof Error ? error.message : String(error)));
  }
}

try {
  new Function(appJs);
  checked++;
} catch (error) {
  failures.push("external app.js: " + (error instanceof Error ? error.message : String(error)));
}

try {
  // Parse the lazy-loaded module without executing it.
  new Function(secondaryScreensJs.replace(/^export\s+/gm, ""));
  checked++;
} catch (error) {
  failures.push("external secondary-screens.js: " + (error instanceof Error ? error.message : String(error)));
}

for (const [source, required] of [
  [html, 'id="app"'],
  [html, 'id="main"'],
  [appJs, "async function go(p)"],
  [appJs, "p==='clubs'"],
  [appJs, "import('/secondary-screens.js?v="],
  [secondaryScreensJs, "async function rentListing(id)"],
  [secondaryScreensJs, "data-rent="],
  [rentApi, 'rpc("create_rental_booking"'],
]) {
  if (!source.includes(required)) failures.push("required application marker missing: " + required);
}
const release = html.match(/src="\/app\.js\?v=([\w-]+)"/)?.[1];
const worker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const advertised = html.match(/<meta name="swapstay-release" content="([\w.-]+)"/)?.[1]?.replaceAll(".", "");
if (!advertised || advertised !== release) {
  failures.push("The release metadata must match the app.js asset version.");
}
const authScreensJs = readFileSync(new URL("../auth-screens.20261227.js", import.meta.url), "utf8");
for (const [file, source] of Object.entries({html, appJs, secondaryScreensJs, authScreensJs, worker})) {
  for (const match of source.matchAll(/\?v=(\d{8}-global-v\d+)/g)) {
    if (match[1] !== release) failures.push(file + " references a different client release: " + match[1]);
  }
}
if (!release || !appJs.includes("import('/secondary-screens.js?v=" + release + "')") ||
    !appJs.includes(".css?v=" + release + "'") || !worker.includes("'/app.js?v=" + release + "'")) {
  failures.push("The HTML, secondary module, stylesheet and offline shell must use matching asset versions.");
}
if (appJs.includes("data-interest-rent=")) {
  failures.push("rental CTA must create a booking request, not only send a chat message");
}

if (failures.length) {
  console.error("SwapStay validation failed:");
  failures.forEach((failure) => console.error(" - " + failure));
  process.exit(1);
}

console.log("SwapStay validation passed: " + checked + " JavaScript sources parsed; app shell, lazy secondary screens, Clubs route and real rental booking contract found.");

// Keep admin pages covered by the same check as the public shell.
for (const file of ['admin-crm.html','luma-crm.html','luma-intelligence.html']) {
  const source=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  if (!source.includes('/crm-session.js?') || !source.includes('SwapStayCrm.protect(')) throw Error(file+' missing session guard');
  for(const [,attrs,code] of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(!/\bsrc\s*=/.test(attrs)&&code.trim())new Function(code);
  }
}
new Function(readFileSync(new URL('../crm-session.js',import.meta.url),'utf8'));
await import('../tests/global/health.mjs');
