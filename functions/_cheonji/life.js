// 날마다 챙기는 일과 숨은 카드를 서버에서 적는다. 못 해도 벌은 없고, 하면 좋아지기만 한다.
import './public/engine.js'
import './public/items.js'
import './public/life.js'
import {give,pay} from './shop.js'
const E=globalThis.Engine,L=globalThis.Life
const cap=v=>Math.min(100,v),H=3600000
export const mine=x=>(x.life??={})[x.pet.id]??={}
const seed=x=>String(x.gift||x.pet.bornAt)
const keep=(x,c)=>{const k=c.species+'-'+c.level;x.deck={...x.deck,[k]:(x.deck?.[k]||0)+1};return c}
// 먹고 움직인 만큼 몸무게가 바뀐다.
export function weigh(x,what){if(L.MOVE[what]){const l=mine(x);l.fat=L.weigh(l,what)}}
export function life(x,b,t,check){
 const q=E.tick(x.pet,t),l=mine(x),now=L.due(q,l,t),k=L.day(t,q.tz)
 const up=o=>{for(const n in o)q[n]=cap(q[n]+o[n]);q.sulking=!!E.mood(q);x.pet=q}
 if(b.op==='find'){
  const list=L.spots(seed(x),k);check(Number.isInteger(b.i)&&b.i>=0&&b.i<list.length)
  const h=x.hunt?.day===k?x.hunt:{day:k,found:[]};check(!h.found.includes(b.i),409,'이미 찾은 카드예요.')
  x.hunt={day:k,found:[...h.found,b.i]}
  return {card:keep(x,L.card(seed(x)+k+b.i,E.species)),have:x.deck}
 }
 if(b.op==='sell'){
  const id=b.species+'-'+b.level;check(Object.hasOwn(E.species,b.species)&&Number.isInteger(b.level)&&b.level>=1&&b.level<=10&&x.deck?.[id]>0,409,'그 카드는 없어요.')
  const d={...x.deck};if(--d[id]<1)delete d[id];x.deck=d;give(x,L.WORTH[b.level-1]);return {have:d}
 }
 check(!q.passed&&q.farewellAt==null,409,'지금은 쉬게 해 주세요.')
 if(b.op==='exam'){check(now.ill,409,'지금은 아픈 곳이 없어요.');l.healed=k;up({energy:10,love:10});return {}}
 check(!q.rest,409,'병원에서 쉬는 중이에요.')
 if(b.op==='checkup'){check(now.check,409,'건강 검진은 한 달에 한 번이에요.');l.checkAt=t;up({love:6,energy:6});return {}}
 check(!q.sleeping,409,'지금은 자고 있어요. 먼저 깨워 주세요.')
 switch(b.op){
  case 'pee':check(t-(l.peeAt||0)>H,409,'방금 다녀왔어요.');l.peeAt=t;up({hygiene:x.room?.toilet?8:5});return {}
  case 'brush':{
   const s=L.part(t,q.tz);check(s,409,'지금은 잘 시간이에요.');check(now.brush,409,L.BRUSH[s]+' 양치는 벌써 했어요.')
   l.brush={...(l.brush?.day===k?l.brush:{day:k}),[s]:1};up({hygiene:x.room?.sink?15:12,love:3});return {}
  }
  case 'salon':check(now.hair>=.15,409,'아직 말끔해요. 며칠 뒤에 또 와요.');pay(x,L.SALON,check);l.hairAt=t;up({hygiene:25,love:8,fun:6});return {}
  // 하루 한 번 공원에서 놀아 주면 카드 한 장을 선물 받는다.
  case 'stroll':{
   check(x.stroll!==k,409,'오늘은 벌써 산책했어요. 내일 또 가요.');check(q.energy>=15&&q.food>=10,409,'먼저 배를 채우고 조금 쉴래요.')
   x.stroll=k;l.fat=L.weigh(l,'stroll');up({fun:20,love:5});q.energy=Math.max(5,q.energy-8)
   return {card:keep(x,L.card(seed(x)+k+'stroll',E.species)),have:x.deck}
  }
 }
 check(false)
}
// 운전하다 부른 견인차와 고친 값. 모자라면 있는 만큼만 받는다.
export function garage(x,b){const n=(v,m)=>Number.isInteger(v)&&v>0?Math.min(v,m):0,cost=n(b.tow,3)*L.TOW+n(b.fix,5)*L.FIX;if(cost)give(x,-cost);return cost}
