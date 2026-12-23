// 앱 기본 AI: 주인이 오픈AI 열쇠를 한 번 넣어 두면, 식구들은 아무것도 등록하지 않고 바로 이야기한다.
// 켜져 있는 동안 제미나이는 어느 집에서도 쓰지 않는다(구글은 18세 미만이 쓸 만한 앱에 제미나이를 넣지 못하게 한다).
import {encrypt,readBounded,requestAI} from './providers.js'
import {day} from './team.js'
const URL_='https://api.openai.com/v1',AAD='base/ai',MODEL='gpt-6-luna'
export const KEY='base/ai'
export const HARD='지금은 그 얘기 말고 다른 얘기를 하자. 궁금하거나 걱정되는 게 있으면 엄마 아빠나 선생님께 물어봐 줘.'
export const TEEN=' 상대는 만 14~17세 청소년이다. 나이에 맞는 말만 해. 성적인 이야기, 연애 상대 역할, 술·담배·약물, 도박, 위험한 도전, 살 빼기나 몸매 이야기는 하지 말고, 그런 얘기가 나오면 부드럽게 다른 이야기로 돌리고 믿을 만한 어른과 이야기하게 해. 집 주소·학교·전화번호·비밀번호는 묻지 마. 너는 사람이 아니라 AI 동물이고, 이 대화를 부모도 볼 수 있다는 것을 숨기지 마.'
// 청소년의 AI: 나가는 자료 전체와 돌아온 말을 단계마다 검사한다. 하나라도 걸리면 거기서 멈춘다.
export const guarded=(env,key,call)=>Object.assign(async(p,task,input)=>{
 const stop=async v=>{const bad=await safe(env,key,typeof v==='string'?v:JSON.stringify(v));if(bad)throw {bad}}
 await stop(input)
 const out=await call(p,task+TEEN,input)
 if(out)await stop(out)
 return out
},{pause:call.pause})
// 만 14세 미만일 때 나눈 말과 기억은 허락한 뒤에도 내보내지 않는다.
export function since(s,at){
 const i=s.chat.findIndex(c=>c.at>=at)
 return {...s,chat:i<0?[]:s.chat.slice(i),memory:s.memory.filter(m=>m.at>=at)}
}
// 한 번씩만 물어 열쇠와 충전이 살아 있는지 본다.
export async function askBase(env){
 const b=await env.store.get(KEY)
 if(!b?.on)return ''
 const key=await reveal(b,env.secret)
 try{await requestAI(env,{id:'base',baseURL:URL_,model:MODEL},key,'짧게 확인이라고 답해.','시험',true);await safe(env,key,'안녕');return '200'}catch(e){return '실패 '+(e?.code||'')}
}
export const usable=(base,me)=>!!base?.on&&(!me||me.adult===true||me.teen===true)
// 식구마다의 하루 횟수. 전체 횟수는 따로 센다.
export const friendOf=(base,me)=>({id:'base',name:'기본 AI',baseURL:URL_,model:MODEL,limit:!me||me.adult?base.adult:base.teen,score:-1,box:base.box})
export const reveal=(base,secret)=>encrypt(secret,AAD,null,base.box)
export async function safe(env,key,text){
 const r=await env.fetch(URL_+'/moderations',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model:'omni-moderation-latest',input:text})})
 if(!r.ok){await r.body?.cancel();throw {code:r.status}}
 const one=JSON.parse(await readBounded(r,65536)).results?.[0]
 if(typeof one?.flagged!=='boolean')throw Error()
 const hit=Object.entries(one.categories||{}).filter(([,v])=>v).map(([k])=>k)
 return one.flagged||hit.length?hit.some(k=>/^self-harm|minors/.test(k))?'help':'hard':''
}
// 전체 하루 횟수: 요금이 뜻밖에 커지지 않게 막는다.
export async function spend(update,store,now,base){
 let ok=false
 await update(store,'usage/base/all',a=>{
  if(a.day!==day(now)){a.day=day(now);a.count=0}
  if(ok=a.count<base.total)a.count++
 })
 return ok
}
const count=(v,max)=>Number.isSafeInteger(v)&&v>=1&&v<=max
export async function setBase(env,b,check,update){
 const {store}=env,old=await store.get(KEY),next={}
 for(const [k,max] of [['adult',500],['teen',200],['total',20000]])if(b[k]!==undefined){check(count(b[k],max));next[k]=b[k]}
 if(b.key!==undefined){
  check(typeof b.key==='string'&&/^sk-[\w-]{20,400}$/.test(b.key.trim()),400,'오픈AI 열쇠는 sk- 로 시작해요. 처음부터 끝까지 다시 복사해 붙여 주세요.')
  const key=b.key.trim()
  try{
   await requestAI(env,{id:'openai',baseURL:URL_,model:MODEL},key,'짧게 확인이라고 답해.','시험',true)
   await safe(env,key,'안녕')
  }catch(e){
   check(e?.code!==401,409,'열쇠가 맞지 않아요. 처음부터 끝까지 다시 복사해 붙여 주세요.')
   check(e?.code!==402,409,'오픈AI에 충전된 금액이 없어요. 충전한 뒤 다시 눌러 주세요.')
   check(e?.code!==451,409,'지금은 우리 서버가 오픈AI에 닿지 못하는 곳을 거쳤어요. 열쇠는 괜찮을 수 있으니 조금 뒤에 다시 눌러 주세요.')
   check(e?.code!==403&&e?.code!==404,409,'이 열쇠로는 기본 모델을 쓸 수 없어요. 열쇠 권한을 "All"로 만들어 주세요.')
   check(e?.code!==429,429,'오픈AI가 잠시 붐벼요. 1분 뒤에 다시 눌러 주세요.')
   throw e
  }
  next.box=await encrypt(env.secret,AAD,key);next.on=true
 }
 if(b.on!==undefined){check(typeof b.on==='boolean'&&(!b.on||next.box||old?.box));next.on=b.on}
 await update(store,KEY,x=>{Object.assign(x,{adult:100,teen:40,total:500,on:false,...x},next)})
}
export async function showBase(env){
 const b=await env.store.get(KEY),u=await env.store.get('usage/base/all')
 return {set:!!b?.box,on:!!b?.on,adult:b?.adult??100,teen:b?.teen??40,total:b?.total??500,used:u?.day===day(env.now())?u.count:0}
}
