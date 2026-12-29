import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`
 create schema auth; create schema app_private;
 create table profiles(id uuid primary key default gen_random_uuid(), name text);
 insert into profiles(name) values ('first'),('second');
 create function auth.uid() returns uuid language sql as $$ select id from public.profiles where name=current_setting('test.actor') $$;
 create table app_private.user_identity(user_id uuid primary key, marker text unique, cpf_consent_at timestamptz, cpf_consent_version text);
 create function app_private.is_valid_cpf(text) returns boolean language sql as $$select $1 in ('alpha','beta')$$;
 create table counters(id uuid primary key,n int);
 create function check_api_rate_limit(uuid,text,int,int) returns boolean language sql as $$
 insert into public.counters values($1,1) on conflict(id) do update set n=counters.n+1 returning n<=$3 $$;
 create function app_private.register_my_cpf_impl(text) returns boolean language plpgsql as $$
 begin
 if exists(select from app_private.user_identity where user_id=auth.uid() and marker=$1) then return true; end if;
 insert into app_private.user_identity(user_id,marker) values(auth.uid(),$1);return true;end;$$;
 set test.actor='first';
`);
const call=async (marker,consent=true)=>(await db.query("select app_private.register_my_cpf_with_consent_impl($1,$2,'swapstay-cpf-v1') ok",[marker,consent])).rows[0].ok;
if(process.env.BASELINE){
 await db.exec(readFileSync(process.env.BASELINE,'utf8'));
 assert.equal(await call('invalid'),false);
 assert.equal(await call('alpha'),true);
 await db.exec("set test.actor='second'");
 assert.equal(await call('alpha'),false);
 await db.exec("truncate app_private.user_identity,counters; set test.actor='first'");
 console.log('Baseline collision reproduced');
}
await db.exec(readFileSync('supabase/migrations/20261229181421_swapstay_identity_resubmission_and_conflicts.sql','utf8'));
await assert.rejects(call('alpha',false),/cpf_consent_required/);
await assert.rejects(call('invalid'),/cpf_invalid/);
assert.equal(await call('alpha'),true);
assert.equal(await call('alpha'),true);
assert.equal(await call('beta'),false);
await db.exec("set test.actor='second'");
for(let n=0;n<5;n++)assert.equal(await call('alpha'),false);
await assert.rejects(call('beta'),/cpf_rate_limit/);
assert.equal((await db.query('select count(*) n from app_private.user_identity')).rows[0].n,1);
await db.exec("set test.actor='none'");
await assert.rejects(call('beta'),/authentication_required/);
await db.close();
console.log('Identity transaction checks OK');
