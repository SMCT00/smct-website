// 아이템샵: 크레딧으로 물건을 사고, 입히고, 방에 놓고, 먹인다. 모든 계산은 서버가 한다.
import './public/engine.js'
import './public/items.js'
const E=globalThis.Engine,I=globalThis.Items,D=86400000
const MAX=200
// 크레딧을 더하거나 뺀다. 0 아래로는 내려가지 않는다.
export function give(x,n){x.credit={day:'',got:0,last:0,max:MAX,...x.credit,n:Math.max(0,(x.credit?.n||0)+n)}}
// 시작 선물: 새로 온 집도, 먼저 살던 집도 한 번씩 받는다.
export function gift(x,t){if(x.gift)return;x.gift=t;give(x,I.GIFT)}
export function pay(x,n,check){check((x.credit?.n||0)>=n,409,'크레딧이 '+(n-(x.credit?.n||0))+' 모자라요. 게임을 하면 모을 수 있어요.');give(x,-n)}
// 점원이 밥을 챙겨 주는 때: 이 집의 모든 아이에게 같은 날까지.
function feeder(x,t,days){
 const until=Math.max(t,x.pet.fed||0)+days*D,q=E.tick(x.pet,t)
 x.pet={...q,fed:until,food:Math.max(q.food,70),low:null};for(const m of x.family||[])m.pet.fed=until
}
export function shop(x,b,t,check){
 const it=I.of(b.id);check(it||b.op==='fuel',404,'그 물건을 찾지 못했어요.')
 const mine=x.items??={},bag=x.bag??={}
 if(b.op==='buy'){
  if(it.kind==='food'){const most=x.room?.fridge?40:20;check((bag[it.id]||0)<most,409,most===40?'냉장고에는 마흔 개까지 들어가요.':'스무 개까지만 담을 수 있어요. 냉장고가 있으면 마흔 개까지 담아요.');pay(x,it.price,check);bag[it.id]=(bag[it.id]||0)+1;return}
  if(it.kind==='help'){
   const q=E.tick(x.pet,t);check(!q.passed&&!q.rest&&q.farewellAt==null,409,'지금은 맡길 수 없어요.')
   check(Math.max(t,q.fed||0)+it.days*D<=t+14*D,409,'두 주까지만 맡길 수 있어요.');pay(x,it.price,check);feeder(x,t,it.days);return
  }
  check(!mine[it.id],409,'이미 가지고 있어요.');pay(x,it.price,check);mine[it.id]=t
  if(b.use!==false)wear(x,it,true);return
 }
 if(b.op==='use'){check(mine[it.id]&&typeof b.on==='boolean',409,'먼저 아이템샵에서 데려와 주세요.');wear(x,it,b.on);return}
 if(b.op==='feed'){
  check(it.kind==='food'&&bag[it.id]>0,409,'가방에 없어요. 아이템샵에서 살 수 있어요.')
  const was=x.pet,wish=I.crave(E.tick(was,t),t,x.craved),r=E.feed(was,t,'간식');check(!r.reason,409,r.reason)
  const q=r.pet,cap=v=>Math.min(100,v)
  if(!q.rest){q.food=cap(q.food+Math.max(0,it.food-8));q.fun=cap(q.fun+(it.fun||0));q.love=cap(q.love+(it.love||0));q.sulking=!!E.mood(q)}
  // 먹고 싶다던 바로 그 간식이면 더 기뻐한다.
  if(wish?.id===it.id){q.love=cap(q.love+12);q.fun=cap(q.fun+10);q.sulking=!!E.mood(q);x.craved={...x.craved,[q.id]:wish.slot}}
  x.pet=q;if(--bag[it.id]<1)delete bag[it.id];return
 }
 // 자동차 기름: 열 크레딧에 절반(50)이 찬다.
 if(b.op==='fuel'){check((x.fuel??100)<100,409,'기름이 가득 있어요.');pay(x,I.FUEL,check);x.fuel=Math.min(100,(x.fuel??100)+50);return}
 check(false)
}
function wear(x,it,on){
 if(it.kind==='song')return
 if(it.kind==='gear'){const g={...x.gear};if(on)g[it.slot]=it.id;else if(g[it.slot]===it.id)delete g[it.slot];x.gear=g;return}
 if(it.kind==='car'){if(on)x.car=it.id;else if(x.car===it.id)delete x.car;return}
 if(I.wears.includes(it.slot)){
  const all=x.wear??={},w={...all[x.pet.id]};if(on)w[it.slot]=it.id;else if(w[it.slot]===it.id)delete w[it.slot]
  all[x.pet.id]=w;return
 }
 const r={...x.room};if(on)r[it.slot]=it.id;else if(r[it.slot]===it.id)delete r[it.slot]
 x.room=r
}
// 동물병원: 영양제는 하루 한 번, 병원에서 쉬는 아이에게는 따뜻한 죽.
export function clinic(x,b,t,day,check){
 const q=E.tick(x.pet,t);check(!q.passed,409,'추모관에서 만나요.')
 if(b.op==='porridge'){check(q.rest,409,'지금은 아프지 않아요.');pay(x,15,check);x.pet=E.tick({...q,rest:q.rest-3600000},t);return}
 check(b.op==='vitamin');check(!q.rest,409,'병원에서 쉬는 중이에요. 죽을 먹으면 빨리 나아요.');check(x.vitamin!==day,409,'영양제는 하루에 한 번이에요. 내일 또 와요.')
 pay(x,20,check);x.vitamin=day;for(const k of ['food','energy','hygiene','fun','love'])q[k]=Math.min(100,q[k]+12)
 q.sulking=!!E.mood(q);x.pet=q
}
