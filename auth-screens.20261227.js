function strongPass(p){return p.length>=8&&/[A-Z]/.test(p)&&/[a-z]/.test(p)&&/[0-9]/.test(p)&&/[^A-Za-z0-9]/.test(p)}
async function authRequest(promise){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('A conexão com o serviço de login demorou mais de 15 segundos. Verifique sua internet e tente novamente.')),15000)})])}finally{clearTimeout(timer)}}
export async function authSubmit(e){e.preventDefault();const button=$('authsubmit'),email=$('authemail').value.trim().toLowerCase(),password=$('authpass').value;if(button.disabled)return;if(!email){authMsg('Informe seu e-mail.');$('authemail').focus();return}if(!password){authMsg('Informe sua senha.');$('authpass').focus();return}authMsg('Conectando ao SwapStay…');button.disabled=true;button.textContent='Conectando…';startLoading('Autenticando…','Validando seus dados de acesso');try{if(!window.supabase)throw new Error('O serviço de autenticação não carregou. Atualize a página e tente novamente.');if(authMode==='signup'){if(!$('termsAccepted').checked)throw new Error('Para criar sua conta, é necessário aceitar os Termos de Uso e confirmar que leu a Política de Privacidade.');if(!strongPass(password))throw new Error('Use uma senha com 8+ caracteres, maiúscula, minúscula, número e símbolo.');const signupLocation=$('authform'),signupCity=signupLocation.querySelector('[name=city]')?.value.trim()||'',signupState=signupLocation.querySelector('[name=state]')?.value.trim()||'',signupCountry=signupLocation.querySelector('[name=country]')?.value.trim()||'Brasil';const username=String($('authusername').value||'').trim().replace(/^@/,'').toLowerCase(),fullName=String($('authname')?.value||'').trim()||username;if(!/^[a-z0-9._]{3,30}$/.test(username))throw new Error('Crie um @ com 3 a 30 caracteres: letras, números, ponto ou underline.');const taken=await sb.from('profiles').select('id').ilike('username',username).limit(1);if(taken.error)throw taken.error;if(taken.data?.length)throw new Error('Esse @ já está em uso. Escolha outro.');const r=await authRequest(sb.auth.signUp({email,password,options:{data:{full_name:fullName,username,city:signupCity,state:signupState,country:signupCountry,terms_accepted:true,privacy_acknowledged:true,terms_version:'swapstay-terms-draft-2026-12-26',privacy_version:'swapstay-privacy-draft-2026-12-26',consent_accepted_at:new Date().toISOString(),personalization_consent:$('personalizationConsent').checked,marketing_consent:$('marketingConsent').checked,marketing_channels:$('marketingConsent').checked?['email']:[]}}}));if(r.error){if(r.error.code==='23505'||/profiles_username_(unique_lower|key)|duplicate key/i.test(r.error.message||''))throw new Error('Esse @ acabou de ser escolhido por outra pessoa. Tente outro nome de usuário.');if(/already registered|user already exists|email.*exists/i.test(r.error.message||''))throw new Error('Não foi possível concluir o cadastro com esses dados. Entre na conta existente ou recupere seu acesso.');throw r.error;}if(!r.data.session)throw new Error('Sua solicitação foi recebida. Se o endereço já estiver cadastrado, entre na conta existente ou recupere sua senha. Caso seja um novo cadastro, confira seu e-mail para concluir a confirmação.');if(r.data.user){const pr=await sb.from('profiles').update({full_name:fullName,username,city:signupCity,state:signupState,country:signupCountry}).eq('id',r.data.user.id).select('id').maybeSingle();if(pr.error)console.warn('Não foi possível gravar a localização inicial do perfil:',pr.error)}authMsg('Conta criada. Entrando…')}else{const r=await authRequest(sb.auth.signInWithPassword({email,password}));if(r.error){const message=r.error.message?.toLowerCase()||'';if(message.includes('email not confirmed'))throw new Error('Esta conta ainda precisa ser confirmada no Supabase.');if(message.includes('invalid login credentials'))throw new Error('E-mail ou senha incorretos. Confira os dados ou use “Esqueci minha senha”.');throw r.error}}await boot()}catch(e){console.error('Falha no login SwapStay:',e);const message=e?.message||'Falha de autenticação. Tente novamente.';authMsg(/failed to fetch|network|fetch/i.test(message)?'Não foi possível conectar ao servidor de login. Confira sua internet ou tente novamente em instantes.':message)}finally{button.disabled=false;button.textContent=authMode==='signup'?'Criar conta':'Entrar';finishLoading()}}


export async function savePassword(owner){
 const field=$('newpassword'),password=field.value;
 if(!owner||!strongPass(password)){
  authMsg($('resetHint').textContent);field.focus();return false;
 }
 authMsg(recoveryText('Salvando…','Saving…','Guardando…'),true);
 const {data,error}=await sb.auth.updateUser({password});
 if(error){
  const same=error.code==='same_password';
  authMsg(same?recoveryText('Escolha uma senha diferente da atual.','Choose a different password.','Elige una contraseña diferente de la actual.'):
   recoveryText('Não foi possível salvar. Verifique a senha ou solicite um novo link.',
    'Could not save. Check the password or request a new link.','No se pudo guardar. Revisa la contraseña o solicita otro enlace.'));
  field.focus();return false;
 }
 if(data?.user?.id!==owner)throw new Error('Recovery session changed');
 return true;
}
// The auth module owns these buttons, including the wait after a successful
// request. The global click handler must never re-enable them prematurely.
function recoveryText(pt,en,es){
 return ({pt,en,es})[appLanguage]||pt;
}
function retryDelay(error){
 const message=String(error?.message||'');
 if(Number(error?.status)!==429&&!/rate.limit|security purposes|429/i.test(message))return 0;
 const seconds=Number(message.match(/(\d+)\s*(?:seconds?|segundos?)/i)?.[1]);
 return seconds>0&&seconds<=3600?seconds:60;
}
function holdRequest(button,seconds,initial){
 const until=Date.now()+seconds*1000;
 button.disabled=true;
 const tick=()=>{
  const left=Math.ceil((until-Date.now())/1000);
  if(!button.isConnected)return;
  if(left<=0){button.textContent=initial;button.disabled=false;return}
  button.textContent=recoveryText('Aguarde ','Wait ','Espera ')+left+'s';
  setTimeout(tick,1000);
 };
 tick();
}
async function sendOnce(button,request,onSuccess){
 if(!button||button.disabled)return;
 const label=button.textContent;
 button.disabled=true;button.setAttribute('aria-busy','true');
 button.textContent=recoveryText('Enviando…','Sending…','Enviando…');
 let wait=0;
 try{
  const result=await authRequest(request());
  if(result.error)throw result.error;
  wait=60;onSuccess();
 }catch(error){
  wait=retryDelay(error);
  authMsg(wait?recoveryText('Aguarde '+wait+' segundos antes de pedir outro envio.','Please wait '+wait+' seconds before trying again.','Espera '+wait+' segundos para volver a intentarlo.'):
   recoveryText('Não foi possível confirmar o envio. Verifique sua conexão e tente novamente.','We could not confirm delivery. Check your connection and try again.','No pudimos confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.'));
 }finally{
  button.removeAttribute('aria-busy');
  if(wait)holdRequest(button,wait,label);
  else{button.disabled=false;button.textContent=label}
 }
}
export async function forgot(){
 const field=$('authemail'),email=field.value.trim().toLowerCase();
 if(!email||!field.checkValidity()){
  authMsg(recoveryText('Digite um e-mail válido para recuperar sua senha.','Enter a valid email address to reset your password.','Escribe un correo válido para recuperar tu contraseña.'));
  field.focus();return;
 }
 await sendOnce($('forgot'),()=>requestPasswordReset(email),()=>{
  authMsg(recoveryText('Se houver uma conta com esse e-mail, você receberá o link para criar uma nova senha. Confira também o spam.','If this email matches an account, you will receive a reset link. Check your spam folder too.','Si hay una cuenta con ese correo, recibirás un enlace para restablecer tu contraseña. Revisa también el correo no deseado.'),true);
 });
}
export async function oauth(provider){authMsg('Abrindo login '+provider+'...');try{const r=await sb.auth.signInWithOAuth({provider,options:{redirectTo:location.href.split('#')[0]}});if(r.error)throw r.error}catch(e){authMsg(e.message||'Não foi possível iniciar o login social. Confira a configuração do provedor no Supabase.')}}
export async function sendOtp(){
 const phone=$('phone'),channel=$('phonechannel');
 if(!phone||phone.disabled||!channel||channel.disabled)return;
 const number=phone.value.trim();
 if(!/^\+\d{10,15}$/.test(number)){authMsg('Informe o telefone no formato internacional, exemplo +5585999999999.');return}
 await sendOnce($('sendotp'),()=>sb.auth.signInWithOtp({phone:number,options:{channel:channel.value}}),()=>{
  if(phone.value.trim()!==number)return;
  $('otpwrap').classList.remove('hidden');
  authMsg(recoveryText('Confira o código no seu celular.','Check your phone for the code.','Consulta el código en tu teléfono.'));
 });
}
export async function verifyOtp(){if($('phone')?.disabled)return;const phone=$('phone').value.trim(),token=$('otp').value.trim();if(!token){authMsg('Digite o código recebido.');return}try{const r=await sb.auth.verifyOtp({phone,token,type:'sms'});if(r.error)throw r.error;authMsg('Telefone confirmado. Entrando...');await boot()}catch(e){authMsg(e.message||'Código inválido ou expirado.')}}

export async function onboardingPage(){
 page='onboarding';
 $('main').innerHTML='<section class="onboarding-shell"><div class="onboarding-intro"><span class="home-overline">BEM-VINDO AO SWAPSTAY</span><h1>Vamos preparar seu perfil</h1><p>Seu perfil começa agora. Você pode completar seus dados e cadastrar sua hospedagem depois.</p></div><form id="onboardingForm" class="onboarding-card"><label class="label">Como você vai usar o SwapStay?</label><select class="input" id="onboardRole"><option value="traveler">Viajante</option><option value="host">Anfitrião</option><option value="both">Ambos</option></select><div id="onboardHostFields" class="hidden"><div class="divider"></div><h2>Sua primeira propriedade</h2><label class="label">Tipo</label><select class="input" id="onboardPropertyType"><option value="multiproperty">Multipropriedade / time share</option><option value="room">Quarto</option><option value="house">Casa / apartamento</option><option value="hotel">Hotel / resort</option><option value="inn">Pousada</option></select><label class="label">Nome</label><input class="input" id="onboardPropertyTitle" maxlength="120"><label class="label">Descrição</label><textarea class="input" id="onboardPropertyDescription" maxlength="1500" rows="3" placeholder="Descreva a estrutura, capacidade e diferenciais"></textarea><label class="label">Endereço</label><input class="input" id="onboardAddress" maxlength="240"><div class="formgrid"><div><label class="label">Cidade</label><input class="input" id="onboardCity" maxlength="80"></div><div><label class="label">Estado / região</label><input class="input" id="onboardState" maxlength="80"></div></div><label class="label">País</label><input class="input" id="onboardCountry" value="Brasil" maxlength="80"><label class="label">Vincular a um resort do catálogo (opcional)</label><select class="input" id="onboardResort"><option value="">Não vincular a um resort</option>'+(resorts||[]).filter(r=>r.is_catalog).map(r=>'<option value="'+r.id+'">'+esc(r.name+' · '+[r.city,r.country].filter(Boolean).join(', '))+'</option>').join('')+'</select><div class="formgrid"><div><label class="label">Latitude (opcional)</label><input class="input" id="onboardLat" type="number" step="any" min="-90" max="90"></div><div><label class="label">Longitude (opcional)</label><input class="input" id="onboardLng" type="number" step="any" min="-180" max="180"></div></div><button type="button" class="btn light sm" id="onboardUseLocation">Usar localização deste dispositivo</button><label class="label">Fotos</label><input class="input" id="onboardPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple><small class="muted">Fotos são opcionais nesta etapa. Você pode adicionar imagens ao publicar sua hospedagem.</small></div><p class="muted small">A verificação de identidade poderá ser solicitada posteriormente, quando necessária para uma operação.</p><div id="onboardError" class="auth-feedback" role="alert"></div><button class="btn blue block" id="onboardSubmit" type="submit">Concluir cadastro</button></form></section>';
 const form=$('onboardingForm'),role=$('onboardRole'),host=$('onboardHostFields');
 const picker=$('onboardPropertyType');
 void import('./stays.js?v=20270102-global-v41').then(async m=>{
  const types=await m.getTypes(sb);
  if(!types.length||!picker?.isConnected)return;
  const old=picker.value;picker.innerHTML=m.typeOptions(types,appLanguage,esc);picker.value=old;
 }).catch(()=>{});
 role.addEventListener('change',()=>host.classList.toggle('hidden',role.value==='traveler'));

 wireDeviceLocation();
 const submitOnboarding=async e=>{
  e?.preventDefault?.();
  const b=$('onboardSubmit'),errorBox=$('onboardError');
  const fail=m=>{errorBox.textContent=m;errorBox.classList.remove('success');};
  const status=m=>{errorBox.textContent=m;errorBox.classList.add('success');};
  const wantsHost=role.value!=='traveler';
  if(b.dataset.busy==='1')return;
  const propertyReady=wantsHost&&['onboardPropertyTitle','onboardAddress','onboardCity'].every(id=>$(id).value.trim());
  const files=[...($('onboardPhotos').files||[])];
  if(files.length>8||files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)){fail('Envie até 8 imagens JPG, PNG ou WebP de no máximo 8 MB cada.');return;}
  const shouldCreateProperty=propertyReady&&files.length>0;
  const lat=$('onboardLat')?.value.trim(),lng=$('onboardLng')?.value.trim();
  if(wantsHost&&((lat&&!lng)||(!lat&&lng))){fail('Informe latitude e longitude juntas.');return;}
  if(wantsHost&&lat&&(!Number.isFinite(+lat)||!Number.isFinite(+lng)||Math.abs(+lat)>90||Math.abs(+lng)>180)){fail('Confira a latitude e a longitude.');return;}
  b.dataset.busy='1';b.disabled=true;b.textContent='Concluindo…';status('Validando sua sessão…');
  const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(new Error('A operação demorou mais que o esperado. Verifique sua conexão e tente novamente.')),ms));
  try{
   const run=async(promise,label)=>{status(label);return await Promise.race([promise,timeout(25000)]);};
   const sessionResult=await run(sb.auth.getSession(),'Conferindo sua conta…');
   if(sessionResult.error)throw sessionResult.error;
   const activeUser=sessionResult.data.session?.user;
   if(!activeUser)throw new Error('Sua sessão expirou. Entre novamente para concluir o cadastro.');
   user=activeUser;
   const roles=role.value==='both'?['traveler','host']:role.value==='host'?['host']:['traveler'];
   if(shouldCreateProperty){
    const urls=[];
    for(let index=0;index<files.length;index++){
     const file=files[index];status('Enviando foto '+(index+1)+' de '+files.length+'…');
     const safe=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'-').slice(-80);
     const path=user.id+'/host-properties/'+crypto.randomUUID()+'-'+safe;
     const up=await run(sb.storage.from('listing-images').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type}),'Enviando fotos da propriedade…');
     if(up.error)throw up.error;
     urls.push(sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
    }
    const prop=await run(sb.from('host_properties').insert({owner_id:user.id,property_type:$('onboardPropertyType').value,title:$('onboardPropertyTitle').value.trim(),description:$('onboardPropertyDescription').value.trim()||null,address:$('onboardAddress').value.trim(),city:$('onboardCity').value.trim(),state:$('onboardState').value.trim()||null,country:$('onboardCountry').value.trim(),latitude:lat?Number(lat):null,longitude:lng?Number(lng):null,resort_id:$('onboardResort')?.value||null,photo_urls:urls,publication_status:'published'}),'Salvando sua propriedade…');
    if(prop.error)throw prop.error;
   }
   const done=await run(sb.rpc('complete_my_onboarding',{p_roles:roles}),'Finalizando seu perfil…');
   if(done.error)throw done.error;
   if(done.data!==true)throw new Error('O banco não confirmou a conclusão do cadastro.');
   profile={...(profile||{}),id:user.id,account_roles:roles,onboarding_completed:true};
   try{
    const fresh=await run(sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at,updated_at').eq('id',user.id).single(),'Abrindo sua página inicial…');
    if(!fresh.error&&fresh.data)profile={...profile,...fresh.data};
   }catch(profileReadError){console.warn('Perfil concluído; leitura complementar pendente:',profileReadError);}
   try{await loadBase();}catch(dataError){console.warn('Cadastro concluído; dados complementares serão carregados depois:',dataError);}
   try{await initNotificationRealtime();}catch(notificationError){console.warn('Notificações serão iniciadas depois:',notificationError);}
   toast(shouldCreateProperty?'Cadastro concluído! Sua propriedade foi enviada.':wantsHost?'Perfil de anfitrião criado. Você pode cadastrar a propriedade depois.':'Cadastro concluído! Bem-vindo ao SwapStay.');
   status('Cadastro concluído! Abrindo a página inicial…');
   try{await go('home');}catch(navError){console.error('Falha na navegação pós-cadastro:',navError);page='home';$('main').innerHTML='<section class="card"><h2>Cadastro concluído!</h2><p>Seu perfil foi salvo. Clique abaixo para entrar no SwapStay.</p><button class="btn blue" id="onboardingGoHome" type="button">Ir para a página inicial</button></section>';$('onboardingGoHome')?.addEventListener('click',()=>go('home'));}
  }catch(error){
   console.error('Onboarding SwapStay:',error);
   const code=error?.code||'',message=String(error?.message||''),lower=message.toLowerCase();
   fail(lower.includes('authentication_required')||lower.includes('sessão expirou')?'Sua sessão expirou. Entre novamente para concluir o cadastro.':
    code==='42501'||lower.includes('permission denied')?'O banco bloqueou a gravação dos dados. A equipe técnica precisa revisar as permissões.':
    message.length<220?message:'Não foi possível concluir agora. Tente novamente em instantes.');
  }finally{delete b.dataset.busy;b.disabled=false;b.textContent='Concluir cadastro';}
 };
 wireLocationFields(form);
 form.addEventListener('submit',submitOnboarding);
 $('onboardSubmit').addEventListener('click',e=>{e.preventDefault();submitOnboarding(e);});
}

function wireDeviceLocation(){
 const locate=$('onboardUseLocation');
 locate?.addEventListener('click',()=>{
  const lat=$('onboardLat'),lng=$('onboardLng'),city=$('onboardCity');
  const reset=()=>{locate.disabled=false;locate.textContent='Usar localização deste dispositivo'};
  const manual=error=>{
   reset();
   const reason=({1:'Permissão de localização negada.',2:'Localização indisponível.',3:'Tempo de localização esgotado.'})[error?.code]||'Localização indisponível.';
   toast(reason+' Informe cidade, estado e país manualmente. As coordenadas são opcionais.');
   city?.focus();
  };
  try{
   if(!navigator.geolocation)return manual();
   locate.disabled=true;locate.textContent='Obtendo localização…';
   const previous=[lat.value,lng.value];
   navigator.geolocation.getCurrentPosition(({coords})=>{
    reset();
    if(!locate.isConnected||lat.value!==previous[0]||lng.value!==previous[1])return;
    lat.value=coords.latitude.toFixed(6);lng.value=coords.longitude.toFixed(6);
    locate.textContent='Coordenadas preenchidas';
   },manual,{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  }catch{manual()}
 });
}
