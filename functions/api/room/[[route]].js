import {checkPass,memberDDL} from "../gate/[[route]].js"

const ddl=[memberDDL,
 "CREATE TABLE IF NOT EXISTS room_msgs(no TEXT,id TEXT,at INTEGER,body TEXT,PRIMARY KEY(no,id))",
 "CREATE TABLE IF NOT EXISTS room_jobs(no TEXT,id TEXT,state TEXT,lease TEXT,until INTEGER,answer TEXT,PRIMARY KEY(no,id))",
 "CREATE TABLE IF NOT EXISTS room_meta(k TEXT PRIMARY KEY,v TEXT)",
 "CREATE INDEX IF NOT EXISTS room_time ON room_msgs(no,at)"]
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
const requireOk=(ok,status=400)=>{if(!ok)throw status}
const valid=(s,n)=>typeof s==="string"&&s.length<=n
const uuid=s=>valid(s,36)&&/^[a-f0-9-]{36}$/.test(s)
const active="SELECT no FROM room_members JOIN staff USING(no) WHERE enabled=1 AND active=1"
const selectMsgs="SELECT m.rowid seq,m.id,m.at,m.body,j.state,j.answer FROM room_msgs m LEFT JOIN room_jobs j USING(no,id) WHERE m.no=? "
const unpack=({body,...r})=>({...JSON.parse(body),...r})
const save=JSON.stringify

/* 처음 명단: 현직이고 이름이 하나뿐인 7명을 모두 '잠김'으로. 이미 있는 설정은 건드리지 않는다 */
const seed="INSERT OR IGNORE INTO room_members(no,enabled,dbx_scope) SELECT no,0,CASE WHEN name IN ('이민준','임지수') THEN 'all' ELSE 'site' END FROM staff WHERE active=1 AND name IN ('조현기','이두진','이민준','정대성','김상영','임지수','원지유') GROUP BY name HAVING count(*)=1"

/* PC 열쇠(무작위 64자)는 사무실 PC에만 있고 여기에는 지문(SHA-256)만 둔다. 지문으로 열쇠를 되살릴 수 없다 */
const PC_HASH="a0b0cb0b251320aabf9eaa92bf29b1fd087fa55037b3f90d8066668c6e88322f"
async function pcOk(key,want){
 if(!valid(key,64)||!/^[0-9a-f]{64}$/.test(key))return false
 const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))
 return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,"0")).join("")===want
}

export async function onRequest({request:r,env}){
 try{
  const url=new URL(r.url), op=url.pathname.slice("/api/room/".length)
  const pc=op.startsWith("pc/"), admin=op.startsWith("ceo/")
  requireOk(r.method==="POST"&&/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""),415)
  let no
  if(pc){
   requireOk(await pcOk(r.headers.get("x-sync-key"),env.ROOM_PC_HASH||PC_HASH),403)
  }else{
   requireOk(r.headers.get("origin")===url.origin,403)
   const d=await checkPass(env,r,admin?"ceo":"room")
   requireOk(d,401)
   if(!admin)no=d.staff.no
  }
  const max=op==="upload"?14000000:256000
  requireOk(+r.headers.get("content-length")<=max,413)
  const reader=r.body.getReader(),decoder=new TextDecoder()
  let raw="",size=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   requireOk(size<=max,413)
   raw+=decoder.decode(value,{stream:true})
  }
  const b=JSON.parse(raw+decoder.decode()),now=Date.now(),db=env.JSDB
  requireOk(b&&typeof b==="object"&&!Array.isArray(b))
  const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
  const one=(...a)=>q(...a).first(), rows=async(...a)=>(await q(...a).all()).results
  const changed=async stmt=>{requireOk((await stmt.run()).meta.changes,409);return json({ok:true})}
  await db.batch(ddl.map(s=>q(s)))
  if(admin||op==="pc/import"){
   if(op==="ceo/list")await q(seed).run()
   const members=await rows("SELECT no,name,enabled FROM room_members JOIN staff USING(no) ORDER BY no")
   if(op==="ceo/list")return json({members})
   no=b.no
   requireOk(members.some(m=>m.no===no),403)
   if(op==="ceo/lock"){
    requireOk(typeof b.enabled==="boolean")
    return await changed(q("UPDATE room_members SET enabled=? WHERE no=?",+b.enabled,no))
   }
   if(op==="pc/import"){
    const {id,text,by,kind,ai,parent,at}=b
    requireOk(valid(id,160)&&id&&valid(text,40000)&&Number.isSafeInteger(at))
    await q("INSERT OR IGNORE INTO room_msgs VALUES(?,?,?,?)",no,"old:"+id,at,save({text,by,kind,ai,parent,files:[]})).run()
    return json({ok:true})
   }
   requireOk(op==="ceo/read"||op==="ceo/file",404)
  }else if(pc){
   const set=(k,v)=>q("INSERT OR REPLACE INTO room_meta VALUES(?,?)",k,save(v))
   if(op==="pc/pulse"){
    const writes=[set("alive",now)]
    if(b.credit){
     const c={}
     for(const a of ["sangmu","daeri","bujang"]){
      const x=b.credit[a]
      if(x&&valid(x.state,80)&&valid(x.note,200))c[a]={state:x.state,note:x.note}
     }
     writes.push(set("credit",c))
    }
    await db.batch(writes)
    return json({ok:true})
   }
   if(op==="pc/claim"){
    const lease=crypto.randomUUID()
    const job=await one("UPDATE room_jobs SET state='busy',lease=?,until=? WHERE rowid=(SELECT rowid FROM room_jobs WHERE no IN ("+active+") AND (state='wait' OR (state='busy' AND until<=?)) ORDER BY rowid LIMIT 1) RETURNING no,id,lease",lease,now+900000,now)
    if(!job)return json({job:null})
    const args=[job.no,job.id]
    const msg=await one("SELECT body,at FROM room_msgs WHERE no=? AND id=?",...args)
    const history=await rows(selectMsgs+"AND m.id<>? AND m.at<=? ORDER BY at DESC,m.rowid DESC LIMIT 12",...args,msg.at)
    const {dbx_scope}=await one("SELECT dbx_scope FROM room_members WHERE no=?",job.no)
    return json({job:{...job,...JSON.parse(msg.body),dbx_scope,history:history.reverse().map(unpack)}})
   }
   requireOk(uuid(b.lease))
   const guard=" WHERE lease=? AND state='busy' AND until>? AND no IN ("+active+")"
   if(op==="pc/renew")return await changed(q("UPDATE room_jobs SET until=?"+guard,now+900000,b.lease,now))
   if(op==="pc/finish"){
    requireOk(["done","failed","hold"].includes(b.state)&&valid(b.answer,30000))
    return await changed(q("UPDATE room_jobs SET state=?,answer=?,lease=NULL"+guard,b.state,b.state==="done"?b.answer:null,b.lease,now))
   }
   requireOk(op==="pc/file",404)
   const job=await one("SELECT no,id FROM room_jobs"+guard,b.lease,now)
   requireOk(job,403)
   no=job.no;b.id=job.id
  }else requireOk(!("no" in b)&&!url.search,403)

  const key=k=>"room/"+encodeURIComponent(no)+"/"+k
  if(op==="read"||op==="ceo/read"){
   const msgs=await rows(selectMsgs+"AND (m.at<? OR (m.at=? AND m.rowid<?)) ORDER BY m.at DESC,m.rowid DESC LIMIT 50",no,b.at??Number.MAX_SAFE_INTEGER,b.at??Number.MAX_SAFE_INTEGER,b.seq??0)
   const meta=await rows("SELECT * FROM room_meta WHERE k IN ('alive','credit')")
   return json({msgs:msgs.map(unpack),...Object.fromEntries(meta.map(x=>[x.k,JSON.parse(x.v)]))})
  }
  if(op==="file"||op==="ceo/file"||op==="pc/file"){
   const m=await one("SELECT body FROM room_msgs WHERE no=? AND id=?",no,b.id)
   const file=m&&JSON.parse(m.body).files.find(f=>f.k===b.k)
   requireOk(file,404)
   const obj=await env.JSR2.get(key(file.k))
   requireOk(obj,404)
   return json({data:await obj.text()})
  }
  if(op==="upload"){
   requireOk(valid(b.name,150)&&/^[^\\/:*?"<>|\x00-\x1f]+\.(png|jpe?g|webp|dwg|heic|pdf|xlsx?|docx?|pptx?|txt|csv|hwp[x]?)$/i.test(b.name))
   requireOk(valid(b.data,13981016)&&b.data.length&&atob(b.data).length<=10485760,413)
   const k=crypto.randomUUID()
   await env.JSR2.put(key(k),b.data,{customMetadata:{name:encodeURIComponent(b.name)}})
   return json({k})
  }
  requireOk(uuid(b.id))
  if(op==="retry")return await changed(q("UPDATE room_jobs SET state='wait' WHERE no=? AND id=? AND state='failed'",no,b.id))
  requireOk(op==="send",404)
  const {text,ai,files,id}=b
  requireOk(valid(text,8000)&&Array.isArray(files)&&files.length<=5&&(text.trim()||files.length))
  requireOk(Array.isArray(ai)&&ai.length>=1&&ai.length<=3&&ai.every(a=>["sangmu","daeri","bujang"].includes(a)))
  const attached=[]
  for(const k of files){
   requireOk(uuid(k))
   const o=await env.JSR2.head(key(k))
   requireOk(o,403)
   attached.push({k,name:decodeURIComponent(o.customMetadata.name)})
  }
  await db.batch([
   q("INSERT OR IGNORE INTO room_msgs SELECT ?,?,?,? WHERE (SELECT count(*) FROM room_msgs WHERE no=? AND at>? AND id NOT LIKE 'old:%')<10",no,id,now,save({text,ai,files:attached}),no,now-60000),
   q("INSERT OR IGNORE INTO room_jobs(no,id,state) SELECT no,id,'wait' FROM room_msgs WHERE no=? AND id=?",no,id)])
  requireOk(await one("SELECT id FROM room_jobs WHERE no=? AND id=?",no,id),429)
  return json({id})
 }catch(e){return json({ok:false},typeof e==="number"?e:e instanceof SyntaxError?400:500)}
}
