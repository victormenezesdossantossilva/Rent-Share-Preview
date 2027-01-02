import assert from 'node:assert/strict';
export async function verifyConsole(c,read,admin,other){
 await c.query("create function auth.jwt() returns jsonb language sql stable as $$select current_setting('fixture.claims')::jsonb$$");
 await c.query(read('supabase/migrations/20270102010400_operations_console.sql'));
 await c.query('insert into luma_crm_admins values ($1)',[admin]);
 const claims=(id,aal='aal2')=>c.query("select set_config('fixture.user_id',$1,false),set_config('fixture.claims',$2,false)",[id,JSON.stringify({session_id:admin,aal})]);
 const call=async(...args)=>(await c.query('select release_console($1,$2,$3) as result',args.length?args:[null,null,null])).rows[0].result;
 await c.query('set role authenticated');
 await claims(other);await assert.rejects(call(),/admin_required/);
 await claims(admin,'aal1');assert.equal((await call()).flags.maintenance,true);
 await assert.rejects(call('maintenance',true,false),/second_factor_required/);
 await claims(admin);
 const updated=await call('maintenance',true,false);
 assert.equal(updated.flags.maintenance,false);assert.equal(updated.history[0].feature,'maintenance');
 await assert.rejects(call('maintenance',true,false),/refresh_required/);
 await c.query('reset role');
 await c.query('update auth.sessions set not_after=now()');
 await assert.rejects(call(),/admin_required/);
 console.log('CRM role, active session, MFA, concurrent state and audit verified');
}
