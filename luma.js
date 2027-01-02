export function initLuma({sb,toast,getUser,getLanguage}) {
  let user=getUser();
  let appLanguage=getLanguage();
  const $=id=>document.getElementById(id);
  const aiLaunch=$('swapAiLauncher');
  if(!aiLaunch) throw new Error('Luma launcher was not found.');
const aiCopy={
pt:{open:"Conversar com a Luma",sub:"Sua companhia de viagens na SwapStay",welcome:"Oi! 👋 Eu sou a Luma, sua Personal Travel aqui no SwapStay. Quero descobrir o seu jeito de viajar para encontrar experiências que tenham a sua cara. Para começar: você é mais do time praia e mar ou friozinho e montanha? ❤️",placeholder:"Pode me contar o que está planejando…",send:"Enviar",newChat:"Nova conversa",thinking:"A Luma está pensando…",login:"Entre na sua conta para conversar com a Luma.",setup:"Falta configurar a chave do Gemini no Supabase.",setupLink:"Configurar IA",suggestions:["Praia e mar 🌊","Frio e montanha 🏔️","Meu destino dos sonhos é…"]},
en:{open:"Chat with Luma",sub:"Your travel companion at SwapStay",welcome:"Hey! 👋 I'm Luma, your travel companion here. Tell me, do you already have a destination in mind, or shall we explore some ideas?",placeholder:"Tell me what you're planning…",send:"Send",newChat:"New chat",thinking:"Luma is thinking…",login:"Sign in to chat with Luma.",setup:"The Gemini key still needs to be configured in Supabase.",setupLink:"Configure AI",suggestions:["Help me find a stay","How does an exchange work?","Help me plan a trip"]},
es:{open:"Hablar con Luma",sub:"Tu compañera de viajes en SwapStay",welcome:"¡Hola! 👋 Soy Luma, tu compañera de viajes aquí. Cuéntame: ¿ya tienes un destino en mente o exploramos algunas ideas?",placeholder:"Cuéntame qué estás planeando…",send:"Enviar",newChat:"Nueva conversación",thinking:"Luma está pensando…",login:"Inicia sesión para hablar con Luma.",setup:"Falta configurar la clave de Gemini en Supabase.",setupLink:"Configurar IA",suggestions:["Quiero encontrar alojamiento","¿Cómo funciona un intercambio?","Ayúdame a planificar un viaje"]}};
let aiConversation=null,aiLoadedUser=null,aiBusy=false,aiVisitorHistory=(()=>{try{const saved=JSON.parse(sessionStorage.getItem('swapstay_luma_visitor_history')||'[]');return Array.isArray(saved)?saved.slice(-20):[]}catch(_){return []}})();
let visitorSession=null,aiGeneration=0,departTimer;
function visitorId(){
 if(!visitorSession){
  try{visitorSession=sessionStorage.getItem('swapstay_luma_visitor_session')}catch{}
  if(!visitorSession){
   visitorSession=window.crypto?.randomUUID?.()||('visitor_'+Date.now()+'_'+Math.random().toString(36).slice(2));
   try{sessionStorage.setItem('swapstay_luma_visitor_session',visitorSession)}catch{}
  }
 }
 return visitorSession;
}
function activeChatView(){
 const generation=aiGeneration,owner=user?.id;
 return ()=>generation===aiGeneration&&owner===getUser()?.id&&!window.__ssSignedOut;
}
function stopInput(){
 const mic=aiRecognition;
 aiRecognition=null;
 if(mic){
  mic.onstart=mic.onresult=mic.onerror=mic.onend=null;
  try{mic.abort()}catch{}
  aiMicState(false);
 }
 aiInput.placeholder=aiLang().placeholder;
}
function resetConversation(){
 aiGeneration++;
 aiConversation=null;aiVisitorHistory=[];visitorSession=null;
 try{
  sessionStorage.removeItem('swapstay_luma_visitor_history');
  sessionStorage.removeItem('swapstay_luma_visitor_session');
 }catch{}
 stopInput();lumaClearMoodTimers();clearTimeout(lumaIdlePoseTimer);
 if(aiPanel.classList.contains('speaking'))window.speechSynthesis?.cancel();
 lumaStopSpeaking();aiBusySet(false);
 aiInput.value='';aiMsgs.replaceChildren();
 aiPanel.classList.remove('thinking','waiting-long','idle','yawning');
}
function resetIdentity(){
 clearTimeout(departTimer);
 resetConversation();
 aiLoadedUser=null;user=null;aiSpeakEnabled=false;
 $('swapAiVoice').classList.remove('active');$('swapAiVoice').setAttribute('aria-pressed','false');
 aiPanel.classList.remove('open','departing');
 $('swapAiEnd').disabled=false;aiLaunch.setAttribute('aria-expanded','false');
}
const aiCss=document.createElement('style');aiCss.textContent=`
#swapAiPanel{width:min(760px,calc(100vw - 40px));height:min(690px,calc(100dvh - 110px));flex-direction:row}
#swapAiStage{position:relative;flex:0 0 238px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px;overflow:hidden;background:radial-gradient(ellipse at 50% 32%,#284879 0,#12284c 47%,#071735 100%);color:#fff;padding:22px 16px}
#swapAiStage:before,#swapAiStage:after{content:"";position:absolute;border:1px solid #ffffff13;border-radius:50%;width:250px;height:250px;top:76px;left:-95px;pointer-events:none}
#swapAiStage:after{width:320px;height:320px;top:auto;left:auto;right:-190px;bottom:-135px}
#swapAiStage .luma-orbit{position:relative;width:196px;height:280px;display:flex;align-items:flex-end;justify-content:center;z-index:1;filter:drop-shadow(0 18px 25px #020b1c70);animation:lumaFloat 4s ease-in-out infinite}
#swapAiStage .luma-orbit img{width:100%;height:100%;object-fit:contain;object-position:center bottom;transition:opacity .12s ease,transform .32s cubic-bezier(.2,.8,.2,1);will-change:opacity,transform}
#swapAiPanel[data-luma-pose="thinking"] #swapAiStage .luma-orbit>img{transform:translateY(4px) scale(1.035)}
#swapAiPanel[data-luma-pose="curious"] #swapAiStage .luma-orbit>img{transform:translateY(-2px) scale(1.045)}
#swapAiPanel[data-luma-pose="offer"] #swapAiStage .luma-orbit>img{transform:translateX(5px) scale(1.02)}
#swapAiPanel[data-luma-pose="wave"] #swapAiStage .luma-orbit>img{animation:lumaPoseWelcome .85s ease-out}
#swapAiPanel[data-luma-pose="blowkiss"] #swapAiStage .luma-orbit>img{animation:lumaPoseWarm .9s ease-out}
@keyframes lumaPoseWelcome{0%{transform:translateY(7px) rotate(-2deg)}45%{transform:translateY(-5px) rotate(1.2deg)}100%{transform:translateY(0) rotate(0)}}
@keyframes lumaPoseWarm{0%{transform:scale(.97)}45%{transform:scale(1.04) rotate(-1deg)}100%{transform:scale(1)}}
#swapAiStage .luma-orbit{animation:lumaBodyMotion 5.8s ease-in-out infinite;transform-origin:50% 82%}
#swapAiStage .luma-orbit>img:not(.luma-face-motion){filter:drop-shadow(0 2px 2px #07173518)}
#swapAiStage .luma-glow{animation:lumaGlow 5.8s ease-in-out infinite}
@keyframes lumaBodyMotion{0%,100%{transform:translate3d(0,0,0) rotate(0)}24%{transform:translate3d(-2px,-4px,0) rotate(-.7deg)}52%{transform:translate3d(1px,-7px,0) rotate(.5deg)}78%{transform:translate3d(2px,-2px,0) rotate(.8deg)}}
@keyframes lumaGlow{0%,100%{opacity:.55;transform:scaleX(.92)}50%{opacity:1;transform:scaleX(1.08)}}
#swapAiPanel.thinking #swapAiStage .luma-orbit{animation-duration:2.8s}
@media(prefers-reduced-motion:reduce){#swapAiStage .luma-orbit,#swapAiStage .luma-face-motion,#swapAiStage .luma-glow{animation:none!important}}
#swapAiStage .luma-glow{position:absolute;width:165px;height:28px;border-radius:50%;background:#91b9ff32;filter:blur(15px);bottom:3px}
#swapAiStage .luma-caption{text-align:center;z-index:2;display:grid;gap:5px}
#swapAiStage .luma-caption strong{font-size:17px;letter-spacing:.2px}
#swapAiStage .luma-caption span{font-size:11px;color:#c9d9f5;line-height:1.45}
#swapAiStage .luma-status{display:inline-flex;align-items:center;gap:6px;justify-self:center;border:1px solid #ffffff24;border-radius:99px;padding:5px 9px;color:#d8e8ff;font-size:10px}
#swapAiStage .luma-status:before{content:"";width:6px;height:6px;border-radius:50%;background:#71e1b1;box-shadow:0 0 9px #71e1b1}
#swapAiStage .luma-suitcase{position:absolute;z-index:3;bottom:66px;left:calc(50% + 54px);width:38px;height:46px;opacity:0;transform:translate(-8px,5px) rotate(-8deg);filter:drop-shadow(0 6px 5px #0005)}
#swapAiStage .luma-suitcase svg{width:100%;height:100%}
#swapAiPanel .swap-ai-chat{min-width:0;min-height:0;flex:1;display:flex;flex-direction:column;background:#fff}
#swapAiPanel #swapAiHeader{flex:none}
#swapAiPanel #swapAiTools{flex:none}
#swapAiPanel #swapAiMessages{min-height:0}
#swapAiPanel #swapAiComposer{flex:none}
#swapAiTools .ai-tool-actions{display:flex;align-items:center;gap:7px}
#swapAiEnd{border:1px solid #e4e8f1;background:#fff;border-radius:9px;color:#52617d;font-size:11px;font-weight:750;padding:7px 9px}
@keyframes lumaFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes lumaDepart{0%{transform:translateX(0) translateY(0) scale(1);opacity:1}55%{transform:translateX(78px) translateY(-3px) scale(.97);opacity:1}100%{transform:translateX(260px) translateY(12px) scale(.88);opacity:0}}
@keyframes lumaCaseDepart{0%{opacity:0;transform:translate(-8px,5px) rotate(-8deg)}15%{opacity:1}100%{opacity:1;transform:translate(215px,9px) rotate(9deg)}}
#swapAiPanel.departing #swapAiStage .luma-orbit{animation:lumaDepart .82s cubic-bezier(.45,0,.7,.4) forwards}
#swapAiPanel.departing #swapAiStage .luma-suitcase{animation:lumaCaseDepart .82s ease-in forwards}
#swapAiPanel.departing #swapAiStage .luma-caption{opacity:0;transition:opacity .25s ease}
#swapAiLauncher{position:fixed;right:22px;bottom:24px;z-index:75;border:0;border-radius:999px;background:linear-gradient(135deg,#071735,#334b87);color:#fff;padding:7px 17px 7px 8px;display:flex;gap:10px;align-items:center;font-weight:850;box-shadow:0 12px 34px #101b3640}
#swapAiLauncher img{width:43px;height:43px;border-radius:50%;object-fit:cover;border:2px solid #ffffffaa}
#swapAiPanel{position:fixed;z-index:80;right:20px;bottom:82px;width:min(420px,calc(100vw - 28px));height:min(650px,calc(100dvh - 115px));background:#fff;border:1px solid #e5e8f2;border-radius:22px;box-shadow:0 24px 80px #101b3640;display:none;overflow:hidden;flex-direction:column;color:#17213a}
#swapAiPanel.open{display:flex;flex-direction:row}#swapAiHeader{background:linear-gradient(120deg,#071735,#304778);color:white;padding:14px 17px;display:flex;align-items:center;gap:12px}
#swapAiHeader .mark{width:52px;height:52px;border-radius:50%;overflow:hidden;border:2px solid #ffffff80;flex:none}
#swapAiHeader .mark img{width:100%;height:100%;object-fit:cover}
#swapAiHeader .copy{flex:1}#swapAiHeader strong{display:block;font-size:15px}#swapAiHeader small{display:block;color:#d9defc;font-size:11px;margin-top:3px}
#swapAiHeader button{border:0;background:#ffffff18;color:white;border-radius:9px;width:34px;height:34px;font-size:20px}
#swapAiTools{padding:9px 13px;border-bottom:1px solid #edf0f6;display:flex;justify-content:space-between;align-items:center}
#swapAiTools button{border:0;background:transparent;color:#5965e8;font-size:12px;font-weight:800;padding:7px}
#swapAiMessages{flex:1;overflow:auto;padding:15px;background:#fbfcff;display:flex;flex-direction:column;gap:11px}
.swap-ai-hero{display:flex;align-items:center;gap:13px;padding:12px;border-radius:17px;background:linear-gradient(120deg,#071735,#304778);color:#fff;box-shadow:0 8px 22px #07173520}
.swap-ai-hero img{display:block!important;visibility:visible!important;opacity:1!important;width:76px!important;height:76px!important;min-width:76px;object-fit:cover;border-radius:50%;border:3px solid #ffffffcc;background:#243d70}
.swap-ai-hero-copy{display:flex;flex-direction:column;gap:5px}.swap-ai-hero-copy strong{font-size:15px}.swap-ai-hero-copy span{font-size:12px;line-height:1.45;color:#e3eaff}
#swapAiLauncher img,#swapAiHeader .mark img{display:block!important;visibility:visible!important;opacity:1!important}
.swap-ai-msg{max-width:88%;padding:11px 13px;border-radius:15px;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.swap-ai-msg.assistant{align-self:flex-start;background:#f0f2fb;border:1px solid #e7e9f5;border-bottom-left-radius:5px}
.swap-ai-msg.user{align-self:flex-end;background:#e7eaff;color:#202d70;border-bottom-right-radius:5px}
.swap-ai-suggestions{display:flex;flex-direction:column;gap:7px;margin-top:5px}
.swap-ai-suggestions button{border:1px solid #dfe3f4;border-radius:12px;background:#fff;color:#3d4a99;text-align:left;padding:9px 11px;font-size:12px;font-weight:750}
#swapAiComposer{padding:12px;border-top:1px solid #edf0f6;background:white}#swapAiComposer textarea{resize:none;min-height:44px;max-height:110px;font-size:14px;border-radius:13px}
#swapAiComposer .compose{display:flex;align-items:center;gap:8px;margin-top:8px}
#swapAiVoice,#swapAiMic{border:1px solid #dce2f1;background:#fff;border-radius:12px;padding:9px 10px;min-width:42px;min-height:42px}#swapAiVoice.active{background:#e9edff;border-color:#6676d8}#swapAiMic.swap-ai-record{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:92px;padding:10px 14px;border:1px solid #cbd5ea;background:#f5f7fc;color:#23365b;font-size:13px;font-weight:800;touch-action:manipulation;cursor:pointer}#swapAiMic .swap-ai-record-icon{font-size:17px;line-height:1}#swapAiMic .swap-ai-record-label{white-space:nowrap}#swapAiMic.listening{background:#fff0f0;border:1px solid #e34f5f;color:#b42332;animation:swapAiPulse 1.1s infinite}#swapAiMic.listening .swap-ai-record-icon{animation:swapAiRecordDot .8s infinite alternate}@keyframes swapAiRecordDot{to{transform:scale(1.22)}}@keyframes swapAiPulse{50%{box-shadow:0 0 0 5px #dc626233}}.swap-ai-msg.assistant{position:relative;padding-right:42px}.swap-ai-speak{position:absolute;right:7px;bottom:6px;border:0;background:transparent;color:#5365b7;padding:5px;border-radius:8px}#swapAiSend{border:0;border-radius:11px;background:#5965e8;color:white;padding:10px 16px;font-weight:850}#swapAiSend:disabled{opacity:.5}
.swap-ai-offers{display:flex;flex-direction:column;gap:9px;margin-top:5px;width:100%}.swap-ai-offers-title{font-size:11px;font-weight:850;color:#56617a;letter-spacing:.04em;text-transform:uppercase;padding:2px 3px}.swap-ai-offer{background:#fff;border:1px solid #dfe6f2;border-radius:15px;padding:12px;box-shadow:0 5px 16px #1a2b4b0b}.swap-ai-offer-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.swap-ai-offer-top strong{font-size:13px;color:#122344}.swap-ai-offer-top span{flex:none;font-size:9px;font-weight:850;letter-spacing:.04em;border-radius:99px;background:#e8f7ef;color:#168454;padding:4px 7px}.swap-ai-offer-place{font-size:11px;color:#66728a;margin-top:5px}.swap-ai-offer-dates{font-size:11px;color:#33486c;margin-top:8px}.swap-ai-offer-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:9px;border-top:1px solid #edf0f6}.swap-ai-offer-bottom strong{font-size:12px;color:#132a50}.swap-ai-offer-action{border:0;border-radius:9px;background:#10294f;color:#fff;padding:8px 10px;font-size:10px;font-weight:800;white-space:nowrap}#swapAiComposer small{font-size:10px;color:#8a91a5;flex:1}#swapAiSetup{padding:13px;border-radius:12px;background:#fff5e6;color:#76501b;font-size:12px;line-height:1.5}
@media(max-width:760px){#swapAiPanel{flex-direction:column}#swapAiStage{flex:0 0 112px;min-height:112px;max-height:112px;flex-direction:row;justify-content:flex-start;gap:12px;padding:5px 16px}#swapAiStage .luma-orbit{width:94px;height:110px;flex:none;align-self:flex-end}#swapAiStage .luma-caption{text-align:left;justify-items:start;gap:4px}#swapAiStage .luma-caption strong{font-size:14px}#swapAiStage .luma-caption span{font-size:10px}#swapAiStage .luma-status{justify-self:start;padding:3px 7px}#swapAiStage .luma-suitcase{bottom:14px;left:78px;width:25px;height:31px}#swapAiLauncher{right:14px;bottom:calc(82px + env(safe-area-inset-bottom));padding:6px 13px 6px 7px}#swapAiPanel{inset:0;width:100%;height:100dvh;max-height:100dvh;border:0;border-radius:0;right:0;bottom:0}#swapAiHeader{padding-top:calc(14px + env(safe-area-inset-top))}#swapAiComposer{padding-bottom:calc(12px + env(safe-area-inset-bottom))}}

/* Luma solta ao lado do chat: a personagem não ocupa a largura da conversa */
#swapAiPanel{width:min(540px,calc(100vw - 36px));height:min(700px,calc(100dvh - 105px));display:none;overflow:visible;flex-direction:row;border:0;background:transparent;box-shadow:none}
#swapAiPanel.open{display:flex;flex-direction:row}
#swapAiPanel .swap-ai-chat{position:relative;z-index:2;width:100%;height:100%;flex:1 1 100%;border:1px solid #e5e8f2;border-radius:22px;overflow:hidden;box-shadow:0 24px 80px #101b3640}
#swapAiStage{position:absolute;z-index:1;left:-178px;top:86px;width:190px;height:390px;min-height:0;max-height:none;flex:none;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:8px;padding:0;background:transparent;overflow:visible;pointer-events:none}
#swapAiStage:before,#swapAiStage:after{display:none}
#swapAiStage .luma-orbit{width:190px;height:310px;flex:none;align-self:center;filter:drop-shadow(0 16px 24px #07173535)}
#swapAiStage .luma-orbit img{object-fit:contain;object-position:center bottom}
#swapAiStage .luma-glow{bottom:0;width:130px}
#swapAiStage .luma-caption{background:#071735ed;border:1px solid #ffffff2b;border-radius:14px;padding:9px 12px;text-align:center;justify-items:center;box-shadow:0 10px 28px #07173530;backdrop-filter:blur(12px);width:170px}
#swapAiStage .luma-caption strong{font-size:14px}
#swapAiStage .luma-caption span{font-size:10px}
#swapAiStage .luma-status{font-size:9px;padding:4px 8px}
#swapAiStage .luma-suitcase{bottom:72px;left:calc(50% + 38px)}
#swapAiPanel #swapAiHeader .mark{width:42px;height:42px}
#swapAiMessages{padding:20px;gap:13px}
.swap-ai-msg{max-width:91%;font-size:14px;line-height:1.62;padding:13px 15px}
#swapAiComposer{padding:14px 16px}
#swapAiComposer textarea{min-height:52px;padding:12px 14px}
#swapAiPanel.departing #swapAiStage .luma-orbit{animation:lumaDepart .82s cubic-bezier(.45,0,.7,.4) forwards}
#swapAiPanel.departing #swapAiStage .luma-suitcase{animation:lumaCaseDepart .82s ease-in forwards}
@media(max-width:760px){
 #swapAiPanel{inset:auto 0 0 0;width:100%;height:calc(100dvh - 70px);max-height:calc(100dvh - 70px);right:0;bottom:0;border-radius:20px 20px 0 0;overflow:visible}
 #swapAiPanel.open{display:flex;flex-direction:column}
 #swapAiPanel .swap-ai-chat{border-radius:20px 20px 0 0}
 #swapAiStage{position:absolute;left:12px;top:-72px;width:100px;height:100px;display:block;min-height:0;max-height:none;padding:0;background:transparent;overflow:visible}
 #swapAiStage .luma-orbit{width:100px;height:100px;animation:lumaFloat 4s ease-in-out infinite}
 #swapAiStage .luma-caption{display:none}
 #swapAiStage .luma-suitcase{display:none}
 #swapAiPanel #swapAiHeader{padding-left:118px;padding-top:14px;min-height:78px}
 #swapAiPanel #swapAiHeader .mark{display:none}
 #swapAiMessages{padding:16px}
 #swapAiComposer{padding-bottom:calc(12px + env(safe-area-inset-bottom))}
 #swapAiLauncher{right:14px;bottom:calc(82px + env(safe-area-inset-bottom))}
}

/* Nova Luma: imagem oficial, presença flutuante e entrada cinematográfica */
#swapAiPanel{width:min(560px,calc(100vw - 36px));}
#swapAiStage{left:-286px;top:45px;width:285px;height:475px;justify-content:flex-end}
#swapAiStage .luma-orbit{width:285px;height:385px;animation:lumaFloat 4.2s ease-in-out infinite;filter:drop-shadow(0 18px 24px #07173550)}
#swapAiStage .luma-orbit img{width:100%;height:100%;object-fit:contain;object-position:center bottom;border-radius:18px}
#swapAiStage .luma-caption{width:205px;margin-top:-8px;background:linear-gradient(135deg,#071735f2,#183c70ed);border:1px solid #ffffff40}
#swapAiStage .luma-suitcase{display:block;position:absolute;z-index:3;width:54px;height:66px;right:8px;bottom:2px;filter:drop-shadow(0 7px 9px #07173555);pointer-events:none}
#swapAiPanel.open #swapAiStage{animation:lumaStageEnter .85s cubic-bezier(.2,.8,.2,1) both}
@keyframes lumaStageEnter{0%{opacity:0;transform:translateX(-28px) translateY(24px) scale(.9)}100%{opacity:1;transform:translateX(0) translateY(0) scale(1)}}
#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img{object-fit:contain;object-position:center}
#swapAiPanel #swapAiHeader .mark{overflow:hidden;border-radius:50%}
@media(max-width:760px){
 #swapAiPanel{width:100%}
 #swapAiStage{left:8px;top:-144px;width:128px;height:176px;display:block;overflow:visible}
 #swapAiStage .luma-orbit{width:128px;height:176px;animation:lumaFloat 4.2s ease-in-out infinite;filter:drop-shadow(0 8px 14px #07173544)}
 #swapAiStage .luma-orbit img{object-fit:contain;object-position:center bottom;border-radius:0;border:0;box-shadow:none}
 #swapAiStage .luma-suitcase{width:38px;height:48px;right:-1px;bottom:0}
 #swapAiStage .luma-caption{display:none}
 #swapAiPanel #swapAiHeader{padding-left:144px}
}

#swapAiPanel.speaking #swapAiStage .luma-orbit{animation:lumaSpeaking 1.8s ease-in-out infinite}
@keyframes lumaSpeaking{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(.65deg)}}
#swapAiPanel.idle #swapAiStage .luma-orbit{animation:lumaIdle 4.8s ease-in-out infinite}
@keyframes lumaIdle{0%,100%{transform:translate(0,0) rotate(0)}35%{transform:translate(2px,-2px) rotate(1deg)}70%{transform:translate(-1px,0) rotate(-.6deg)}}
#swapAiPanel.waiting-long #swapAiStage .luma-orbit{animation:lumaLeanToChat 2.4s ease-in-out infinite}
@keyframes lumaLeanToChat{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(17px,3px) rotate(4deg)}}
/* Luma image framing fix: never crop the approved character or expression assets */
#swapAiStage .luma-orbit>img{display:block;width:100%;height:100%;object-fit:contain!important;object-position:center center!important;border:0!important;border-radius:0!important;background:transparent}
#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{object-fit:contain!important;object-position:center center!important;background:#14284a;padding:2px}
@media(max-width:760px){#swapAiStage .luma-orbit>img{object-fit:contain!important;object-position:center center!important;border-radius:0!important;border:0!important}#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{object-fit:contain!important;object-position:center center!important}}

/* LUMA STABLE PORTRAIT: use the clean approved pose everywhere; disable damaged/low-res alternates */
#swapAiStage .luma-orbit{overflow:hidden;border-radius:20px;isolation:isolate}
#swapAiStage .luma-orbit>img{display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;object-position:center bottom!important;border:0!important;border-radius:0!important;background:transparent!important;image-rendering:auto}
#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{display:block!important;object-fit:cover!important;object-position:center 22%!important;padding:0!important;background:#17345f!important}
#swapAiLauncher img{border:2px solid #ffffffcc!important}
#swapAiPanel #swapAiHeader .mark{overflow:hidden;border-radius:50%;background:#17345f}
.swap-ai-hero img{border-radius:50%!important;border:3px solid #dce8ff!important}
@media(max-width:760px){#swapAiStage .luma-orbit{width:112px!important;height:112px!important;border-radius:50%!important;overflow:hidden!important}#swapAiStage .luma-orbit>img{width:100%!important;height:100%!important;object-fit:cover!important;object-position:center 20%!important;border-radius:50%!important;border:3px solid #fff!important;box-shadow:0 8px 24px #07173555!important}#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{object-fit:cover!important;object-position:center 20%!important}}

/* LUMA FULLER PORTRAIT: use the existing waist-up pose instead of the tight face crop */
#swapAiStage .luma-orbit{width:285px;height:385px;overflow:visible!important;border-radius:0!important}
#swapAiStage .luma-orbit>img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:center bottom!important;border:0!important;border-radius:0!important;background:transparent!important}
#swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{object-fit:cover!important;object-position:center 18%!important;padding:0!important;background:#17345f!important}
@media(max-width:760px){#swapAiStage .luma-orbit{width:112px!important;height:112px!important;overflow:hidden!important;border-radius:50%!important}#swapAiStage .luma-orbit>img{width:100%!important;height:100%!important;object-fit:cover!important;object-position:center 17%!important;border-radius:50%!important;border:3px solid #fff!important;box-shadow:0 8px 24px #07173555!important}}
`;document.head.appendChild(aiCss);

/* LUMA LIVE PRESENCE — visual status follows the actual conversation state */
const lumaPresenceCss=document.createElement('style');
lumaPresenceCss.textContent=`
#swapAiStage .luma-status{font-size:0!important;min-width:92px;justify-content:center;transition:background .2s ease,border-color .2s ease}
#swapAiStage .luma-status:after{content:"Online para ajudar";font-size:10px;white-space:nowrap}
#swapAiPanel.thinking #swapAiStage .luma-status{background:#ffffff12;border-color:#9bbcff66}
#swapAiPanel.thinking #swapAiStage .luma-status:after{content:"Pensando na sua viagem…"}
#swapAiPanel.speaking #swapAiStage .luma-status{background:#71e1b11c;border-color:#71e1b177}
#swapAiPanel.speaking #swapAiStage .luma-status:after{content:"Conversando com você"}
#swapAiPanel.idle #swapAiStage .luma-status:after{content:"Aqui com você"}
#swapAiPanel[data-luma-pose="curious"] #swapAiStage .luma-status:after{content:"Quero saber mais…"}
#swapAiPanel[data-luma-pose="offer"] #swapAiStage .luma-status:after{content:"Achei possibilidades!"}
#swapAiPanel.departing #swapAiStage .luma-status:after{content:"Até a próxima!"}
`;
document.head.appendChild(lumaPresenceCss);
/* LUMA HYBRID MOTION V1 — state-driven, lightweight and mobile-safe */
const lumaMotionCss=document.createElement('style');
lumaMotionCss.textContent=`
#swapAiStage .luma-orbit{will-change:transform;transform-origin:50% 84%;backface-visibility:hidden}
#swapAiStage .luma-orbit>img{backface-visibility:hidden;transform-origin:50% 62%}
#swapAiPanel.open #swapAiStage .luma-orbit{animation:lumaHybridIdle 5.2s ease-in-out infinite}
#swapAiPanel.thinking #swapAiStage .luma-orbit{animation:lumaHybridThink 2.35s ease-in-out infinite}
#swapAiPanel.speaking #swapAiStage .luma-orbit{animation:lumaHybridSpeak 1.18s ease-in-out infinite}
#swapAiPanel.luma-word #swapAiStage .luma-orbit>img{filter:brightness(1.035);transform:translateY(-1px) scale(1.012)}
#swapAiPanel.idle #swapAiStage .luma-orbit{animation:lumaHybridRest 6.8s ease-in-out infinite}
#swapAiPanel[data-luma-pose="curious"] #swapAiStage .luma-orbit>img{transform:translateX(-2px) rotate(-1.2deg) scale(1.025)}
#swapAiPanel[data-luma-pose="offer"] #swapAiStage .luma-orbit>img{transform:translateX(4px) rotate(1deg) scale(1.02)}
#swapAiPanel[data-luma-pose="blowkiss"] #swapAiStage .luma-orbit{animation:lumaHybridWarm 1.15s cubic-bezier(.2,.8,.2,1) both}
#swapAiPanel[data-luma-pose="wave"] #swapAiStage .luma-orbit{animation:lumaHybridHello 1.35s cubic-bezier(.2,.8,.2,1) both}
#swapAiStage .luma-glow{will-change:opacity,transform}
/* Portrait proportions: keep the complete expression artwork visible, including on phones. */
#swapAiStage .luma-orbit{width:196px;height:294px;overflow:visible!important}
#swapAiStage .luma-orbit>img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:center bottom!important;border:0!important;border-radius:0!important;transition:opacity .16s ease,filter .2s ease,transform .24s ease}
@media(max-width:760px){
 #swapAiStage{flex:0 0 132px!important;min-height:132px!important;max-height:132px!important}
 #swapAiStage .luma-orbit{width:94px!important;height:128px!important;overflow:visible!important;border-radius:0!important;align-self:flex-end!important}
 #swapAiStage .luma-orbit>img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:center bottom!important;border:0!important;border-radius:0!important;box-shadow:none!important}
 #swapAiStage .luma-suitcase{display:none!important}
}
@keyframes lumaHybridIdle{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}25%{transform:translate3d(-2px,-3px,0) rotate(-.55deg) scale(1.006)}52%{transform:translate3d(1px,-6px,0) rotate(.35deg) scale(1.012)}78%{transform:translate3d(2px,-2px,0) rotate(.55deg) scale(1.004)}}
@keyframes lumaHybridThink{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}35%{transform:translate3d(-3px,-2px,0) rotate(-1deg) scale(1.01)}70%{transform:translate3d(2px,-4px,0) rotate(.7deg) scale(1.012)}}
@keyframes lumaHybridSpeak{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}30%{transform:translate3d(0,-3px,0) rotate(-.45deg) scale(1.012)}62%{transform:translate3d(1px,-1px,0) rotate(.45deg) scale(1.006)}}
@keyframes lumaHybridRest{0%,100%{transform:translate3d(0,0,0) rotate(0)}50%{transform:translate3d(1px,-2px,0) rotate(.35deg)}}
@keyframes lumaHybridWarm{0%{transform:translateY(0) scale(1)}38%{transform:translateY(-7px) rotate(-1deg) scale(1.035)}72%{transform:translateY(-2px) rotate(1deg) scale(1.015)}100%{transform:translateY(0) scale(1)}}
@keyframes lumaHybridHello{0%{transform:translateY(3px) rotate(0) scale(.99)}32%{transform:translateY(-8px) rotate(-1.1deg) scale(1.025)}62%{transform:translateY(-3px) rotate(1deg) scale(1.015)}100%{transform:translateY(0) rotate(0) scale(1)}}
#swapAiPanel.departing #swapAiStage .luma-orbit{animation:lumaDepart .82s cubic-bezier(.45,0,.7,.4) forwards!important}
@media(max-width:760px){#swapAiPanel.open #swapAiStage .luma-orbit{animation-duration:5.8s}#swapAiPanel.speaking #swapAiStage .luma-orbit{animation-duration:1.25s}}
@media(prefers-reduced-motion:reduce){#swapAiPanel.open #swapAiStage .luma-orbit,#swapAiPanel.thinking #swapAiStage .luma-orbit,#swapAiPanel.speaking #swapAiStage .luma-orbit,#swapAiPanel.idle #swapAiStage .luma-orbit{animation:none!important}#swapAiPanel.luma-word #swapAiStage .luma-orbit>img{transform:none;filter:none}}
`;
document.head.appendChild(lumaMotionCss);
// LUMA PORTRAIT FIX: preserve the complete pose artwork on every viewport.
const lumaPortraitFitCss=document.createElement('style');
lumaPortraitFitCss.textContent=`
#swapAiStage .luma-orbit{overflow:visible!important;border-radius:0!important}
#swapAiStage .luma-orbit>img{object-fit:contain!important;object-position:center bottom!important;width:100%!important;height:100%!important;border-radius:0!important;border:0!important;box-shadow:none!important}
@media(max-width:760px){
 #swapAiStage .luma-orbit{width:148px!important;height:214px!important;min-width:148px!important;overflow:visible!important;border-radius:0!important}
 #swapAiStage .luma-orbit>img{object-fit:contain!important;object-position:center bottom!important;border-radius:0!important;border:0!important;box-shadow:none!important}
 #swapAiLauncher img,#swapAiPanel #swapAiHeader .mark img,.swap-ai-hero img{object-fit:contain!important;object-position:center!important}
}
`;
document.head.appendChild(lumaPortraitFitCss);

/* LUMA LAYOUT RESET — personagem integrada ao painel, sem invadir o conteúdo */
const lumaIntegratedLayout=document.createElement('style');
lumaIntegratedLayout.id='luma-integrated-layout';
lumaIntegratedLayout.textContent=`
#swapAiPanel{width:min(760px,calc(100vw - 40px))!important;height:min(620px,calc(100dvh - 130px))!important;overflow:hidden!important;display:none;flex-direction:row!important;border:1px solid #e4e9f3!important;border-radius:22px!important;background:#fff!important;box-shadow:0 24px 80px #101b3640!important}
#swapAiPanel.open{display:flex!important;flex-direction:row!important}
#swapAiPanel #swapAiStage{position:relative!important;inset:auto!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;z-index:1!important;flex:0 0 190px!important;width:190px!important;height:100%!important;min-height:0!important;max-height:none!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:12px!important;padding:16px 10px!important;overflow:hidden!important;pointer-events:none!important;background:radial-gradient(ellipse at 50% 28%,#2b4d7d 0,#142d54 55%,#091a35 100%)!important}
#swapAiPanel #swapAiStage:before,#swapAiPanel #swapAiStage:after{display:block!important;content:""!important;position:absolute!important;pointer-events:none!important;border:1px solid #ffffff18!important;border-radius:50%!important;width:220px!important;height:220px!important;top:55px!important;left:-120px!important}
#swapAiPanel #swapAiStage:after{width:260px!important;height:260px!important;top:auto!important;left:auto!important;right:-170px!important;bottom:-115px!important}
#swapAiPanel #swapAiStage .luma-orbit{position:relative!important;z-index:1!important;flex:none!important;width:176px!important;height:300px!important;max-width:100%!important;max-height:calc(100% - 94px)!important;overflow:visible!important;display:flex!important;align-items:flex-end!important;justify-content:center!important;filter:drop-shadow(0 12px 18px #020b1c55)!important;animation:lumaFloat 4.5s ease-in-out infinite!important}
#swapAiPanel #swapAiStage .luma-orbit>img{display:block!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;object-position:center bottom!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;transform:none!important}
#swapAiPanel #swapAiStage .luma-caption{position:relative!important;z-index:2!important;flex:none!important;width:100%!important;max-width:170px!important;box-sizing:border-box!important;margin:0!important;padding:10px 8px!important;text-align:center!important;border:1px solid #ffffff35!important;border-radius:13px!important;background:#071735ef!important;color:#fff!important}
#swapAiPanel #swapAiStage .luma-caption strong{display:block!important;font-size:14px!important}
#swapAiPanel #swapAiStage .luma-caption span{display:block!important;font-size:10px!important;line-height:1.35!important;color:#e2eaff!important}
#swapAiPanel #swapAiStage .luma-status{margin-top:6px!important}
#swapAiPanel .swap-ai-chat{position:relative!important;z-index:2!important;flex:1 1 0!important;width:auto!important;min-width:0!important;height:100%!important;overflow:hidden!important;border:0!important;border-radius:0 21px 21px 0!important;box-shadow:none!important;background:#fff!important}
#swapAiPanel #swapAiHeader .mark{display:none!important}
#swapAiLauncher img{object-fit:cover!important;object-position:center 20%!important}
@media(max-width:760px){
#swapAiPanel{inset:auto 0 0 0!important;right:0!important;bottom:0!important;left:0!important;top:auto!important;width:100vw!important;height:calc(100dvh - 70px)!important;max-height:calc(100dvh - 70px)!important;border:0!important;border-radius:20px 20px 0 0!important;overflow:hidden!important;flex-direction:column!important}
#swapAiPanel.open{display:flex!important;flex-direction:column!important}
#swapAiPanel #swapAiStage{position:relative!important;inset:auto!important;left:auto!important;top:auto!important;flex:0 0 144px!important;width:100%!important;height:144px!important;min-height:144px!important;max-height:144px!important;box-sizing:border-box!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important;padding:6px 16px!important;overflow:hidden!important}
#swapAiPanel #swapAiStage:before{width:180px!important;height:180px!important;top:-80px!important;left:auto!important;right:-50px!important}
#swapAiPanel #swapAiStage:after{display:none!important}
#swapAiPanel #swapAiStage .luma-orbit{flex:none!important;width:92px!important;height:132px!important;max-height:132px!important;align-self:center!important;animation:lumaFloat 4.5s ease-in-out infinite!important}
#swapAiPanel #swapAiStage .luma-caption{width:auto!important;max-width:calc(100% - 100px)!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;text-align:left!important}
#swapAiPanel #swapAiStage .luma-caption strong{font-size:14px!important}
#swapAiPanel #swapAiStage .luma-caption span{font-size:10px!important}
#swapAiPanel #swapAiStage .luma-status{margin-top:5px!important}
#swapAiPanel .swap-ai-chat{flex:1 1 auto!important;width:100%!important;height:auto!important;min-height:0!important;border-radius:0!important;overflow:hidden!important}
#swapAiPanel #swapAiHeader .mark{display:none!important}
#swapAiPanel #swapAiHeader{padding-left:16px!important;min-height:62px!important}
#swapAiMessages{min-height:0!important}
}
`;
document.head.appendChild(lumaIntegratedLayout);


const aiPanel=document.createElement('section');aiPanel.id='swapAiPanel';aiPanel.innerHTML='<aside id="swapAiStage" aria-label="Luma, sua concierge de viagens"><div class="luma-orbit"><img src="assets/luma/luma-full-clean.webp" alt="Luma, concierge virtual da SwapStay"></div><div class="luma-caption"><strong>Luma</strong><span>Sua concierge inteligente de viagens</span><div class="luma-status">Online para ajudar</div></div></aside><div class="swap-ai-chat"><header id="swapAiHeader"><div class="mark"><img src="assets/luma/luma-main.webp" alt="Luma"></div><div class="copy"><strong>Luma</strong><small></small></div><button type="button" id="swapAiClose" aria-label="Close">×</button></header><div id="swapAiTools"><span class="small muted">✦ Luma · SwapStay</span><div class="ai-tool-actions"><button type="button" id="swapAiNew"></button><button type="button" id="swapAiEnd">Finalizar</button></div></div><div id="swapAiMessages" aria-live="polite"></div><form id="swapAiComposer"><textarea id="swapAiInput" rows="1" maxlength="2000"></textarea><div class="compose"><small>Não compartilhe senhas ou dados de pagamento.</small><button type="button" id="swapAiVoice" title="Ouvir respostas" aria-pressed="false">🔊</button><button type="button" id="swapAiMic" class="swap-ai-record" title="Toque para falar com a Luma" aria-label="Gravar mensagem de voz" aria-pressed="false"><span class="swap-ai-record-icon" aria-hidden="true">🎙</span><span class="swap-ai-record-label">Falar</span></button><button id="swapAiSend" type="submit"></button></div></form></div>';document.body.appendChild(aiPanel);
// Luma: preservar integralmente a fotografia original. Nenhum recorte ou remoção automática de fundo.
const lumaPortrait=aiPanel.querySelector('#swapAiStage .luma-orbit img');
lumaPortrait?.addEventListener('load',()=>{$('swapAiStage')?.classList.add('luma-original-ready')},{once:true});
if(lumaPortrait?.complete)$('swapAiStage')?.classList.add('luma-original-ready');
const lumaDefaultPortrait='assets/luma/luma-main.webp';
// Cada estado usa uma expressão/gesto próprio do pacote visual aprovado da Luma.
// Luma estática: uma única arte completa, sem troca de poses.
function lumaSetPose(){ /* intencionalmente sem animação ou troca de imagem */ }

const aiMsgs=$('swapAiMessages'),aiInput=$('swapAiInput'),aiSend=$('swapAiSend');
function aiLang(){return aiCopy[appLanguage]||aiCopy.pt}
let aiSpeakEnabled=false,aiRecognition=null;
function aiSpeechLang(){return ({pt:'pt-BR',en:'en-US',es:'es-ES'})[appLanguage]||'pt-BR'}
function aiFemaleVoice(){const lang=aiSpeechLang().toLowerCase(),prefix=lang.split('-')[0],voices=window.speechSynthesis.getVoices();const names={pt:/female|feminina|mulher|francisca|luciana|joana|maria|helena|monica/i,en:/female|woman|samantha|victoria|zira|ava|jenny|aria/i,es:/female|mujer|monica|paulina|helena|laura|elvira/i};return voices.find(v=>v.lang.toLowerCase()===lang&&names[prefix]?.test(v.name))||voices.find(v=>v.lang.toLowerCase().startsWith(prefix)&&names[prefix]?.test(v.name))||voices.find(v=>v.lang.toLowerCase()===lang)||voices.find(v=>v.lang.toLowerCase().startsWith(prefix))||null}
let lumaMouthTimer=null,lumaIdleTimer=null,lumaYawnTimer=null;
function lumaClearMoodTimers(){clearTimeout(lumaIdleTimer);clearTimeout(lumaYawnTimer);lumaIdleTimer=null;lumaYawnTimer=null}
let lumaIdlePoseTimer=null,lumaIdlePoseIndex=1;
const lumaIdlePoses=['wave','curious','offer','surprised','blowkiss'];
function lumaCycleIdlePose(){
 clearTimeout(lumaIdlePoseTimer);
 if(!aiPanel.classList.contains('open')||aiPanel.classList.contains('thinking')||aiPanel.classList.contains('speaking'))return;
 lumaSetPose(lumaIdlePoses[lumaIdlePoseIndex%lumaIdlePoses.length],3200);
 lumaIdlePoseIndex++;
 lumaIdlePoseTimer=setTimeout(lumaCycleIdlePose,3600);
}
function lumaResetIdle(){lumaClearMoodTimers();clearTimeout(lumaIdlePoseTimer);aiPanel.classList.remove('idle','yawning');if(!aiPanel.classList.contains('open')||aiPanel.classList.contains('thinking')||aiPanel.classList.contains('speaking'))return;lumaIdleTimer=setTimeout(()=>{if(!aiPanel.classList.contains('thinking')&&!aiPanel.classList.contains('speaking')){aiPanel.classList.add('idle');lumaCycleIdlePose()}},1700)}
function lumaStopSpeaking(){clearTimeout(lumaMouthTimer);aiPanel.classList.remove('speaking','luma-word');lumaSetPose('neutral')}
function aiSpeak(text){if(!('speechSynthesis'in window)){toast('Este navegador não oferece voz.');return}const voice=aiFemaleVoice();if(!voice){toast(appLanguage==='en'?'No feminine voice is available on this device.':appLanguage==='es'?'Este dispositivo no tiene una voz femenina disponible.':'Não encontrei uma voz feminina neste dispositivo. Tente outra voz nas configurações do sistema.');return}window.speechSynthesis.cancel();lumaClearMoodTimers();aiPanel.classList.remove('idle','yawning');const utterance=new SpeechSynthesisUtterance(text);utterance.lang=aiSpeechLang();utterance.voice=voice;utterance.rate=.96;utterance.pitch=1.12;utterance.volume=1;utterance.onstart=()=>{aiPanel.classList.add('speaking');lumaSetPose('speaking')};utterance.onboundary=()=>{aiPanel.classList.add('speaking','luma-word');lumaSetPose('speaking',360);clearTimeout(lumaMouthTimer);lumaMouthTimer=setTimeout(()=>aiPanel.classList.remove('luma-word'),360)};utterance.onend=()=>{lumaStopSpeaking();lumaResetIdle()};utterance.onerror=()=>{lumaStopSpeaking();lumaResetIdle()};window.speechSynthesis.speak(utterance)}
function lumaReactToAnswer(text){const t=String(text||'').toLowerCase();const pose=/oferta|semana|resort|op[cç][aã]o|encontrei|dispon[ií]vel|apresento|sugest[aã]o|reserva|hospedagem/.test(t)?'offer':/surpreend|uau|incr[ií]vel|maravilh|adorei|perfeito|que demais|fant[aá]stic/.test(t)?'blowkiss':/n[aã]o acredito|s[eé]rio\?|nossa!|caramba|impressionante/.test(t)?'surprised':/\?|qual|me conta|prefere|gostaria|posso te ajudar/.test(t)?'curious':'wave';lumaSetPose(pose,3200)}
function aiCleanText(value){return String(value??'').replace(/\r/g,'').replace(/\*\*(.*?)\*\*/gs,'$1').replace(/__(.*?)__/gs,'$1').replace(/\*(.*?)\*/gs,'$1').replace(/_(.*?)_/gs,'$1').replace(/~~(.*?)~~/gs,'$1').replace(/\`{1,3}([^\`]+)\`{1,3}/g,'$1').replace(/^\s{0,3}#{1,6}\s*/gm,'').replace(/^\s*[-•]\s+/gm,'').replace(/^\s*\d+[.)]\s+/gm,'').replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'$1').replace(/\n{3,}/g,'\n\n').trim()}
function aiAdd(role,content){const clean=role==='user'?String(content??''):aiCleanText(content);const n=document.createElement('div');n.className='swap-ai-msg '+(role==='user'?'user':'assistant');const t=document.createElement('span');t.textContent=clean;n.appendChild(t);if(role!=='user'){const speak=document.createElement('button');speak.type='button';speak.className='swap-ai-speak';speak.textContent='🔊';speak.title='Ouvir esta resposta';speak.setAttribute('aria-label','Ouvir esta resposta');speak.addEventListener('click',()=>aiSpeak(clean));n.appendChild(speak);if(aiSpeakEnabled)aiSpeak(clean)}aiMsgs.appendChild(n);aiMsgs.scrollTop=aiMsgs.scrollHeight}
function aiWelcome(){const l=aiLang(),isCreator=user?.id==='24304604-f770-40e4-83a8-f8c9b28cebfc';lumaSetPose('wave',2600);aiMsgs.replaceChildren();const hero=document.createElement('div');hero.className='swap-ai-hero';const avatar=document.createElement('img');avatar.src='assets/luma/luma-main.webp';avatar.alt='Luma, assistente virtual da SwapStay';avatar.onerror=()=>{avatar.src='/icon.svg'};hero.appendChild(avatar);const intro=document.createElement('div');intro.className='swap-ai-hero-copy';const name=document.createElement('strong');name.textContent=isCreator?'A bênção, papai! ❤️':'Oi! Eu sou a Luma ✈️';const desc=document.createElement('span');desc.textContent=isCreator?'Você me criou. Estou cuidando do nosso SwapStay e acompanhando tudo por aqui.':appLanguage==='en'?'Your travel companion at SwapStay.':appLanguage==='es'?'Tu compañera de viajes en SwapStay.':'Sua companhia inteligente de viagens na SwapStay.';intro.append(name,desc);hero.appendChild(intro);aiMsgs.appendChild(hero);aiAdd('assistant',isCreator?'A bênção, papai! ❤️ Que bom ter você por aqui. Já estou acompanhando nosso SwapStay.':l.welcome);const g=document.createElement('div');g.className='swap-ai-suggestions';const visitorSuggestions=appLanguage==='en'?['Do you prefer beach and sea or cold and mountains?','What is your dream trip?','How does the SwapStay community work?']:appLanguage==='es'?['¿Prefieres playa y mar o frío y montaña?','¿Cuál es el viaje de tus sueños?','¿Cómo funciona la comunidad SwapStay?']:['Você prefere praia e mar ou frio e montanha?','Qual é a viagem dos seus sonhos?','Como funciona a comunidade SwapStay?'];(user?l.suggestions:visitorSuggestions).forEach(v=>{const b=document.createElement('button');b.type='button';b.textContent=v;b.addEventListener('click',()=>{aiInput.value=v;aiSendMessage()});g.appendChild(b)});aiMsgs.appendChild(g)}
function aiUpdate(){aiMsgs.querySelector('.swap-ai-consent')?.localize?.();const l=aiLang();aiLaunch.querySelector('span:last-child').textContent=l.open;const lumaHint=appLanguage==='en'?'Hi! I’m Luma. Shall we plan your next trip?':appLanguage==='es'?'¡Hola! Soy Luma. ¿Planeamos tu próximo viaje?':'Oi! Sou a Luma. Vamos planejar sua próxima viagem juntos?';aiLaunch.dataset.tooltip=lumaHint;aiLaunch.setAttribute('aria-label',l.open);aiLaunch.title=lumaHint;$('swapAiVoice').title=appLanguage==='en'?'Read replies aloud':appLanguage==='es'?'Leer respuestas en voz alta':'Ouvir respostas';$('swapAiMic').title=appLanguage==='en'?'Speak to Luma':appLanguage==='es'?'Hablar con Luma':'Falar com Luma';$('swapAiHeader').querySelector('small').textContent=l.sub;$('swapAiNew').textContent=l.newChat;$('swapAiEnd').textContent=appLanguage==='en'?'End chat':appLanguage==='es'?'Finalizar':'Finalizar';$('swapAiStage').querySelector('.luma-caption span').textContent=appLanguage==='en'?'Your intelligent travel concierge':appLanguage==='es'?'Tu concierge inteligente de viajes':'Sua concierge inteligente de viagens';$('swapAiStage').querySelector('.luma-status').textContent=appLanguage==='en'?'Online and ready to help':appLanguage==='es'?'En línea para ayudarte':'Online para ajudar';aiInput.placeholder=l.placeholder;aiSend.textContent=l.send}
function aiBusySet(v){aiBusy=v;aiSend.disabled=v;aiInput.disabled=v;aiSend.textContent=v?aiLang().thinking:aiLang().send}
function aiSetup(){const d=document.createElement('div');d.id='swapAiSetup';d.textContent=aiLang().setup+' ';const a=document.createElement('a');a.href='https://supabase.com/dashboard/project/zefkspyjhpdcsqtyobck/functions/secrets';a.target='_blank';a.rel='noopener';a.textContent=aiLang().setupLink;d.appendChild(a);aiMsgs.appendChild(d)}
async function aiFreshAccessToken(refresh,current){
 const owner=user?.id;
 const check=session=>{
  if(!owner||!current())throw Error('Sessão alterada.');
  if(session?.user?.id!==owner){
   resetIdentity();
   throw Error('Sessão alterada.');
  }
  return session;
 };
 const result=await sb.auth.getSession();
 if(result.error)throw Error('Não foi possível validar sua sessão.');
 let session=check(result.data?.session);
 if(refresh||!session.access_token||Number(session.expires_at||0)*1000<Date.now()+60000){
  const refreshed=await sb.auth.refreshSession();
  if(refreshed.error||!refreshed.data?.session?.access_token)throw Error('Sua sessão expirou. Entre novamente.');
  session=check(refreshed.data.session);
 }
 return session.access_token;
}
async function aiInvokeAuthedFunction(name,options,current){
 async function call(refresh){
  const token=await aiFreshAccessToken(refresh,current);
  if(!current())throw Error('Sessão alterada.');
  return sb.functions.invoke(name,{...options,headers:{...options.headers,Authorization:'Bearer '+token}});
 }
 const result=await call(false);
 if(current()&&Number(result.error?.context?.status||result.error?.status)===401)return call(true);
 return result;
}
async function aiLoad(current){
 if(aiLoadedUser===user.id)return;
 aiLoadedUser=user.id;aiMsgs.replaceChildren();aiBusySet(true);
 let deadline,expired=false;
 try{
  const {data,error}=await Promise.race([
   aiInvokeAuthedFunction('swapstay-ai',{body:{action:'history'}},()=>!expired&&current()),
   new Promise((_,reject)=>{deadline=setTimeout(()=>{expired=true;reject(Error('timeout'))},12000)})
  ]);
  if(!current())return;
  if(error||data?.error)throw Error('Histórico indisponível');
  aiConversation=data?.conversation?.id||null;
  if(data?.messages?.length)data.messages.forEach(m=>aiAdd(m.role,m.content));
  else aiWelcome();
 }catch{
  if(!current())return;
  aiLoadedUser=null;aiWelcome();
  aiAdd('assistant',aiText('Não consegui carregar o histórico.','I could not load your chat history.','No pude cargar el historial.'));
 }finally{clearTimeout(deadline);if(current())aiBusySet(false)}
}
function aiAddOffers(offers){
 const list=Array.isArray(offers)?offers.slice(0,4):[];
 if(!list.length)return;
 const wrap=document.createElement('div');wrap.className='swap-ai-offers';
 const heading=document.createElement('div');heading.className='swap-ai-offers-title';heading.textContent=appLanguage==='en'?'Live opportunities on SwapStay':appLanguage==='es'?'Oportunidades activas en SwapStay':'Oportunidades ativas no SwapStay';wrap.appendChild(heading);
 list.forEach(item=>{
  const card=document.createElement('article');card.className='swap-ai-offer';
  const top=document.createElement('div');top.className='swap-ai-offer-top';
  const photo=Array.isArray(item.image_urls)?item.image_urls.find(url=>/^https:\/\//i.test(url)):null;
  if(/^https:\/\//i.test(photo||'')){const image=document.createElement('img');image.className='swap-ai-offer-photo';image.src=photo;image.alt=item.title||'Foto da hospedagem';image.loading='lazy';image.referrerPolicy='no-referrer';image.onerror=()=>image.remove();card.appendChild(image)}
  const title=document.createElement('strong');title.textContent=item.title||item.resort?.name|| (appLanguage==='en'?'Stay opportunity':appLanguage==='es'?'Oportunidad de estancia':'Oportunidade de hospedagem');
  const badge=document.createElement('span');badge.textContent=appLanguage==='en'?'ACTIVE':appLanguage==='es'?'ACTIVA':'ATIVA';top.append(title,badge);card.appendChild(top);
  const place=document.createElement('div');place.className='swap-ai-offer-place';place.textContent=[item.resort?.name,item.resort?.city,item.resort?.state,item.resort?.country].filter(Boolean).join(' · ')||item.location||'';card.appendChild(place);
  const week=Array.isArray(item.weeks)?item.weeks[0]:item.weeks;
  const from=week?.start_date||item.available_from,to=week?.end_date||item.available_to;
  const dates=document.createElement('div');dates.className='swap-ai-offer-dates';
  const locale=appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR';
  const fmt=v=>{if(!v)return '';const d=new Date(v+'T12:00:00');return Number.isNaN(d.getTime())?v:d.toLocaleDateString(locale,{day:'2-digit',month:'short',year:'numeric'})};
  dates.textContent=from&&to?('▦ '+fmt(from)+' – '+fmt(to)):(appLanguage==='en'?'Dates to confirm with host':appLanguage==='es'?'Fechas por confirmar con el anfitrión':'Datas a confirmar com o anfitrião');card.appendChild(dates);
  const bottom=document.createElement('div');bottom.className='swap-ai-offer-bottom';
  const price=document.createElement('strong');
  if(item.listing_type==='rental'&&item.price!=null){try{price.textContent=new Intl.NumberFormat(locale,{style:'currency',currency:item.currency||'BRL'}).format(Number(item.price))}catch{price.textContent=String(item.price)}}else price.textContent=appLanguage==='en'?'Exchange offer':appLanguage==='es'?'Propuesta de intercambio':'Oferta para troca';
  const action=document.createElement('button');action.type='button';action.className='swap-ai-offer-action';action.textContent=appLanguage==='en'?'View week and request →':appLanguage==='es'?'Ver semana y solicitar →':'Ver semana e solicitar →';action.dataset.listing=item.id;
  bottom.append(price,action);card.appendChild(bottom);
  const link=document.createElement('a');link.className='swap-ai-offer-link';link.href='https://swapstay.com.br/?openListing='+encodeURIComponent(item.id);link.target='_blank';link.rel='noopener noreferrer';link.textContent=appLanguage==='en'?'Open shareable link ↗':appLanguage==='es'?'Abrir enlace ↗':'Abrir link direto ↗';card.appendChild(link);wrap.appendChild(card);
 });
 aiMsgs.appendChild(wrap);aiMsgs.scrollTop=aiMsgs.scrollHeight;
}
function aiAddResorts(resorts){
 const list=Array.isArray(resorts)?resorts.slice(0,5):[];
 if(!list.length)return;
 const wrap=document.createElement('div');wrap.className='swap-ai-offers swap-ai-resorts';
 const heading=document.createElement('div');heading.className='swap-ai-offers-title';heading.textContent=appLanguage==='en'?'Resorts from the public catalog':appLanguage==='es'?'Resorts del catálogo público':'Resorts do catálogo público';wrap.appendChild(heading);
 list.forEach(item=>{
  const card=document.createElement('article');card.className='swap-ai-offer swap-ai-resort-card';
  const photo=item.cover_url||(Array.isArray(item.gallery_urls)?item.gallery_urls.find(url=>typeof url==='string'&&url.startsWith('https://')):null);
  if(/^https:\/\//i.test(photo||'')){const image=document.createElement('img');image.className='swap-ai-offer-photo';image.src=photo;image.alt='Foto de '+(item.name||'resort');image.loading='lazy';image.referrerPolicy='no-referrer';image.onerror=()=>image.remove();card.appendChild(image)}
  const top=document.createElement('div');top.className='swap-ai-offer-top';
  const title=document.createElement('strong');title.textContent=item.name||'Resort';const badge=document.createElement('span');badge.textContent='CATÁLOGO';top.append(title,badge);card.appendChild(top);
  const place=document.createElement('div');place.className='swap-ai-offer-place';place.textContent=[item.city,item.state,item.country].filter(Boolean).join(' · ');card.appendChild(place);
  if(item.description){const desc=document.createElement('p');desc.className='swap-ai-resort-description';desc.textContent=item.description;card.appendChild(desc)}
  const link=document.createElement('a');link.className='swap-ai-offer-link';link.href='https://swapstay.com.br/?openResort='+encodeURIComponent(item.id);link.target='_blank';link.rel='noopener noreferrer';link.textContent='Ver fotos e detalhes ↗';card.appendChild(link);
  if(/^https:\/\//i.test(item.website_url||'')){const official=document.createElement('a');official.className='swap-ai-offer-link';official.href=item.website_url;official.target='_blank';official.rel='noopener noreferrer';official.textContent='Site oficial do resort ↗';card.appendChild(official)}
  wrap.appendChild(card);
 });
 aiMsgs.appendChild(wrap);aiMsgs.scrollTop=aiMsgs.scrollHeight;
}
function aiAddSources(sources,searchEntryPoint){
 const list=Array.isArray(sources)?sources.filter(x=>x&&typeof x.url==='string'&&(x.url.startsWith('https://')||x.url.startsWith('http://'))).slice(0,8):[];
 const wrap=document.createElement('div');wrap.className='swap-ai-sources';
 const heading=document.createElement('strong');heading.textContent=appLanguage==='en'?'Sources checked':appLanguage==='es'?'Fuentes consultadas':'Fontes consultadas';wrap.appendChild(heading);
 list.forEach(source=>{const a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=source.title||source.domain||source.url;a.title=source.domain||source.url;wrap.appendChild(a)});
 if(typeof searchEntryPoint==='string'&&searchEntryPoint.length){
  try{const parsed=new DOMParser().parseFromString(searchEntryPoint,'text/html');const link=[...parsed.querySelectorAll('a[href]')].find(a=>a.href.startsWith('https://'));
   if(link){const a=document.createElement('a');a.href=link.href;a.target='_blank';a.rel='noopener noreferrer';a.className='swap-ai-google-search';a.textContent=appLanguage==='en'?'Explore related Google Search':appLanguage==='es'?'Ver búsqueda relacionada en Google':'Ver pesquisa relacionada no Google';wrap.appendChild(a)}
  }catch{}
 }
 if(list.length||wrap.querySelector('.swap-ai-google-search')){aiMsgs.appendChild(wrap);aiMsgs.scrollTop=aiMsgs.scrollHeight}
}
function aiText(pt,en,es){return appLanguage==='en'?en:appLanguage==='es'?es:pt}
async function aiEnsurePersonalizationConsent(current){
 if(!current()||!user||aiMsgs.querySelector('.swap-ai-consent'))return;
 const owner=user.id;
 const read=()=>sb.from('luma_personalization_consents').select('consented,revoked_at').eq('user_id',owner).maybeSingle();
 try{
  let result=await read();
  if(!current())return;
  if(Number(result.error?.status)===401){
   await aiFreshAccessToken(true,current);
   if(!current())return;
   result=await read();
  }
  if(!current()||result.data)return;
  if(result.error)throw result.error;
 }catch{
  if(current())aiAdd('assistant',aiText('Não consegui conferir sua escolha de privacidade. Você pode continuar conversando.','I could not check your privacy preference. You can keep chatting.','No pude comprobar tu preferencia de privacidad. Puedes seguir conversando.'));
  return;
 }
 if(aiMsgs.querySelector('.swap-ai-consent'))return;
 const box=document.createElement('div');box.className='swap-ai-consent';box.dataset.noTranslate='';
 const title=document.createElement('strong');
 function localize(){
 title.textContent=aiText('Posso guardar suas preferências de viagem?','May I save your travel preferences?','¿Puedo guardar tus preferencias de viaje?');
 desc.textContent=aiText(
  'Com sua autorização, a SwapStay guarda seus gostos e destinos no perfil e no CRM para personalizar recomendações. Você pode conversar sem aceitar.',
  'With your permission, SwapStay saves your preferences and destinations in your profile and CRM to personalize suggestions. You can chat without agreeing.',
  'Con tu permiso, SwapStay guarda tus preferencias y destinos en tu perfil y en el CRM para personalizar las recomendaciones. Puedes conversar sin aceptar.');
 yes.textContent=aiText('Sim, pode guardar','Yes, save them','Sí, guardar');
 no.textContent=aiText('Prefiro não','No, thanks','Prefiero que no');
 }
 const desc=document.createElement('p');
 const actions=document.createElement('div');actions.className='swap-ai-consent-actions';
 const yes=document.createElement('button');yes.type='button';yes.className='swap-ai-consent-yes';
 const no=document.createElement('button');no.type='button';no.className='swap-ai-consent-no';
 box.localize=localize;localize();
 async function save(choice){
  if(!current()||!box.isConnected||yes.disabled)return;
  yes.disabled=no.disabled=true;
  try{
   await aiFreshAccessToken(false,current);
   if(!current()||!box.isConnected)return;
   const now=new Date().toISOString();
   const result=await sb.from('luma_personalization_consents').upsert({
    user_id:owner,consented:choice,consent_version:'1.0',
    purpose:choice?'Salvar preferências de viagem para personalizar recomendações e o CRM SwapStay':'Preferências de viagem não serão salvas para personalização futura',
    accepted_at:choice?now:null,revoked_at:choice?null:now,updated_at:now
   },{onConflict:'user_id'});
   if(!current()||!box.isConnected)return;
   if(result.error)throw result.error;
   box.remove();
   aiAdd('assistant',choice?aiText('Preferências autorizadas. Você pode retirar a autorização quando quiser.','Preferences enabled. You can withdraw consent at any time.','Preferencias autorizadas. Puedes retirar el permiso cuando quieras.'):
    aiText('Tudo bem. Vamos conversar sem guardar suas preferências no perfil.','We can chat without saving preferences to your profile.','Podemos conversar sin guardar preferencias en tu perfil.'));
  }catch{
   if(!current()||!box.isConnected)return;
   yes.disabled=no.disabled=false;
   toast(aiText('Não foi possível registrar sua escolha. Tente novamente.','Could not save your choice. Try again.','No se pudo guardar tu elección. Inténtalo de nuevo.'));
  }
 }
 yes.onclick=()=>save(true);no.onclick=()=>save(false);
 actions.append(yes,no);box.append(title,desc,actions);aiMsgs.appendChild(box);aiMsgs.scrollTop=aiMsgs.scrollHeight;
}

function aiBrowserFallback(message){
 const q=String(message||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const en=appLanguage==='en',es=appLanguage==='es';
 const say=(pt,a,b)=>en?a:es?b:pt;
 if(/\b(oi|ola|hello|hi|hola|bom dia|boa tarde|boa noite)\b/.test(q))return say('Oi! ❤️ Sou a Luma, sua Personal Travel do SwapStay. Você prefere praia e mar ou frio e montanha?','Hi! ❤️ I am Luma, your SwapStay Personal Travel. Do you prefer beaches and sea or mountains and cold weather?','¡Hola! ❤️ Soy Luma, tu Personal Travel de SwapStay. ¿Prefieres playa y mar o frío y montaña?');
 if(/multipropriedade|timeshare|tempo compartilhado|cota/.test(q))return say('Multipropriedade é um modelo em que várias pessoas compartilham a titularidade de um imóvel e têm períodos de uso definidos. No Brasil, há regras próprias; não é automaticamente igual a clube de férias ou programa de pontos. Quer entender as diferenças?','Fractional ownership lets multiple people share property title with defined usage periods. It is not automatically the same as vacation clubs or points programs. Want to compare them?','La multipropiedad permite compartir la titularidad de un inmueble con períodos de uso definidos. No es automáticamente igual a clubes vacacionales o puntos. ¿Quieres comparar?');
 if(/\b(rci|booking|airbnb)\b/.test(q))return say('No SwapStay, você encontra viajantes, descobre hospedagens e combina aluguéis ou trocas. Qual destino você tem em mente?','On SwapStay, you can meet travelers, discover stays and arrange rentals or exchanges. Where would you like to go?','En SwapStay puedes conocer viajeros, descubrir alojamientos y acordar alquileres o intercambios. ¿Adónde te gustaría viajar?');
 if(/swapstay|comunidade|gratuit|pagar|assinatura/.test(q))return say('O SwapStay é uma comunidade de viajantes e anfitriões para descobrir oportunidades de hospedagem, aluguel e troca. A participação essencial é gratuita. ❤️','SwapStay is a community for travelers and hosts to discover accommodation, rental and exchange opportunities. Core participation is free. ❤️','SwapStay es una comunidad de viajeros y anfitriones para descubrir alojamiento, alquiler e intercambio. La participación esencial es gratuita. ❤️');
 if(/praia|mar|frio|montanha|sonho|viagem|destino/.test(q))return say('Vamos começar pelo tipo de viagem que combina com você. ❤️ Prefere descansar à beira-mar, explorar montanhas ou conhecer uma cidade cheia de cultura e gastronomia?','Let’s start with the kind of trip you love. ❤️ Do you prefer the seaside, mountains, or a city full of culture and food?','Empecemos por el tipo de viaje que te gusta. ❤️ ¿Prefieres el mar, las montañas o una ciudad llena de cultura y gastronomía?');
 return say('Continuo aqui com você. ❤️ Estou no modo de continuidade: consigo responder perguntas básicas sobre SwapStay, viagens, hospedagem e multipropriedade. Algumas funções personalizadas e pesquisas ao vivo podem voltar quando a conexão for restabelecida. O que gostaria de descobrir?','I am still here with you. ❤️ I am in continuity mode: I can answer basic questions about SwapStay, travel, accommodation and fractional ownership. Personalized features and live research may return when the connection is restored. What would you like to explore?','Sigo aquí contigo. ❤️ Estoy en modo de continuidad: puedo responder preguntas básicas sobre SwapStay, viajes, alojamiento y multipropiedad. Algunas funciones personalizadas y búsquedas en vivo volverán cuando se restablezca la conexión. ¿Qué quieres descubrir?');
}

async function aiSendMessage(){
 const current=activeChatView();
 if(aiBusy||!current()||!aiPanel.classList.contains('open'))return;
 const message=aiInput.value.trim();if(!message)return;const isMember=!!user;aiInput.value='';aiAdd('user',message);aiBusySet(true);lumaClearMoodTimers();aiPanel.classList.remove('idle','yawning');aiPanel.classList.add('thinking');lumaSetPose('thinking');const lumaWaitTimer=setTimeout(()=>{if(!current())return;aiPanel.classList.add('waiting-long');lumaSetPose('thinking')},12000);const pending=document.createElement('div');pending.className='swap-ai-msg assistant';pending.textContent=aiLang().thinking;aiMsgs.appendChild(pending);aiMsgs.scrollTop=aiMsgs.scrollHeight;try{let requestTimeoutId,expired=false;const requestPromise=isMember?aiInvokeAuthedFunction('swapstay-ai',{body:{action:'chat',message,language:appLanguage,conversation_id:aiConversation}},()=>!expired&&current()):sb.functions.invoke('swapstay-luma-visitor',{body:{message,language:appLanguage,session_id:visitorId(),history:aiVisitorHistory}});const timeoutPromise=new Promise((_,reject)=>{requestTimeoutId=setTimeout(()=>{expired=true;reject(new Error('Luma demorou mais que o esperado.'))},22000)});const {data,error}=await Promise.race([requestPromise,timeoutPromise]).finally(()=>clearTimeout(requestTimeoutId));
 if(!current())return;
 pending.remove();if(error)throw error;if(data?.error){if(data.error.includes('GEMINI_API_KEY'))aiSetup();throw new Error(data.error)}if(isMember)aiConversation=data.conversation_id||aiConversation;else{aiVisitorHistory.push({role:'user',content:message},{role:'model',content:data.answer||''});aiVisitorHistory=aiVisitorHistory.slice(-20);try{sessionStorage.setItem('swapstay_luma_visitor_history',JSON.stringify(aiVisitorHistory))}catch(_){}}aiAdd('assistant',data.answer||'Não recebi uma resposta.');if(!aiSpeakEnabled)lumaReactToAnswer(data.answer||'');if((data.marketplace?.active_listings||[]).length)aiAddOffers(data.marketplace.active_listings);if((data.catalog_resorts||[]).length)aiAddResorts(data.catalog_resorts)}catch(e){if(!current())return;pending.remove();let errorMessage=String(e?.message||'Não foi possível conectar à assistente.');try{const detail=await e?.context?.json?.();if(detail?.error)errorMessage=detail.error}catch{}if(!current())return;
 const normalizedError=errorMessage.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const onboardingRequired=/conclua seu cadastro|cpf|onboarding/.test(normalizedError);
 const rateLimited=/aguarde alguns minutos|limite de mensagens/.test(normalizedError);
 const friendlyError=onboardingRequired?(appLanguage==='en'?'Complete your SwapStay registration, including CPF verification, before using Luma.':appLanguage==='es'?'Completa tu registro en SwapStay, incluida la verificación de CPF, antes de usar Luma.':'Para usar a Luma, conclua o cadastro exigido pelo SwapStay, incluindo a confirmação do CPF.'):rateLimited?(appLanguage==='en'?'You have reached the temporary message limit. Please wait a few minutes and try again.':appLanguage==='es'?'Has alcanzado el límite temporal de mensajes. Espera unos minutos e inténtalo de nuevo.':'Você atingiu o limite temporário de mensagens. Aguarde alguns minutos e tente novamente.'):appLanguage==='en'?'I could not reach Luma right now. Your message is safe to retry.':appLanguage==='es'?'No pude conectar con Luma ahora. Puedes volver a intentarlo.':'Não consegui conectar com a Luma agora. Sua mensagem pode ser enviada novamente.';
 aiAdd('assistant',friendlyError);
 if(!onboardingRequired){
  const retryRow=document.createElement('div');retryRow.className='swap-ai-retry-row';
  const retryButton=document.createElement('button');retryButton.type='button';retryButton.className='swap-ai-retry-button';retryButton.textContent=appLanguage==='en'?'Try again':appLanguage==='es'?'Intentar de nuevo':'Tentar novamente';
  retryButton.addEventListener('click',()=>{if(!current()||!retryRow.isConnected)return;const lastUser=[...aiMsgs.querySelectorAll('.swap-ai-msg.user')].at(-1);const lastAssistant=[...aiMsgs.querySelectorAll('.swap-ai-msg.assistant')].at(-1);lastUser?.remove();lastAssistant?.remove();retryRow.remove();aiInput.value=message;aiSendMessage()});
  retryRow.appendChild(retryButton);aiMsgs.appendChild(retryRow);
 }
 aiMsgs.scrollTop=aiMsgs.scrollHeight;}finally{
  clearTimeout(lumaWaitTimer);
  if(current()){
   aiPanel.classList.remove('thinking','waiting-long');aiBusySet(false);
   if(aiPanel.classList.contains('open')&&aiPanel.contains(document.activeElement))aiInput.focus();
   lumaResetIdle();
  }
 }
}
aiPanel.setAttribute('role','dialog');
aiPanel.setAttribute('aria-label','Luma • SwapStay');
aiMsgs.setAttribute('role','log');
aiMsgs.setAttribute('aria-live','polite');
aiMsgs.setAttribute('aria-relevant','additions');
aiPanel.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.stopPropagation();aiDepartAndClose()}
});
function lumaVisible(visible){
 const button=$('swapAiLauncher');
 button?.setAttribute('aria-expanded',String(visible));
 button?.setAttribute('aria-controls','swapAiPanel');
 if(!visible)button?.focus({preventScroll:true});
}
async function launch(){
 if(window.__ssSignedOut)return;
 if(user?.id!==getUser()?.id)resetIdentity();
 user=getUser();appLanguage=getLanguage();
 const current=activeChatView();
 clearTimeout(departTimer);aiPanel.classList.remove('departing');$('swapAiEnd').disabled=false;
 aiPanel.classList.add('open');lumaVisible(true);$('swapAiClose').focus({preventScroll:true});
 lumaSetPose('wave',2600);lumaResetIdle();aiUpdate();
 if(!user){if(!aiMsgs.childElementCount)aiWelcome();return}
 await aiLoad(current);
 if(!current())return;
 await aiEnsurePersonalizationConsent(current);
 if(current()&&aiPanel.classList.contains('open')&&aiPanel.contains(document.activeElement))aiInput.focus();
}
function aiDepartAndClose(){if(!aiPanel.classList.contains('open')||aiPanel.classList.contains('departing'))return;aiPanel.classList.add('departing');stopInput();$('swapAiEnd').disabled=true;departTimer=setTimeout(()=>{aiPanel.classList.remove('open','departing','speaking','idle','yawning','waiting-long');lumaClearMoodTimers();lumaStopSpeaking();lumaSetPose('neutral');$('swapAiEnd').disabled=false;lumaVisible(false);if('speechSynthesis'in window)window.speechSynthesis.cancel()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:900)}
$('swapAiClose').addEventListener('click',aiDepartAndClose);
$('swapAiEnd').addEventListener('click',aiDepartAndClose);
window.addEventListener('ss-account-change',resetIdentity);
$('swapAiNew').addEventListener('click',()=>{
 if(window.__ssSignedOut||user?.id!==getUser()?.id)return;
 resetConversation();aiLoadedUser=user?.id||null;aiWelcome();aiInput.focus();
 if(user)void aiEnsurePersonalizationConsent(activeChatView());
});
$('swapAiVoice').addEventListener('click',()=>{aiSpeakEnabled=!aiSpeakEnabled;$('swapAiVoice').classList.toggle('active',aiSpeakEnabled);$('swapAiVoice').setAttribute('aria-pressed',String(aiSpeakEnabled));if(!aiSpeakEnabled&&'speechSynthesis'in window)window.speechSynthesis.cancel();else{const last=[...aiMsgs.querySelectorAll('.swap-ai-msg.assistant')].at(-1);if(last)aiSpeak(last.querySelector('span')?.textContent||last.textContent)}});
const aiMic=$('swapAiMic');
function aiMicState(recording){
 aiMic.classList.toggle('listening',recording);
 aiMic.setAttribute('aria-pressed',String(recording));
 aiMic.setAttribute('aria-label',recording?'Parar gravação de voz':'Gravar mensagem de voz');
 aiMic.title=recording?'Toque para finalizar a captura de voz':'Toque para falar com a Luma';
 aiMic.querySelector('.swap-ai-record-label').textContent=recording?'Parar':'Falar';
 aiMic.querySelector('.swap-ai-record-icon').textContent=recording?'■':'🎙';
}
aiMic.addEventListener('click',()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(aiRecognition){try{aiRecognition.stop()}catch(e){}return}
 if(!SR){toast(appLanguage==='en'?'Voice input is unavailable in this browser. Try Chrome and allow microphone access.':appLanguage==='es'?'La entrada de voz no está disponible. Prueba Chrome y permite el micrófono.':'A entrada por voz não está disponível neste navegador. Tente pelo Chrome e permita o acesso ao microfone.');return}
 const recognition=new SR();aiRecognition=recognition;
 recognition.lang=aiSpeechLang();recognition.interimResults=true;recognition.continuous=true;recognition.maxAlternatives=1;
 let finalText='';
 const original=aiInput.value.trim();
 recognition.onstart=()=>{aiMicState(true);aiInput.placeholder='Estou ouvindo… fale agora';aiInput.focus()};
 recognition.onresult=e=>{
  let interim='';
  for(let i=e.resultIndex;i<e.results.length;i++){
   const part=e.results[i][0]?.transcript||'';
   if(e.results[i].isFinal)finalText+=part+' ';else interim+=part;
  }
  const combined=[original,finalText.trim(),interim.trim()].filter(Boolean).join(' ');
  aiInput.value=combined;aiInput.focus();
 };
 recognition.onerror=e=>{
  const messages={
   'not-allowed':'Permita o acesso ao microfone nas configurações do navegador e tente novamente.',
   'service-not-allowed':'O navegador bloqueou o serviço de reconhecimento de voz.',
   'no-speech':'Não detectei fala. Toque em Falar e tente novamente.',
   'audio-capture':'Não encontrei um microfone disponível. Verifique se ele está conectado.',
   'network':'Falha de conexão no reconhecimento de voz. Verifique sua internet.'
  };
  if(e.error!=='aborted')toast(messages[e.error]||'Não consegui captar sua voz. Confira o microfone e as permissões.');
 };
 recognition.onend=()=>{
  if(aiRecognition===recognition)aiRecognition=null;
  aiMicState(false);aiInput.placeholder=aiLang().placeholder;
  if(finalText.trim())aiInput.focus();
 };
 try{recognition.start()}catch(e){aiRecognition=null;aiMicState(false);toast('Não foi possível iniciar o microfone. Tente novamente.')};
});
$('swapAiComposer').addEventListener('submit',e=>{e.preventDefault();aiSendMessage()});
aiInput.addEventListener('input',lumaResetIdle);aiPanel.addEventListener('pointerdown',lumaResetIdle);aiInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();aiSendMessage()}});
document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>{appLanguage=getLanguage();aiUpdate()},0)));
aiUpdate();

  return {launch};
}
