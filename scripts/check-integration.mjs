// Run from an isolated checkout, with local test dependencies already installed.
// No remote endpoint, deployment, installation or real data is required.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readdirSync,existsSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
const env={SWAPSTAY_OFFLINE_QA:'1',SWAPSTAY_BASE_URL:'http://127.0.0.1:8177'};
for(const name of ['HOME','PATH','LANG','TZ','TMPDIR','PLAYWRIGHT_BROWSERS_PATH','SWAPSTAY_TEST_CHROMIUM']){
 if(process.env[name])env[name]=process.env[name];
}
const cli='node_modules/@playwright/test/cli.js';
if(!existsSync(root+cli)||!existsSync(root+'node_modules/pg')||!existsSync(root+'node_modules/@embedded-postgres/linux-x64')||!existsSync(root+'node_modules/@electric-sql/pglite')){
 throw Error('Missing local test dependencies. See docs/LOCAL-VALIDATION.md.');
}
const run=(...args)=>{
 const result=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Local check failed in '+args[0]);
};
run('scripts/validate-inline-js.mjs'); // Also runs the public health fixtures.
for(const test of readdirSync(root+'tests/global').sort()){
 if(test.endsWith('.mjs')&&test!=='health.mjs')run('tests/global/'+test);
}
run('tests/native/postgres.mjs');
run(cli,'test','--config=tests/loopback.config.cjs','--reporter=line','--forbid-only','--fail-on-flaky-tests');
