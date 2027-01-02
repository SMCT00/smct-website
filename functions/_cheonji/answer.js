// 휴대폰에서 온 부탁에 답한다. 노트북에서도 인터넷 서버에서도 똑같이 쓴다.
import {current} from './base.js'
import {handle} from './core.js'
import {editKin,need,wipe,TERMS} from './kin.js'
import {mainHome} from './core.js'
import {toHome} from './notify.js'
const HOME='http://127.0.0.1:8960'
// 기기 번호·초대처럼 중요한 일은 컴퓨터에서만 한다. AI 열쇠는 잠근 것만 받는다.
export const reads=['state','mini','progress','match','steps','park','partyGame']
export const writes=['talk','study','lesson','learn','photo','zone','voice','care','game','match','steps','park','shop','clinic','life','remindDone','persona','rename','young','evolve','fare','memory','feedback','card','sound','voiceSettings','leader','letter','join','bring','house','switch','kids','speak','guide','models','connect','base','free','limit','agree','remove','push','rules','allow','ask','first','party']
const pack=v=>new TextEncoder().encode(JSON.stringify(v))
export const no=(status,error,more)=>({status,type:'application/json',bytes:pack({error,...more})})
// 식구의 휴대폰: 입양은 할 수 있지만 다른 집으로 들어가거나 초대할 수는 없다.
export const kinWrites=[...writes.filter(n=>n!=='join'&&n!=='base'),'adopt','guard','quit']
// session: {read(),write(cookie)} — 이 휴대폰이 기억하는 입장표.
export function answers(base,kin,session){
 // 누구의 휴대폰인지 함께 넘겨, 집이 아직 이어지지 않았어도 주인으로 보이지 않게 한다.
 const env=base
 let cookie
 const ask=(name,method,body,etag)=>handle(new Request(HOME+'/api/'+name,{method,headers:{host:'127.0.0.1:8960',origin:HOME,'content-type':'application/json',...(cookie?{cookie}:{}),...(etag?{'if-none-match':etag}:{})},body:method==='POST'?body:undefined}),{...base,...(kin?{kinId:kin.id}:{})})
 const keep=async r=>{
  const got=r.headers.get('set-cookie')?.match(/cj=[a-f0-9]{64}/)?.[0]
  if(r.ok&&got){cookie=got;await session.write(cookie)}
 }
 // 주인이 같이 쓰기로 허락한 어른에게만 주인의 제미나이를 이어 준다. 하루 40번까지.
 // 구글이 붐벼 실패하면 다음에 말을 걸 때 다시 잇는다.
 const lend=async()=>{
  if((await current(env))?.on)return
  const k=kin&&await env.store.get('kin/'+kin.id),h=k?.owner&&await env.store.get('owner/'+k.owner)
  if(!k?.adult||!k.share||!h||h.noLend||h.friends.length)return
  const at=base.lent??=new Map()
  if(!at.get(k.id)?.open&&env.now()-(at.get(k.id)?.t??-Infinity)>60000){
   const one={t:env.now(),open:true};at.set(k.id,one)
   one.work=ask('connect','POST',JSON.stringify({id:'gemini',pc:true,quick:true})).then(r=>{if(!r.ok)console.log('같이 쓰기 연결 실패',r.status)}).catch(()=>{}).finally(()=>{one.open=false})
  }
  return at.get(k.id)?.work
 }
 return async job=>{
  cookie??=await session.read()||''
  const {name,method}=job
  if(!(method==='POST'?kin?kinWrites:writes:method==='GET'?reads:[]).includes(name))return no(403,'이 일은 컴퓨터에서 해 주세요.')
  // 처음 한 번만 저절로 잇는다. 컴퓨터에서 끊으면 연결 번호를 넣어야 다시 들어온다.
  if(kin&&name==='guard'||kin&&name==='quit'){
   let b;try{b=JSON.parse(job.body)}catch{return no(400,'입력 내용을 확인해 주세요.')}
   const k=await env.store.get('kin/'+kin.id),t=env.now(),done={status:200,type:'application/json',etag:'',cry:false,bytes:pack({})}
   if(!k)return no(403,'초대가 끝났어요.')
   const tell=body=>{const work=mainHome(env.store).then(h=>h&&toHome(env,h,{title:'천지창조',body,tag:'guard',url:'#setup'},{ttl:86400})).catch(()=>{});env.later?.(work)}
   if(name==='guard'){
    // 보호자가 아이 기기에서 안내를 읽고 적는다. 전화로 확인하기 전에는 아이의 집이 생기지 않는다.
    if(!['guardian','wait'].includes(need(k,t)))return no(409,'이미 확인이 끝났어요. 화면을 새로 열어 주세요.')
    const who=String(b.name??'').trim(),phone=String(b.phone??'').replace(/[\s-]/g,'')
    if(b.agree!==TERMS)return no(409,'안내가 바뀌었어요. 화면을 새로 열어 주세요.')
    if(!who||who.length>20||!/^0\d{8,10}$/.test(phone)||!['부모','조부모','그 밖의 법정대리인'].includes(b.rel))return no(400,'보호자 이름과 전화번호, 아이와의 관계를 확인해 주세요.')
    await editKin(env.store,k.id,o=>o.ok?o:({...o,guard:{name:who,phone,rel:b.rel,at:t,v:TERMS}}))
    tell(k.name+' 보호자가 동의했어요. 컴퓨터 앱 설정에서 번호를 보고 전화로 확인해 주세요.')
    return done
   }
   if(b.sure!==true)return no(400,'입력 내용을 확인해 주세요.')
   // 어린이는 혼자 지우지 못한다. 보호자와 이야기하도록 주인에게 알린다.
   if(!k.adult&&!k.teen){await editKin(env.store,k.id,o=>({...o,quit:t}));tell(k.name+' 기기에서 그만두고 자료를 지워 달라고 했어요. 보호자와 확인해 주세요.');return done}
   await wipe(env.store,k.id);await env.kin?.drop?.(k.id);try{await env.kin?.push?.()}catch{}
   return done
  }
  if(kin&&!cookie&&name!=='adopt')return no(401,'아직 함께 사는 친구가 없어요.',{need:need(await env.store.get('kin/'+kin.id)||kin,env.now()),terms:TERMS,name:kin.name,adult:kin.adult,share:kin.share,base:!!(await current(env))?.on})
  if(!kin&&!cookie&&name!=='join')await keep(await ask('desktop','POST',JSON.stringify({key:env.desktopKey,device:'대표님 휴대폰'})))
  let body=job.body
  if(name==='models'||name==='connect'||name==='base')try{
   const {sealed,key,pc,...b}=JSON.parse(body)
   if(key||pc)return no(400,'열쇠를 잠그지 못했어요. 화면을 새로 열고 다시 해 주세요.')
   if(sealed)b.key=await env.unseal(sealed)
   body=JSON.stringify(b)
  }catch{return no(400,'열쇠를 읽지 못했어요. 화면을 새로 열고 다시 해 주세요.')}
  if(name==='join')try{body=JSON.stringify({code:JSON.parse(body).code,device:'대표님 휴대폰'})}catch{return no(400,'입력 내용을 확인해 주세요.')}
  // 안내를 읽고 동의해야 집이 생긴다. 만 14세 미만은 보호자 동의 확인이 먼저다.
  if(kin&&name==='adopt'){
   const k=await env.store.get('kin/'+kin.id)||kin,left=need(k,env.now())
   let b={};try{b=JSON.parse(body)}catch{}
   if(left==='self'){
    if(b.agree!==TERMS)return no(409,'먼저 개인정보 안내에 동의해 주세요.')
    await editKin(env.store,kin.id,o=>({...o,ok:{by:'self',at:env.now(),v:TERMS}}))
   }else if(left)return no(409,'보호자의 동의를 먼저 확인해야 해요.')
  }
  if(kin&&name==='adopt')try{body=JSON.stringify({...JSON.parse(body),device:kin.name+' 휴대폰'})}catch{return no(400,'입력 내용을 확인해 주세요.')}
  if(name==='talk')await lend()
  const r=await ask(name,method,body,job.etag?.replace(/^W\//,''))
  if(name==='join')await keep(r)
  if(kin&&name==='adopt'&&r.ok){
   await keep(r)
   const {owner}=await r.json()
   if(owner){
    if(await editKin(env.store,kin.id,k=>({...k,owner}))){
     const work=lend();env.later?.(work)
    }
   }
   return {status:200,type:'application/json',etag:'',cry:false,bytes:pack({})}
  }
  const bytes=new Uint8Array(await r.arrayBuffer())
  if(bytes.length>1300000)return no(413,'내용이 너무 길어서 휴대폰으로 보내지 못했어요.')
  return {status:r.status,type:r.headers.get('content-type')||'',etag:r.headers.get('etag')||'',cry:r.headers.has('x-cry'),bytes}
 }
}
