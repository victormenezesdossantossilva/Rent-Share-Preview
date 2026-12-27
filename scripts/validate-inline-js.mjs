import { readFileSync } from "node:fs";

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
  [appJs, "import('/secondary-screens.js')"],
  [secondaryScreensJs, "async function rentListing(id)"],
  [secondaryScreensJs, 'data-rent=\\'"+l.listing_id+\\''],
  [rentApi, 'rpc("create_rental_booking"'],
]) {
  if (!source.includes(required)) failures.push("required application marker missing: " + required);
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
