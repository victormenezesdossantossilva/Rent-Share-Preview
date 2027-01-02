import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fits,rateLabel,typeOptions} from '../../stays.js';
const dir='supabase/migrations/',db=new PGlite();
const rows={property_type:'cabin',offer_mode:'both',space_kind:'entire',guests:3,min_nights:2,available_from:'2027-01-01',available_to:'2027-01-10',rate_currency:'EUR',nightly_rate:80};
assert(fits(rows,{mode:'rental',people:3,start:'2027-01-04',end:'2027-01-06'}));
assert(fits(rows,{mode:'exchange',kind:'cabin',currency:'EUR',max:100}));
for(const f of [{people:4},{kind:'house'},{space:'shared'},{currency:'USD',max:100},{start:'2027-01-10'},{start:'2027-01-01',end:'2027-01-02'}])assert(!fits(rows,f));
assert.match(rateLabel(rows,'pt'),/80/);
const schema=fs.readFileSync(dir+'20261226052621_identity_roles_host_properties_dual_reviews.sql','utf8');
const host='11111111-1111-4111-8111-111111111111';
try{
 await db.exec(`create role authenticated;create role anon;create schema auth;grant usage on schema auth to authenticated,anon;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('qa.viewer',true),'')::uuid$$;
 create table profiles(id uuid primary key);create table resorts(id uuid primary key);insert into profiles values('${host}');`+
 schema.slice(schema.indexOf('create table if not exists public.host_properties'),schema.indexOf('alter table public.user_reviews',schema.indexOf('create table if not exists public.host_properties'))));
 await db.exec(fs.readFileSync(dir+'20261226053033_allow_hosts_publish_own_property.sql','utf8'));
 await db.exec('grant select on host_properties to authenticated,anon;grant insert,update,delete on host_properties to authenticated;');
 await db.exec(fs.readFileSync(dir+fs.readdirSync(dir).find(x=>x.endsWith('global_stay_offers.sql')),'utf8'));
 await db.exec(`set role authenticated;set qa.viewer='${host}'`);
 const add=(kind,mode,nights,price)=>db.query(`insert into host_properties(owner_id,property_type,title,address,city,photo_urls,publication_status,offer_mode,space_kind,available_from,available_to,nightly_rate,rate_currency,guests,min_nights) values(auth.uid(),$1,'Casa do Mar','','Recife',array['https://zefkspyjhpdcsqtyobck.supabase.co/storage/v1/object/public/listing-images/${host}/foto.jpg'],'published',$2,'entire','2027-01-01','2027-01-10',$3,$4,2,$5) returning id`,[kind,mode,price,price?'BRL':null,nights]);
 await add('apartment','rental',1,140);await add('cabin','exchange',1,null);await add('hostel','both',2,80);
 await add('multiproperty','exchange',7,null);
 await assert.rejects(add('multiproperty','both',1,250));
 await assert.rejects(add('hotel','rental',1,null));await assert.rejects(add('wrong','exchange',1,null));
 await db.exec("reset role;set role anon;set qa.viewer=''");
 await db.exec("reset role");
 await db.exec(fs.readFileSync(dir+'20270102010200_property_picker.sql','utf8'));
 await db.exec("set role anon");
 const types=(await db.query('select * from stay_categories order by sort_order')).rows;
 for(const language of ['pt','en','es']){
  const display=mode=>Array.from(typeOptions(types,language,String,mode).matchAll(/value="(\w+)"/g),m=>m[1]);
  assert.equal(display().length,30);assert.equal(display()[0],'multiproperty');assert.equal(display().at(-1),'other');
  assert.equal(display(true).length,55);assert(display('castle').includes('castle'));
 }
 assert.equal((await db.query('select city from host_properties')).rows.length,4);
 for(const field of ['address','latitude','longitude'])await assert.rejects(db.query('select '+field+' from host_properties'));
 console.log('30 primary and 25 legacy types, rental, exchange, both, minimum dates, currency, filters, guest projection passed');
}finally{await db.close()}
