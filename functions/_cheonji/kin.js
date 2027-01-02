// 가족 초대: 식구마다 집이 따로 있다. 초대 링크의 글자는 저장하지 않고 지문만 홈페이지에 알린다.
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
// 개인정보 안내가 바뀌면 이 숫자를 올린다. 무엇에 동의했는지 함께 남긴다.
export const TERMS=1
const DAY=86400000
// 어느 집 사람인지: 우리 가족은 '', 다른 집은 그 집 번호. 공원·대화 보기·알림은 같은 집 안에서만 된다.
export const house=k=>k?.out?.id||''
// 만 14세 미만은 보호자의 동의를 확인해야 시작한다. 들어오기 전에 무엇이 남았는지 알려 준다.
export const need=(k,t)=>k.owner||k.ok?'':k.adult||k.teen?'self':k.guard&&t-k.guard.at<5*DAY?'wait':'guardian'
// 닷새 안에 확인하지 못한 보호자의 이름과 전화번호는 지운다.
export async function tidy(store,t){
 for(const [,k] of await store.list('kin/'))if(k.guard&&t-k.guard.at>=5*DAY)await editKin(store,k.id,({guard,...o})=>guard&&t-guard.at>=5*DAY?o:{...o,...(guard?{guard}:{})})
}
// 그만두면 그 집의 대화·기억·기기·초대를 모두 지운다.
export async function wipe(store,id){
 const k=await store.get('kin/'+id);if(!k)return
 const mine=new Set((await store.list('owner/')).filter(([key,x])=>key==='owner/'+k.owner||x.kinId===id).map(([key])=>key.slice(6)))
 for(const p of ['session/','restore/'])for(const [key,v] of await store.list(p))if(mine.has(v.owner))await store.delete(key)
 for(const o of mine){for(const [key] of await store.list('usage/'+o+'/'))await store.delete(key);await store.delete('owner/'+o)}
 // 공원과 발자국, 함께 하는 놀이에 남은 말과 이름
 const at=house(k)||'now'
 for(const key of ['park/','steps/','match/'])for(let i=0;i<20;i++){
  const r=await store.get(key+at);if(!r)break
  const next={...r,rev:(r.rev??0)+1}
  if(r.players)next.players=r.players.filter(p=>p.id!==id)
  if(r.talk)next.talk=r.talk.filter(m=>m.by!==id)
  if(key==='steps/'&&r.picks)next.picks=r.picks.filter(p=>p.id!==id)
  if(await store.compareAndSet(key+at,r.rev??0,next,true))break
 }
 await store.delete('in/'+id);await store.delete('kin/'+id)
}
export const LINK='https://www.smct00.co.kr/pet/?in='
export const kinOf=async(store,owner)=>(await store.list('kin/')).map(([,k])=>k).find(k=>k.owner===owner)
// 그사이 거두어진 초대는 되살리지 않고, 다른 곳에서 바꾼 값도 덮지 않는다.
export async function editKin(store,id,fn){
 for(let i=0;i<20;i++){
  const old=await store.get('kin/'+id)
  if(!old)return
  const next={...fn(old),rev:(old.rev??0)+1}
  if(await store.compareAndSet('kin/'+id,old.rev??0,next,true))return next
 }
 throw Error()
}
export function family(store,now=Date.now){
 const all=async()=>(await store.list('kin/')).map(([,k])=>k)
 const fail=(status,message)=>{throw Object.assign(Error(message),{status,kin:message})}
 const self={
  push:null,drop:null,
  list:async()=>(await all()).map(({id,invite,until})=>({id,invite,until})),
  async act(path,b){
   if(path==='invite'){
    const old=b.id&&await store.get('kin/'+b.id)
    if(b.id&&!old)fail(404,'그 식구를 찾지 못했어요.')
    const name=old?.name||(typeof b.name==='string'?b.name.trim().slice(0,16):'')
    if(!name)fail(400,'식구 이름을 넣어 주세요.')
    const place=!old&&typeof b.house==='string'?b.house.trim().slice(0,16):'',same=place&&(await all()).find(k=>k.out?.name===place)?.out
    if(!old&&(await all()).length>=12)fail(409,'초대는 열두 명까지예요.')
    const token=hex(crypto.getRandomValues(new Uint8Array(32))),adult=old?old.adult:b.adult===true,teen=old?old.teen:!adult&&b.teen===true
    const k={...old,id:old?.id||crypto.randomUUID(),name,adult,teen,...(!old&&teen?{teenAt:now()}:{}),...(place?{out:same||{id:hex(crypto.getRandomValues(new Uint8Array(6))),name:place}}:{}),
     // 우리 집 아이는 주인이 보호자로서 동의한다. 다른 집 아이는 그 집 보호자가 직접 동의한다.
     ...(!old&&!adult&&!teen&&!place&&b.mine===true?{ok:{by:'owner',at:now(),v:TERMS}}:{}),share:old?old.share:adult&&b.share===true,invite:await hash(token),until:now()+7*86400000}
    if(old)await editKin(store,k.id,o=>({...o,invite:k.invite,until:k.until}));else await store.set('kin/'+k.id,k)
    try{await self.push()}catch{
     if(old)await editKin(store,k.id,o=>({...o,invite:old.invite,until:old.until}));else await store.delete('kin/'+k.id)
     fail(409,'홈페이지에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.')
    }
    return {link:LINK+token,name}
   }
   // 부모로 정한 어른만 아이들의 대화를 보고 동물이 되어 말할 수 있다. 정하는 것은 주인만 한다.
   if(path==='parent'){
    const old=await store.get('kin/'+b.id)
    if(!old?.adult)fail(404,'어른 식구만 부모로 정할 수 있어요.')
    await editKin(store,b.id,k=>({...k,parent:b.on===true}))
   }
   // 만 14세가 되면 부모가 허락해 기본 AI와 이야기하게 한다.
   if(path==='teen'){
    const old=await store.get('kin/'+b.id)
    if(!old||old.adult)fail(404,'어린이 식구만 바꿀 수 있어요.')
    await editKin(store,b.id,k=>({...k,teen:b.on===true,...(b.on===true&&!k.teen?{teenAt:now()}:{})}))
   }
   // 보호자 동의 확인: 다른 집 보호자는 전화로 확인한 뒤에, 우리 집 아이는 주인이 보호자로서 누른다.
   if(path==='confirm'){
    await tidy(store,now())
    const old=await store.get('kin/'+b.id)
    if(!old||old.adult||old.teen||old.ok)fail(404,'확인할 동의가 없어요.')
    if(b.mine===true?old.out:!old.guard)fail(409,'보호자가 아직 동의하지 않았어요.')
    if(b.mine!==true&&b.at!==old.guard.at)fail(409,'보호자가 내용을 다시 적었어요. 화면을 새로 열고 확인해 주세요.')
    await editKin(store,b.id,({guard,...k})=>({...k,ok:b.mine===true?{by:'owner',at:now(),v:TERMS}:{by:'phone',at:now(),v:guard.v,name:guard.name,phone:guard.phone,rel:guard.rel,agreedAt:guard.at}}))
   }
   if(path==='deny')await editKin(store,b.id,({guard,...k})=>k)
   if(path==='share'){
    const old=await store.get('kin/'+b.id)
    if(!old?.adult)fail(404,'어른 식구만 같이 쓸 수 있어요.')
    await editKin(store,b.id,k=>({...k,share:b.on===true}))
   }
   if(path==='uninvite'){
    const old=await store.get('kin/'+b.id)
    if(!old)fail(404,'그 식구를 찾지 못했어요.')
    await wipe(store,b.id);await self.drop?.(b.id)
    try{await self.push()}catch{}
   }
   await tidy(store,now())
   return {kin:(await all()).map(k=>({id:k.id,name:k.name,adult:k.adult,teen:!!k.teen,share:k.share,parent:!!k.parent,home:!!k.owner,house:k.out?.name||'',ok:k.ok?.by||'',okAt:k.ok?.at,guard:k.guard||(k.ok?.phone?{name:k.ok.name,phone:k.ok.phone,rel:k.ok.rel}:undefined),quit:k.quit||undefined}))}
  }
 }
 return self
}
