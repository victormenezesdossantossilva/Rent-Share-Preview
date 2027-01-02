// The category directory is read-only for visitors. Editors use host_properties RLS.
let categories;
export async function getTypes(db){
 if(!window.supportsService('stay_categories'))return [];
 if(!categories)categories=db.from('stay_categories').select('code,pt,en,es,minimum_nights').order('sort_order').then(({data,error})=>{
  if(error||!data?.length){categories=null;return []}return data
 },()=>{categories=null;return []});
 return categories;
}
const primaryTypes='multiproperty apartment house beach flat studio loft kitnet private_room shared_room chalet cabin country bungalow villa mansion resort hotel aparthotel inn hostel ranch small_farm farm glamping camping treehouse rv floating other'.split(' ');
export function typeOptions(rows,lang,esc,includeLegacy=false){
 const byCode=new Map(rows.map(row=>[row.code,row]));
 const legacy=rows.filter(row=>!primaryTypes.includes(row.code)&&(includeLegacy===true||row.code===includeLegacy));
 const codes=[...primaryTypes.slice(0,-1),...legacy.map(x=>x.code),'other'];
 rows=codes.map(code=>byCode.get(code)).filter(Boolean);

 return rows.map(row=>'<option data-no-translate data-stay-pt="'+esc(row.pt)+'" data-stay-es="'+esc(row.es||row.pt)+'" data-stay-en="'+esc(row.en||row.pt)+'" value="'+esc(row.code)+'">'+esc(row[lang]||row.pt)+'</option>').join('');
}
const modeNames={rental:'Aluguel',exchange:'Troca',both:'Aluguel e troca'};
const spaceNames={entire:'Espaço inteiro',private:'Quarto privativo',shared:'Quarto compartilhado',suite:'Suíte',dorm:'Dormitório'};
const locales={pt:'pt-BR',en:'en-US',es:'es-ES'};
const amenities=['Wi-Fi','Cozinha','Piscina','Acessível','Aceita animais','Estacionamento','Ar-condicionado'];
export function rateLabel(row,lang){
 return row.nightly_rate&&row.rate_currency?new Intl.NumberFormat(locales[lang],{style:'currency',currency:row.rate_currency}).format(row.nightly_rate):'';
}
export function facts(row,lang,esc){
 if(!row.offer_mode)return '';
 const day=d=>new Intl.DateTimeFormat(locales[lang],{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
 return '<div class="stay-facts"><b>'+esc(modeNames[row.offer_mode])+'</b><span>'+esc(spaceNames[row.space_kind])+'</span><span>'+row.guests+' hóspedes</span><span>'+row.min_nights+' noites mín.</span>'+(row.nightly_rate?'<span>'+esc(rateLabel(row,lang))+' / noite</span>':'')+'<span>'+day(row.available_from)+' – '+day(row.available_to)+'</span></div>';
}
export function fits(row,f){
 if(f.kind&&row.property_type!==f.kind)return false;
 if(f.mode&&![f.mode,'both'].includes(row.offer_mode))return false;
 if(f.space&&row.space_kind!==f.space)return false;
 if(f.people&&!(row.guests>=Number(f.people)))return false;
 if(f.amenity&&!row.amenities?.includes(f.amenity))return false;
 if(f.start&&!(row.available_from<=f.start&&row.available_to>f.start))return false;
 if(f.end&&!(row.available_to>=f.end&&row.available_from<f.end))return false;
 if(f.start&&f.end&&(Date.parse(f.end)-Date.parse(f.start))/86400000<row.min_nights)return false;
 if(f.max&&!(row.rate_currency===f.currency&&row.nightly_rate!=null&&Number(row.nightly_rate)<=Number(f.max)))return false;
 return true;
}
function options(object){return Object.entries(object).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')}
const currencies=['BRL','USD','EUR','GBP','CAD','ARS','MXN','JPY'];
const codes=currencies.map(v=>'<option>'+v+'</option>').join('');
const field=(label,html)=>'<label class="label">'+label+html+'</label>';
const select=(name,items)=>'<select class="input" name="'+name+'">'+items+'</select>';
const any='<option value="">Todas</option>';
export function bindFilters(root,rows,values,lang,esc,apply){
 const fields=field('Hospedagem',select('kind',any+typeOptions(rows,lang,esc,true)))+
 field('Espaço',select('space',any+options(spaceNames)))+
 field('Hóspedes','<input class="input" type="number" min="1" max="100" name="people">')+
 field('Comodidade',select('amenity',any+amenities.map(v=>'<option value="'+v+'">'+v+'</option>').join('')))+
 field('Entrada','<input class="input" type="date" name="start">')+field('Saída','<input class="input" type="date" name="end">')+
 field('Diária máxima','<input class="input" type="number" min="0" step=".01" name="max">')+field('Moeda',select('currency',codes));
 root.insertAdjacentHTML('afterend','<details class="stay-filter"><summary>Filtrar hospedagens da comunidade</summary><form id="stay-filters"><div class="formgrid">'+fields+'</div><div class="stay-actions"><button class="btn light" type="button">Limpar filtros</button><button class="btn blue" type="submit">Aplicar filtros</button></div></form></details>');
 const form=root.nextElementSibling.querySelector('form');
 for(const [k,v] of Object.entries(values))if(form.elements[k])form.elements[k].value=v;
 form.querySelector('[type=button]').onclick=()=>apply({});
 form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));if(f.start&&f.end&&f.end<=f.start){form.elements.end.setCustomValidity(({pt:'A saída deve ser posterior à entrada.',en:'Check-out must be after check-in.',es:'La salida debe ser posterior a la entrada.'})[appLanguage]);form.reportValidity();return}apply(f)};
 form.oninput=()=>form.elements.end.setCustomValidity('');
}
export async function hostEditor(rows,original=null){
 const owner=user?.id;if(!owner)return openAuth('Entre para anunciar.');
 if(!profile?.account_roles?.includes('host'))return modal('Anunciar hospedagem','<p>Ative o perfil de anfitrião em Configurações para publicar.</p><button class="btn blue" data-close data-host-settings>Configurações</button>')??document.querySelector('[data-host-settings]')?.addEventListener('click',()=>{closeModal();go('settings')});
 if(!rows.length)return toast('Não foi possível carregar as categorias. Tente novamente.');
 const input=(name,type='text',attr='')=>'<input class="input" name="'+name+'" type="'+type+'" '+attr+'>';
 const pair=(a,b)=>'<div class="formgrid">'+a+b+'</div>';
 const body=field('Título',input('title','text','required minlength="3" maxlength="120"'))+
 pair(field('Hospedagem',select('property_type',typeOptions(rows,appLanguage,esc,original?.property_type))),field('Espaço',select('space_kind',options(spaceNames))))+
 pair(field('Modalidade',select('offer_mode',options(modeNames))),field('Hóspedes',input('guests','number','min="1" max="100" value="2" required')))+
 pair(field('Cidade',input('city','text','required maxlength="90"')),field('Estado / Região',input('state','text','maxlength="90"')))+
 field('País',input('country','text','required maxlength="90"'))+
 pair(field('Entrada',input('available_from','date','required')),field('Saída',input('available_to','date','required')))+
 field('Mínimo de noites',input('min_nights','number','required min="1" max="365" value="1"'))+
 '<div id="stay-rate">'+pair(field('Diária',input('nightly_rate','number','min=".01" step=".01" max="9999999999.99"')),field('Moeda',select('rate_currency',codes)))+'</div>'+
 field('Descrição','<textarea class="input" name="description" maxlength="1500"></textarea>')+
 '<div class="stay-facts">'+amenities.map(v=>'<label><input name="amenities" type="checkbox" value="'+v+'"> '+v+'</label>').join('')+'</div>'+
 field('Foto da hospedagem',input('photo','file','accept="image/jpeg,image/png,image/webp" '+(original?.photo_urls?.length?'':'required')))+
 '<p class="muted small">Apenas cidade e região são exibidas. Não inclua endereço ou telefone na descrição.</p>'+
 '<label><input type="checkbox" name="rights" required> Tenho autorização para oferecer esta hospedagem e publicar a foto.</label>'+
 '<p role="alert" id="stay-error"></p><div class="stay-actions"><button type="button" class="btn light" data-close>Cancelar</button><button type="submit" class="btn blue">Salvar anúncio</button></div>';
 modal(original?'Editar anúncio':'Anunciar hospedagem','<form id="stay-editor">'+body+'</form>');
 const form=$('stay-editor'),controls=form.elements,alert=$('stay-error'),route=window.navigationVersion;
 const active=()=>form.isConnected&&!window.__ssSignedOut&&user?.id===owner&&route===window.navigationVersion;
 const submit=form.querySelector('[type=submit]');
 if(original)for(const [key,v] of Object.entries(original))if(v!=null&&controls[key]&&key!=='amenities')controls[key].value=v;
 for(const c of form.querySelectorAll('[name=amenities]'))c.checked=!!original?.amenities?.includes(c.value);
 const sync=()=>{
  const room={private_room:'private',shared_room:'shared'}[controls.property_type.value];
  if(room)controls.space_kind.value=room;
  controls.space_kind.disabled=!!room;
  const min=rows.find(x=>x.code===controls.property_type.value)?.minimum_nights||1;
  controls.min_nights.min=min;
  if(+controls.min_nights.value<min)controls.min_nights.value=min;
  const rental=controls.offer_mode.value!=='exchange';
  $('stay-rate').hidden=!rental;controls.nightly_rate.required=rental;controls.nightly_rate.disabled=!rental;
 };
 controls.property_type.onchange=controls.offer_mode.onchange=sync;sync();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(form.dataset.inflight||!active())return;
  form.dataset.inflight='1';submit.disabled=true;form.setAttribute('aria-busy','true');alert.textContent='';
  const data=new FormData(form);data.set('space_kind',controls.space_kind.value);const get=k=>String(data.get(k)||'').trim(),photo=data.get('photo');
  let path;
  try{
   if(user?.id!==owner||!get('rights'))throw Error('Confira sua conta e a autorização.');
   if(get('title').length<3||!get('city')||!get('country'))throw Error('Confira o título, a cidade e o país.');
   const nights=(Date.parse(get('available_to'))-Date.parse(get('available_from')))/86400000;
   if(!Number.isInteger(nights)||nights<+get('min_nights'))throw Error('O período é menor que o mínimo de noites.');
   let photos=original?.photo_urls||[];
   if(photo?.size){
    if(photo.size>8388608||!['image/png','image/jpeg','image/webp'].includes(photo.type))throw Error('Use JPG, PNG ou WEBP de até 8 MB.');
    try{const bitmap=await createImageBitmap(photo);bitmap.close()}
    catch{throw Error('Use JPG, PNG ou WEBP de até 8 MB.')}
    if(!active())return;
    path=owner+'/host-properties/'+crypto.randomUUID()+'.'+photo.type.split('/')[1];
    const bucket=sb.storage.from('listing-images'),up=await bucket.upload(path,photo,{upsert:false});
    if(!active())return;
    if(up.error)throw Error('Não foi possível enviar a foto.');
    photos=[bucket.getPublicUrl(path).data.publicUrl];
   }
   if(!active())return;
   const payload=Object.fromEntries(['title','description','property_type','space_kind','city','state','country','offer_mode','available_from','available_to'].map(k=>[k,get(k)]));
   const rental=payload.offer_mode!=='exchange';
   Object.assign(payload,{min_nights:+get('min_nights'),guests:+get('guests'),nightly_rate:rental?+get('nightly_rate'):null,rate_currency:rental?get('rate_currency'):null,amenities:data.getAll('amenities'),photo_urls:photos,publication_status:'published'});
   const table=sb.from('host_properties');
   const result=await (original?table.update(payload).eq('id',original.id).eq('owner_id',owner):table.insert({...payload,owner_id:owner,address:''})).select('id').single();
   if(!active())return;
   if(result.error||!result.data?.id){
    if(path&&result.status>=400&&result.status<500)await sb.storage.from('listing-images').remove([path]);
    throw Error(result.error?.message?.includes('cpf_registration_required')?'Confirme sua identidade em Configurações.':'Não foi possível confirmar a publicação. Confira seus anúncios antes de repetir.');
   }
   closeModal();toast('Anúncio salvo.');await go('weeks');
  }catch(error){
   if(active())alert.textContent=error.message||'Confira os dados e tente novamente.';
  }finally{
   delete form.dataset.inflight;submit.disabled=false;form.removeAttribute('aria-busy');
  }
 });
}
export const baseFields='id,owner_id,property_type,title,description,city,state,country,photo_urls,resort_id';
export const fields=baseFields+',publication_status,offer_mode,space_kind,available_from,available_to,nightly_rate,rate_currency,guests,min_nights,amenities';
export async function myOffers(root){
 const owner=user?.id;
 if(!owner)return;
 const types=await getTypes(sb);
 if(!types.length||!root?.isConnected||user?.id!==owner)return;
 const button=document.createElement('button');
 button.className='btn blue';button.type='button';button.textContent='Anunciar hospedagem';
 button.onclick=()=>hostEditor(types);
 root.querySelector('.account-hero-actions').append(button);
 const box=document.createElement('section');box.className='account-list-section';
 root.insertAdjacentElement('afterend',box);
 const load=async()=>{
  const result=await sb.from('host_properties').select(fields).eq('owner_id',owner).order('created_at',{ascending:false});
  if(!box.isConnected||user?.id!==owner)return;
  if(result.error){box.textContent='Não foi possível listar suas hospedagens.';return}
  const rows=(result.data||[]).filter(r=>r.offer_mode);
  box.hidden=!rows.length;
  box.innerHTML='<h2>Meus anúncios de hospedagem</h2>'+rows.map((r,i)=>'<article class="stay-row"><h3 data-no-translate>'+esc(r.title)+'</h3>'+facts(r,appLanguage,esc)+'<div class="stay-actions"><button class="btn light" data-edit-stay="'+i+'">Editar anúncio</button><button class="btn light" data-status-stay="'+i+'">'+(r.publication_status==='published'?'Pausar anúncio':'Republicar')+'</button></div></article>').join('');
  box.querySelectorAll('[data-edit-stay]').forEach(b=>b.onclick=()=>hostEditor(types,rows[+b.dataset.editStay]));
  box.querySelectorAll('[data-status-stay]').forEach(b=>b.onclick=async()=>{
   const row=rows[+b.dataset.statusStay];b.disabled=true;
   const r=await sb.from('host_properties').update({publication_status:row.publication_status==='published'?'pending':'published'}).eq('id',row.id).eq('owner_id',owner).select('id').single();
   if(r.error){b.disabled=false;return toast('Não foi possível alterar o anúncio.')}await load();
  });
 };
 await load();
}
