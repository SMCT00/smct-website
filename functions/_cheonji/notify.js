// 휴대폰 알림을 누구에게 언제 보낼지. 동물이 먼저 건네는 안부는 하루 한두 번, 밤에는 보내지 않는다.
// 조르거나 미안하게 만드는 말은 보내지 않는다(글감은 bank.js).
import './public/engine.js'
import {push} from './push.js'
import {LINES} from './bank.js'
import {dayKey,hm,pick,napOf} from './days.js'
import {house,tidy} from './kin.js'
const E=globalThis.Engine
async function update(store,key,fn){
 for(let i=0;i<20;i++){
  const old=await store.get(key);if(!old)return
  const next=structuredClone(old),rev=old.rev??0
  if(fn(next)===false)return
  next.rev=rev+1
  if(await store.compareAndSet(key,rev,next,true))return next
 }
}
// 한 집의 모든 기기에 보낸다. 알림을 끈 기기는 목록에서 뺀다. 받은 기기 수를 돌려준다.
export async function toHome(env,id,payload,opts){
 const x=await env.store.get('owner/'+id),subs=x?.push||[]
 if(!subs.length)return 0
 const gone=[]
 const got=await Promise.all(subs.map(async s=>{
  try{const status=await push(env,s,payload,opts);if(status===404||status===410)gone.push(s.id);return status>=200&&status<300}catch{return false}
 }))
 if(gone.length)await update(env.store,'owner/'+id,h=>{h.push=(h.push||[]).filter(p=>!gone.includes(p.id))})
 return got.filter(Boolean).length
}
const minOf=(t,tz)=>{const d=new Date(t+tz*60000);return d.getUTCHours()*60+d.getUTCMinutes()}
const num=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
// 지금 이 집에 안부를 보낼 때인가. 보낼 때면 'm'(아침)이나 'd'(낮)를 돌려준다.
export function due(x,id,t){
 const p=x?.pet
 if(!p||!x.push?.length||!x.hello||E.tick(p,t).passed||p.farewellAt!=null||p.napping||napOf(x,t))return
 const tz=p.tz??540,k=dayKey(t,tz),m=minOf(t,tz),seen=Math.max(0,...(x.devices||[]).map(d=>d.last||0)),away=(t-seen)/86400000
 // 방금까지 놀았거나, 두 주 넘게 안 온 집에는 보내지 않는다. 사흘 넘게 안 오면 사흘에 한 번만.
 if(t-seen<3*3600000||away>14||away>3&&Math.floor(Date.parse(k)/86400000)%3)return
 const bed=hm(x.rules?.bed),sent=x.helloLog?.day===k?x.helloLog:{}
 if(bed!=null&&(bed-m+1440)%1440<=60)return
 const off=num(id+k)
 if(x.hello>=2&&!sent.m&&m>=450+off%40&&m<540)return 'm'
 if(!sent.d&&m>=960+off%120&&m<1140)return 'd'
}
// 일요일 낮: 부모에게 아이의 한 주 요약을 볼 수 있다고 알린다(한 주에 한 번, 아이가 한 말은 싣지 않는다).
async function weekly(env,t,homes){
 const kin=(await env.store.list('kin/')).map(([,k])=>k)
 if(!kin.some(k=>!k.adult&&k.owner))return 0
 // 부모: 처음 만든 집(식구 표가 없는 집)과, 주인이 부모로 정한 어른의 집
 const parents=new Set([...(kin.some(k=>!k.adult&&k.owner&&!house(k))?homes:[]).filter(([,x])=>!x.kinId&&x.pet).map(([key])=>key.slice(6)),...kin.filter(k=>k.adult===true&&k.parent===true&&k.owner&&kin.some(c=>!c.adult&&c.owner&&house(c)===house(k))).map(k=>k.owner)])
 let sent=0
 for(const id of parents){
  const x=homes.find(([key])=>key==='owner/'+id)?.[1]
  if(!x?.push?.length||!x.pet)continue
  const tz=x.pet.tz??540,d=new Date(t+tz*60000),m=d.getUTCHours()*60+d.getUTCMinutes(),k=dayKey(t,tz)
  if(d.getUTCDay()!==0||m<600||m>=1200||x.weekSent===k)continue
  const mine=await update(env.store,'owner/'+id,h=>{if(h.weekSent===k)return false;h.weekSent=k})
  if(mine)sent+=await toHome(env,id,{title:'천지창조',body:'아이의 한 주 요약이 준비됐어요. 육아 화면에서 볼 수 있어요.',tag:'week',url:'#kids'},{ttl:43200})
 }
 return sent
}
let soft=0
// 5분에 한 번만 돈다. 여러 요청이 한꺼번에 와도 한 곳만 보낸다.
export async function tick(env){
 const t=env.now(),{store}=env
 if(t<soft)return 0
 soft=t+60000
 const old=await store.get('base/tick')
 if(old&&t-old.at<300000)return 0
 if(!await store.compareAndSet('base/tick',old?.rev??0,{rev:(old?.rev??0)+1,at:t}))return 0
 await tidy(store,t).catch(()=>{})
 const homes=await store.list('owner/')
 let sent=await weekly(env,t,homes).catch(()=>0)
 for(const [key,x] of homes){
  const id=key.slice(6),slot=due(x,id,t)
  if(!slot)continue
  const k=dayKey(t,x.pet.tz??540)
  // 먼저 보냈다고 적고 나서 보낸다(두 번 가는 것보다 한 번 빠지는 편이 낫다).
  const mine=await update(store,key,h=>{if(due(h,id,t)!==slot)return false;h.helloLog={...(h.helloLog?.day===k?h.helloLog:{}),day:k,[slot]:true}})
  if(!mine)continue
  sent+=await toHome(env,id,{title:x.pet.name,body:pick(slot==='m'?LINES.helloMorning:LINES.helloDay,id+k+slot),tag:'hello',url:''},{ttl:3600})
 }
 return sent
}
export const again=()=>{soft=0}
