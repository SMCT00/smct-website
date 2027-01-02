// 날마다 챙기는 일(양치·쉬·털·몸무게·감기)과 숨은 카드의 셈. 서버와 화면이 같은 답을 내도록 시각과 이름표로만 정한다.
;(()=>{
const H=3600000,D=24*H
const day=(t,tz=540)=>new Date(t+tz*60000).toISOString().slice(0,10)
const hour=(t,tz=540)=>new Date(t+tz*60000).getUTCHours()
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);n=Math.imul(n^n>>>15,2246822519);return (n^n>>>13)>>>0}
const BRUSH={am:'아침',noon:'점심',pm:'저녁'}
const part=(t,tz)=>{const h=hour(t,tz);return h>=5&&h<11?'am':h>=11&&h<17?'noon':h>=17?'pm':''}
const ILL={cold:'콧물감기',fever:'열',tummy:'배탈'}
const HAIRY=['dog','cat','rabbit','monkey','parrot']
// 지금 챙길 일. l 은 이 아이의 기록이고 없으면 태어난 때부터 센다.
function due(p,l={},t){
 const tz=p.tz??540,off=p.passed||p.farewellAt!=null||p.sitting,k=day(t,tz),slot=part(t,tz),awake=!off&&!p.sleeping&&!p.rest
 const since=x=>t-Math.max(x||0,p.bornAt)
 const checked=l.checkAt&&t-l.checkAt<30*D
 // 아픈 날은 드물다(열이틀에 하루쯤, 건강 검진을 받은 달에는 그 절반). 점수는 깎지 않고 진찰하면 바로 낫는다.
 const n=hash('ill'+p.id+k),sick=!off&&!p.rest&&t-p.bornAt>2*D&&hour(t,tz)>=9&&l.healed!==k&&n%100<(checked?4:8)
 const fat=l.fat??30
 return {ill:sick?['cold','fever','tummy'][(n>>>8)%3]:'',pee:awake&&since(l.peeAt)>3.5*H,brush:awake&&slot&&!(l.brush?.day===k&&l.brush[slot])?slot:'',
  hair:off?0:Math.min(1,since(l.hairAt)/(6*D)),check:!off&&!p.rest&&t-p.bornAt>3*D&&!checked,fat,plump:fat>=65}
}
// 먹으면 조금 늘고 움직이면 준다. 마르게는 되지 않는다.
const MOVE={feed:4,snack:5,walk:-14,ball:-8,trick:-5,tickle:-1,stroll:-10,talent:-6,charade:-5}
const weigh=(l,what)=>Math.max(20,Math.min(100,(l?.fat??30)+(MOVE[what]||0)))
// 숨은 카드: 하루 스무 장, 네 곳에 다섯 장씩. seed 는 집마다 다르다.
const PLACES=[{id:'forest',name:'숲속'},{id:'park',name:'공원'},{id:'market',name:'시장'},{id:'beach',name:'바닷가'}],OBJECTS=24
function spots(seed,k){
 return PLACES.flatMap((p,n)=>{
  const list=[...Array(OBJECTS).keys()].sort((a,b)=>hash(seed+k+p.id+a)-hash(seed+k+p.id+b)).slice(0,5)
  return list.map((obj,j)=>({i:n*5+j,place:p.id,obj}))
 })
}
// 레벨 열 장은 침대 하나(구름 침대) 값이다.
const WORTH=[2,4,7,12,20,32,50,80,120,180],ODDS=[400,250,150,80,50,30,20,10,6,4]
function card(seed,species){
 const keys=Object.keys(species);let n=hash('lv'+seed)%1000,level=1
 for(const o of ODDS){if(n<o)break;n-=o;level++}
 return {species:keys[hash('sp'+seed)%keys.length],level:Math.min(10,level)}
}
globalThis.Life={day,part,due,weigh,MOVE,BRUSH,ILL,HAIRY,PLACES,OBJECTS,spots,card,WORTH,SALON:10,TOW:5,FIX:2}
})()
