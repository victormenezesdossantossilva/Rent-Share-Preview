import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const owner='11111111-1111-4111-8111-111111111111',visitor='22222222-2222-4222-8222-222222222222';
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}'),('${visitor}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('qa.viewer',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;`);
 await db.exec(readFileSync('supabase/migrations/20261227174937_add_swapstay_member_created_groups.sql','utf8'));
 await db.exec(`set role authenticated;set qa.viewer='${owner}';
 insert into public.swapstay_custom_groups(creator_id,name,visibility) values (auth.uid(),'Serra','public'),(auth.uid(),'Praia','private');
 insert into public.swapstay_custom_group_members(group_id,user_id,role) select id,auth.uid(),'owner' from swapstay_custom_groups;
 insert into public.swapstay_custom_group_posts(group_id,author_id,content) select id,auth.uid(),name from swapstay_custom_groups;`);
 const visible=async()=> (await db.query('select name from swapstay_custom_groups order by name')).rows.map(r=>r.name);
 assert.deepEqual(await visible(),['Praia','Serra']);
 await db.exec(`set qa.viewer='${visitor}';`);
 assert.deepEqual(await visible(),['Serra']);
 assert.equal((await db.query("select count(*)::int as n from swapstay_custom_group_posts where content='Praia'")).rows[0].n,0);
 await db.exec("insert into swapstay_custom_group_members(group_id,user_id) select id,auth.uid() from swapstay_custom_groups where name='Serra'");
 assert.equal((await db.query("select count(*)::int as n from swapstay_custom_group_members where user_id=auth.uid()")).rows[0].n,1);
 await db.exec("reset role;set role anon;set qa.viewer='';");
 assert.deepEqual(await visible(),['Serra']);
 console.log('Clubs: owner, other account, guest, membership and private post isolation passed');
}finally{await db.close()}
