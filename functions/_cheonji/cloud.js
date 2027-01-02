// 인터넷 서버(클라우드플레어)에서 돌리는 천지창조. 노트북이 꺼져 있어도 답한다.
// 모든 자료는 서버 비밀값으로 만든 열쇠로 잠가서 넣는다. AI 열쇠는 그 안에서 한 번 더 잠겨 있다.
import {handle,mainHome} from './core.js'
import {askBase,current} from './base.js'
import {encrypt} from './providers.js'
import {family} from './kin.js'
import {answers,no} from './answer.js'
import {tick} from './notify.js'
const HOME='http://127.0.0.1:8960',text=new TextEncoder()
export const DDL=['CREATE TABLE IF NOT EXISTS pet_data(k TEXT PRIMARY KEY,v TEXT NOT NULL,rev INTEGER NOT NULL)']
export const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
export const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
let locks
function lockOf(master){
 if(locks?.master!==master)locks={master,key:(async()=>{
  if(!master)throw Error('서버 비밀값 없음')
  const raw=await crypto.subtle.importKey('raw',text.encode(master),'HKDF',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:text.encode('cheonji'),info:text.encode('pet_data v1')},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 })()}
 return locks.key
}
export function openD1(db,master){
 const q=(sql,...a)=>db.prepare(sql).bind(...a)
 const shut=async(k,v)=>{
  const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:text.encode(k)},await lockOf(master),text.encode(JSON.stringify(v)))
  return b64(iv)+'.'+b64(new Uint8Array(data))
 }
 const open=async(k,v)=>{
  const [iv,data]=v.split('.')
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:text.encode(k)},await lockOf(master),un64(data))))
 }
 const put=async(k,v)=>q('INSERT INTO pet_data VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,rev=excluded.rev',k,await shut(k,v),v?.rev??0)
 return {
  put,
  get:async k=>{const r=await q('SELECT v FROM pet_data WHERE k=?',k).first();return r?open(k,r.v):null},
  set:async(k,v)=>{await (await put(k,v)).run()},
  delete:async k=>{await q('DELETE FROM pet_data WHERE k=?',k).run()},
  list:async prefix=>Promise.all((await q('SELECT k,v FROM pet_data WHERE k>=? AND k<? ORDER BY k',prefix,prefix+'\uffff').all()).results.map(async r=>[r.k,await open(r.k,r.v)])),
  compareAndSet:async(k,rev,v,must)=>{
   const data=await shut(k,v),next=v?.rev??0
   const r=await (rev||must?q('UPDATE pet_data SET v=?,rev=? WHERE k=? AND rev=?',data,next,k,rev):q('INSERT INTO pet_data VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,rev=excluded.rev WHERE pet_data.rev=0',k,data,next)).run()
   return r.meta.changes===1
  }
 }
}
// 밖으로 나가는 문: https만, 다른 곳으로 넘겨 보내는 답은 받지 않는다. 우리 홈페이지로는 되돌아오지 못한다.
const FAR=['api.openai.com','generativelanguage.googleapis.com']
async function safe(url,options={},tokyo){
 const u=new URL(url)
 if(u.protocol!=='https:'||u.port||/(^|\.)smct00\.co\.kr$/i.test(u.hostname.replace(/\.$/,'')))throw Error()
 // 홍콩을 막는 회사에는 도쿄에 있는 우리 프로그램이 대신 물어본다. 아직 잇지 않았으면 바로 묻는다.
 const r=await (tokyo&&FAR.includes(u.hostname)?tokyo.fetch('https://tokyo/',{...options,headers:{...options.headers,'x-to':u.href},redirect:'manual'}):fetch(u,{...options,redirect:'manual'}))
 if(r.status>=300&&r.status<400){await r.body?.cancel();throw Error()}
 return r
}
const heard=new Map()
async function hear(assets,origin,species){
 if(heard.has(species))return
 const r=await assets.fetch(new Request(origin+'/pet/sound/'+species+'.bin'))
 if(!r.ok||/html/.test(r.headers.get('content-type')||''))return
 const buf=await r.arrayBuffer(),n=new Int32Array(buf,0,1)[0],sizes=new Int32Array(buf,4,n),list=[]
 let at=4+n*4
 for(const len of sizes){list.push(new Int16Array(buf,at,len));at+=len*2}
 heard.set(species,list)
}
let sealed
async function unsealer(pem){
 if(sealed?.pem!==pem)sealed={pem,key:await crypto.subtle.importKey('pkcs8',un64(pem.replace(/-----[^-]+-----|\s/g,'')),{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt'])}
 return sealed.key
}
const lent=new Map()
async function setup({db,master,assets,origin,push,later,tokyo,ai}){
 const store=openD1(db,master),vault=await store.get('vault')
 if(!vault)throw Error('이사한 자료 없음')
 const kin=family(store),secret=un64(vault.secret)
 kin.push=async()=>push(await kin.list())
 kin.drop=id=>store.delete('in/'+id)
 return {store,kin,secret,ai,fetch:(u,o)=>safe(u,o,tokyo),now:Date.now,localEdition:true,inside:true,cloud:true,later,lent,seal:vault.seal,desktopKey:crypto.randomUUID()+crypto.randomUUID().slice(0,28),
  unseal:async s=>new TextDecoder().decode(await crypto.subtle.decrypt('RSA-OAEP',await unsealer(vault.pem),un64(s))),
  // 어른 식구에게 빌려 주는 열쇠: 주인이 자기 집에 이어 둔 제미나이.
  pcKey:async()=>{
   const home=await mainHome(store),box=home&&(await store.get('owner/'+home))?.friends.find(f=>f.id==='gemini')?.box
   return box?encrypt(secret,'usage/'+home+'/gemini',null,box):''
  },
  hear:species=>hear(assets,origin,species),sounds:(species,stage)=>stage==='baby'&&heard.get(species)||[]}
}
const answer=o=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Type':/^audio\/wav/.test(o.type)?'audio/wav':'application/json'}
 if(o.etag)headers.ETag=o.etag
 if(o.cry)headers['X-Cry']='1'
 return new Response([204,304].includes(o.status)?null:o.bytes,{status:o.status,headers})
}
// 휴대폰에서 온 부탁. who가 있으면 그 식구의 집이다.
export async function fromPhone(ctx,job){
 const env=await setup(ctx),kin=job.kin?await env.store.get('kin/'+job.kin):null
 if(job.kin&&!kin)return answer(no(403,'초대가 끝났어요.'))
 const at='in/'+(kin?kin.id:'phone')
 // 누가 들어올 때마다 동물의 안부를 보낼 집이 있는지 본다(5분에 한 번만 실제로 돈다).
 env.later?.(tick(env).catch(()=>{}))
 return answer(await answers(env,kin,{read:async()=>(await env.store.get(at))?.cookie,write:cookie=>env.store.set(at,{cookie})})(job))
}
// 사무실 컴퓨터 화면에서 온 부탁(열쇠를 확인한 뒤에만 부른다).
export async function fromPC(ctx,b){
 const env=await setup(ctx),post=b.method==='POST'
 if(b.name==='desktop')env.desktopKey=JSON.parse(b.body).key
 env.later?.(tick(env).catch(()=>{}))
 const r=await handle(new Request(HOME+'/api/'+b.name,{method:b.method,headers:{host:'127.0.0.1:8960','content-type':b.type||'',...(b.origin?{origin:b.origin}:{}),...(b.cookie?{cookie:b.cookie}:{}),...(b.etag?{'if-none-match':b.etag}:{})},body:post?b.body:undefined}),env)
 const out=new Response(r.body,r),cookie=out.headers.get('set-cookie')
 if(cookie){out.headers.delete('set-cookie');out.headers.set('x-cj',cookie)}
 return out
}
const KIND=/^(base|owner|kin|session|usage|restore|in|steps|park)\/[\w/-]+$/
// 이사 들어오기: 노트북의 자료를 통째로 받는다.
export async function take({db,master},b){
 if(!Array.isArray(b.docs)||!b.docs.some(([k])=>k.startsWith('owner/'))||un64(b.secret).length!==32||!/^-----BEGIN PRIVATE KEY-----/.test(b.pem)||b.seal?.kty!=='RSA')throw 400
 const docs=b.docs.filter(([k])=>KIND.test(k)),store=openD1(db,master)
 const rows=await Promise.all([['vault',{secret:b.secret,pem:b.pem,seal:b.seal}],...docs].map(([k,v])=>store.put(k,v)))
 await db.batch([db.prepare('DELETE FROM pet_data'),...rows])
 // 다시 읽어서 그대로 들어갔는지 본다.
 return (await store.list('')).length-1
}
// 제미나이가 답하는지 한 번 물어본다. 안 되면 구글이 말한 까닭만 짧게 돌려준다(열쇠는 넣지 않는다).
export async function askGemini(go,key){
 const r=await go('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:AbortSignal.timeout(20000),body:JSON.stringify({model:'models/gemini-flash-lite-latest',max_tokens:64,messages:[{role:'user',content:'확인이라고만 답해.'}]})})
 const body=(await r.text()).replaceAll(key,'')
 return r.ok?'200':r.status+' '+(body.match(/"message":\s*"([^"]{0,240})/)?.[1]||'')
}
// 스스로 점검: 시험용 집을 만들어 써 보고 지운다. 주인의 제미나이가 이 서버에서도 답하는지 한 번 물어본다. 결과는 되는지 여부와 걸린 시간뿐이다.
export async function check(ctx,colo){
 const env=await setup(ctx),{store}=env,out={colo,tokyo:!!ctx.tokyo},id=crypto.randomUUID(),t0=Date.now()
 const timed=async(name,f)=>{const t=Date.now();try{out[name]=[await f(),Date.now()-t]}catch(e){out[name]=['실패 '+(e?.message||e),Date.now()-t]}}
 let owner
 try{
  await store.set('kin/'+id,{id,name:'점검',adult:true,share:false,invite:'',until:0})
  const ask=async(name,body)=>{const r=await fromPhone(ctx,{kin:id,name,method:body?'POST':'GET',body:body&&JSON.stringify(body)});return {status:r.status,size:(await r.clone().arrayBuffer()).byteLength,r}}
  await timed('입양',async()=>(await ask('adopt',{species:'dog',name:'점검이',owner:'점검'})).status)
  owner=(await store.get('kin/'+id)).owner
  await timed('대화',async()=>{const a=await ask('talk',{text:'안녕! 하늘은 왜 파래?'}),b=await a.r.json();return [a.status,b.canned?'짧은 말':'AI',b.say]})
  await timed('상태',async()=>(await (await ask('state')).r.json()).chat.length)
  await timed('울음소리',async()=>{const a=await ask('voice',{text:'안녕 반가워 놀자'});return a.status+' '+a.size})
 }finally{
  const s=owner&&await store.get('owner/'+owner)
  for(const [k,v] of await store.list('session/'))if(owner&&v.owner===owner)await store.delete(k)
  for(const [k,v] of await store.list('restore/'))if(owner&&v.owner===owner)await store.delete(k)
  if(s?.kinId===id)await store.delete('owner/'+owner)
  await store.delete('in/'+id);await store.delete('kin/'+id)
 }
 if(ctx.tokyo)await timed('연결',async()=>(await ctx.tokyo.fetch('https://tokyo/',{headers:{'x-to':'where'}})).text())
 const on=(await current(env))?.on
 if(on)await timed('기본AI',()=>askBase(env))
 else await timed('제미나이',async()=>{
  const key=await env.pcKey();if(!key)return '연결 안 됨'
  return askGemini(env.fetch,key)
 })
 return out
}
// 우리 서버의 무료 AI를 견주어 볼 때만 쓴다. 지어낸 시험 문장만 넣는다.
export async function tries({ai},list){
 return Promise.all(list.slice(0,30).map(async({model,...o})=>{const t=Date.now();try{const r=await ai.run(model,o);return {model,ms:Date.now()-t,text:r?.choices?.[0]?.message?.content??r?.response??JSON.stringify(r).slice(0,300),usage:r?.usage}}catch(e){return {model,ms:Date.now()-t,error:String(e?.message||e).slice(0,200)}}}))
}
// 노트북에 두는 사본, 그리고 되돌아갈 때 가져갈 자료. 비밀값은 노트북에 이미 있으므로 보내지 않는다.
export async function give(ctx){
 const {db,master}=ctx
 // 노트북이 10분마다 사본을 받아 갈 때도 안부를 보낼 집이 있는지 본다.
 ctx.later?.(setup(ctx).then(tick).catch(()=>{}))
 return (await openD1(db,master).list('')).filter(([k])=>k!=='vault'&&!k.startsWith('match/'))
}
