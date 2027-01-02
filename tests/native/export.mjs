import assert from 'node:assert/strict';
export async function verifyExport(c,read,a,b){
 const q=(sql,args)=>c.query(sql,args);
 const fetchPage=async(section,after=null)=>(await q('select public.my_export_page($1,$2) as d',[section,after])).rows[0].d;
 await q(`
  update auth.sessions set not_after=null;
  update profiles set full_name=case when id='${a}' then 'Visitor A' else 'PRIVATE B' end,phone='NEVER INCLUDE';
  alter table posts add column content text,add column created_at timestamptz;
  alter table listings add column title text,add column description text;
  alter table rental_bookings add column id uuid default gen_random_uuid(),add column created_at timestamptz;
  alter table exchange_requests add column id uuid default gen_random_uuid(),add column message text,add column created_at timestamptz;
  create table messages(id uuid default gen_random_uuid(),sender_id uuid,content text,created_at timestamptz);
  create table comments(id uuid,author_id uuid,content text,created_at timestamptz);
  create table notification_preferences(user_id uuid,in_app_enabled boolean, push_enabled boolean,email_enabled boolean,
   match_alerts_enabled boolean,community_digest_enabled boolean,quiet_hours_enabled boolean,quiet_start time,quiet_end time,timezone text);
  create table luma_personalization_consents(user_id uuid,consented boolean,consent_version text,accepted_at timestamptz,revoked_at timestamptz);
  create table saved_searches(id uuid,user_id uuid,query text,month text,listing_type text,active boolean,created_at timestamptz);
  grant select on messages,comments,notification_preferences,luma_personalization_consents,saved_searches,posts,listings,rental_bookings,exchange_requests to authenticated;
  insert into messages(sender_id,content) select '${a}',i::text from generate_series(1,101) i;
  insert into messages(sender_id,content) values('${b}','PRIVATE B');
  insert into comments values(gen_random_uuid(),'${a}','HIDDEN',now());
  alter table comments enable row level security;
  insert into luma_personalization_consents values('${a}',false,'1',null,now()),('${b}',true,'PRIVATE B',now(),null);
 `);
 await q(read('supabase/migrations/20270102010700_member_export.sql'));
 await q('set role anon');await assert.rejects(fetchPage('profile'),{code:'42501'});
 await q('reset role;set role authenticated');
 await assert.rejects(fetchPage('auth.users'),{code:'22023'});
 const all=[];
 for(const section of ['profile','notifications','consent','searches','posts','comments','sent','listings','rentals','exchanges']){
  let after=null;
  do{
   const d=await fetchPage(section,after);
   assert.equal(d.subject,a);assert.equal(d.section,section);
   assert(!/NEVER INCLUDE|PRIVATE B|HIDDEN/.test(JSON.stringify(d)));
   if(section==='profile')assert.equal(d.items[0].name,'Visitor A');
   if(section==='comments')assert.equal(d.items.length,0);
   if(section==='consent')assert.equal(d.items[0].consented,false);
   if(section==='sent')all.push(...d.items.map(row=>row.content));
   assert(d.items.length<=50);assert(!d.next||!after||d.next>after);
   after=d.next;
  }while(after);
 }
 assert.equal(new Set(all).size,101);assert.equal(all.length,101);
 await q("select set_config('fixture.user_id',$1,false)",[b]);
 await assert.rejects(fetchPage('sent'),{code:'42501'});
 await q("select set_config('fixture.claims',$1,false)",[JSON.stringify({session_id:b,aal:'aal1'})]);
 assert.deepEqual((await fetchPage('sent')).items.map(x=>x.content),['PRIVATE B']);
 await q('reset role');
 console.log('Export: 10 scoped sections, 101 messages across pages, RLS, data minimization, denied anonymous and mismatched sessions passed');
}
