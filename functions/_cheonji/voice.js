import {encrypt,readBounded} from './providers.js'
import {day} from './team.js'
export const voices=['Puck','Leda','Gacrux','Achernar']
const cache=new Map(),max=8*1024*1024
function audio(obj,depth=0){
 if(!obj||typeof obj!=='object'||depth>12)return
 for(const v of Object.values(obj)){
  if(typeof v==='string'&&v.startsWith('UklG')&&v.length<=Math.ceil(max/3)*4){
   try{
    const raw=atob(v),n=raw.length
    if(n>max||n<46||!raw.startsWith('RIFF')||raw.slice(8,12)!=='WAVE')continue
    const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),view=new DataView(bytes.buffer)
    const int=i=>view.getUint32(i,true),short=i=>view.getUint16(i,true)
    if(int(4)!==n-8)continue
    let pcm=false
    for(let i=12;i+8<=n;){
     const size=int(i+4),tag=raw.slice(i,i+4)
     if(i+8+size>n)break
     if(tag==='fmt ')pcm=size>=16&&short(i+8)===1&&short(i+10)===1&&int(i+12)===24000&&short(i+22)===16
     if(tag==='data'&&pcm&&size&&size%2===0)return bytes
     i+=8+size%2+size
    }
   }catch{}
  }else if(typeof v==='object'){
   const found=audio(v,depth+1)
   if(found)return found
  }
 }
}
export async function voice(env,owner,s,text,change,check){
 const E=globalThis.Engine,t=env.now(),q=E.tick(s.pet,t)
 const voice=q.voice||({cat:'Leda',turtle:'Gacrux',rabbit:'Achernar'})[q.species]||'Puck'
 const style=[{baby:'bouncy',teen:'lively',adult:'steady',old:'unhurried',myth:'serene'}[E.stageOf(q,t)],
  {friend:'casual',mentor:'thoughtful',parent:'caring',tease:'playful'}[q.persona]||'friendly',
  q.sleeping||q.energy<20?'sleepy':q.sulking?'pouting':q.fun>75?'excited':'warm'].join(', ')
 const key=JSON.stringify([owner,voice,style,text])
 const remember=data=>{
  cache.delete(key);cache.set(key,data)
  if(cache.size>40)cache.delete(cache.keys().next().value)
  return data
 }
 check(s.voiceLimit!==0,429)
 if(cache.has(key))return remember(cache.get(key))
 let box
 await change(x=>{
  box=x.friends.find(f=>f.id==='gemini')?.box
  check(box,409)
  if(x.voiceDay!==day(t)){x.voiceDay=day(t);x.voiceCount=0}
  check(!(x.voiceUntil>t)&&x.voiceCount<(x.voiceLimit??60),429)
  x.voiceCount++
 })
 const token=await encrypt(env.secret,'usage/'+owner+'/gemini',null,box)
 let wait=0
 for(const model of ['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts']){
  let data
  try{
   const r=await env.fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{'Content-Type':'application/json','x-goog-api-key':token},
    body:JSON.stringify({model,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style}]}]}],
     response_format:{type:'audio'},generation_config:{speech_config:[{voice}]}})})
   if(r.status===429)wait=Math.max(wait,Math.min(86400,Number(r.headers.get('retry-after'))||60))
   if(r.ok)data=audio(JSON.parse(await readBounded(r,12*1024*1024)))
   else await r.body?.cancel()
  }catch{}
  if(wait)await change(x=>{x.voiceUntil=Math.max(x.voiceUntil||0,env.now()+wait*1000)})
  if(data)return remember(data)
 }
 check(!wait,429)
 throw Error()
}
