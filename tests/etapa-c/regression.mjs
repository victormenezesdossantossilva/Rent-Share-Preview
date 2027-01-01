import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const auth=readFileSync('auth-screens.20261227.js','utf8');
const src=readFileSync('secondary-screens.js','utf8');
const noop=()=>{};
for(const authMode of ['login','signup'])for(const fail of [true,false]){
 let entered=false,shown='',requests=0;
 const button={},input={authsubmit:button,authemail:{value:'test@example.invalid'},authpass:{value:'Aa!3'.repeat(2)},authusername:{value:'tester'},authform:{querySelector:()=>null}};
 const handler=async()=>{requests++;return fail?{error:{message:authMode==='login'?'invalid login credentials':'already registered'}}:{data:{session:{}}}};
 const submit=vm.runInNewContext(auth.slice(0,auth.indexOf('export async function savePassword')).replace('export ','')+';authSubmit',{
  console:{error:noop},authMode,$:id=>input[id]||{checked:true},authMsg:m=>shown=m,window:{supabase:true},startLoading:noop,finishLoading:noop,boot:()=>entered=true,setTimeout,clearTimeout,
  sb:{auth:{signUp:handler,signInWithPassword:handler},from:()=>({select:()=>({ilike:()=>({limit:async()=>({data:[]})})})})}
 });
 await submit({preventDefault:noop});assert.equal(requests,1);assert.equal(entered,!fail);assert.equal(button.disabled,false);
 if(fail)assert.match(shown,/incorretos|recupere/);
}
for(const fail of [false,true]){
 let send,error=false;
 const input={value:'olá'},button={};
 const code=src.slice(src.indexOf(' let sending=false;',src.indexOf('async function chatroom()')),src.indexOf(' if(chatChannel){',src.indexOf(' let sending=false;',src.indexOf('async function chatroom()')))).trim();
 vm.runInNewContext(code,{$:id=>({sendform:{addEventListener:(_,f)=>send=f},messageinput:input})[id],err:()=>error=true,current:()=>true,form:{isConnected:true},roomId:'room',sb:{rpc:async(name,args)=>{assert.equal(name,'send_message');assert.equal(args.p_conversation_id,'room');return {error:fail}}}});
 await send({preventDefault:noop,submitter:button});assert.equal(button.disabled,false);assert.equal(input.value,fail?'olá':'');assert.equal(error,fail);
 const events=[],btn={dataset:{follow:'second'},setAttribute:noop,classList:{contains:()=>true,toggle:noop}};
 const follow=vm.runInNewContext(src.slice(src.indexOf('async function followUser'),src.indexOf('async function confirmExchangeCompletion'))+';followUser',{
 window:{},socialSession:1,navigationVersion:1,
 document:{querySelectorAll:()=>[btn],querySelector:()=>null},pendingFollows:new Set(),user:{id:'first'},$:noop,track:async(type,city,resort,meta)=>events.push([type,meta.author_id]),toast:noop,
 sb:{from:()=>({insert:async()=>({error:fail}),delete:()=>({eq:()=>({eq:async()=>({error:fail})})})})}});
 if(fail)await assert.rejects(follow('second',false));else await follow('second',false);
 assert.equal(btn.dataset.following,String(!fail));
 assert.deepEqual(events,fail?[]:[['follow','second']]);
 if(!fail){await follow('second',true);assert.equal(btn.dataset.following,'false')}
}
console.log('Login, signup, message and follow controls OK');
const start=src.indexOf(" $('cpfRegistrationForm')?.addEventListener");
const end=src.indexOf('\n });\n});',start)+5;
assert.ok(end>start);
for(const [result,pattern] of [
 [{data:true},/cadastrado com segurança/],[{data:false},/^CPF já cadastrado[.] Deseja recuperar sua conta[?]$/],
 [{error:{message:'cpf_rate_limit',details:'120'}},/2 min/],
 [{error:{message:'cpf_already_linked'}},/preservado/],
 [{error:{message:'untrusted'}},/não confirmou/],[{data:null},/não confirmou/],
 [{error:{message:'fetch'}},/conexão/]
]){
 let submit,message,closed=false,calls=0;
 const user={id:'first'},field={},button={isConnected:true},form={isConnected:true,elements:{cpfConsent:{checked:true}},querySelector:()=>button,setAttribute:noop,removeAttribute:noop};
 const env={window:{confirm:m=>{message=m;return false}},user,authenticatedUser:user,profile:{},navigator:{onLine:true},toast:m=>message=m,closeModal:()=>closed=true,field,status:{},digits:()=>null,validCPF:()=>true,cpfSaving:new Set(),$:id=>id==='cpfRegistrationForm'?{addEventListener:(_,f)=>submit=f}:null,
 sb:{auth:{getSession:async()=>({data:{session:{user}}})},rpc:async()=>{calls++;return result}}};
 vm.runInNewContext(src.slice(start,end),env);
 await Promise.all([1,2].map(()=>submit({preventDefault:noop,currentTarget:form})));
 assert.equal(calls,1);assert.equal(closed,result.data===true);assert.match(message,pattern);assert.equal(button.disabled,false);
}
console.log('Identity UI outcomes and duplicate submit OK');
