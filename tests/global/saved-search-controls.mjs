// Exercise the existing member policies and the exact id + owner + revision predicates used by Settings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const migrations='supabase/migrations/';
const read=name=>readFileSync(migrations+name,'utf8');
const policies=read('20261226115652_saved_search_match_alerts.sql').split('create or replace function app_private.notify_saved_search_matches()')[0];
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const rev='2030-01-01T00:00:00Z';
try{
 await db.exec(`
  create role authenticated;create role anon;
  create schema auth;create schema app_private;
  grant usage on schema auth to authenticated;
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('qa.viewer',true),'')::uuid$$;
  create table auth.users(id uuid primary key);
  insert into auth.users values ('${a}'), ('${b}');`+policies);
 const user=async id=>db.exec("set role authenticated;set qa.viewer='"+id+"'");
 const save=async(owner,title)=> (await db.query(
  'insert into saved_searches(user_id,query,active,updated_at) values ($1,$2,true,$3) returning id',[owner,title,rev])).rows[0].id;
 const list=async()=> (await db.query('select id,active from saved_searches order by query')).rows;
 const toggle=async(id,owner,expected,next)=> (await db.query(
  'update saved_searches set active=not active,updated_at=$4 where id=$1 and user_id=$2 and updated_at=$3 returning id,active',[id,owner,expected,next])).rows;
 const remove=async(id,owner,expected)=> (await db.query(
  'delete from saved_searches where id=$1 and user_id=$2 and updated_at=$3 returning id',[id,owner,expected])).rows;
 await user(a);
 const first=await save(a,'Aquiraz'),other=await save(a,'Fortaleza');
 await user(b);const second=await save(b,'Aquiraz');
 const newer='2030-01-02T00:00:00Z',last='2030-01-03T00:00:00Z';
 async function isolation(){
  await user(b);
  assert.deepEqual(await list(),[{id:second,active:true}]);
  assert.deepEqual(await toggle(first,a,rev,newer),[]);
  assert.deepEqual(await remove(first,a,rev),[]);
  await user(a);
  assert.deepEqual(await list(),[{id:first,active:true},{id:other,active:true}]);
  assert.deepEqual(await remove(second,b,rev),[]);
 }
 await isolation();
 await db.exec('reset role;');
 await db.exec(read('20261231014128_scoped_saved_search_destinations.sql'));
 await isolation();
 assert.deepEqual(await toggle(first,a,rev,newer),[{id:first,active:false}]);
 assert.deepEqual(await toggle(first,a,rev,last),[]);
 assert.deepEqual(await remove(first,a,rev),[]);
 assert.deepEqual(await toggle(first,a,newer,last),[{id:first,active:true}]);
 assert.deepEqual(await remove(first,a,last),[{id:first}]);
 assert.deepEqual(await list(),[{id:other,active:true}]);
 await user(b);
 assert.deepEqual(await list(),[{id:second,active:true}]);
 console.log('Saved searches: fixture accounts, ownership, pause, resume, stale writes, deletion and unaffected alerts passed');
}finally{await db.close()}
