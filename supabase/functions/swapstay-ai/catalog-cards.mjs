const clean=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const generic=new Set('hotel hotels pousada resort resorts praia beach suites spa centro park para fotos link praia casa villa clube club luxo gramado'.split(' '));
export const wantsMedia=s=>/\b(fotos?|imagens?|imagem|links?|photos?|pictures?|images?|enlaces?|fotos|imagenes|site)\b/.test(clean(s));
function safe(value){
 if(!value)return null;
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;
 }catch{return null}
}
export function catalogCards(rows,message,recent){
 if(!Array.isArray(rows))return [];
 const follow=wantsMedia(message)||/\b(mais opcoes|more options|mas opciones)\b/.test(clean(message));
 const inputs=[message,...(follow?recent.slice(0,6).map(x=>x.content):[])];
 for(const input of inputs){
  const q=' '+clean(input).replace(/\bjeri\b/g,'jericoacoara')+' ';
  const matches=[];
  for(const row of rows){
   if(!row?.id||!row.name)continue;
   const city=clean(row.city), name=clean(row.name);
   const cityHit=city.length>=3&&q.includes(' '+city+' ');
   const hits=name.split(' ').filter(w=>w.length>=4&&!generic.has(w)&&!city.split(' ').includes(w)&&q.includes(' '+w+' '));
   const full=name.length>=5&&q.includes(' '+name+' ');
   if(!cityHit&&!full&&!hits.length)continue;
   const {id,name:label,state,country}=row;
   const photo=[row.cover_url,...(Array.isArray(row.gallery_urls)?row.gallery_urls:[])].map(safe).find(Boolean);
   matches.push({score:Number(full)*100+hits.length*10+Number(cityHit),cityHit,card:{id,name:label,city:row.city,state,country,cover_url:photo||null,website_url:safe(row.website_url)}});
  }
  if(matches.length){
   const local=matches.some(m=>m.cityHit)?matches.filter(m=>m.cityHit):matches;
   local.sort((a,b)=>b.score-a.score);
   return local.filter(m=>m.score===local[0].score).slice(0,5).map(m=>m.card);
  }
 }
 return [];
}
