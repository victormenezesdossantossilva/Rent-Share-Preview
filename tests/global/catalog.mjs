import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const dir='supabase/migrations/',db=new PGlite();
try{
 const script=fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.includes('verified_catalog_assets')),'utf8');
 const credits=fs.readFileSync('creditos.html','utf8');
 const client=fs.readFileSync('app.js','utf8');
 const guides=JSON.parse(client.match(/const localStays=(\[[\s\S]*?\n\]);/)[1]);
 assert.equal(guides.length,10);
 assert.equal(new Set(guides.map(r=>r.cover_url)).size,10);
 await db.exec(`create table resorts(id uuid default gen_random_uuid(),name text,city text,state text,country text,model text,description text,website_url text,source_url text,cover_url text,gallery_urls text[] default '{}',is_catalog boolean,operational_status text)`);
 if(process.env.QA_CATALOG){
  const rows=fs.readFileSync(process.env.QA_CATALOG,'utf8').trim().split('\n').map(x=>JSON.parse(x));
  await db.query("insert into resorts(name,city,country,website_url,source_url,cover_url,gallery_urls,is_catalog) select *,true from jsonb_to_recordset($1) as t(name text,city text,country text,website_url text,source_url text,cover_url text,gallery_urls text[])",[JSON.stringify(rows)]);
 }
 const before=await db.query("select name,city,cover_url,website_url,source_url,gallery_urls from resorts order by id");
 await db.exec(script);await db.exec(script);
 const after=await db.query("select name,city,cover_url,website_url,source_url,gallery_urls from resorts order by id");
 assert.equal(after.rows.length-before.rows.length,10);
 const local=after.rows.filter(r=>r.cover_url?.includes('/assets/stays/'));assert.equal(local.length,10);
 for(const stay of local){
  const file=new URL(stay.cover_url).pathname;
  const guide=guides.find(r=>r.cover_url===file);
  for(const key of ['name','city','website_url','source_url'])assert.equal(guide[key],stay[key]);
  assert(credits.includes('id="'+file.split('/').pop().slice(0,-4)+'"'));
  assert(credits.includes(file)&&credits.includes(stay.source_url));
  assert(fs.readFileSync('.'+file).subarray(0,2).equals(Buffer.from([255,216])));
 }
 console.log('Seed and second import passed. Number of new properties:',local.length);
 const existing=after.rows.filter(x=>!local.includes(x));
 for(const f of ['cover_url','website_url','source_url','gallery_urls'])console.log(f,existing.filter((x,i)=>JSON.stringify(x[f])!==JSON.stringify(before.rows[i][f])).length,'existing records changed');
}finally{await db.close()}
