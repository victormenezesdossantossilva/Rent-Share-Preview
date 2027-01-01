(()=>{
 if(window.__swapstayWorldGeocoder)return;window.__swapstayWorldGeocoder=true;
 const citySelector='#homeSearchInput,#exploresearch,input[name="city"],input[name="location"]';
 const countrySelector='input[name="country"]';
 const timers=new WeakMap(),controllers=new WeakMap();
 const normalize=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function close(w){const m=w?.querySelector('.world-place-menu');if(m)m.classList.remove('open')}
 function setup(el,type){
  if(!el||el.dataset.locationAutocomplete||el.dataset.worldGeocoder==='1'||el.type==='hidden')return;
  el.dataset.worldGeocoder='1';el.setAttribute('autocomplete','off');el.setAttribute('aria-autocomplete','list');
  const parent=el.parentElement;if(!parent)return;
  const wrap=document.createElement('div');wrap.className='world-place-wrap';
  // The lazy module can arrive in the middle of typing or selecting text.
  const focused=el===document.activeElement;
  const range=focused&&el.selectionStart!=null?[el.selectionStart,el.selectionEnd,el.selectionDirection]:null;
  parent.insertBefore(wrap,el);
  if(typeof wrap.moveBefore==='function')wrap.moveBefore(el,null);
  else wrap.appendChild(el);
  if(focused&&el.isConnected&&document.activeElement===document.body){
   el.focus({preventScroll:true});
  }
  if(range&&document.activeElement===el)el.setSelectionRange(...range);
  const menu=document.createElement('div');menu.className='world-place-menu';menu.setAttribute('role','listbox');wrap.appendChild(menu);
  const showStatus=t=>{menu.innerHTML='<div class="world-place-status">'+t+'</div>';menu.classList.add('open')};
  const render=(items,query)=>{
   menu.innerHTML='';
   if(!items.length){showStatus('Nenhum destino encontrado. Tente outra grafia.');return}
   items.forEach(item=>{
    const b=document.createElement('button');b.type='button';b.className='world-place-option';b.setAttribute('role','option');
    const icon=document.createElement('span');icon.className='world-place-icon';icon.textContent=type==='country'?'🌐':'📍';
    const text=document.createElement('span');const main=document.createElement('div');main.className='world-place-main';main.textContent=item.title;const sub=document.createElement('div');sub.className='world-place-sub';sub.textContent=item.subtitle||'';
    text.append(main,sub);b.append(icon,text);
    b.addEventListener('pointerdown',e=>e.preventDefault());
    b.addEventListener('click',()=>{
     selected=true;clearTimeout(timers.get(el));controllers.get(el)?.abort();el.value=item.value;el.dataset.placeId=item.id||'';el.dataset.latitude=item.latitude??'';el.dataset.longitude=item.longitude??'';el.dataset.countryCode=item.countryCode||'';
     el.dispatchEvent(new Event('change',{bubbles:true}));close(wrap);
    });menu.appendChild(b);
   });
   const credit=document.createElement('div');credit.className='world-place-credit';credit.textContent=type==='country'?'Países · REST Countries':'GeoNames · Open-Meteo · OpenStreetMap · Photon';menu.appendChild(credit);menu.classList.add('open');
  };
  let selected=false;const search=async()=>{if(selected)return;
   const q=el.value.trim();if(q.length<3){close(wrap);return}
   const previous=controllers.get(el);if(previous)previous.abort();const controller=new AbortController();controllers.set(el,controller);
   showStatus('Buscando destinos no mundo todo…');
   try{
    if(type==='country'){
     const response=await fetch('https://restcountries.com/v3.1/name/'+encodeURIComponent(q)+'?fields=name,cca2,flags',{signal:controller.signal});
     if(!response.ok)throw new Error('country search unavailable');
     const data=await response.json();const items=(Array.isArray(data)?data:[]).filter(x=>normalize(x.name?.common).startsWith(normalize(q))||normalize(x.name?.official).startsWith(normalize(q))).slice(0,8).map(x=>({title:x.name.common,subtitle:x.name.official+' · '+x.cca2,value:x.name.common,id:x.cca2,countryCode:x.cca2}));
     render(items,q);
    }else{
     const url='https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=12&language=pt&format=json';
     const read=async address=>{
      const response=await fetch(address,{signal:controller.signal});
      if(!response.ok)throw Error('geocoding unavailable');
      return response.json();
     };
     const [geo,poi]=await Promise.allSettled([read(url),read('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&limit=15')]);
     if(controller.signal.aborted||!el.isConnected||el.value.trim()!==q)return;
     const names=new Intl.DisplayNames(['pt-BR'],{type:'region'});
     const places=(poi.value?.features||[]).map(f=>{
      const p=f.properties||{},code=p.countrycode?.toUpperCase();
      return {name:p.name,admin1:[p.city,p.state].filter(v=>v&&v!==p.name).join(' · '),country:/^[A-Z]{2}$/.test(code)?names.of(code):p.country,country_code:code,id:p.osm_id,latitude:f.geometry?.coordinates?.[1],longitude:f.geometry?.coordinates?.[0]};
     });
     const rows=[...(geo.value?.results||[]).slice(0,5),...places,...(geo.value?.results||[]).slice(5)];
     if(geo.status==='rejected'&&poi.status==='rejected')throw Error('offline');
     const seen=new Set();const items=rows.filter(x=>x.name&&x.country).filter(x=>{const k=normalize(x.name+'|'+x.admin1+'|'+x.country);if(seen.has(k))return false;seen.add(k);return true}).map(x=>({title:x.name,subtitle:[x.admin1,x.country].filter(Boolean).join(' · '),value:['homeSearchInput','exploresearch'].includes(el.id)?x.name:[x.name,x.admin1,x.country].filter(Boolean).join(', '),id:String(x.id),latitude:x.latitude,longitude:x.longitude,countryCode:x.country_code}));
     if(['homeSearchInput','exploresearch'].includes(el.id)){
      const local=[];
      for(const r of window.resorts||[]){
       for(const [name,detail] of [[r.city,[r.state,r.country].filter(Boolean).join(' · ')],[r.state,r.country],[r.country,'País'],[r.name,r.city]]){
        if(name&&normalize(name).startsWith(normalize(q))&&!local.some(x=>x.value===name&&x.subtitle===detail))local.push({title:name,value:name,subtitle:detail});
        if(local.length>=5)break;
       }
       if(local.length>=5)break;
      }
      items.push(...local);
     }
     render(items.sort((a,b)=>Number(normalize(b.title).startsWith(normalize(q)))-Number(normalize(a.title).startsWith(normalize(q)))).filter((x,i)=>items.findIndex(y=>y.value===x.value&&y.subtitle===x.subtitle)===i).slice(0,12),q);
    }
   }catch(e){if(e.name!=='AbortError')showStatus('Não foi possível carregar sugestões agora. Confira sua conexão e tente novamente.')}
  };
  el.addEventListener('input',()=>{selected=false;for(const k of ['placeId','latitude','longitude','countryCode'])delete el.dataset[k];controllers.get(el)?.abort();close(wrap);clearTimeout(timers.get(el));const t=setTimeout(search,260);timers.set(el,t)});
  // The results view restores focus after applying a filter. Do not reopen
  // suggestions on top of the action buttons for a query already applied.
  const offerSuggestions=()=>{
   if(el.id==='exploresearch'&&el.value===window.searchText)return;
   if(!el.dataset.placeId&&el.value.trim().length>=3)search();
  };
  el.addEventListener('focus',offerSuggestions);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){clearTimeout(timers.get(el));controllers.get(el)?.abort();close(wrap)};if(e.key==='ArrowDown'&&menu.classList.contains('open')){e.preventDefault();menu.querySelector('button')?.focus()}});
  if(document.activeElement===el)offerSuggestions();
  wrap.addEventListener('focusout',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement)){controllers.get(el)?.abort();clearTimeout(timers.get(el));close(wrap)}},120));
 }
 function scan(root=document){root.querySelectorAll(citySelector).forEach(el=>setup(el,'city'));root.querySelectorAll(countrySelector).forEach(el=>setup(el,'country'))}
 scan();new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches?.(citySelector))setup(n,'city');if(n.matches?.(countrySelector))setup(n,'country');scan(n)}}))).observe(document.body,{childList:true,subtree:true});
})();