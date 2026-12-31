import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
const read=path=>fs.readFileSync(path,'utf8');
const app=read('app.js'),screens=read('secondary-screens.js');
const {interpretTravelIntent:parse,matchesTravelIntent:matches,includesNight}=vm.runInNewContext(
 app.match(/function normalizeTravelSearch[^\n]*/)[0]+'\n'+
 screens.slice(screens.indexOf('const placeText='),screens.indexOf('let exploreRequestSequence'))+
 '\n;({interpretTravelIntent,matchesTravelIntent,includesNight})'
);
const places=[
 {city:'Rio de Janeiro',state:'RJ',country:'Brasil'},
 {city:'Rio do Sul',state:'SC',country:'BR'},
 {city:'Fortaleza',state:'CE',country:'Brasil'},
 {city:'Natal',state:'RN',country:'Brasil'},
 {city:'Florianópolis',state:'SC',country:'BR'},
 {city:'Serra',state:'ES',country:'Brasil'},
 {city:'Orlando',state:'Florida',country:'USA'}
];
const query=q=>parse(q,places);
assert.equal(query('Rio de Janeiro').month,null);
assert.equal(query('Rio de Janeiro em Janeiro').month,'01');
assert.equal(query('marco em Rio de Janeiro').month,'03');
assert.deepEqual([...query('Férias em Florianopolis').savedTerms],['florianopolis','florianópolis']);
assert.equal(query('Quero paz na serra em julho').place,null);
assert(matches({},'semana em Gramado',query('Quero paz na serra em julho'),'2030-07-29','2030-08-05'));
assert(!matches(places[3],'Fortaleza e Natal | praia e mar',query('Praia em Fortaleza')));
assert(matches(places[2],'na praia',query('Praia em Fortaleza')));
assert(matches(places[1],'',query('SC')));
assert(matches(places[1],'',query('Brasil')));
assert(!matches(places[6],'',query('Brasil')));
assert(matches(places[6],'',query('Estados Unidos')));
assert(!matches(places[4],'mar',query('Marbella')));
assert(!matches(places[0],'Vista',query('Rio de Janeiro em maio')));
assert(matches(places[0],'Vista',query('Rio de Janeiro em maio'),null,null,true));
assert(!matches(places[0],'Vista',query('Rio de Janeiro em maio 2031'),'2030-05-01','2030-05-08'));
assert(matches(places[0],'Vista',query('Rio de Janeiro em maio 2031'),'2031-04-29','2031-05-06'));
const cases=[
 ['2030-03-01','2030-03-08','01',false],['2030-03-01','2030-03-08','03',true],
 ['2030-06-24','2030-07-01','07',false],['2030-06-25','2030-07-02','07',true],
 ['2030-12-25','2031-01-01','01',false],['2030-12-26','2031-01-02','01',true],
 ['2030-12-26','2031-01-02','12',true],['2030-12-26','2031-01-02','11',false],
 ['2030-10-01','2030-10-08','10',true],['2030-10-01','2030-10-08','09',false],
 ['2032-02-29','2032-03-01','02',true],['2032-02-29','2032-03-01','03',false],
 ['2030-02-25','2030-05-01','03',true],['2030-02-25','2030-05-01','04',true],
 ['2030-07-01','2030-07-01','07',false]
];
const db=new PGlite();
try{
 await db.exec(`
 create role anon;create role authenticated;create schema app_private;
 create table resorts(id int,name text,city text,state text,model text,amenities text[],differentiators text[]);
 create table weeks(id int,start_date date,end_date date);
 create table listings(id int,title text,description text,location text,resort_id int,week_id int,status text,owner_id int,listing_type text);
 create table saved_searches(id int,user_id int,query text,search_terms text[],month text,active boolean,listing_type text);
 create table notification_preferences(user_id int,match_alerts_enabled boolean);
 create table notifications(user_id int,actor_id int,type text,message text,listing_id int,saved_search_id int);
 insert into resorts values(1,'Hotel','Rio de Janeiro','RJ');
 insert into saved_searches values
 (1,1,'Rio de Janeiro','{"rio de janeiro"}','01',true,'rental'),
 (2,2,'Rio de Janeiro','{"rio de janeiro"}',null,true,'rental'),
 (3,3,'Rio de Janeiro','{"rio de janeiro"}',null,true,'rental'),
 (4,4,'Rio de Janeiro','{"rio de janeiro"}',null,false,'rental'),
 (5,5,'Rio de Janeiro','{"rio de janeiro"}',null,true,'exchange'),
 (6,6,'Rio de Janeiro','{"rio de janeiro"}',null,true,'rental'),
 (7,7,'Fortaleza','{"fortaleza"}',null,true,'rental');
 insert into notification_preferences values(3,false);`);
 const dir='supabase/migrations/';
 const original=read(dir+'20261226123249_respect_member_alert_preferences.sql').split('create or replace function app_private.notify_swapstay_club_post')[0];
 const source=read(dir+'20261226115652_saved_search_match_alerts.sql');
 await db.exec(original+source.slice(source.indexOf('create trigger listings_notify_saved_search_matches')));
 const add=async(id,start,end,month)=>{
  await db.query('update saved_searches set month=$1 where id=1',[month]);
  await db.query('insert into weeks values($1,$2,$3)',[id,start,end]);
  await db.query("insert into listings values($1,'Semana','Descanso','RJ',1,$1,'active',6,'rental')",[id]);
  return (await db.query('select user_id from notifications where listing_id=$1 order by user_id',[id])).rows.map(x=>x.user_id);
 };
 // The earlier rule ignored the month when it began with a zero.
 assert.deepEqual(await add(100,...cases[0]),[1,2]);
 await db.exec(read(dir+'20261231012700_match_saved_search_nights.sql'));
 for(const [id,[start,end,month,expected]] of cases.entries()){
  assert.equal(includesNight(start,end,month),expected);
  assert.deepEqual(await add(id,start,end,month),expected?[1,2]:[2]);
 }
 await db.exec("insert into listings values(200,'Semana','Descanso','RJ',1,1,'draft',6,'rental')");
 assert.equal((await db.query('select count(*)::int n from notifications where listing_id=200')).rows[0].n,0);
 console.log('Search, isolated locations and 15 month boundaries agree in the client and local saved-search trigger');
}finally{await db.close()}
