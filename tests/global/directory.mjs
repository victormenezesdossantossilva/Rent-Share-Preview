// Only fixtures or an optional, previously exported public directory are read.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync('app.js','utf8');
const moduleText=src.slice(src.indexOf('const localStays='),src.indexOf('function stayVisual('));
const read=vm.runInNewContext(moduleText+'\n;rows=>{resorts=rows;return resortDirectory()}',{
 URL,location:{origin:'https://example.invalid'},resorts:[]
});
const directory=rows=>read(rows).filter(r=>!r.guideOnly);
const row={id:'a',name:'Hot Beach Suites',city:'Olímpia',state:'SP',country:'Brasil',is_catalog:true};
const other={...row,id:'b',city:'Olimpia',country:'BR',cover_url:'https://example.invalid/one.jpg'};
const original=JSON.stringify([row,other]);
for(const input of [[row,other],[other,row]]){
 const cards=directory(input);
 assert.equal(cards.length,1);
 assert.equal(cards[0].cover_url,other.cover_url);
 assert.deepEqual([...cards[0].directoryIds],['b','a']);
}
assert.equal(JSON.stringify([row,other]),original);
for(const change of [{country:'Portugal'},{state:'SC'},{is_catalog:false},{city:'Outra'},{id:'a'}]){
 assert.equal(directory([row,{...other,...change}]).length,2);
}
for(const field of ['address','website_url','latitude','longitude']){
 assert.equal(directory([{...row,[field]:'1'},{...other,[field]:'2'}]).length,2);
}
assert.equal(directory([row,other,{...other,id:'c'}]).length,3);
assert.equal(directory([{...row,name:'Hotel local'},{...other,name:'Hotel local'}]).length,2);
const photoRow={id:'c',name:'Tauá Grande Hotel Araxá',city:'Araxá',country:'BR',is_catalog:true};
assert.ok(directory([photoRow])[0].cover_url.endsWith('/assets/stays/araxa.jpg'));
assert.ok(!directory([{...photoRow,is_catalog:false}])[0].cover_url);
assert.ok(!directory([{...photoRow,country:'USA'}])[0].cover_url);
if(process.env.QA_CATALOG){
 const data=fs.readFileSync(process.env.QA_CATALOG,'utf8').trim().split('\n').map((line,i)=>({...JSON.parse(line),is_catalog:true,id:String(i)}));
 const cards=directory(data),groups=cards.filter(row=>row.directoryIds);
 const ids=cards.flatMap(row=>Array.from(row.directoryIds||[row.id])).sort();
 assert.deepEqual(Array.from(ids),data.map(row=>row.id).sort());
 console.log(JSON.stringify({records:data.length,groups:groups.length,cards:cards.length,
  coveredPairs:groups.filter(r=>r.cover_url).length,withLocalPhoto:cards.filter(r=>r.cover_url.includes('/assets/stays/')).length,
  withoutPhoto:cards.filter(r=>!r.cover_url).length}));
}
console.log('Directory identity, credit matching and account-independent source records OK');
