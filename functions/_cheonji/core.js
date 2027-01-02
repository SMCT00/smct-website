import {party,game} from './party.js'
import {smalltalk,needsHelp} from './smalltalk.js'
import {kinOf,house} from './kin.js'
import {voice,voices} from './voice.js'
import {cry} from './cry.js'
import {HARD,current,usable,friendOf,safe,guarded,since,setBase,showBase} from './base.js'
import {AGREE,agreed,catalog,customURL,encrypt,readBounded,requestAI,suggest} from './providers.js'
import {day,status,roster,talk,study,lesson} from './team.js'
import {match,deal,ASK} from './match.js'
import {steps} from './steps.js'
import {shop,clinic,gift,give,pay} from './shop.js'
import {life,weigh,garage} from './life.js'
import {park,MENU} from './park.js'
import {parse as plan,apply as secretary,due,hhmm} from './secretary.js'
import {dayKey,tend,later,rouse,mark,today,did,nudge,hm,pick,clock,napOf,ask as askParent,allow as allowAsk} from './days.js'
import {play,wants,wonder} from './play.js'
import {publicKey,subscription} from './push.js'
import {toHome} from './notify.js'
import {LINES} from './bank.js'
// 돌봄 맡기기: 바쁠 때 맡기면 돌보미가 챙기고, 다녀왔다고 하면 바로 데려온다.
function sitter(x,job,t){
 const was=E.tick(x.pet,t).sitting
 if(job.kind==='unsit'&&!was)return '어서 와! 반가워.'
 x.pet=E.sit(x.pet,t,job.kind==='sit'?job.days:0)
 return job.kind==='sit'?(x.pet.sitting?'알았어! '+hhmm(x.pet.sit)+'까지 돌보미 선생님이랑 잘 지내고 있을게. 잘 다녀와!':'지금은 맡길 수 없어.'):'어서 와! 돌보미 선생님이랑 잘 놀았어. 이제 다시 같이 지내자!'
}
// 아이가 많이 힘든 말을 하면 놀자고 넘기지 않고 어른과 상담 전화로 잇는다.
const HELP={test:needsHelp}
const LEAK=s=>/\d{6}\s*-\s*\d{7}|(?:\d[\s-]?){10,}/.test(s)||/비밀\s*번호|비번|패스워드|password|계좌|카드\s*번호|통장\s*번호/i.test(s)&&/\d{3,}|(?:는|은|이|:)\s*[A-Za-z0-9!@#$%^&*]{4,}/.test(s)
const helpSay='많이 힘들었겠다. 말해 줘서 정말 고마워. 네 잘못이 아니야. 지금 엄마 아빠나 선생님께 꼭 말해 줘. 청소년전화 1388은 밤에도 받아 줘. 지금 위험하면 112나 119에 바로 전화해.'
// 붐비는 모델은 5분 동안 뒤로 미룬다.
const down=new Map(),LITE='models/gemini-flash-lite-latest'
const E=globalThis.Engine,Items=globalThis.Items,uuid=()=>crypto.randomUUID()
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
  // first: 첫날 세 걸음(밥 → 말 걸기 → 게임)을 동물이 알려 준다. 새로 태어난 집에만 있다.
  // 시작 선물 300 크레딧에서 100을 내고 아이템샵에서 입양한다.
  return grant(id,recovery,{pet:p,gift:t,credit:{n:Items.GIFT-Items.ADOPT,day:'',got:0,last:0,max:DAILY},devices:[],friends:[],memory:[],chat:[],cards:[],memorial:[],free:true,first:{},...(env.kinId?{kinId:env.kinId}:{})})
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
 const home_=house(me)
 const change=async fn=>s=await update(store,key,x=>{
  auth(x);check(x.pet.id===pid,409)
  x.devices.find(d=>d.id===session.id).last=now()
  settle(x,now())
  // 논 시간과 함께 논 날을 적고, 부모가 정한 잠자리 약속 시각이면 동물이 먼저 잠든다.
  tend(x,now(),uuid)
  gift(x,now())
  fn(x)
 })
 // 부모(주인과, 주인이 부모로 정한 어른)의 휴대폰에 알린다. 아이가 한 말은 싣지 않는다.
 const tellParents=(body,tag,url='#kids')=>{
  const work=(async()=>{
   const main=await mainHome(store),folk=(await store.list('kin/')).map(([,k])=>k).filter(k=>house(k)===home_&&k.adult===true&&k.parent===true&&k.owner)
   const homes=new Set([...(home_?[]:[main]),...folk.map(k=>k.owner)])
   // 다른 집 아이인데 그 집 부모가 앱에 없으면, 주인이 보호자에게 전화하도록 알린다.
   if(home_&&!folk.length&&tag==='help'){homes.add(main);body+=' '+me.out.name+' 보호자께 바로 전화해 주세요.';url='#setup'}
   for(const id of homes)if(id&&id!==owner)await toHome({...env,now},id,{title:'천지창조',body,tag,url},{urgent:tag==='help',ttl:tag==='help'?86400:43200})
  })().catch(()=>{})
  env.later?.(work)
  return work
 }
 const josa=name=>name+((name.charCodeAt(name.length-1)-44032)%28>0?'이가':'가')
 const friend=(x,id)=>x.friends.find(p=>p.id===id)
 // 기본 AI: 내가 더한 친구가 없거나 모두 쉴 때 대신 답한다. 켜져 있으면 제미나이는 쓰지 않는다.
 const base=await current(env),young=!!me&&!me.adult
 const own=x=>base?.on?x.friends.filter(f=>f.id!=='gemini'):x.friends
 const crew=x=>({...(young?since(x,me.teenAt||0):x),friends:[...(young?[]:own(x).filter(f=>agreed(x,f))),...(usable(base,me)?[friendOf(base,me)]:[])]})
 // 부모: 주인, 또는 주인이 부모로 정한 어른. 어린이의 집만 볼 수 있다.
 const parent=!me||me.adult===true&&me.parent===true
 const children=async()=>parent?(await store.list('kin/')).map(([,k])=>k).filter(k=>!k.adult&&house(k)===home_):[]
 const fresh=x=>x.chat.filter(c=>c.role==='user'&&c.at>(x.guide?.seen||0)).length
 if(s.job?.active&&!busy(s,t))Object.assign(s.job,{active:false,stage:'멈춤'})
 // 식구끼리 하는 게임에서 쓰는 자리: 이름과 지금 같이 노는 아이만 보인다.
 const seat=()=>({id:me?.id||'main',name:me?.name||s.pet.owner,species:s.pet.species,pet:s.pet.name,house:home_})
 // 공원에서는 자란 모습과 입은 옷도 보인다.
 const guest=()=>({...seat(),stage:E.stageOf(s.pet,t),wear:s.wear?.[s.pet.id]})
 if(!post){
  if(path==='mini'){
   let kidsNew=0
   for(const k of await children())if(k.owner){const h=await store.get('owner/'+k.owner)||{chat:[]};kidsNew+=fresh(h)+(h.asks?.length||0)}
   const p=E.tick(s.pet,t),last=s.chat.findLast(c=>c.role==='assistant')
   return send({species:p.species,name:p.name,age:Math.floor(E.ageOf(p,t)),stage:plain(E.stageOf(p,t)),myth:E.stageOf(p,t)==='myth'||undefined,
    // 약속한 잘 시간이면 앱을 열지 않아도 바탕화면 아이가 잠들고, 일어날 시각이 지나면 깬다.
    asleep:napOf(s,t)?true:s.pet.napping?!!p.rest:p.sleeping||!!p.rest,poop:p.poop,mood:E.mood(p),lacks:E.mood(p)?E.lacks(p):[],rest:p.rest?true:undefined,sitting:p.sitting||undefined,bars:Object.fromEntries(['food','energy','hygiene','fun','love'].map(k=>[k,Math.round(p[k])])),want:E.want(p,t),say:last?.text||'',chatId:last?.id||'',
    persona:p.persona,talk:p.talk==='human'?'human':'cry',sex:p.sex||'',hasAI:crew(s).friends.length>0,remind:(r=>r&&{id:r.id,what:r.what})(due(s,t)),inApp:env.view?.until>t||undefined,kidsNew:kidsNew||undefined,kids:s.family?.length?s.family.map(m=>({id:m.pet.id,name:m.pet.name,species:m.pet.species,stage:plain(E.stageOf(m.pet,t))})):undefined,next:s.family?.[0]&&{id:s.family[0].pet.id,name:s.family[0].pet.name}})
  }
  if(path==='progress')return send({...s.job,sec:s.job?.active?Math.round((t-s.job.at)/1000):undefined,calling:Object.entries(s.calling||{}).filter(([,until])=>until>t).map(([id])=>id)})
  if(path==='partyGame'){
   check(!me||me.adult===true,403,'어른만 열 수 있어요.')
   const code=game(s,session.id,t);check(code,403,'비밀번호를 먼저 맞혀 주세요.')
   return new Response(code,{headers:{...security,'Content-Type':'text/javascript; charset=utf-8'}})
  }
  if(path==='match')return send(await match(store,update,seat(),null,t,E.species,check))
  if(path==='steps')return send(await steps(store,update,{...seat(),home:owner},null,t,s.pet.tz??540,await mainHome(store),check))
  if(path==='park')return send(await park(store,update,guest(),null,t,check))
  check(path==='state',404)
  if(t-s.devices.find(d=>d.id===session.id).last>=60000||E.ageOf(s.pet,t)>=1&&!s.pet.passed&&!s.memory.some(m=>m.id==='age'+Math.floor(E.ageOf(s.pet,t))))await change(x=>grow(x,t))
  const etag='"'+pid+'-'+s.rev+(base?'-'+base.rev:'')+(me?.teen?'t':'')+'"'
  if(h.get('if-none-match')===etag)return new Response(null,{status:304,headers:{...security,etag}})
  const lead=roster({...s,friends:own(s).filter(f=>agreed(s,f))},t)[0]
  return send({...s,party:undefined,push:(s.push||[]).map(p=>p.id),play:undefined,playing:s.play&&t-s.play.at<1800000?s.play.kind:undefined,playMode:s.play&&t-s.play.at<1800000?s.play.mode:undefined,helloLog:undefined,useAt:undefined,alertAt:undefined,quiz:undefined,nudge:nudge(s,t),base:{on:usable(base,me)},...(me?{guide:undefined,chat:s.chat.map(({from,help,ask,...c})=>from?{...c,live:true}:c)}:{}),kin:me&&{name:me.name,adult:me.adult,teen:!!me.teen},parent:(await children()).length>0,family:(s.family||[]).map(m=>({...hold(m.pet,t),...(m.home?{home:true}:{})})),pcKey:!!(localEdition&&!me&&await env.pcKey?.()),cloud:env.cloud,seal:me&&!me.adult?undefined:env.seal,device:session.id,catalog:catalog.filter(p=>localEdition&&!me&&!env.cloud||p.id!=='ollama').filter(p=>!base?.on||p.id!=='gemini'),friends:own(s).map(p=>({id:p.id,...(p.id==='custom'?{url:p.baseURL}:{}),name:p.name,limit:p.limit,model:p.model,score:p.score,leader:p===lead,...status(s,p,t),...(agreed(s,p)?{}:{ask:true,state:'동의 필요'})})),agreed:undefined,consents:undefined,agree:AGREE},200,{etag})
 }
 // 컴퓨터에서 앱 화면을 보고 있는 동안 바탕화면 아이는 앱 안에 들어가 있는다.
 if(path==='seen'){
  if(localEdition&&env.view)env.view.until=b.open===true?t+9000:0
  return send({})
 }
 // 어른 모임 놀이: 어린이와 청소년의 집에서는 열리지 않는다.
 if(path==='party'){
  check(!me||me.adult===true,403,'어른만 열 수 있어요.')
  return send(await party(b,{s,change,device:session.id,t,check,tell:words=>{
   const body=(me?.name||'우리 집')+' 기기에서 '+words
   tellParents(body,'party','#games')
   env.later?.(toHome({...env,now},owner,{title:'천지창조',body,tag:'party',url:'#games'},{ttl:86400}).catch(()=>{}))
  }}))
 }
 // 휴대폰 알림: 이 기기를 알림 받을 곳으로 올리거나 내린다. 받는 주소는 화면에 돌려주지 않는다.
 if(path==='push'){
  if(b.sub!==undefined){
   const sub=subscription(b.sub);check(sub,400,'이 기기에서는 알림을 켤 수 없어요.')
   const id=(await hash(sub.endpoint)).slice(0,16)
   // 처음 켜면 동물의 안부도 하루 한 번 온다. 설정에서 끄거나 두 번으로 바꿀 수 있다.
   await change(x=>{x.push=[...(x.push||[]).filter(p=>p.id!==id),{id,...sub,at:t}].slice(-6);x.hello??=1})
   return send({id})
  }
  if(b.off!==undefined){await change(x=>{x.push=(x.push||[]).filter(p=>p.id!==b.off)});return send({})}
  if(b.hello!==undefined){check([0,1,2].includes(b.hello));await change(x=>{x.hello=b.hello});return send({})}
  if(b.test===true){
   const n=await toHome({...env,now},owner,{title:s.pet.name,body:'알림이 잘 와요! 이렇게 가끔 안부를 전할게.',tag:'test',url:''},{ttl:120})
   check(n>0,409,'알림을 보내지 못했어요. 알림을 껐다가 다시 켜 주세요.')
   return send({sent:n})
  }
  return send({key:await publicKey(env)})
 }
 // 부모가 아이의 대화를 보고, 동물이 되어 말하고, 대화를 멈추거나 다시 연다. 잠자리 약속을 정하고 아이의 부탁에 답한다.
 if(['kids','speak','guide','rules','allow'].includes(path)){
  check(parent,404)
  const list=await children()
  if(path!=='kids'||b.id){
   const k=list.find(k=>k.id===b.id);check(k?.owner,404,'그 아이를 찾지 못했어요.')
   const text=path==='speak'?str(b.text,500):''
   await update(store,'owner/'+k.owner,x=>{
    check(x.pet,404);x.guide??={}
    if(path==='rules'){
     // 잠자리 약속: 자는 시각·일어나는 시각·하루 노는 시간(분). 비우면 없앤다.
     const time=v=>{check(v===undefined||v===''||hm(v)!=null,400,'시각을 다시 골라 주세요.');return v||''}
     const limit=b.limit??0;check(Number.isInteger(limit)&&limit>=0&&limit<=600,400,'노는 시간은 0분에서 600분 사이로 적어 주세요.')
     const r={bed:time(b.bed),wake:time(b.wake),limit}
     if(r.bed||r.limit)x.rules=r;else delete x.rules
     delete x.nap
     return
    }
    if(path==='allow'){allowAsk(x,t,b,uuid,check);return}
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
   return x?.pet?{id:k.id,name:k.name,home:true,pet:x.pet.name,species:x.pet.species,paused:!!x.guide?.paused,fresh:fresh(x),chat:x.chat.map(c=>({id:c.id,role:c.role,text:c.text,at:c.at,from:c.from,help:c.help,ask:c.ask})),
    // 한 주 요약과 그림일기, 잠자리 약속, 허락을 기다리는 부탁
    rules:x.rules||null,asks:x.asks||[],log:x.log||{},days:x.days?{n:x.days.n,last:x.days.last}:null,nap:x.nap||null,petId:x.pet.id,tz:x.pet.tz??540,area:x.pet.area,owner:x.pet.owner,bornAt:x.pet.bornAt,stage:E.stageOf(x.pet,t)}:{id:k.id,name:k.name,home:false}
  }))})
 }
 if(path==='match'){
  if(b.op==='deal'){const d=deal([...(s.family||[]).map(m=>m.pet),s.pet].reverse().map(p=>({species:p.species,pet:p.name})),E.species);return send({options:d.options,asks:d.asks.map(i=>ASK[i])})}
  check(['enter','leave','start','pick','next'].includes(b.op))
  return send(await match(store,update,seat(),b,t,E.species,check))
 }
 // 마음 발자국: 아이가 그날 처음 색을 고르면 밖에 있는 부모에게 한 번 알린다(색은 싣지 않는다).
 if(path==='steps'){
  const hour=new Date(t+(s.pet.tz??540)*60000).getUTCHours()
  return send(await steps(store,update,{...seat(),home:owner},b,t,s.pet.tz??540,await mainHome(store),check,()=>{if(me&&!me.adult&&me.name&&hour>=8&&hour<21)tellParents(josa(me.name)+' 마음 발자국을 찍었어요. 색 하나 골라 하트를 완성해 주세요.','steps','#heart')}))
 }
 // 마을 공원: 식구끼리 만나 이야기한다. 부르기는 그 사람의 휴대폰 알림으로 간다.
 if(path==='park'){
  if(b.op==='call'){
   const hour=new Date(t+(s.pet.tz??540)*60000).getUTCHours();check(hour>=7&&hour<22,409,'밤에는 부르지 않아요. 아침에 다시 불러요.')
   check(['park','heart'].includes(b.to));check(!(t-(s.calledAt||0)<300000),429,'방금 불렀어요. 5분 뒤에 다시 부를 수 있어요.')
   await change(x=>{x.calledAt=t})
   const kin=(await store.list('kin/')).filter(([,k])=>house(k)===home_).map(([,k])=>k.owner),homes=new Set([home_?'':await mainHome(store),...kin].filter(h=>h&&h!==owner)),name=josa(seat().name)
   const sent=await Promise.all([...homes].map(h=>toHome({...env,now},h,{title:'천지창조',body:b.to==='heart'?name+' 하트를 같이 밟재요. 색 하나만 골라 주세요.':name+' 공원에서 기다려요. 같이 차 마셔요!',tag:'call',url:'#'+b.to},{ttl:3600}).catch(()=>0)))
   return send({sent:sent.filter(Boolean).length})
  }
  if(b.op==='menu'){const m=MENU[Object.hasOwn(MENU,b.item)?b.item:''];check(m);check((s.credit?.n||0)>=m[1],409,'크레딧이 모자라요. 게임을 하면 모을 수 있어요.')}
  const r=await park(store,update,guest(),b,t,check)
  if(b.op==='menu')await change(x=>{give(x,-MENU[b.item][1])})
  if(b.op==='say'&&me&&!me.adult&&HELP.test(String(b.text)))tellParents(josa(me.name)+' 공원에서 힘든 말을 했어요. 지금 살펴봐 주세요.','help','#park')
  return send(r)
 }
 // 앱 기본 AI는 주인만 켜고 끈다.
 if(path==='base'){
  check(localEdition&&!me,404)
  if(Object.keys(b).length)check(env.ai,409);if(Object.keys(b).length)await setBase({...env,now},b,check,update)
  return send(await showBase({...env,now}))
 }
 // 가족 초대는 주인집에서만 한다.
 if(['kin','invite','uninvite','parent','share','teen','confirm','deny'].includes(path)){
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
    let alert=false
    await change(x=>{
     x.chat=[...x.chat.slice(-58),{role:'user',text,at:t,...(help?{help:true}:{})},...(help?[{id:uuid(),role:'assistant',text:say,at:t}]:[])]
     // 힘든 말은 부모 휴대폰에 바로 알린다. 같은 아이로는 10분에 한 번만.
     alert=help&&!(t-(x.alertAt||0)<600000);if(alert)x.alertAt=t
    })
    if(alert)tellParents(josa(me.name)+' 힘든 말을 했어요. 지금 살펴봐 주세요.','help')
    return send({say,act:'nod'})
   }
  }
  // 비밀번호·카드·전화·주민번호처럼 보이는 말은 어디에도 보내지도 적지도 않는다.
  if(LEAK(text)){
   const say='그런 번호나 비밀번호는 나한테도 말하지 않는 게 안전해. 방금 것은 적어 두지 않았어!'
   await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text:'(지켜야 할 번호라서 지웠어요)',at:t,canned:true},{id:uuid(),role:'assistant',text:say,at:t,canned:true}]})
   return send({say,act:'nod'})
  }
  // 왜 병원에 갔는지, 언제 오는지 물으면 까닭을 말해 준다.
  const sick=E.sickTalk(s.pet,t,text)
  if(sick){
   await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text,...(me?{at:t}:{})},{id:uuid(),role:'assistant',text:sick,at:t}]})
   return send({say:sick,act:'nod'})
  }
  // 약속한 시간에 잠든 동물은 잠꼬대만 한다. 한 말은 남는다.
  if(s.pet.napping&&s.nap){
   const say=pick(LINES.bedTalk,text+t)
   await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text,...(me?{at:t}:{})},{id:uuid(),role:'assistant',text:say,at:t}]})
   return send({say,act:'nod'})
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
    let alert=false
    await change(x=>{x.chat=[...x.chat.slice(-58),{role:'user',text,at:t,help:true},{id:uuid(),role:'assistant',text:say,at:t}];alert=bad==='help'&&!(t-(x.alertAt||0)<600000);if(alert)x.alertAt=t})
    if(alert)tellParents(josa(me.name)+' 힘든 말을 했어요. 지금 살펴봐 주세요.','help')
    return send({say,act:'nod'})
   }
  }
  const cmd=s.memory.find(m=>m.kind==='command'&&m.text===text)
  // 정해진 말로 답하는 집: 끝말잇기·수수께끼·이야기 짓기를 먼저 보고, 세상에 대해 묻는 말은 부모에게 전할 것으로 적어 둔다.
  const plain=mute||!crew(s).friends.length
  let game
  if(!cmd&&plain&&(me||mute)){
   if(wants(s,text))await change(x=>{game=play(x,text,t)})
   if(!game&&me&&!me.adult&&wonder(text))game={say:pick(LINES.wonder,text),ask:true}
  }
  const reply=cmd?{say:'여기를 누르면 열 수 있어요.',sources:[{url:cmd.url,title:'열기'}]}:game?{say:game.say+(broke?OUT:''),canned:true,ask:game.ask}:
   plain?{say:me||mute?smalltalk(text,s.pet,s.chat)+(broke?OUT:''):'AI 친구를 하나 연결해 줘',canned:true}:await talk(crew(s),t,young?guarded(env,call):call,text,b.team===true,b.spoken===true).catch(e=>{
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
   mark(x,t,'talk');did(x,t,'talk');later(x,text,t,uuid)
   x.chat=[...x.chat.slice(-58),{role:'user',text,...(me?{at:t}:{}),...(reply.ask?{ask:true}:{})},item]
   for(const fact of (reply.remember||[]).slice(0,3))if(!x.memory.some(m=>m.text===fact))x.memory.unshift({id:uuid(),kind:'fact',text:fact.slice(0,500),at:t})
  })
  try{if(!me)env.diary?.(s.pet,text,reply.say)}catch(e){console.error('대화 기록 실패',e.code)}
  return send({say:reply.say,act:reply.act})
 }
 const LOCKED='엄마 아빠의 허락이 필요해요.'
 const pass=(x,what)=>{check(x.allow?.[what]>t,403,LOCKED);delete x.allow[what]}
 let asked,out={}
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
    // 아이 한 마리에 입양비 100 크레딧. 동물병원과 밥그릇에 쓰여요.
    pay(x,Items.ADOPT*b.species.length,check)
    for(const k of b.species)x.family.push({pet:pet({species:k,name:b.species.length===1&&b.name?b.name:E.species[k],owner:p.owner,sex:p.sex},t),memory:[],chat:[],cards:[]})
    if(p.fed)for(const m of x.family)m.pet.fed??=p.fed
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
    // 잘 시간에 다른 아이로 바꾸면 그 아이도 바로 잠든다.
    tend(x,t,uuid)
    break
   }
   case 'care':{
    check(['play','wash','feed','pet','clean','sleep','wake'].includes(b.action))
    check(!b.type||['밥','간식','산책','공놀이','간지럼','개인기'].includes(b.type))
    check(b.action!=='feed'||b.type!=='간식',409,'간식은 이제 아이템샵에서 골라요. 앱을 새로 열어 주세요.')
    // 약속한 시간에 잠든 동물은 세 번까지 10분씩 깨울 수 있다.
    if(p.napping&&x.nap&&b.action==='wake'&&rouse(x,t)){x.pet=E.wake(x.pet,t).pet;break}
    check(!(p.napping&&x.nap&&b.action==='wake'),409,x.nap?.why==='limit'?'오늘은 많이 놀아서 '+clock(x.nap?.until||t,p.tz)+'까지 푹 쉴게요.':clock(x.nap?.until||t,p.tz)+'까지 푹 잘게요. 그때 만나요!')
    const result=E[b.action](p,t,b.action==='play'?b.type||'공놀이':b.type)
    check(!result.reason,409,result.reason)
    x.pet=result.pet;grow(x,t)
    const did1={feed:b.type==='간식'?'snack':'feed',wash:'wash',clean:'clean',pet:'pet',play:{산책:'walk',공놀이:'ball',간지럼:'tickle',개인기:'trick'}[b.type||'공놀이']}[b.action]
    if(did1)mark(x,t,did1)
    if(!q.rest)weigh(x,did1)
    if(b.action==='feed')did(x,t,'feed')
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
    mark(x,t,'learn');if(typeof b.subject==='string'&&b.subject.trim())today(x,t).subject=b.subject.trim().slice(0,20)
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
    today(x,t).place=b.place
    break
   }
   // 사는 곳의 시각과 계절. 위치는 묻지 않고 기기 시계의 시간대만 쓴다. 우리 집 아이들 모두 같다.
   case 'zone':
    check(Number.isInteger(b.tz)&&Math.abs(b.tz)<=840&&['north','south','tropic'].includes(b.area))
    for(const o of [q,...(x.family||[]).map(m=>m.pet)])Object.assign(o,{tz:b.tz,area:b.area})
    x.pet=q
    break
   case 'life':out=life(x,b,t,check);if(b.op==='stroll')mark(x,t,'walk');if(b.op==='brush'||b.op==='salon')mark(x,t,'wash');grow(x,t);break
   case 'shop':shop(x,b,t,check);if(b.op==='feed'){weigh(x,'snack');mark(x,t,'snack');grow(x,t)}break
   case 'clinic':clinic(x,b,t,dayKey(t,p.tz),check);break
   // 게임 한 판: 함께 놀아서 즐겁다. 져도 나빠지는 것은 없다.
   case 'game':
    check(b.song===undefined||b.id==='beat'&&SONGS.includes(b.song)&&[1,2,3].includes(b.stars))
    if(b.song)x.songs={...x.songs,[b.song]:Math.max(x.songs?.[b.song]||0,b.stars)}
    check(Object.hasOwn(PAY,b.id)&&(b.score===undefined||Number.isSafeInteger(b.score)&&b.score>=0&&b.score<=1e6))
    if(b.score!==undefined)x.games={...x.games,[b.id]:Math.max(x.games?.[b.id]||0,b.score)}
    earn(x,b.id,b.score||0,t)
    // 운전 게임: 쓴 기름과 신호 위반 벌금(한 번에 3, 많아야 다섯 번).
    if(b.id==='drive'){const n=(v,most)=>Number.isInteger(v)&&v>=0?Math.min(v,most):0,fine=n(b.fines,5)*3;x.fuel=Math.max(0,(x.fuel??100)-n(b.used,100));if(fine){give(x,-fine);x.credit.fine=fine}else delete x.credit.fine;garage(x,b)}
    weigh(x,b.id)
    if(!q.passed){q.fun=Math.min(100,q.fun+10);q.love=Math.min(100,q.love+4);x.pet=q;grow(x,t);moment(x,'game','처음 같이 게임한 날',t);mark(x,t,'game');mark(x,t,'g_'+b.id);did(x,t,'game')}
    break
   case 'persona':check(typeof b.persona==='string'&&Object.hasOwn(E.personas,b.persona)&&!(me&&!me.adult&&b.persona==='tease'));p.persona=b.persona;break
   case 'rename':p.name=str(b.name,16);p.owner=str(b.owner,16);break
   // 어린이와 청소년의 집에서 회춘약·이별 준비·사이트 바로가기는 부모가 허락한 뒤 하루 동안만 열린다.
   case 'young':{
    if(young)pass(x,'young')
    const result=E.younger(p,t)
    check(!result.reason,409,result.reason)
    x.pet=result.pet;moment(x,'young','회춘약 먹고 다섯 살 젊어진 날',t)
    break
   }
   case 'evolve':{
    check(['on','keep'].includes(b.to))
    const result=E.evolve(p,t,b.to)
    check(!result.reason,409,result.reason)
    x.pet=result.pet;if(b.to==='on')moment(x,'myth','환상의 동물 '+E.MYTH[p.species].name+' 모습으로 변한 날',t)
    break
   }
   case 'fare':
    check(!q.passed)
    if(young&&!b.cancel)pass(x,'fare')
    x.pet=b.cancel?E.cancelFarewell(p,t):E.startFarewell(p,t)
    if(!b.cancel)moment(x,'fare','함께한 날들을 돌아보기 시작한 날',t)
    break
   case 'memory':
    if(b.later)x.later=(x.later||[]).filter(m=>m.id!==b.later)
    else if(b.tale)x.tales=(x.tales||[]).filter(m=>m.id!==b.tale)
    else if(b.id)x.memory=x.memory.filter(m=>m.id!==b.id)
    else{
     if(b.url)check(!young,403,LOCKED)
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
    // 나와 동물의 성별은 늘 같다. 우리 집 아이들이 함께 바뀐다.
    x.pet.talk=b.talk;for(const o of [x.pet,...(x.family||[]).map(m=>m.pet)])if(b.sex)o.sex=b.sex;else delete o.sex
    break
   case 'voiceSettings':
    check(voices.includes(b.voice)&&Number.isSafeInteger(b.limit)&&b.limit>=0)
    x.pet.voice=b.voice;x.voiceLimit=b.limit;break
   case 'free':x.free=b.enabled!==false;break
   case 'leader':check(f||!b.id);x.leader=f?.id;break
   case 'agree':check(f&&!young&&b.agree===AGREE);consent(x,f);break
   case 'remove':if(f?.lent)x.noLend=true;if(x.agreed?.[b.id]){delete x.agreed[b.id];x.consents=[...(x.consents||[]),{id:b.id,off:true,at:t}].slice(-50)}x.friends=x.friends.filter(a=>a.id!==b.id);break
   case 'limit':check(f&&Number.isSafeInteger(b.limit)&&b.limit>0&&!(f.lent&&b.limit>40));f.limit=b.limit;break
   // 아이가 부모에게 허락을 구한다.
   case 'ask':check(young,404);asked=askParent(x,t,b,uuid,check,str);break
   // 첫날 안내를 건너뛴다.
   case 'first':check(b.skip===true);if(x.first&&!x.first.done)Object.assign(x.first,{done:t,skip:true});break
   case 'remindDone':{
    const r=(x.reminders||[]).find(r=>r.id===b.id&&!r.done);check(r)
    r.done=true;x.chat=[...x.chat.slice(-58),{id:uuid(),role:'assistant',text:'⏰ '+r.what+' 시간이야!'}];break
   }
   default:check(false,404)
  }
 })
 if(asked)tellParents(josa(me.name)+' 허락을 기다려요: '+({fare:'이별 준비',young:'회춘약',link:'사이트 바로가기'})[asked.what],'ask')
 return send(out)
}
// 게임 크레딧: 끝까지 하면 5, 잘할수록 15까지 더. 하루에 200까지만 모인다. 돈으로는 살 수 없고, 저절로 줄지도 않는다.
const SONGS=['walk','star','joy','wave','bells','cancan']
export const DAILY=200
const PAY=Object.assign(Object.create(null),{hide:n=>Math.sqrt(n),block:n=>Math.sqrt(n)/2,beat:n=>n/10,charade:n=>n,match:n=>n*3,drops:n=>n/20,quiz:n=>n/10,piano:n=>n/13,talent:n=>n/13,drive:n=>n/13,shoot:n=>n/100})
export function earn(x,id,score,t){
 const k=dayKey(t,x.pet.tz),was=x.credit?.day===k?x.credit.got:0,last=Math.min(DAILY-was,5+Math.min(15,Math.ceil(PAY[id](score))))
 x.credit={...x.credit,n:(x.credit?.n||0)+last,day:k,got:was+last,last,max:DAILY}
}
// 바탕화면 프로그램과 갤럭시 앱에는 아직 환상의 동물 그림이 없어서 어른 모습으로 알려 준다.
const plain=stage=>stage==='myth'?'adult':stage
function archive(x,q,memory=x.memory){
 x.memorial.unshift({id:q.id,name:q.name,species:q.species,at:q.lastAt,bornAt:q.bornAt,...(q.myth==='on'?{myth:true}:{}),moments:memory.filter(m=>m.kind==='moment').map(m=>m.text)})
}
