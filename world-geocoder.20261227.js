(()=>{
 if(window.__swapstayWorldGeocoder)return;window.__swapstayWorldGeocoder=true;
 const citySelector='#homeSearchInput,#exploresearch,#onboardCity,#profileCity,#quickpostlocation,input[name="city"],input[name="location"]';
 const countrySelector='#onboardCountry,#profileCountry,input[name="country"]';
 const timers=new WeakMap(),controllers=new WeakMap();
 const normalize=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function close(w){const m=w?.querySelector('.world-place-menu');if(m)m.classList.remove('open')}
 function setup(el,type){
  if(!el||el.dataset.worldGeocoder==='1'||el.type==='hidden')return;
  el.dataset.worldGeocoder='1';el.setAttribute('autocomplete','off');el.setAttribute('aria-autocomplete','list');
  const parent=el.parentElement;if(!parent)return;
  const wrap=document.createElement('div');wrap.className='world-place-wrap';
  parent.insertBefore(wrap,el);wrap.appendChild(el);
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
     el.value=item.value;el.dataset.placeId=item.id||'';el.dataset.latitude=item.latitude??'';el.dataset.longitude=item.longitude??'';el.dataset.countryCode=item.countryCode||'';
     el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));close(wrap);el.focus();
    });menu.appendChild(b);
   });
   const credit=document.createElement('div');credit.className='world-place-credit';credit.textContent=type==='country'?'Países · REST Countries':'Sugestões globais · dados GeoNames via Open-Meteo';menu.appendChild(credit);menu.classList.add('open');
  };
  const search=async()=>{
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
     const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw new Error('geocoding unavailable');
     const data=await response.json();const rows=data.results||[];
     const seen=new Set();const items=rows.filter(x=>x.name&&x.country).filter(x=>{const k=normalize(x.name+'|'+x.admin1+'|'+x.country);if(seen.has(k))return false;seen.add(k);return true}).map(x=>({title:x.name,subtitle:[x.admin1,x.country].filter(Boolean).join(' · '),value:[x.name,x.admin1,x.country].filter(Boolean).join(', '),id:String(x.id),latitude:x.latitude,longitude:x.longitude,countryCode:x.country_code}));
     render(items,q);
    }
   }catch(e){if(e.name!=='AbortError')showStatus('Não foi possível carregar sugestões agora. Confira sua conexão e tente novamente.')}
  };
  el.addEventListener('input',()=>{clearTimeout(timers.get(el));const t=setTimeout(search,260);timers.set(el,t)});
  el.addEventListener('focus',()=>{if(el.value.trim().length>=3)search()});
  el.addEventListener('keydown',e=>{if(e.key==='Escape')close(wrap);if(e.key==='ArrowDown'&&menu.classList.contains('open')){e.preventDefault();menu.querySelector('button')?.focus()}});
  if(document.activeElement===el&&el.value.trim().length>=3)search();
  document.addEventListener('click',e=>{if(!wrap.contains(e.target))close(wrap)});
 }
 function scan(root=document){root.querySelectorAll(citySelector).forEach(el=>setup(el,'city'));root.querySelectorAll(countrySelector).forEach(el=>setup(el,'country'))}
 scan();new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches?.(citySelector))setup(n,'city');if(n.matches?.(countrySelector))setup(n,'country');scan(n)}}))).observe(document.body,{childList:true,subtree:true});
})();