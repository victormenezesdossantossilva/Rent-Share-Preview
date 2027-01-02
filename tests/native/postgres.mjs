import {verifyRentals} from './rentals.mjs';
// Run from the repo root with Node 22+, as a regular Linux x64 user.
// Test-only deps: pg@8.16.3 and @embedded-postgres/linux-x64@17.9.0-beta.17.
// Temporary password on loopback only. Never read an external connection string or use shared data.
import {randomBytes,randomInt} from "node:crypto";
import {cpSync,writeFileSync,existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pg_ctl,initdb} from '@embedded-postgres/linux-x64';
import pg from 'pg';
import assert from 'node:assert/strict';

const dir=mkdtempSync('/tmp/ss-postgres-');
const source=dir+'/source',restore=dir+'/restore';
const read=path=>readFileSync(path,'utf8');
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const clients=new Set();
const password=randomBytes(28).toString('hex'),port=randomInt(20000,54000);
let active;
const run=(bin,args)=>execFileSync(bin,args,{env:{LANG:'C',PATH:'/usr/bin:/bin'},timeout:45000});
function start(data){
 active=data;
 run(pg_ctl,['-D',data,'-l',dir+'/server.log','-o',"-F -c listen_addresses=127.0.0.1 -c unix_socket_directories='' -p "+port,'-w','start']);
}
async function connect(){
 const c=new pg.Client({user:'fixture',database:'postgres',host:'127.0.0.1',port,password,ssl:false,connectionTimeoutMillis:3000,statement_timeout:8000});
 await c.connect();clients.add(c);return c;
}
async function stop(){
 for(const client of clients)await client.end();
 clients.clear();
 if(active&&existsSync(active+'/postmaster.pid'))run(pg_ctl,['-D',active,'-w','-m','fast','stop']);
 active=null;
}
const value=async(c,sql,params=[])=>Object.values((await c.query(sql,params)).rows[0])[0];
try{
 writeFileSync(dir+'/pw',password+'\n',{mode:0o600});
 run(initdb,['-D',source,'--auth-local=reject','--auth-host=scram-sha-256','--pwfile='+dir+'/pw','-E','UTF8','--locale=C','-U','fixture','--no-sync']);
 start(source);
 const initial=await connect();
 assert.equal(await value(initial,"show listen_addresses"),'127.0.0.1');
 await initial.query(read('tests/fixtures/accounts.sql'));
 await initial.query('alter table storage.objects add foreign key(owner) references auth.users(id) on delete restrict');
 await initial.query('update storage.objects set owner=owner_id::uuid');
 await stop();
 // Cold physical backup of the synthetic cluster, then only modify the copy.
 cpSync(source,restore,{recursive:true});
 start(restore);
 const c=await connect();
 assert.equal(await value(c,'select count(*)::int from auth.users'),2);
 await c.query(read('supabase/migrations/20261230041206_account_erasure_guard.sql'));
 assert.equal(await value(c,'select erasure_check($1,$1)',[a]),'ready');
 await assert.rejects(c.query('delete from auth.users where id=$1',[a]),{code:'23503'});
 assert.equal(await value(c,'select count(*)::int from app_private.erasure_outbox'),0);
 assert.equal(await value(c,'select count(*)::int from public.profiles'),2);
 console.log('PostgreSQL 17, cold restore and rollback under a synthetic owner constraint passed');
 await c.query(read('supabase/migrations/20261230234200_account_file_review.sql'));
 const other=await connect();
 const prepare=(client,session=a)=>value(client,'select public.erasure_prepare($1,$2)',[a,session]);
 for(const role of ['anon','authenticated']){
  await c.query('set role '+role);
  await assert.rejects(prepare(c),{code:'42501'});
  await assert.rejects(c.query('select * from app_private.erasure_file_reviews'),{code:'42501'});
  await c.query('reset role');
 }
 await c.query('set role service_role');
 await other.query('set role service_role');
 assert.equal(await prepare(c,b),'reauth');
 assert.deepEqual(await Promise.all([prepare(c),prepare(other)]),['files_review','files_review']);
 await c.query('reset role');await other.query('reset role');
 assert.deepEqual((await c.query('select subject from app_private.erasure_file_reviews')).rows,[{subject:a}]);
 assert.equal(await value(c,'select count(*)::int from auth.sessions where user_id=$1',[a]),1);
 assert.equal(await value(c,'select count(*)::int from storage.objects'),2);
 assert.equal(await value(c,'select count(*)::int from auth.users'),2);
 assert.equal(await value(c,'select count(*)::int from app_private.erasure_outbox'),0);
 console.log('Service-only review, concurrent duplicate prevention and preserved session, accounts and files passed');
 await verifyRentals(c,other,read,a,b);
 await (await import("./release.mjs")).verifyRelease(c,read,a,b);
 await (await import("./console.mjs")).verifyConsole(c,read,a,b);
 await (await import("./assurance.mjs")).verifyAssurance(c,read,a,b);
 await (await import("./protected-actions.mjs")).verifyProtectedActions(c,read,a,b);
 await (await import("./export.mjs")).verifyExport(c,read,a,b);
 await (await import("./contact.mjs")).verifyContact(c,other,read,a,b);
 await (await import("./market-integrity.mjs")).verifyMarketIntegrity(c,other,read,a,b);
}catch(e){
 if(existsSync(dir+'/server.log'))console.error(read(dir+'/server.log'));throw e;
}finally{
 await stop();
 rmSync(dir,{recursive:true,force:true});
}
