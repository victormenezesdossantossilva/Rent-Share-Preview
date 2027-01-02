import assert from 'node:assert/strict';
export async function verifyAssurance(c,read,a,b){
 const q=(sql,params=[])=>c.query(sql,params);
 const one=async(sql,params)=>Object.values((await q(sql,params)).rows[0])[0];
 await q("alter table auth.sessions add column aal text default 'aal1';update auth.sessions set not_after=null;alter table conversations enable row level security;grant select on conversations to authenticated;create policy participants on conversations for select to authenticated using(created_by=auth.uid())");
 await q(read('supabase/migrations/20270102010500_session_assurance.sql'));
 const set=(uid,id,aal)=>q("select set_config('fixture.user_id',$1,false),set_config('fixture.claims',$2,false)",[uid,JSON.stringify({session_id:id,aal})]);
 const count=()=>one('select count(*)::int from conversations');
 const erase=()=>one('select erasure_check($1,$1)',[a]);
 await q("set role anon");
 await assert.rejects(one('select my_session_ready()'),{code:'42501'});
 await q('reset role;set role authenticated');
 await set(a,a,'aal1');assert.equal(await count(),1);
 await set(b,a,'aal2');assert.equal(await one('select my_session_ready()'),false);
 await set(a,b,'aal2');assert.equal(await count(),0);
 await set(a,a,'aal1');await assert.rejects(erase(),{code:'42501'});
 await q('reset role');
 await q("insert into auth.mfa_factors values($1,'verified')",[a]);
 assert.equal(await erase(),'reauth');
 await q('set role authenticated');
 assert.equal(await count(),0);
 await set(a,a,'aal2');assert.equal(await count(),0);
 await q("reset role;update auth.sessions set aal='aal2'");
 // Admin remains protected from self-erasure by the independent blocker.
 assert.equal(await erase(),'review');
 await q('set role authenticated');
 assert.equal(await count(),1);
 await set(a,a,'aal1');assert.equal(await count(),0);
 await set(a,a,'aal2');
 await q("reset role;update auth.sessions set not_after=now();set role authenticated");
 assert.equal(await count(),0);
 await q("reset role;update auth.sessions set not_after=null");
 await q("update auth.users set banned_until=now()+interval '1 hour' where id=$1",[a]);
 assert.equal(await one('select my_session_ready()'),false);
 assert.equal(await erase(),'reauth');
 await q("update auth.users set banned_until=null where id=$1",[a]);
 console.log('Live owner, authenticated RLS, MFA on both session and token, revocation, ban and erasure checked');
}
