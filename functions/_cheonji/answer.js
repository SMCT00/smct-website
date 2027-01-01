// 휴대폰에서 온 부탁에 답한다. 노트북에서도 인터넷 서버에서도 똑같이 쓴다.
import {current} from './base.js'
import {handle} from './core.js'
import {editKin} from './kin.js'
const HOME='http://127.0.0.1:8960'
// 기기 번호·초대처럼 중요한 일은 컴퓨터에서만 한다. AI 열쇠는 잠근 것만 받는다.
export const reads=['state','mini','progress','match','steps','park']
export const writes=['talk','study','lesson','learn','photo','zone','voice','care','game','match','steps','park','shop','clinic','remindDone','persona','rename','young','evolve','fare','memory','feedback','card','sound','voiceSettings','leader','letter','join','bring','house','switch','kids','speak','guide','models','connect','base','free','limit','agree','remove','push','rules','allow','ask','first']
const pack=v=>new TextEncoder().encode(JSON.stringify(v))
export const no=(status,error,more)=>({status,type:'application/json',bytes:pack({error,...more})})
// 식구의 휴대폰: 입양은 할 수 있지만 다른 집으로 들어가거나 초대할 수는 없다.
export const kinWrites=[...writes.filter(n=>n!=='join'&&n!=='base'),'adopt']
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
  if(kin&&!cookie&&name!=='adopt')return no(401,'아직 함께 사는 친구가 없어요.',{adult:kin.adult,share:kin.share,base:!!(await current(env))?.on})
  if(!kin&&!cookie&&name!=='join')await keep(await ask('desktop','POST',JSON.stringify({key:env.desktopKey,device:'대표님 휴대폰'})))
  let body=job.body
  if(name==='models'||name==='connect'||name==='base')try{
   const {sealed,key,pc,...b}=JSON.parse(body)
   if(key||pc)return no(400,'열쇠를 잠그지 못했어요. 화면을 새로 열고 다시 해 주세요.')
   if(sealed)b.key=await env.unseal(sealed)
   body=JSON.stringify(b)
  }catch{return no(400,'열쇠를 읽지 못했어요. 화면을 새로 열고 다시 해 주세요.')}
  if(name==='join')try{body=JSON.stringify({code:JSON.parse(body).code,device:'대표님 휴대폰'})}catch{return no(400,'입력 내용을 확인해 주세요.')}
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
