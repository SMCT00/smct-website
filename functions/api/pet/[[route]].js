// 천지창조 휴대폰 잇기 — 대표님 휴대폰(문자인증) ↔ 대표님 PC. 내용은 답을 받는 즉시 지우고, 남아도 3분 안에 지운다.
import {checkPass} from "../gate/[[route]].js"
// PC 열쇠는 사무실 PC에만 있고 여기에는 지문(SHA-256)만 둔다
const PC_HASH="09495001fd45790c6d3447bc2215c2b1d83f329013ad8c312a4256389f0e6fff"
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
const need=(ok,status=400)=>{if(!ok)throw status}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const DDL=["CREATE TABLE IF NOT EXISTS pet_jobs(id TEXT PRIMARY KEY,at INTEGER,state TEXT,req TEXT,res TEXT)","CREATE TABLE IF NOT EXISTS pet_meta(k TEXT PRIMARY KEY,v INTEGER)"]
let ready=false
async function pcOk(key){
 if(!/^[0-9a-f]{64}$/.test(key||""))return false
 const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))
 return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,"0")).join("")===PC_HASH
}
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
export async function onRequest({request:r,env}){
 try{
  const url=new URL(r.url),op=url.pathname.slice("/api/pet/".length),post=r.method==="POST",db=env.JSDB
  need(post||r.method==="GET",405)
  if(post)need(/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""),415)
  const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
  const pc=op.startsWith("pc/")
  if(pc)need(post&&await pcOk(r.headers.get("x-sync-key")),403)
  else{
   if(post)need(r.headers.get("origin")===url.origin,403)
   need(/^[a-zA-Z]{1,20}$/.test(op),404)
   if(!await checkPass(env,r,"ceo"))return json({error:"휴대폰 인증이 필요해요. 슈퍼앱을 먼저 열어 주세요."},403)
  }
  if(!ready){await db.batch(DDL.map(s=>q(s)));ready=true}
  const now=Date.now()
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
  const alive=await q("SELECT v FROM pet_meta WHERE k='alive'").first()
  if(!alive||now-alive.v>60000)return json({error:"사무실 컴퓨터가 꺼져 있어서 친구를 부를 수 없어요. 컴퓨터를 켠 뒤 다시 열어 주세요."},503)
  const id=crypto.randomUUID(),body=post?await read(r,65536):""
  await q("INSERT INTO pet_jobs VALUES(?,?,'wait',?,NULL)",id,now,JSON.stringify({name:op,method:r.method,body,etag:r.headers.get("if-none-match")||""})).run()
  let gap=250
  for(let i=0;i<40&&Date.now()-now<90000;i++){
   await wait(gap);if(i>4)gap=Math.min(3500,gap*1.12)
   const done=await q("DELETE FROM pet_jobs WHERE id=? AND state='done' RETURNING res",id).first()
   if(!done)continue
   const o=JSON.parse(done.res),headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Type":o.type==="audio/wav"?"audio/wav":"application/json"}
   if(o.etag)headers.ETag=o.etag
   if(o.cry)headers["X-Cry"]="1"
   if(o.status===304||o.status===204)return new Response(null,{status:o.status,headers})
   return new Response(Uint8Array.from(atob(o.body),c=>c.charCodeAt(0)),{status:o.status,headers})
  }
  await q("DELETE FROM pet_jobs WHERE id=?",id).run()
  return json({error:"컴퓨터가 늦게 답하고 있어요. 잠시 뒤 다시 해 주세요."},504)
 }catch(e){return json({error:"처리하지 못했어요. 잠시 뒤 다시 해 주세요."},typeof e==="number"?e:e instanceof SyntaxError?400:500)}
}
