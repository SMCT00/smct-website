// 마을 공원: 초대받은 식구와 친구만 들어온다. 모르는 사람은 들어올 길이 없다.
// 나눈 이야기는 사흘, 많아야 여든 마디만 남고 이 마을에 있는 사람은 누구나 함께 본다.
const FRESH=25000,KEEP=3*86400000
export const MENU={coffee:['커피',3],cocoa:['코코아',3],juice:['과일 주스',3],cookie:['쿠키',4],lunch:['도시락',8],cake:['케이크',8]}
const here=(r,t)=>(r.players||[]).filter(p=>t-p.seen<FRESH)
export async function park(store,update,who,b,t,check){
 const KEY='park/'+(who.house||'now'),op=b?.op,old=await store.get(KEY),in_=old?.players?.find(p=>p.id===who.id)
 if(op)check(['enter','leave','say','menu'].includes(op))
 const text=op==='say'?String(b.text??'').trim():''
 if(op==='say')check(text&&text.length<=200,400,'200자까지 쓸 수 있어요.')
 if(op==='menu')check(Object.hasOwn(MENU,b.item)&&in_,409,'먼저 공원에 들어와 주세요.')
 if(op||in_&&t-in_.seen>4000)await update(store,KEY,r=>{
  r.players=(r.players||[]).filter(p=>t-p.seen<600000);r.talk=(r.talk||[]).filter(m=>t-m.at<KEEP)
  let me=r.players.find(p=>p.id===who.id)
  if(op==='leave'){r.players=r.players.filter(p=>p!==me);return}
  if(op==='enter'&&!me){check(here(r,t).length<16,409,'공원이 꽉 찼어요.');r.players.push(me={id:who.id})}
  if(me)Object.assign(me,{name:who.name,species:who.species,stage:who.stage,pet:who.pet,wear:who.wear,seen:t})
  // 하트 화면에서도 같은 이야기를 나눈다(공원에 들어와 있지 않아도 된다).
  if(op==='say'){
   check(r.talk.filter(m=>m.by===who.id&&t-m.at<60000).length<12,429,'조금 천천히 이야기해요.')
   r.talk=[...r.talk,{id:crypto.randomUUID(),by:who.id,name:who.name,pet:who.pet,species:who.species,text,at:t}].slice(-80)
  }
  if(op==='menu'){for(const p of here(r,t))p.cup={item:b.item,at:t,by:who.name};r.talk=[...r.talk,{id:crypto.randomUUID(),by:who.id,name:who.name,species:who.species,treat:b.item,at:t}].slice(-80)}
 })
 const r=await store.get(KEY)||{}
 return {in:!!r.players?.some(p=>p.id===who.id),menu:MENU,
  players:here(r,t).map(p=>({name:p.name,species:p.species,stage:p.stage,pet:p.pet,wear:p.wear,me:p.id===who.id,cup:p.cup&&t-p.cup.at<600000?p.cup.item:undefined})),
  talk:(r.talk||[]).filter(m=>t-m.at<KEEP).map(({by,...m})=>({...m,me:by===who.id}))}
}
