// 천지창조 휴대폰 잇기 — 대표님 휴대폰(문자인증) ↔ 대표님 PC. 내용은 답을 받는 즉시 지우고, 남아도 3분 안에 지운다.
import {checkPass} from "../gate/[[route]].js"
import {fromPhone,fromPC,take,give,check,tries,DDL as CLOUD_DDL} from "../../_cheonji/cloud.js"
import {hear,HEAR_MAX} from "../../_cheonji/hear.js"
// PC 열쇠는 사무실 PC에만 있고 여기에는 지문(SHA-256)만 둔다
const PC_HASH="09495001fd45790c6d3447bc2215c2b1d83f329013ad8c312a4256389f0e6fff"
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
const need=(ok,status=400)=>{if(!ok)throw status}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const DDL=["CREATE TABLE IF NOT EXISTS pet_link(hash TEXT PRIMARY KEY,id TEXT,kind TEXT,until INTEGER)","CREATE TABLE IF NOT EXISTS pet_jobs(id TEXT PRIMARY KEY,at INTEGER,state TEXT,req TEXT,res TEXT)","CREATE TABLE IF NOT EXISTS pet_meta(k TEXT PRIMARY KEY,v INTEGER)","CREATE TABLE IF NOT EXISTS pet_kin(id TEXT PRIMARY KEY,invite TEXT,until INTEGER,uses INTEGER)","CREATE TABLE IF NOT EXISTS pet_kin_in(hash TEXT PRIMARY KEY,id TEXT,at INTEGER)"]
let ready=false
// 초대 목록을 그대로 맞춘다. 초대가 거두어지면 들어온 표도 함께 지운다.
async function setKin(db,list){
 const q=(sql,...a)=>a.length?db.prepare(sql).bind(...a):db.prepare(sql)
 need(Array.isArray(list)&&list.length<=12&&list.every(k=>/^[a-f0-9-]{36}$/.test(k.id)&&/^[0-9a-f]{64}$/.test(k.invite)&&Number.isSafeInteger(k.until)))
 const keep=list.map(()=>"?").join(",")||"''",ids=list.map(k=>k.id)
 await db.batch([q("DELETE FROM pet_kin WHERE id NOT IN ("+keep+")",...ids),q("DELETE FROM pet_kin_in WHERE id NOT IN ("+keep+")",...ids),q("DELETE FROM pet_link WHERE id<>'owner' AND id NOT IN ("+keep+")",...ids),
  ...list.map(k=>q("INSERT INTO pet_kin VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET uses=CASE WHEN invite=excluded.invite THEN uses ELSE 0 END,invite=excluded.invite,until=excluded.until",k.id,k.invite,k.until))])
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")
const sha=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))
const pcOk=async key=>/^[0-9a-f]{64}$/.test(key||"")&&await sha(key)===PC_HASH
async function read(r,max){
 need(+r.headers.get("content-length")<=max,413)
 const reader=r.body?.getReader(),decoder=new TextDecoder()
 let raw="",size=0
 while(reader){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.length;need(size<=max,413)
  raw+=decoder.decode(value,{stream:true})
 }
 return raw+decoder.decode()
}
export async function onRequest({request:r,env,waitUntil}){
 try{
  const url=new URL(r.url),full=url.pathname.slice("/api/pet/".length),guest=full.startsWith("kin/"),op=guest?full.slice(4):full,post=r.method==="POST",db=env.JSDB
  need(post||r.method==="GET",405)
  if(post)need(/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""),415)
  const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
  const pc=!guest&&op.startsWith("pc/")
  if(pc)need(post&&await pcOk(r.headers.get("x-sync-key")),403)
  else{
   if(post)need(r.headers.get("origin")===url.origin,403)
   need(/^[a-zA-Z]{1,20}$/.test(op),404)
   if(op!=="look"&&!guest&&!await checkPass(env,r,"ceo"))return json({error:"휴대폰 인증이 필요해요. 슈퍼앱을 먼저 열어 주세요."},403)
  }
  if(!ready){await db.batch([...DDL,...CLOUD_DDL].map(s=>q(s)));ready=true}
  const now=Date.now()
  // cloud가 1이면 여기서 바로 답하고, 아니면 사무실 컴퓨터에 물어본다.
  // 되돌아가는 동안(길어도 5분)에는 새 일을 받지 않는다.
  const closing=async()=>post&&now-((await q("SELECT v FROM pet_meta WHERE k='closing'").first())?.v||0)<300000
  const moving=()=>json({error:"지금 이사하는 중이에요. 1분 뒤에 다시 해 주세요."},503)
  const cloudOn=async()=>(await q("SELECT v FROM pet_meta WHERE k='cloud'").first())?.v===1
  const later=p=>{if(p)waitUntil(Promise.resolve(p).catch(()=>{}))}
  const cloud={db,master:env.GATE_SECRET,assets:env.ASSETS,origin:url.origin,push:list=>setKin(db,list),later,tokyo:env.TOKYO,ai:env.AI}
  if(["pc/take","pc/leave","pc/backup","pc/app","pc/check"].includes(op)){
   const on=await cloudOn()
   if(op==="pc/take"){
    need(!on,409)
    const n=await take(cloud,JSON.parse(await read(r,20000000)))
    await q("INSERT OR REPLACE INTO pet_meta VALUES('cloud',1),('closing',0)").run()
    return json({n})
   }
   if(op==="pc/leave"){
    const {step}=JSON.parse(await read(r,1000))
    if(step==="docs")return json({was:on,docs:on?await give(cloud):[]})
    if(step==="off"){await q("INSERT OR REPLACE INTO pet_meta VALUES('cloud',0)").run();return json({ok:true})}
    need(["close","open"].includes(step)&&on)
    await q("INSERT OR REPLACE INTO pet_meta VALUES('closing',?)",step==="close"?now:0).run()
    return json({ok:true})
   }
   need(on,409)
   if(op==="pc/check"){const b=JSON.parse(await read(r,200000));return json(b.tries?await tries(cloud,b.tries):await check(cloud,r.cf?.colo||""))}
   if(op==="pc/backup")return json({docs:await give(cloud)})
   const b=JSON.parse(await read(r,400000))
   if(b.method==="POST"&&await closing())return moving()
   const work=fromPC(cloud,b);later(work)
   return await work
  }
  // 사무실 컴퓨터에서 온 말 듣기. 누구인지는 그 컴퓨터가 먼저 확인한다.
  const listen=async id=>{
   try{return json({text:await hear(env.AI,db,id,JSON.parse(await read(r,HEAR_MAX+1000)).audio,now)})}
   catch(e){if(e===429)return json({error:"오늘 들을 수 있는 시간을 다 썼어요. 글로 말해 주세요."},429);throw e}
  }
  if(op==="pc/hear")return listen("pc")
  // 가족 초대: 글자 대신 지문만 둔다. 초대가 거두어지면 들어온 표도 함께 지운다.
  if(op==="pc/kin"){
   const {list}=JSON.parse(await read(r,20000))
   need(!await cloudOn(),409)
   await setKin(db,list)
   return json({ok:true})
  }
  let who=""
  if(guest){
   if(op==="enter"){
    need(post,405)
    const {token}=JSON.parse(await read(r,1000))
    const good=/^[0-9a-f]{64}$/.test(token||"")
    // 내 다른 기기를 잇는 표는 한 번 쓰면 없어진다.
    const k=good&&(await q("DELETE FROM pet_link WHERE hash=? AND kind='home' AND until>? AND id IN (SELECT id FROM pet_kin) RETURNING id",await sha(token),now).first()||await q("UPDATE pet_kin SET uses=uses+1 WHERE invite=? AND until>? AND uses<5 RETURNING id",await sha(token),now).first())
    if(!k)return json({error:"초대 링크가 끝났어요. 새 링크를 보내 달라고 해 주세요."},403)
    const pass=hex(crypto.getRandomValues(new Uint8Array(32)))
    await q("INSERT INTO pet_kin_in VALUES(?,?,?)",await sha(pass),k.id,now).run()
    return Response.json({ok:true},{headers:{"Cache-Control":"no-store","Set-Cookie":"pet_kin="+pass+"; HttpOnly; Secure; SameSite=Lax; Path=/api/pet/kin; Max-Age=31536000"}})
   }
   const pass=(r.headers.get("cookie")||"").match(/(?:^|;\s*)pet_kin=([0-9a-f]{64})(?:;|$)/)?.[1]
   who=pass&&(await q("SELECT id FROM pet_kin_in WHERE hash=?",await sha(pass)).first())?.id
   if(!who)return json({error:"초대받은 휴대폰에서만 열려요. 받은 초대 링크를 눌러 주세요."},403)
  }
  if(op==="hear"){need(post,405);return listen(who||"owner")}
  // 내 다른 기기 잇기(10분, 한 번)와, 바탕화면 앱이 지금 같이 노는 친구만 알아보는 표.
  if(op==="link"&&guest||op==="lookKey"){
   need(post,405)
   // 아이폰 화면에 넣을 때는 하루, 곁에 있는 다른 기기를 이을 때는 10분 동안 쓸 수 있다.
   const app=op==="link"&&JSON.parse(await read(r,1000)).app===true
   const token=hex(crypto.getRandomValues(new Uint8Array(32))),kind=op==="link"?"home":"look",id=who||"owner"
   await db.batch([q("DELETE FROM pet_link WHERE until<?",now),
    q("DELETE FROM pet_link WHERE id=? AND kind=? AND hash NOT IN (SELECT hash FROM pet_link WHERE id=? AND kind=? ORDER BY until DESC LIMIT 9)",id,kind,id,kind),
    q("INSERT INTO pet_link VALUES(?,?,?,?)",await sha(token),id,kind,now+(app?86400000:kind==="home"?600000:3600000))])
   return json(kind==="home"?{link:url.origin+"/pet/?in="+token}:{look:token})
  }
  if(op==="look"){
   const key=r.headers.get("x-look")||"",h=/^[0-9a-f]{64}$/.test(key)&&await sha(key)
   const k=h&&await q("SELECT id,until FROM pet_link WHERE hash=? AND kind='look' AND until>?",h,now).first()
   if(!k)return json({},410)
   if(k.until<now+180*86400000)await q("UPDATE pet_link SET until=? WHERE hash=?",now+365*86400000,h).run()
   need(await cloudOn(),503)
   const m=await fromPhone(cloud,{name:"mini",method:"GET",body:"",kin:k.id==="owner"?undefined:k.id})
   need(m.ok,503)
   const p=await m.json()
   return json({species:p.species,name:p.name,asleep:!!p.asleep,stage:p.stage})
  }
  if(op==="pc/pull"){
   const b=JSON.parse(await read(r,1000)),gap=b.busy===true?500:1500
   await db.batch([q("INSERT OR REPLACE INTO pet_meta VALUES('alive',?)",now),q("DELETE FROM pet_jobs WHERE at<?",now-180000)])
   while(Date.now()-now<20000){
    if(await q("SELECT id FROM pet_jobs WHERE state='wait' LIMIT 1").first()){
     const jobs=(await q("UPDATE pet_jobs SET state='busy' WHERE state='wait' RETURNING id,req").all()).results
     return json({jobs:jobs.map(j=>({id:j.id,...JSON.parse(j.req)}))})
    }
    await wait(gap)
   }
   return json({jobs:[]})
  }
  if(op==="pc/push"){
   const b=JSON.parse(await read(r,1900000))
   need(/^[a-f0-9-]{36}$/.test(b.id)&&Number.isInteger(b.status)&&b.status>=200&&b.status<=599&&typeof b.body==="string")
   await q("UPDATE pet_jobs SET state='done',req=NULL,res=? WHERE id=? AND state='busy'",JSON.stringify({status:b.status,type:String(b.type||""),etag:String(b.etag||""),cry:b.cry===true,body:b.body}),b.id).run()
   return json({ok:true})
  }
  need(!pc,404)
  if(await cloudOn()){
   if(await closing())return moving()
   const work=fromPhone(cloud,{name:op,kin:who||undefined,method:r.method,body:post?await read(r,65536):"",etag:r.headers.get("if-none-match")||""});later(work)
   return await work
  }
  const alive=await q("SELECT v FROM pet_meta WHERE k='alive'").first()
  if(!alive||now-alive.v>60000)return json({error:"사무실 컴퓨터가 꺼져 있어서 친구를 부를 수 없어요. 컴퓨터를 켠 뒤 다시 열어 주세요."},503)
  const id=crypto.randomUUID(),body=post?await read(r,65536):""
  await q("INSERT INTO pet_jobs VALUES(?,?,'wait',?,NULL)",id,now,JSON.stringify({name:op,...(who?{kin:who}:{}),method:r.method,body,etag:r.headers.get("if-none-match")||""})).run()
  let gap=250
  for(let i=0;i<40&&Date.now()-now<90000;i++){
   await wait(gap);if(i>4)gap=Math.min(3500,gap*1.12)
   const done=await q("DELETE FROM pet_jobs WHERE id=? AND state='done' RETURNING res",id).first()
   if(!done)continue
   const o=JSON.parse(done.res),headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Type":o.type==="audio/wav"?"audio/wav":/^text\/javascript/.test(o.type)?"text/javascript; charset=utf-8":"application/json"}
   if(o.etag)headers.ETag=o.etag
   if(o.cry)headers["X-Cry"]="1"
   if(o.status===304||o.status===204)return new Response(null,{status:o.status,headers})
   return new Response(Uint8Array.from(atob(o.body),c=>c.charCodeAt(0)),{status:o.status,headers})
  }
  await q("DELETE FROM pet_jobs WHERE id=?",id).run()
  return json({error:"컴퓨터가 늦게 답하고 있어요. 잠시 뒤 다시 해 주세요."},504)
 }catch(e){return json({error:"처리하지 못했어요. 잠시 뒤 다시 해 주세요."},typeof e==="number"?e:e instanceof SyntaxError?400:500)}
}
