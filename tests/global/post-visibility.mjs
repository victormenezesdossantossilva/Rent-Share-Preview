import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const owner = '11111111-1111-4111-8111-111111111111';
const reader = '22222222-2222-4222-8222-222222222222';
const children = {
  comments:'author_id', post_likes:'user_id', post_media:'author_id',
  saved_posts:'user_id', post_reports:'reporter_id',
  club_helpful_marks:'actor_user_id', swapstay_daily_challenge_completions:'user_id'
};
const shared = ['comments','post_likes','post_media'];
const triggers = ['notify_marketplace_event','notify_swapstay_club_post','enqueue_social_booking_change'];
const ids = async (table, column='post_id') =>
  (await db.query('select '+column+' as id from '+table+' order by 1')).rows.map(row=>row.id);
const as = id => db.exec("reset role; set role "+(id?'authenticated':'anon')+"; set qa.viewer='"+(id||'')+"'");
const denied = sql => assert.rejects(db.exec(sql), e=>e.code==='42501');
try {
  // Synthetic fixture. No network, real sessions, storage, or push providers.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema app_private;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('qa.viewer',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated;
    create table posts(id int primary key, author_id uuid not null, visibility text default 'public',
      media_url text, club_id int, content text);
    create table swapstay_club_members(club_id int,user_id uuid);
    grant select on swapstay_club_members to authenticated;
    create table notifications(user_id uuid,post_id int references posts(id));
    create table emitted(post_id int, action text);
    alter table posts enable row level security;
    alter table notifications enable row level security;
    grant select on posts to anon,authenticated;
    grant insert,update,delete on posts to authenticated;
    grant select on notifications to authenticated;
    insert into posts(id,author_id,visibility) values
      (1,'${owner}','public'), (2,'${owner}','private'), (3,'${owner}','unknown');
    insert into notifications values ('${reader}',1),('${reader}',2),('${reader}',null),('${owner}',2);
    insert into swapstay_club_members values(77,'${reader}');
    ${triggers.map(name=>`create function app_private.${name}() returns trigger
      language plpgsql security definer set search_path='' as $$
      begin insert into public.emitted values(new.id,tg_name);return new;end $$;`).join('\n')}
  `);
  for (const [table,actor] of Object.entries(children)) {
    await db.exec(`create table ${table}(post_id int references posts(id), ${actor} uuid, club_id int);
      alter table ${table} enable row level security;
      grant select,insert,delete on ${table} to authenticated;
      ${shared.includes(table)?'grant select on '+table+' to anon;':''}
      insert into ${table}(post_id,${actor}) values(1,'${owner}'),(2,'${owner}'),(3,'${owner}');`);
  }
  // A local schema-only policy export can replace the permissive test baseline.
  if(process.env.QA_SOCIAL_POLICIES){
    await db.exec(readFileSync(process.env.QA_SOCIAL_POLICIES,'utf8'));
  }else{
    await db.exec(`
      create policy baseline on posts for select to anon,authenticated using(true);
      create policy author_insert on posts for insert to authenticated
        with check (author_id=auth.uid() and (club_id is null or exists
          (select from swapstay_club_members m where m.user_id=auth.uid() and m.club_id=posts.club_id)));
      create policy author_update on posts for update to authenticated
        using (author_id=auth.uid()) with check (author_id=auth.uid());
      create policy assigned on notifications for select to authenticated using (user_id=auth.uid());
    `);
    for (const [table,actor] of Object.entries(children)) {
      await db.exec(`create policy baseline on ${table} for select
        using (${shared.includes(table)?'true':actor+'=auth.uid()'});
        create policy actor_insert on ${table} for insert to authenticated
        with check (${actor}=auth.uid()${table==='post_media'? ' and exists (select from posts where id=post_id and author_id=auth.uid())':''});`);
    }
  }
  await db.exec(readFileSync('supabase/migrations/20261230134253_scope_social_reads_to_visible_posts.sql','utf8'));
  for(const actor of [null, reader, owner]){
    await as(actor);
    const visible = actor===owner?[1,2,3]:[1];
    assert.deepEqual(await ids('posts','id'),visible);
    for(const table of shared)assert.deepEqual(await ids(table),visible);
    if(!actor)continue;
    assert.deepEqual(await ids('notifications'),actor===reader?[1,null]:[2]);
    for(const table of Object.keys(children).filter(x=>!shared.includes(x))){
      assert.deepEqual(await ids(table),actor===owner?[1,2,3]:[]);
    }
  }
  await as(reader);
  for(const [table,actor] of Object.entries(children)){
    await denied(`insert into ${table}(post_id,${actor}) values(2,auth.uid())`);
  }
  await denied("insert into post_media(post_id,author_id) values(1,auth.uid())");
  await denied(`insert into comments(post_id,author_id) values(1,'${owner}')`);
  await denied("insert into posts(id,author_id,club_id) values(4,auth.uid(),98)");
  for(const table of ['comments','post_likes','saved_posts','post_reports']){
    await db.exec(`insert into ${table}(post_id,${children[table]}) values(1,auth.uid())`);
  }
  await db.exec("update posts set visibility='public' where id=2");
  assert.deepEqual(await ids('posts','id'),[1]);
  await db.exec(`insert into posts(id,author_id,club_id,media_url) values(4,auth.uid(),77,'public.jpg') returning id;
    insert into post_media(post_id,author_id) values(4,auth.uid()) returning post_id;
    update posts set content='edited' where id=4;
    insert into posts(id,author_id,visibility) values(5,auth.uid(),'private') returning id;`);
  await denied("insert into posts(id,author_id,visibility,media_url) values(6,auth.uid(),'private','cover.jpg')");
  await denied("insert into post_media(post_id,author_id) values(5,auth.uid())");
  await denied("update posts set visibility='private',media_url=null where id=4");
  await as(owner);
  assert.deepEqual(await ids('posts','id'),[1,2,3,4]);
  await db.exec(`insert into posts(id,author_id) values(7,auth.uid());
    update posts set visibility='private' where id=7;`);
  await as(reader);
  assert(!((await ids('posts','id')).includes(7)));
  await db.exec('reset role');
  assert.deepEqual(await ids('emitted'),[4,4,4,7,7,7]);
  console.log('Post visibility, interactions, media, Clubs, notification triggers and account isolation OK');
}finally{await db.close()}
