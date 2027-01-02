// Prove coverage of the inventory only. Acceptance needs individual evidence.
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const plan=readFileSync('docs/GLOBAL-2027.md','utf8');
const log=readFileSync('SWAPSTAY_PROGRESS.md','utf8');
const status=readFileSync('docs/GLOBAL-2027-STATUS.md','utf8');
const scope=plan.split('## Matriz de aceite')[1].split('## Regras de produto')[0];
const approved=Array.from(scope.matchAll(/^(\d{2,3})\. /gm),m=>Number(m[1]));
assert.deepEqual(approved,Array.from({length:101},(_,i)=>i+1),'Review changes to approved scope');
const ids=[];
for(const row of status.split('\n').filter(line=>/^\| \d/.test(line))){
 const [keys,evidence,next]=row.split('|').slice(1,4).map(s=>s.trim());
 assert.match(keys,/^\d{2,3}(,\d{2,3})*$/);
 assert(evidence&&next,'Each entry needs evidence or an explicit gap and next check');
 ids.push(...keys.split(',').map(Number));
 for(const m of evidence.matchAll(/\bCP(\d+)\b/g))assert(log.includes('## Checkpoint '+m[1]+' '),'Missing checkpoint '+m[1]);
 for(const m of evidence.matchAll(/\b(?:scripts|tests|docs)\/[\w./-]+\.(?:js|mjs|md)\b/g))assert(existsSync(m[0]),'Missing reference '+m[0]);
}
assert.deepEqual(ids.sort((a,b)=>a-b),approved,'Missing or duplicated criterion in evidence table');
console.log('All 100 base criteria and supplement 101 mapped exactly once. Not an acceptance check.');
