// 우리 가족 마음 발자국: 식구마다 하루에 색 하나를 고르면, 그 색의 발자국이 모여 하트가 된다.
// 색에는 뜻을 적지 않는다. 고른 색 이름만 그날 그림일기에 남고, 나눈 이야기는 어디에도 저장하지 않는다.
import {dayKey,today} from './days.js'
import {give} from './shop.js'
import {house} from './kin.js'
export const COLORS=['yellow','orange','pink','red','purple','blue','sky','green','white','gray']
// 하트가 되면 받는 크레딧: 둘 이상이면 10, 집이 있는 식구가 모두 모이면 30. 하루에 하트 두 번까지.
export const PAY={some:10,all:30},ROUNDS=2
// 한 식구의 집 번호. 집이 없는 식구(초대만 만든 동생)는 옆에 있는 식구 기기에서 고를 수 있다.
const people=async(store,main,at)=>{
 if(at)main=''
 const kin=(await store.list('kin/')).map(([,k])=>k).filter(k=>house(k)===(at||'')),home=main&&await store.get('owner/'+main)
 return [...(home?.pet?[{id:'main',name:home.pet.owner,home:main}]:[]),...kin.map(k=>({id:k.id,name:k.name,home:k.owner}))]
}
export async function steps(store,update,who,b,t,tz,main,check,tell){
 const KEY='steps/'+(who.house||'now'),all=await people(store,main,who.house),day=dayKey(t,tz)
 if(b?.again===true){
  await update(store,KEY,r=>{check(r.day===day&&(r.round||1)<ROUNDS&&(r.picks||[]).length>1,409,'먼저 하트를 완성해 주세요. 하루에 두 번까지 만들 수 있어요.');r.round=(r.round||1)+1;r.picks=[]})
 }else if(b){
  check(COLORS.includes(b.color),400,'색을 골라 주세요.')
  const other=b.for!==undefined&&b.for!==who.id,to=other?all.find(p=>p.id===b.for):{id:who.id,name:who.name}
  check(to,404,'그 식구를 찾지 못했어요.')
  const home=to.id===who.id?null:to.home&&await store.get('owner/'+to.home),pet=home?.pet
  let first=false
  const r=await update(store,KEY,r=>{
   if(!r.day||day>r.day)Object.assign(r,{day,picks:[],round:1})
   const old=r.picks.find(p=>p.id===to.id)
   // 자기 색은 그날 다시 고를 수 있다. 남이 직접 고른 색은 옆에서 바꾸지 못한다.
   check(!other||!old||old.by===who.id,409,to.name+' 님은 이미 골랐어요.')
   check(old||r.picks.length<16,409,'오늘은 발자국이 꽉 찼어요.')
   first=!r.picks.length
   const mine={id:to.id,name:to.name,species:to.id===who.id?who.species:pet?.species||'',color:b.color,at:t,...(other?{by:who.id}:{})}
   r.picks=old?r.picks.map(p=>p===old?mine:p):[...r.picks,mine]
  })
  // 두 사람이 모이면 하트가 된다. 고른 식구 모두의 그림일기에 남긴다(늦게 온 옛 것이 새 것을 덮지 않게 차례를 적는다).
  if(r.picks.length>1){
   const who_=r.picks.map(p=>({name:p.name,color:p.color})),full=all.filter(p=>p.home).every(p=>r.picks.some(q=>q.id===p.id)),due=full?PAY.all:PAY.some,no=(r.round||1)-1
   for(const p of r.picks){
    const home=p.id===who.id?who.home:all.find(a=>a.id===p.id)?.home,key='owner/'+home
    if(!home||!(await store.get(key))?.pet)continue
    await update(store,key,x=>{if(!x.pet)return;const d=today(x,t);if(!(d.heart?.rev>=r.rev))d.heart={rev:r.rev,who:who_}
     // 같은 하트로 두 번 받지 않게, 이 하트에서 이미 받은 만큼은 뺀다.
     const got=x.heartPay?.day===day?[...x.heartPay.got]:[0,0];if(due>(got[no]||0)){give(x,due-(got[no]||0));got[no]=due}x.heartPay={day,got}})
   }
  }
  if(first)tell?.()
 }
 const r=await store.get(KEY),picks=r&&r.day>=day?r.picks:[],mine=picks.find(p=>p.id===who.id)
 // 내가 고르기 전에는 다른 식구의 색을 보여 주지 않는다(따라 고르지 않게).
 const round=r?.day===day?r.round||1:1,homes=all.filter(p=>p.home),full=homes.every(p=>picks.some(q=>q.id===p.id))
 return {round,rounds:ROUNDS,pay:picks.length>1?full?PAY.all:PAY.some:0,full:picks.length>1&&full,mine:mine?.color||null,picks:picks.map(p=>({name:p.name,species:p.species,me:p.id===who.id,...(mine?{color:p.color}:{})})),
  near:mine?all.filter(p=>p.id!==who.id&&!picks.some(q=>q.id===p.id&&q.by!==who.id)).map(p=>({id:p.id,name:p.name})):[]}
}
