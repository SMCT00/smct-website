// 가족 초대: 식구마다 집이 따로 있다. 초대 링크의 글자는 저장하지 않고 지문만 홈페이지에 알린다.
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
export const LINK='https://www.smct00.co.kr/pet/#in='
export const kinOf=async(store,owner)=>(await store.list('kin/')).map(([,k])=>k).find(k=>k.owner===owner)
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
    if(!old&&(await all()).length>=12)fail(409,'초대는 열두 명까지예요.')
    const token=hex(crypto.getRandomValues(new Uint8Array(32))),adult=old?old.adult:b.adult===true
    const k={...old,id:old?.id||crypto.randomUUID(),name,adult,share:old?old.share:adult&&b.share===true,invite:await hash(token),until:now()+7*86400000}
    await store.set('kin/'+k.id,k)
    try{await self.push()}catch{
     if(old)await store.set('kin/'+k.id,old);else await store.delete('kin/'+k.id)
     fail(409,'홈페이지에 닿지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.')
    }
    return {link:LINK+token,name}
   }
   // 부모로 정한 어른만 아이들의 대화를 보고 동물이 되어 말할 수 있다. 정하는 것은 주인만 한다.
   if(path==='parent'){
    const old=await store.get('kin/'+b.id)
    if(!old?.adult)fail(404,'어른 식구만 부모로 정할 수 있어요.')
    await store.set('kin/'+b.id,{...old,parent:b.on===true})
   }
   if(path==='share'){
    const old=await store.get('kin/'+b.id)
    if(!old?.adult)fail(404,'어른 식구만 같이 쓸 수 있어요.')
    await store.set('kin/'+b.id,{...old,share:b.on===true})
   }
   if(path==='uninvite'){
    const old=await store.get('kin/'+b.id)
    if(!old)fail(404,'그 식구를 찾지 못했어요.')
    await store.delete('kin/'+b.id);await self.drop?.(b.id)
    try{await self.push()}catch{}
   }
   return {kin:(await all()).map(k=>({id:k.id,name:k.name,adult:k.adult,share:k.share,parent:!!k.parent,home:!!k.owner}))}
  }
 }
 return self
}
