import assert from 'node:assert/strict';
import {quotedRental} from '../../supabase/functions/rent-share-api/quote.mjs';

export async function verifyRentals(c,other,read,a,owner){
 const listing='33333333-3333-4333-8333-333333333333',second='44444444-4444-4444-8444-444444444444';
 const migration=name=>read('supabase/migrations/'+name+'.sql');
 await c.query(`
  create or replace function auth.uid() returns uuid language sql stable as
    $$select current_setting('fixture.user_id')::uuid$$;
  alter table listings add column week_id uuid, add column price numeric, add column currency text,
   add column listing_type text, add column status text;
  alter table weeks add column start_date date, add column end_date date, add column status text;
  alter table rental_bookings add column amount numeric, add column start_date date, add column end_date date;
  insert into auth.users(id) values ('${second}');
  insert into profiles(id) values ('${second}');
  insert into ownerships values ('${listing}','${owner}');
  insert into weeks values ('${listing}','${listing}','2030-03-01','2030-03-08','available');
  insert into listings values ('${listing}','${owner}','${listing}',987.65,'BRL','rental','active');
 `);
 // Use the existing lock and booking functions verbatim from project migrations.
 const start='CREATE OR REPLACE FUNCTION app_private.create_rental_booking_impl';
 const locks=migration('20261227191338_serialize_marketplace_week_transitions').split(start)[0];
 const impl=migration('20261227204017_guard_trip_completion_until_checkout').split(start)[1].split('$function$;')[0];
 await c.query(locks+start+impl+'$function$;');
 await c.query(migration('20261230234500_confirm_rental_quote'));
 const sql='select * from public.create_quoted_rental_booking($1,$2,$3,$4)';
 const base={listing_id:listing,renter_id:a,currency:'BRL',price:987.65,start_date:'2030-03-01',end_date:'2030-03-08'};
 await c.query('set role anon');
 await assert.rejects(c.query(sql,[listing,base.price,base.start_date,base.end_date]),{code:'42501'});
 await c.query('reset role');
 const apply=async(client,id,body={})=>{
  await client.query("select set_config('fixture.user_id',$1,false)",[id]);
  await client.query('set role authenticated');
  try{
   const req=new Request('https://local.example.invalid',{method:'POST',body:JSON.stringify({...base,renter_id:id,...body})});
   return await quotedRental(req,{id},{rpc:async(fn,p)=>{
    assert.equal(fn,'create_quoted_rental_booking');
    try{
     const {rows}=await client.query(sql,[p.p_listing_id,p.p_expected_price,p.p_start_date,p.p_end_date]);
     return {data:rows[0]};
    }catch(error){return {error}}
   }},(body,status=200)=>({body,status}));
  }finally{await client.query('reset role')}
 };
 const rows=async()=> (await c.query('select * from rental_bookings')).rows;
 for(const invalid of [{currency:'USD'},{price:null},{price:2.123},{start_date:'2030-02-30'},{end_date:base.start_date}]){
  assert.equal((await apply(c,a,invalid)).status,400);
 }
 assert.equal((await apply(c,a,{renter_id:owner})).body.error,'account_changed');
 assert.equal((await apply(c,owner)).body.error,'cannot_rent_own_listing');
 for(const changed of [{price:987.64},{start_date:'2030-03-02'},{end_date:'2030-03-09'}]){
  assert.deepEqual(await apply(c,a,changed),{status:409,body:{error:'rental_quote_changed'}});
 }
 await c.query("update listings set currency='USD'");
 assert.equal((await apply(c,a)).body.error,'rental_quote_changed');
 assert.deepEqual(await rows(),[]);
 await c.query("update listings set currency='BRL'");
 const results=await Promise.all([apply(c,a),apply(other,second)]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 assert.equal(results.find(x=>x.status===409).body.error,'week_already_booked');
 const saved=await rows();
 assert.equal(saved.length,1);assert.equal(saved[0].status,'pending');
 assert.equal(saved[0].amount,'987.65');assert.equal(saved[0].renter_id,results.find(x=>x.status===200).body.booking.renter_id);
 console.log('Rental Edge + PostgreSQL: account, cents, price/date/currency changes and simultaneous renters passed');
}
