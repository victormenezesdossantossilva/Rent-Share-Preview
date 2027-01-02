const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = 'http://127.0.0.1:8177';
if(process.env.SWAPSTAY_BASE_URL!==base||process.env.SWAPSTAY_OFFLINE_QA!=='1'){
 throw Error('Start with node scripts/check-integration.mjs');
}
module.exports={
 testDir:__dirname,
 testMatch:['public-shell.smoke.spec.js','global/*.spec.js'].map(name=>'**/'+name),
 webServer:{
  command:'python3 -m http.server 8177 --bind 127.0.0.1',cwd:root,url:base,
  reuseExistingServer:false,stderr:'ignore'
 },
 workers:3,fullyParallel:true,timeout:25000,
 use:{baseURL:base,launchOptions:{
  executablePath:process.env.SWAPSTAY_TEST_CHROMIUM||undefined,
  args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']
 }}
};
