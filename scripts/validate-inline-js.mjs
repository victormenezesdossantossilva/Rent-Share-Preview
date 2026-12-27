import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appJs = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const lumaJs = readFileSync(new URL("../luma.js", import.meta.url), "utf8");
const secondaryJs = readFileSync(new URL("../secondary-screens.js", import.meta.url), "utf8");
const rentApi = readFileSync(new URL("../supabase/functions/rent-share-api/index.ts", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
let checked = 0;
const failures = [];

for (let i = 0; i < scripts.length; i++) {
  const attrs = scripts[i][1] || "";
  const source = scripts[i][2] || "";
  if (/\bsrc\s*=/.test(attrs) || !source.trim()) continue;
  try {
    // Parse only; do not execute application code in CI.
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

for (const [source, required] of [
  [html, 'id="app"'],
  [html, 'id="main"'],
  [appJs, "async function go(p)"],
  [appJs, "p==='clubs'"],
  [appJs, "import('/luma.js')"],
  [appJs, "import('/secondary-screens.js')"],
  [lumaJs, "export function initLuma(runtime)"],
  [secondaryJs, "async function rentListing(id)"],
  [secondaryJs, "async function community()"],
  [appJs, `data-rent="'+l.listing_id+'`],
  [rentApi, 'rpc("create_rental_booking"'],
]) {
  if (!source.includes(required)) failures.push("required application marker missing: " + required);
}
if (appJs.length > 400_000) {
  failures.push("initial app.js exceeds the 400 KB lazy-loading budget: " + appJs.length + " bytes");
}
if (appJs.includes("data-interest-rent=")) {
  failures.push("rental CTA must create a booking request, not only send a chat message");
}
if (/<script[^>]+src=["']\/?(?:luma|secondary-screens)\.js/i.test(html)) {
  failures.push("lazy modules must not be loaded eagerly by index.html");
}

if (failures.length) {
  console.error("SwapStay validation failed:");
  failures.forEach((failure) => console.error(" - " + failure));
  process.exit(1);
}

console.log("SwapStay validation passed: " + checked + " inline scripts parsed; app shell, Clubs route and real rental booking contract found.");
