import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const appJs = readFileSync(new URL("../app.js", import.meta.url), "utf8");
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

for (const [source, required] of [[html, 'id="app"'], [html, 'id="main"'], [appJs, "async function go(p)"], [appJs, "p==='clubs'"]]) {
  if (!source.includes(required)) failures.push("required application marker missing: " + required);
}

if (failures.length) {
  console.error("SwapStay validation failed:");
  failures.forEach((failure) => console.error(" - " + failure));
  process.exit(1);
}

console.log("SwapStay validation passed: " + checked + " inline scripts parsed; app shell and Clubs route markers found.");
