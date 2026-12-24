import {smalltalk} from './smalltalk.js'
import {kinOf} from './kin.js'
import {voice,voices} from './voice.js'
import {cry} from './cry.js'
import {HARD,current,usable,friendOf,safe,guarded,since,setBase,showBase} from './base.js'
import {AGREE,agreed,catalog,customURL,encrypt,readBounded,requestAI,suggest} from './providers.js'
import {day,status,roster,talk,study,lesson} from './team.js'
import {match,deal,ASK} from './match.js'
import {parse as plan,apply as secretary,due,hhmm} from './secretary.js'
// 돌봄 맡기기: 바쁠 때 맡기면 돌보미가 챙기고, 다녀왔다고 하면 바로 데려온다.
function sitter(x,job,t){
 const was=E.tick(x.pet,t).sitting
 if(job.kind==='unsit'&&!was)return '어서 와! 보고 싶었어.'
 x.pet=E.sit(x.pet,t,job.kind==='sit'?job.days:0)
 return job.kind==='sit'?(x.pet.sitting?'알았어! '+hhmm(x.pet.sit)+'까지 돌보미 선생님이랑 잘 지내고 있을게. 잘 다녀와!':'지금은 맡길 수 없어.'):'어서 와! 돌보미 선생님이랑 잘 놀았어. 이제 다시 같이 지내자!'
}
// 아이가 많이 힘든 말을 하면 놀자고 넘기지 않고 어른과 상담 전화로 잇는다.
const HELP=/죽고\s*싶|죽어\s*버리|자살|자해|사라지고\s*싶|살기\s*싫|때려|때렸|맞았어|왕따|괴롭혀|괴롭힘|만졌어|협박/
const helpSay='많이 힘들었겠다. 말해 줘서 정말 고마워. 네 잘못이 아니야. 지금 엄마 아빠나 선생님께 꼭 말해 줘. 청소년전화 1388은 밤에도 받아 줘. 지금 위험하면 112나 119에 바로 전화해.'
// 붐비는 모델은 5분 동안 뒤로 미룬다.
const down=new Map(),LITE='models/gemini-flash-lite-latest'
const E=globalThis.Engine,uuid=()=>crypto.randomUUID()
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
export const security={'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const send=(value,status=200,headers={})=>Response.json(value,{status,headers:{...security,...headers}})
// 멈춘 채 3분이 지난 공부는 끝난 것으로 본다(서버가 바뀌거나 꺼진 때).
const busy=(x,t)=>!!x.job?.active&&t-(x.job.at||0)<180000
// 주인집: 식구의 집이 아닌 것 가운데 가장 최근에 쓴 집.
export async function mainHome(store){
 const kin=new Set((await store.list('kin/')).map(([,k])=>k.owner)),recent=x=>Math.max(0,...x.devices.map(d=>d.last))
 return (await store.list('owner/')).filter(([k,x])=>x.pet&&x.devices?.length&&!x.kinId&&!kin.has(k.slice(6))).sort((a,b)=>recent(b[1])-recent(a[1]))[0]?.[0].slice(6)
}
function check(ok,status=400,message='입력 내용을 확인해 주세요.'){if(!ok)throw {status,message}}
function str(v,n){check(typeof v==='string'&&v.trim()&&v.length<=n);return v.trim()}
async function update(store,key,fn){
 for(let i=0;i<50;i++){
  const old=await store.get(key),next=structuredClone(old||{}),rev=old?.rev??0
  fn(next)
  next.rev=rev+1
  if(await store.compareAndSet(key,rev,next))return next
 }
 throw {status:409,message:'다시 시도해 주세요.'}
}
function pet(b,t){
 check(Object.hasOwn(E.species,b.species))
 check(b.sex===undefined||['m','f'].includes(b.sex))
 return {...E.create(b.species,str(b.name,16),str(b.owner,16),t),id:uuid(),...(b.sex?{sex:b.sex}:{})}
}
// 마당에서 노는 형제는 서로 돌봐 주므로 나이만 먹고 배고파지지 않는다.
function hold(p,t){
 const q=E.tick(p,p.rest||p.farewellAt!=null?t:p.lastAt)
 if(q.passed||q.rest||q.farewellAt!=null)return q
 const full={};for(const k of ['food','energy','hygiene','fun','love'])full[k]=Math.max(70,q[k])
 return {...q,...full,lastAt:t,low:null,poop:0,sleeping:false,sulking:false}
}
function settle(x,t){
 if(!x.family?.length)return
 x.family=x.family.filter(m=>{
  const q=hold(m.pet,t)
  if(q.passed&&!x.memorial.some(o=>o.id===q.id))archive(x,q,m.memory)
  return !q.passed
 })
}
function moment(s,id,text,t){
 if(!s.memory.some(m=>m.id===id))s.memory.unshift({id,kind:'moment',text,at:t})
}
function grow(s,t){
 const p=s.pet
 for(let i=1;i<=E.ageOf(p,t);i++){
  const d=i<=10?i*3:i<=20?30+(i-10)*7.5:i<=30?105+(i-20)*73:835-3650*Math.log((40-i)/10)
  moment(s,'age'+i,i+'살 생일'+(i===5?' · 한 뼘 자란 날':i===18?' · 어른이 된 날':''),p.bornAt+d*E.D)
 }
}
export async function handle(request,env){
 try{return await route(request,{...env,now:env.now||Date.now})}
 catch(e){return send({error:e?.status&&typeof e.status==='number'&&e.status>=400&&e.status<500?e.message:'연결이나 모델 응답을 확인해 주세요.'},[400,401,403,404,405,409,413,415,429].includes(e?.status)?e.status:502)}
}
async function route(r,env){
 const {store,now,secret,localEdition}=env,t=now(),u=new URL(r.url),h=r.headers,path=u.pathname.slice(5)
 check(u.pathname.startsWith('/api/'),404)
 if(localEdition&&!env.inside)check(['127.0.0.1:8960','localhost:8960'].includes(h.get('host'))&&h.get('host')===u.host,403)
 const post=r.method==='POST'
 check(post||r.method==='GET',405)
 let b={}
 if(post){
  check(h.get('origin')===u.origin,403)
  check(/^application\/json(?:\s*;|$)/i.test(h.get('content-type')),415)
  check(Number(h.get('content-length'))<=65536,413)
  try{b=JSON.parse(await readBounded(r,65536))}catch(e){check(false,e instanceof RangeError?413:400)}
  check(b&&typeof b==='object'&&!Array.isArray(b))
 }
 const token=h.get('cookie')?.match(/(?:^|;\s*)cj=([a-f0-9]{64})(?:;|$)/)?.[1]
 const digest=token&&await hash(token),session=digest&&await store.get('session/'+digest)
 const owner=session?.owner,key='owner/'+owner
 async function grant(id,recovery,initial){
  const raw=random(),device={id:uuid(),name:str(b.device||'내 컴퓨터',40),last:t},d=await hash(raw)
  await update(store,'owner/'+id,s=>{
   if(initial)Object.assign(s,initial)
   check(s.devices,403)
   s.devices.push(device)
  })
  await store.set('session/'+d,{owner:id,id:device.id})
  return send({owner:id,recovery},200,{'Set-Cookie':'cj='+raw+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000'+(u.protocol==='https:'?'; Secure':'')})
 }
 if(post&&path==='adopt'&&(!session||!(await store.get(key))?.devices.some(d=>d.id===session.id))){
  const id=uuid(),recovery=random(),p=pet(b,t)
  await store.set('restore/'+await hash(recovery),{owner:id})
  return grant(id,recovery,{pet:p,devices:[],friends:[],memory:[],chat:[],cards:[],memorial:[],free:true,...(env.kinId?{kinId:env.kinId}:{})})
 }
 if(post&&path==='join'){
  const code=str(b.code,64)
  const attempts=await update(store,'joinAttempts',a=>{
   if(!a.end||a.end<=t){a.end=t+300000;a.n=0}
   a.n++
  })
  check(attempts.n<=12,429,'잠시 뒤 다시 시도해 주세요.')
  if(code.length===64){
   const rec=await store.get('restore/'+await hash(code))
   check(rec,403)
   return grant(rec.owner)
  }
  const k='pair/'+await hash(code.toUpperCase()),pair=await store.get(k)
  check(pair&&pair.end>t&&!pair.used&&await store.compareAndSet(k,pair.rev,{rev:pair.rev+1,used:true}),403,'번호가 틀렸거나 만료됐어요.')
  check((await store.get('owner/'+pair.owner)).devices.some(d=>d.id===pair.device),403)
  return grant(pair.owner)
 }
 // 같은 컴퓨터의 바탕화면 동물은 이 계정만 읽을 수 있는 파일의 열쇠로 번호 없이 연결한다.
 if(post&&localEdition&&path==='desktop'){
  check(env.desktopKey?.length===64&&typeof b.key==='string'&&await hash(b.key)===await hash(env.desktopKey),403)
  const home=await mainHome(store)
  check(home,404,'아직 입양한 친구가 없어요.')
  return grant(home)
 }
 let s=owner&&await store.get(key)
 const auth=x=>check(x?.devices?.some(d=>d.id===session.id),401,'기기 허락이 필요해요.')
 auth(s)
 s.pet.persona??='auto'
 const pid=s.pet.id,me=env.kinId?await store.get('kin/'+env.kinId):await kinOf(store,owner)||(s.kinId?{id:s.kinId,name:'',adult:false}:undefined)
 // 식구의 휴대폰은 어떤 경우에도 주인으로 보지 않는다.
 if(env.kinId)check(me&&(me.owner?me.owner===owner:s.kinId===env.kinId),403,'초대가 끝났어요.')
 const change=async fn=>s=await update(store,key,x=>{
  auth(x);check(x.pet.id===pid,409)
  x.devices.find(d=>d.id===session.id).last=now()
  settle(x,now())
  fn(x)
 })
 const friend=(x,id)=>x.friends.find(p=>p.id===id)
 // 기본 AI: 내가 더한 친구가 없거나 모두 쉴 때 대신 답한다. 켜져 있으면 제미나이는 쓰지 않는다.
 const base=await current(env),young=!!me&&!me.adult
 const own=x=>base?.on?x.friends.filter(f=>f.id!=='gemini'):x.friends
 const crew=x=>({...(young?since(x,me.teenAt||0):x),friends:[...(young?[]:own(x).filter(f=>agreed(x,f))),...(usable(base,me)?[friendOf(base,me)]:[])]})
 // 부모: 주인, 또는 주인이 부모로 정한 어른. 어린이의 집만 볼 수 있다.
 const parent=!me||me.adult===true&&me.parent===true
 const children=async()=>parent?(await store.list('kin/')).map(([,k])=>k).filter(k=>!k.adult):[]
 const fresh=x=>x.chat.filter(c=>c.role==='user'&&c.at>(x.guide?.seen||0)).length
 if(s.job?.active&&!busy(s,t))Object.assign(s.job,{active:false,stage:'멈춤'})
 // 식구끼리 하는 게임에서 쓰는 자리: 이름과 지금 같이 노는 아이만 보인다.
 const seat=()=>({id:me?.id||'main',name:me?.name||s.pet.owner,species:s.pet.species,pet:s.pet.name})
 if(!post){
  if(path==='mini'){
   let kidsNew=0
   for(const k of await children())if(k.owner)kidsNew+=fresh(await store.get('owner/'+k.owner)||{chat:[]})
   const p=E.tick(s.pet,t),last=s.chat.findLast(c=>c.role==='assistant')
   return send({species:p.species,name:p.name,age:Math.floor(E.ageOf(p,t)),stage:E.stageOf(p,t),
    asleep:p.sleeping||!!p.rest,poop:p.poop,mood:E.mood(p),want:E.want(p,t),say:last?.text||'',chatId:last?.id||'',
    persona:p.persona,talk:p.talk==='human'?'human':'cry',sex:p.sex||'',hasAI:crew(s).friends.length>0,remind:(r=>r&&{id:r.id,what:r.what})(due(s,t)),inApp:env.view?.until>t||undefined,kidsNew:kidsNew||undefined,kids:s.family?.length?s.family.map(m=>({id:m.pet.id,name:m.pet.name,species:m.pet.species,stage:E.stageOf(m.pet,t)})):undefined,next:s.family?.[0]&&{id:s.family[0].pet.id,name:s.family[0].pet.name}})
  }
  if(path==='progress')return send({...s.job,sec:s.job?.active?Math.round((t-s.job.at)/1000):undefined,calling:Object.entries(s.calling||{}).filter(([,until])=>until>t).map(([id])=>id)})
  if(path==='match')return send(await match(store,update,seat(),null,t,E.species,check))
  check(path==='state',404)
  if(t-s.devices.find(d=>d.id===session.id).last>=60000||E.ageOf(s.pet,t)>=1&&!s.pet.passed&&!s.memory.some(m=>m.id==='age'+Math.floor(E.ageOf(s.pet,t))))await change(x=>grow(x,t))
  const etag='"'+pid+'-'+s.rev+(base?'-'+base.rev:'')+(me?.teen?'t':'')+'"'
  if(h.get('if-none-match')===etag)return new Response(null,{status:304,headers:{...security,etag}})
  const lead=roster({...s,friends:own(s).filter(f=>agreed(s,f))},t)[0]
  return send({...s,base:{on:usable(base,me)},...(me?{guide:undefined,chat:s.chat.map(({from,help,...c})=>from?{...c,live:true}:c)}:{}),kin:me&&{name:me.name,adult:me.adult},parent:(await children()).length>0,family:(s.family||[]).map(m=>({...hold(m.pet,t),...(m.home?{home:true}:{})})),pcKey:!!(localEdition&&!me&&await env.pcKey?.()),cloud:env.cloud,seal:me&&!me.adult?undefined:env.seal,device:session.id,catalog:catalog.filter(p=>localEdition&&!me&&!env.cloud||p.id!=='ollama').filter(p=>!base?.on||p.id!=='gemini'),friends:own(s).map(p=>({id:p.id,...(p.id==='custom'?{url:p.baseURL}:{}),name:p.name,limit:p.limit,model:p.model,score:p.score,leader:p===lead,...status(s,p,t),...(agreed(s,p)?{}:{ask:true,state:'동의 필요'})})),agreed:undefined,consents:undefined,agree:AGREE},200,{etag})
 }
 // 컴퓨터에서 앱 화면을 보고 있는 동안 바탕화면 아이는 앱 안에 들어가 있는다.
 if(path==='seen'){
  if(localEdition&&env.view)env.view.until=b.open===true?t+9000:0
  return send({})
 }
 // 부모가 아이의 대화를 보고, 동물이 되어 말하고, 대화를 멈추거나 다시 연다.
 if(['kids','speak','guide'].includes(path)){
  check(parent,404)
  const list=await children()
  if(path!=='kids'||b.id){
   const k=list.find(k=>k.id===b.id);check(k?.owner,404,'그 아이를 찾지 못했어요.')
   const text=path==='speak'?str(b.text,500):''
   await update(store,'owner/'+k.owner,x=>{
    check(x.pet,404);x.guide??={}
    if(path==='guide')x.guide.paused=b.paused===true
    else x.guide.seen=t
    // 부모가 말한 뒤 10분 동안은 자동 대답을 멈추고 부모의 답을 기다린다.
    if(path==='speak'){
     check(!E.tick(x.pet,t).passed,409,'그 친구는 지금 말할 수 없어요.')
     x.guide.until=t+600000
     x.chat=[...x.chat.slice(-59),{id:uuid(),role:'assistant',text,at:t,from:me?.name||s.pet.owner}]
    }
   })
  }
  return send({kids:await Promise.all(list.map(async k=>{
   const x=k.owner&&await store.get('owner/'+k.owner)
   return x?.pet?{id:k.id,name:k.name,home:true,pet:x.pet.name,species:x.pet.species,paused:!!x.guide?.paused,fresh:fresh(x),chat:x.chat.map(c=>({id:c.id,role:c.role,text:c.text,at:c.at,from:c.from,help:c.help}))}:{id:k.id,name:k.name,home:false}
  }))})
 }
 if(path==='match'){
  if(b.op==='deal'){const d=deal([...(s.family||[]).map(m=>m.pet),s.pet].reverse().map(p=>({species:p.species,pet:p.name})),E.species);return send({options:d.options,asks:d.asks.map(i=>ASK[i])})}
  check(['enter','leave','start','pick','next'].includes(b.op))
  return send(await match(store,update,seat(),b,t,E.species,check))
 }
 // 앱 기본 AI는 주인만 켜고 끈다.
 if(path==='base'){
  check(localEdition&&!me,404)
  if(Object.keys(b).length)check(env.ai,409);if(Object.keys(b).length)await setBase({...env,now},b,check,update)
  return send(await showBase({...env,now}))
 }
 // 가족 초대는 주인집에서만 한다.
 if(['kin','invite','uninvite','parent','share','teen'].includes(path)){
  check(localEdition&&env.kin&&!me,404)
  try{
   const r=await env.kin.act(path,b),k=path==='share'&&await store.get('kin/'+b.id)
   // 끄면 빌려 준 AI도 그 집에서 바로 뺀다.
   if(k?.owner)await update(store,'owner/'+k.owner,x=>{delete x.noLend;if(!k.share)x.friends=x.friends.filter(f=>!f.lent)})
   return send(r)
  }catch(e){check(!e.kin,e.status,e.kin);throw e}
 }
 if(path==='voice'){
  const text=str(b.text,600)
  // 누를 때 인사(quick)는 기다리지 않게 울음소리로 바로 답한다.
  if((s.pet.talk!=='human'&&b.human!==true||b.quick===true)&&env.sounds){
   await env.hear?.(s.pet.species)
   const bytes=cry(env.sounds,{species:s.pet.species,stage:E.stageOf(s.pet,t),sex:s.pet.sex},text)
   if(bytes)return new Response(bytes,{headers:{...security,'Content-Type':'audio/wav','X-Cry':'1'}})
  }
  // 울음소리 조각이 없는 동물은 누를 때 기다리게 하지 않는다: 소리 없이 입만 움직인다.
  if(b.quick===true)return new Response(null,{status:204,headers:security})
  check(!young&&!base?.on&&friend(s,'gemini')&&agreed(s,friend(s,'gemini')),409)
  const bytes=await voice(env,owner,s,text,change,check)
  return new Response(bytes,{headers:{...security,'Content-Type':'audio/wav'}})
 }
 if(path==='pair'){
  const code=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
  check(await store.compareAndSet('pair/'+await hash(code),0,{owner,device:session.id,end:t+300000,rev:1}),409)
  return send({code})
 }
 if(path==='disconnect'){
  await change(x=>{check(x.devices.some(d=>d.id===b.id));x.devices=x.devices.filter(d=>d.id!==b.id)})
  return send({})
 }
 async function invoke(p,system,input,trial=false){
  const slot='usage/'+owner+'/'+p.id
  const usage=await update(store,slot,a=>{
   if(a.day!==day(now())){a.day=day(now());a.count=0}
   check(!p.lent||me?.share,403)
   check(!(a.until>now())&&a.count<p.limit,429,'한도를 채웠거나 쉬는 중이에요.')
   a.count++
  })
  const sync=()=>change(x=>{
   const f=friend(x,p.id)
   if(f){if(f.day!==usage.day)f.count=0;f.day=usage.day;f.count=Math.max(f.count,usage.count);f.until=Math.max(f.until||0,usage.until||0)}
  })
  if(friend(s,p.id))await sync()
  const show=!!system&&!trial
  if(show)await change(x=>{x.calling??={};x.calling[p.id]=now()+25000})
  try{
   const token=p.id==='base'?'':await encrypt(secret,slot,null,p.box)
   // 붐비거나(5xx) 없어진 모델이면 다른 모델로 바로 이어서 답한다.
   const spare=system&&!trial?[...new Set([...(p.id==='gemini'?[LITE,'models/gemini-3.5-flash-lite']:[]),...(p.spare||[])])].filter(m=>m!==p.model).slice(0,4):[]
   // 말로 주고받을 때는 빠른 모델이 먼저 답한다.
   const quick=path==='talk'&&b.spoken===true&&spare.includes(LITE)?[LITE]:[],late=m=>down.get(p.id+m)>now()?1:0
   const line=[...new Set([...quick,p.model,...spare])].sort((x,y)=>late(x)-late(y))
   // 대화는 3초 안에 답이 없으면 다음 모델에게도 물어, 먼저 온 답을 쓴다.
   const hurry=path==='talk'?b.spoken===true?3000:5000:path==='study'?8000:path==='lesson'?20000:0
   const out=await new Promise((done,stop)=>{
    let i=0,open=0,timer,over=false
    const next=()=>{
     clearTimeout(timer)
     if(over||i>=line.length)return
     const model=line[i++];open++
     if(hurry&&i<line.length)timer=setTimeout(next,hurry)
     requestAI(env,{...p,model,wait:path==='lesson'?40000:hurry?15000:0},token,system,input,trial).then(x=>{over=true;clearTimeout(timer);done(x)},e=>{
      open--
      if(over)return
      const busy=e.code>=500||e.code===404||e.name==='TimeoutError'
      if(busy)down.set(p.id+model,now()+300000)
      if(busy&&i<line.length)next()
      else if(!busy||!open){over=true;clearTimeout(timer);stop(e)}
     })
    }
    next()
   })
   return {out,usage}
  }catch(e){
   // 붐벼서 답을 못 받은 것은 하루 횟수에서 빼지 않는다.
   if(e.code>=500||e.code===451||e.name==='TimeoutError'){await update(store,slot,a=>{if(a.day===usage.day&&a.count>0)a.count--});usage.count--}
   if(e.wait){
    usage.until=now()+e.wait
    await update(store,slot,a=>{a.until=usage.until})
    if(friend(s,p.id))await sync()
   }
   throw Object.assign(Error(),{code:e.code})
  }finally{
   if(show)await change(x=>{delete x.calling[p.id]})
  }
 }
 const OUT=' 오늘은 말을 많이 해서, 아침 9시까지는 짧게만 말할게.'
 let broke=false,far=false
 const call=async(p,...args)=>{
  try{
   const latest=await store.get(key);auth(latest)
   const f=p.id==='base'?p:friend(latest,p.id)
   if(!f||latest.pet.id!==pid||f.paid&&latest.free)return
   return (await invoke(p.max?{...f,max:p.max}:f,...args)).out
  }catch(e){if(e?.code===402)broke=true;if(e?.code===451)far=true}
 }
 // 언제 어디에 동의했고 언제 거두었는지 남긴다.
 const consent=(x,p)=>{x.agreed={...x.agreed,[p.id]:{v:AGREE,at:now(),...(p.id==='custom'?{url:p.baseURL}:{})}};x.consents=[...(x.consents||[]),{id:p.id,to:p.name,v:AGREE,at:now()}].slice(-50)}
 if(path==='models'||path==='connect'){
  // 18세 미만의 집에는 제미나이를 붙이지 않는다(구글 API 약관).
  check(!me||me.adult,403,'어린이의 집에는 이 AI를 연결할 수 없어요.')
  const def=catalog.find(p=>p.id===b.id),old=friend(s,b.id)
  check(!base?.on||b.id!=='gemini',409,'이제 기본 AI가 대답해서 제미나이는 연결하지 않아요.')
  check(def&&(localEdition&&!me&&!env.cloud||b.id!=='ollama'))
  // 내 말이 밖으로 나가는 일이라, 받는 곳을 알려 주고 동의한 뒤에만 잇는다.
  check(b.agree===AGREE||b.pc===true&&me||old&&!b.key&&!b.code&&b.pc!==true&&agreed(s,old)||b.id==='ollama',409,'먼저 동의가 필요해요. 화면을 새로 열고 다시 눌러 주세요.')
  check(!def.paid||!s.free,403,'유료 AI 사용을 먼저 허용해 주세요.')
  const p={...def,score:old?.score||0,limit:old?.limit||def.limit||40}
  if(old&&!b.key&&b.pc!==true)Object.assign(p,old)
  else{
   if(p.id==='custom'){p.name=str(b.name,40);p.baseURL=customURL(b.url)}
   if(p.id==='cloudflare'){check(/^[a-f0-9]{32}$/i.test(b.account));p.baseURL=p.baseURL.replace('{계정}',b.account)}
   // 이 컴퓨터에 등록된 열쇠는 주인이 화면에서 직접 눌렀을 때만 쓴다.
   const pc=b.pc===true&&localEdition&&p.id==='gemini'
   // 식구는 주인이 같이 쓰기로 허락한 때만, 하루 40번까지 빌려 쓴다.
   if(pc)check(!me||me.share,403)
   if(pc&&me)p.lent=true
   if(pc){check(await env.pcKey?.(),409,'이 컴퓨터에 등록된 열쇠가 없어요.');p.limit=me?40:100}
   // 오픈라우터는 로그인하고 돌아온 한 번짜리 번호를 이 컴퓨터가 열쇠로 바꾼다.
   if(b.code&&p.id==='openrouter'){
    const r=await env.fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(20000),body:JSON.stringify({code:str(b.code,512),code_verifier:str(b.verifier,128),code_challenge_method:'S256'})})
    const got=r.ok?JSON.parse(await readBounded(r,65536)):(await r.body?.cancel(),{})
    check(typeof got.key==='string'&&got.key,409,'로그인을 확인하지 못했어요. 다시 눌러 주세요.')
    b.key=got.key
   }
   const token=p.id==='ollama'?'':str(pc?await env.pcKey():b.key,1024)
   check(!token||!p.name.includes(token)&&!p.baseURL.includes(token))
   p.box=await encrypt(secret,'usage/'+owner+'/'+p.id,token)
  }
  // 왜 안 되는지 알아들을 수 있게 알려 준다.
  const attempt=async(...a)=>{
   try{return await invoke(p,...a)}catch(e){
    check(e?.code!==451,409,'지금은 AI에 닿지 못하는 곳을 거쳤어요. 조금 뒤에 다시 눌러 주세요.')
    check(![400,401,403].includes(e?.code),409,'열쇠가 맞지 않아요. 처음부터 끝까지 다시 복사해 붙여 주세요.')
    check(e?.code!==429,429,'오늘 쓸 수 있는 횟수를 다 썼거나 잠시 쉬는 중이에요. 조금 뒤에 다시 눌러 주세요.')
    throw e
   }
  }
  const models=(await attempt()).out
  if(path==='models')return send({models})
  let usage
  if(b.quick===true){
   check(models.length,409,'대화할 수 있는 모델이 없어요.')
   let last
   const picks=suggest(p.id,models).slice(0,5);p.spare=picks
   for(const m of picks){
    p.model=m
    try{usage=(await attempt('짧게 확인이라고 답해.','시험',true)).usage;break}catch(e){last=e;if(e?.status===429)break}
   }
   if(!usage)throw last
  }else{
   check(models.includes(b.model))
   p.model=b.model
   usage=(await attempt('짧게 확인이라고 답해.','시험',true)).usage
  }
  // 제일 좋은 모델을 기본으로 두고 나머지는 붐빌 때 쓴다.
  if(p.spare){p.model=p.spare[0];p.spare=p.spare.slice(1)}
  Object.assign(p,{count:usage.count,day:usage.day,until:0})
  await change(x=>{x.friends=x.friends.filter(f=>f.id!==p.id);x.friends.push(p);if(b.agree===AGREE)consent(x,p)})
  return send({})
 }
 if(path==='letter'){
  const q=E.tick(s.pet,t)
  if(q.passed&&!s.memorial.some(m=>m.id===q.id))await change(x=>{if(!x.memorial.some(m=>m.id===q.id))archive(x,q)})
  const m=s.memorial.find(m=>m.id===b.id);check(m)
  if(m.letter)return send({})
  const lead=young?null:roster(crew(s),t)[0]
  const letter=lead&&await call(lead,'AI 반려동물이 주인에게 보내는 따뜻한 마지막 편지를 한국어 네 문장으로만 써 줘. 죄책감이나 돈 이야기는 하지 마.',{이름:m.name,종:E.species[m.species],추억:m.moments})
  await change(x=>{x.memorial.find(a=>a.id===b.id).letter ||= letter||'나 '+m.name+'야. '+(m.moments[0]?m.moments[0]+', 기억나? ':'')+'함께한 날들이 참 따뜻했어. 가끔 그때를 떠올리며 웃어 줘. 고마워.'})
  return send({})
 }
 // 동물 선생님: 배우고 싶은 것을 짧게 가르치고 문제를 낸다. 셈·영어·맞춤법은 화면이 직접 내서 여기로 오지 않는다.
 if(path==='lesson'){
  const LEVEL=['초등학교 1~3학년','초등학교 4~6학년','중학생','고등학생','어른']
  const subject=str(b.subject,60);check(Object.hasOwn(LEVEL,b.level))
  check(!E.tick(s.pet,t).passed)
  check(roster(crew(s),t).length,409,'지금은 이 수업을 할 수 없어. 수학이나 영어 단어, 맞춤법을 같이 하자!')
  if(young){
   let bad='';try{bad=HELP.test(subject)?'help':await safe(env,subject)}catch{check(false,503,'지금은 선생님이 쉬는 중이야. 수학이나 영어 단어를 같이 하자!')}
   check(!bad,409,bad==='help'?helpSay:HARD)
  }
  try{return send(await lesson(crew(s),t,young?guarded(env,call):call,subject,LEVEL[b.level]))}
  catch(e){check(!e?.bad,409,e?.bad==='help'?helpSay:HARD);check(!broke,409,'오늘은 이야기를 많이 해서 이 수업은 내일 아침 9시부터 할 수 있어. 수학이나 영어 단어, 맞춤법은 지금도 돼!');check(false,503,'이번에는 문제를 잘 못 만들었어. 한 번만 더 눌러 줘!')}
 }
 if(path==='talk'||path==='study'){
  check(!E.tick(s.pet,t).passed)
  const text=str(b.text,3000)
  if(path==='study'){
   const article=b.article?str(b.article,20000):'',id=uuid()
   const step=stage=>change(x=>{
    check(!busy(x,now())||x.job.id===id,409,'이미 공부 중이에요.')
    x.job={id,stage,active:true,topic:text,article,at:t}
   })
   check(roster(crew(s),t).length,409,me?'아직 말을 배우는 중이라 공부는 조금 뒤에 할게요.':'AI 친구를 하나 연결해 줘')
   try{
    // 청소년의 공부는 묻는 말과 배운 글을 모두 안전 검사한다.
    const card=await study(crew(s),t,young?guarded(env,call):call,step,text,article)
    await change(x=>{x.cards.unshift(card);x.job={stage:'완료'};x.studySec=Math.max(1,Math.round((now()-t)/1000))})
    return send({card})
   }catch{
    await update(store,key,x=>{if(x.job?.id===id)Object.assign(x.job,{stage:'멈춤',active:false})})
    throw Error()
   }
  }
  if(me&&!me.adult){
   const help=HELP.test(text)
   if(help||s.guide?.paused||s.guide?.until>t){
    const say=help?helpSay:s.guide.paused?'지금은 쉬는 시간이야. 조금 이따 또 만나자!':'응, 듣고 있어. 조금만 기다려 줘!'
    // 쉬는 시간과 기다리는 말은 대화에 쌓지 않는다.
    await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text,at:t,...(help?{help:true}:{})},...(help?[{id:uuid(),role:'assistant',text:say,at:t}]:[])]})
    return send({say,act:'nod'})
   }
  }
  // 비서 일(알림·메모·할 일)은 AI 없이 바로 처리한다.
  const job=plan(text,t)
  if(job){
   let say=''
   await change(x=>{say=job.kind==='sit'||job.kind==='unsit'?sitter(x,job,t):secretary(x,job,t,uuid);x.chat=[...x.chat.slice(-58),{role:'user',text,...(me?{at:t}:{})},{id:uuid(),role:'assistant',text:say,question:text}]})
   return send({say,act:'nod'})
  }
  // 청소년과 기본 AI: 보내는 말을 먼저 검사한다. 검사하지 못하면 AI를 부르지 않는다.
  let mute=false
  if(young&&usable(base,me)){
   let bad=''
   try{bad=await safe(env,text)}catch(e){mute=true;broke=e?.code===402}
   if(bad){
    const say=bad==='help'?helpSay:HARD
    await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text,at:t,help:true},{id:uuid(),role:'assistant',text:say,at:t}]})
    return send({say,act:'nod'})
   }
  }
  const cmd=s.memory.find(m=>m.kind==='command'&&m.text===text)
  const reply=cmd?{say:'여기를 누르면 열 수 있어요.',sources:[{url:cmd.url,title:'열기'}]}:
   mute||!crew(s).friends.length?{say:me||mute?smalltalk(text,s.pet,s.chat)+(broke?OUT:''):'AI 친구를 하나 연결해 줘',canned:true}:await talk(crew(s),t,young?guarded(env,call):call,text,b.team===true,b.spoken===true).catch(e=>{
    if(e?.bad)return {say:e.bad==='help'?helpSay:HARD,canned:true}
    // 충전이 떨어지면 까닭을 알려 주고 짧게라도 대답한다.
    if(far&&!broke)return {say:smalltalk(text,s.pet,s.chat)+' 지금은 AI와 연결이 잘 안 돼서 짧게만 말할게.',canned:true}
    if(!broke&&!usable(base,me))throw e
    if(!broke)return {say:smalltalk(text,s.pet,s.chat),canned:true}
    return {say:smalltalk(text,s.pet,s.chat)+(usable(base,me)?OUT:' 지금은 AI 충전이 떨어져서 긴 이야기는 못 해.'),canned:true}
   })
  const item={id:uuid(),role:'assistant',text:reply.say,question:text,by:reply.by,canned:reply.canned,answers:reply.answers,team:reply.team,sources:reply.sources}
  await change(x=>{
   // 말을 걸어 주는 것도 밥이다. 길게 말한다고 더 주지는 않는다.
   const full=v=>v>=90?v:Math.min(90,v+6)
   x.pet=E.tick(x.pet,t);x.pet.food=full(x.pet.food);x.pet.fun=full(x.pet.fun);x.pet.love=full(x.pet.love)
   grow(x,t)
   x.chat=[...x.chat.slice(-58),{role:'user',text,...(me?{at:t}:{})},item]
   for(const fact of (reply.remember||[]).slice(0,3))if(!x.memory.some(m=>m.text===fact))x.memory.unshift({id:uuid(),kind:'fact',text:fact.slice(0,500),at:t})
  })
  try{if(!me)env.diary?.(s.pet,text,reply.say)}catch(e){console.error('대화 기록 실패',e.code)}
  return send({say:reply.say,act:reply.act})
 }
 await change(x=>{
  const p=x.pet,q=E.tick(p,t),f=friend(x,b.id)
  switch(path){
   case 'adopt':
    check(q.passed&&!busy(x,t),409)
    if(!x.memorial.some(m=>m.id===p.id))archive(x,q)
    Object.assign(x,{pet:pet(b,t),memory:[],chat:[],cards:[],job:null})
    break
   // 새 아이를 데려와 같이 산다.
   case 'bring':{
    check(Array.isArray(b.species)&&b.species.length&&b.species.every(k=>Object.hasOwn(E.species,k))&&new Set(b.species).size===b.species.length)
    x.family??=[]
    check(x.family.length+b.species.length<20,409,'우리 집이 꽉 찼어요.')
    for(const k of b.species)x.family.push({pet:pet({species:k,name:b.species.length===1&&b.name?b.name:E.species[k],owner:p.owner,sex:p.sex},t),memory:[],chat:[],cards:[]})
    break
   }
   // 집에 보낸 아이는 마당에서만 안 보인다. 나이와 기억은 그대로 있고 언제든 다시 부른다.
   case 'house':{
    check(typeof b.home==='boolean')
    const them=(x.family||[]).filter(m=>!b.id||m.pet.id===b.id)
    check(them.length,404,'그 아이를 찾지 못했어요.')
    for(const m of them)if(b.home)m.home=true;else delete m.home
    break
   }
   // 같이 놀 아이를 바꾼다. 지금 아이는 기억과 대화를 그대로 안고 마당으로 간다.
   case 'switch':{
    check(!busy(x,t),409,'공부가 끝난 뒤에 바꿔 주세요.')
    const i=(x.family||[]).findIndex(m=>m.pet.id===b.id)
    check(i>=0,404,'그 아이를 찾지 못했어요.')
    const [m]=x.family.splice(i,1)
    if(!q.passed)x.family.push({pet:q,memory:x.memory,chat:x.chat,cards:x.cards})
    else if(!x.memorial.some(o=>o.id===p.id))archive(x,q)
    Object.assign(x,{pet:hold(m.pet,t),memory:m.memory,chat:m.chat,cards:m.cards,job:null})
    grow(x,t)
    break
   }
   case 'care':{
    check(['play','wash','feed','pet','clean','sleep','wake'].includes(b.action))
    check(!b.type||['밥','간식','산책','공놀이','간지럼','개인기'].includes(b.type))
    const result=E[b.action](p,t,b.action==='play'?b.type||'공놀이':b.type)
    check(!result.reason,409,result.reason)
    x.pet=result.pet;grow(x,t)
    if(b.action==='feed')moment(x,'feed','처음 '+(b.type||'밥')+' 먹은 날',t)
    if(b.action==='play')moment(x,'play','처음 같이 놀았던 날 · '+(b.type||'공놀이'),t)
    break
   }
   // 함께 공부한 기록: 학년, 푼 문제와 맞힌 수, 틀린 문제 모음(많아야 40개).
   case 'learn':{
    const l=x.learn={level:null,total:0,right:0,days:0,last:'',wrong:[],...x.learn}
    if(b.level!==undefined){check(Number.isInteger(b.level)&&b.level>=0&&b.level<5);l.level=b.level}
    if(b.total===undefined)break
    check(Number.isInteger(b.total)&&b.total>0&&b.total<=10&&Number.isInteger(b.right)&&b.right>=0&&b.right<=b.total)
    const list=v=>{check(v===undefined||Array.isArray(v)&&v.length<=10);return v||[]}
    const solved=list(b.solved).map(q=>str(q,300)),wrong=list(b.wrong).map(w=>{
     check(w&&Array.isArray(w.choices)&&w.choices.length>=2&&w.choices.length<=4&&Number.isInteger(w.answer)&&w.answer>=0&&w.answer<w.choices.length)
     return {q:str(w.q,300),choices:w.choices.map(c=>str(c,120)),answer:w.answer,why:w.why?str(w.why,400):''}
    })
    l.total+=b.total;l.right+=b.right;if(l.last!==day(t)){l.last=day(t);l.days++}
    // 맞춤법은 물음이 모두 같아 보기까지 보고 가린다.
    const id=w=>w.q+[...w.choices].sort().join(),now=new Set(wrong.map(id))
    l.wrong=[...wrong,...l.wrong.filter(w=>!now.has(id(w))&&!solved.includes(id(w)))].slice(0,40)
    if(!q.passed){q.fun=Math.min(100,q.fun+5);q.love=Math.min(100,q.love+4);x.pet=q;grow(x,t);moment(x,'learn','처음 같이 공부한 날',t)}
    break
   }
   // 산책 사진첩: 어느 동물이 어디서 찍었는지와 처음 찍은 날만 남는다.
   case 'photo':{
    check(['beach','blossom','maple','snow','camp','park'].includes(b.place)&&!q.passed)
    const id=q.species+'_'+b.place;x.photos={...x.photos,[id]:x.photos?.[id]||t}
    break
   }
   // 사는 곳의 시각과 계절. 위치는 묻지 않고 기기 시계의 시간대만 쓴다. 우리 집 아이들 모두 같다.
   case 'zone':
    check(Number.isInteger(b.tz)&&Math.abs(b.tz)<=840&&['north','south','tropic'].includes(b.area))
    for(const o of [q,...(x.family||[]).map(m=>m.pet)])Object.assign(o,{tz:b.tz,area:b.area})
    x.pet=q
    break
   // 게임 한 판: 함께 놀아서 즐겁다. 져도 나빠지는 것은 없다.
   case 'game':
    check(['hide','block','beat','charade','match'].includes(b.id)&&(b.score===undefined||Number.isSafeInteger(b.score)&&b.score>=0&&b.score<=1e6))
    if(b.score!==undefined)x.games={...x.games,[b.id]:Math.max(x.games?.[b.id]||0,b.score)}
    if(!q.passed){q.fun=Math.min(100,q.fun+10);q.love=Math.min(100,q.love+4);x.pet=q;grow(x,t);moment(x,'game','처음 같이 게임한 날',t)}
    break
   case 'persona':check(typeof b.persona==='string'&&Object.hasOwn(E.personas,b.persona)&&!(me&&!me.adult&&b.persona==='tease'));p.persona=b.persona;break
   case 'rename':p.name=str(b.name,16);p.owner=str(b.owner,16);break
   case 'young':{
    const result=E.younger(p,t)
    check(!result.reason,409,result.reason)
    x.pet=result.pet;moment(x,'young','회춘약 먹고 다섯 살 젊어진 날',t)
    break
   }
   case 'fare':
    check(!q.passed)
    x.pet=b.cancel?E.cancelFarewell(p,t):E.startFarewell(p,t)
    if(!b.cancel)moment(x,'fare','함께한 날들을 돌아보기 시작한 날',t)
    break
   case 'memory':
    if(b.id)x.memory=x.memory.filter(m=>m.id!==b.id)
    else{
     if(b.url)check(new URL(str(b.url,2000)).protocol==='https:')
     x.memory.unshift({id:uuid(),kind:b.url?'command':'fact',url:b.url||'',text:str(b.text,500),at:t})
    }
    break
   case 'feedback':{
    const c=x.chat.find(c=>c.id===b.id);check(c?.by&&!c.voted,409)
    c.voted=true
    for(const id of c.by){const ai=friend(x,id);if(ai)ai.score+=b.good?1:-1}
    if(!b.good)x.cards.unshift({id:uuid(),topic:c.question,points:['틀렸어 · '+c.text,'바로잡기 · '+str(b.fix,3000)],uncertain:'',source:'주인 교정',date:day(t),participants:c.by})
    break
   }
   case 'card':{
    const c=x.cards.find(c=>c.id===b.id);check(c)
    if(b.remove)x.cards=x.cards.filter(a=>a!==c)
    else{check(Array.isArray(b.points)&&b.points.length&&b.points.length<=7);c.points=b.points.map(v=>str(v,3000));c.topic=str(b.topic,3000);c.uncertain=str(b.uncertain||'없음',3000)}
    break
   }
   case 'sound':
    check(['cry','human'].includes(b.talk)&&['','m','f'].includes(b.sex))
    x.pet.talk=b.talk;if(b.sex)x.pet.sex=b.sex;else delete x.pet.sex
    break
   case 'voiceSettings':
    check(voices.includes(b.voice)&&Number.isSafeInteger(b.limit)&&b.limit>=0)
    x.pet.voice=b.voice;x.voiceLimit=b.limit;break
   case 'free':x.free=b.enabled!==false;break
   case 'leader':check(f||!b.id);x.leader=f?.id;break
   case 'agree':check(f&&!young&&b.agree===AGREE);consent(x,f);break
   case 'remove':if(f?.lent)x.noLend=true;if(x.agreed?.[b.id]){delete x.agreed[b.id];x.consents=[...(x.consents||[]),{id:b.id,off:true,at:t}].slice(-50)}x.friends=x.friends.filter(a=>a.id!==b.id);break
   case 'limit':check(f&&Number.isSafeInteger(b.limit)&&b.limit>0&&!(f.lent&&b.limit>40));f.limit=b.limit;break
   case 'remindDone':{
    const r=(x.reminders||[]).find(r=>r.id===b.id&&!r.done);check(r)
    r.done=true;x.chat=[...x.chat.slice(-58),{id:uuid(),role:'assistant',text:'⏰ '+r.what+' 시간이야!'}];break
   }
   default:check(false,404)
  }
 })
 return send({})
}
function archive(x,q,memory=x.memory){
 x.memorial.unshift({id:q.id,name:q.name,species:q.species,at:q.lastAt,bornAt:q.bornAt,moments:memory.filter(m=>m.kind==='moment').map(m=>m.text)})
}
