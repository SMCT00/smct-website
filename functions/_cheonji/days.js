// 날마다 남기는 것: 함께 논 날, 오늘 한 일, 논 시간. 그리고 부모가 정한 잠자리 약속과 허락.
// 벌은 없다. 시간이 되면 동물이 먼저 졸려 하고, 하루 빠져도 함께 논 날은 줄지 않는다.
import './public/engine.js'
import {LINES} from './bank.js'
const E=globalThis.Engine
const tzOf=x=>x.pet?.tz??540
export const dayKey=(t,tz=540)=>new Date(t+tz*60000).toISOString().slice(0,10)
const minOf=(t,tz=540)=>{const d=new Date(t+tz*60000);return d.getUTCHours()*60+d.getUTCMinutes()}
// '21:30' → 1290. 틀린 글자면 null.
export const hm=v=>{const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(v||'');return m?m[1]*60+ +m[2]:null}
// 같은 씨앗이면 늘 같은 말을 고른다(화면을 새로 열 때마다 말이 바뀌지 않게).
export const pick=(list,seed)=>{let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return list[(h>>>0)%list.length]}
export const clock=(t,tz=540)=>{const m=minOf(t,tz),h=Math.floor(m/60);return (h<12?'아침 ':h<18?'낮 ':'저녁 ')+(h%12||12)+'시'+(m%60?' '+m%60+'분':'')}
// 오늘 한 일을 적는 칸. 35일 치만 둔다.
export function today(x,t){
 const k=dayKey(t,tzOf(x));x.log??={}
 if(!x.log[k]){
  x.log[k]={}
  const keep=Object.keys(x.log).sort().slice(-35)
  for(const d of Object.keys(x.log))if(!keep.includes(d))delete x.log[d]
 }
 return x.log[k]
}
// 오늘 한 일을 하나 적는다. 지금 키우는 동물에게도 '같이 한 일'로 쌓여서 별명이 된다(x.tally[동물]).
// 하루에 한 가지 일은 이만큼까지만 쌓인다. 연달아 누르기만 해서는 별이 늘지 않고, 여러 날 꾸준히 해야 는다.
const CAP=what=>what==='talk'?40:20
export function mark(x,t,what,n=1){
 const d=today(x,t),was=d[what]||0;d[what]=was+n
 const g=E.GROUP[what],p=x.pet
 if(g&&p?.id&&!p.passed){
  x.tally??={}
  const m=x.tally[p.id],add=Math.max(0,Math.min(n,CAP(what)-was))
  if(m){if(add)m[g]=(m[g]||0)+add}
  else{
   // 처음 셀 때: 혼자 크는 집은 남아 있는 날마다의 기록(태어난 날부터, 방금 것 포함)을 한 번 옮겨 적는다.
   // 여럿이 사는 집은 누구와 한 일인지 알 수 없어 지금부터 센다.
   const born=dayKey(p.bornAt,tzOf(x)),seed={}
   if((x.family||[]).length){if(add)seed[g]=add}
   else for(const [k,day] of Object.entries(x.log))if(k>=born)for(const [w,c] of Object.entries(day)){const to=E.GROUP[w];if(to&&typeof c==='number')seed[to]=(seed[to]||0)+Math.min(c,CAP(w))}
   x.tally[p.id]=seed
  }
 }
 return d
}
// 첫날 세 걸음(밥 → 말 걸기 → 게임)
export function did(x,t,what){
 const f=x.first
 if(!f||f.done||f[what])return
 f[what]=t
 if(f.feed&&f.talk&&f.game)f.done=t
}
// 지금 자야 하는 때인가: 잠자리 약속 시각이거나, 하루 노는 시간을 다 썼을 때.
export function napOf(x,t){
 const r=x.rules
 if(!r||!x.pet||x.pet.passed)return null
 // 아이가 깨웠으면 10분 동안은 논다.
 if(t<x.peep?.until)return null
 const tz=tzOf(x),m=minOf(t,tz),bed=hm(r.bed),wake=hm(r.wake)??420
 const until=()=>{let d=wake-m;if(d<=0)d+=1440;return t-t%60000+d*60000}
 if(bed!=null&&(bed>wake?m>=bed||m<wake:m>=bed&&m<wake))return {why:'bed',until:until()}
 if(!(r.limit>0))return null
 // 쉬기 시작했으면 다음 날 일어나는 시각까지 쉰다.
 if(x.nap?.why==='limit'&&t<x.nap.until)return {why:'limit',until:x.nap.until}
 return (x.log?.[dayKey(t,tz)]?.ms||0)>=r.limit*60000?{why:'limit',until:until()}:null
}
// 약속한 잠에서 깨우기: 한 번 자는 동안 세 번까지, 10분씩. 못 깨우면 false.
export function rouse(x,t){
 const key=x.nap?.until,n=x.peep?.key===key?x.peep.n:0
 if(!key||n>=3)return false
 x.peep={key,n:n+1,until:t+600000};delete x.nap;delete x.pet.napping
 return true
}
// 곧 잘 시간: 잠자리 10분 전, 노는 시간 5분 전.
export function soonOf(x,t){
 const r=x.rules
 if(!r||x.nap||!x.pet||x.pet.passed)return
 const tz=tzOf(x),m=minOf(t,tz),bed=hm(r.bed)
 if(bed!=null){const left=(bed-m+1440)%1440;if(left>0&&left<=10)return {why:'bed',min:left}}
 if(r.limit>0){const left=Math.ceil((r.limit*60000-(x.log?.[dayKey(t,tz)]?.ms||0))/60000);if(left>0&&left<=5)return {why:'limit',min:left}}
}
// 집 사람이 들어와 무엇이든 할 때마다 부른다.
export function tend(x,t,uuid){
 if(!x.pet||x.pet.passed)return
 const tz=tzOf(x),k=dayKey(t,tz),d=today(x,t),gap=t-(x.useAt||0)
 // 논 시간: 화면이 열려 있으면 1분에 한 번은 들어온다. 오래 끊겼다 들어오면 15초만 센다.
 d.ms=(d.ms||0)+(gap>=0&&gap<150000?gap:15000);x.useAt=t
 // 함께 논 날: 예전부터 쓰던 집은 남은 기록으로 한 번 세어 둔다.
 if(!x.days){
  const seen=new Set()
  for(const c of x.chat||[])if(c.at)seen.add(dayKey(c.at,tz))
  for(const m of x.memory||[])if(m.at&&!/^age\d/.test(m.id))seen.add(dayKey(m.at,tz))
  for(const v of Object.values(x.photos||{}))seen.add(dayKey(v,tz))
  seen.delete(k)
  for(const v of seen)if(v>k)seen.delete(v)
  x.days={n:seen.size,last:[...seen].sort().at(-1)||'',prev:''}
 }
 if(x.days.last!==k){
  const away=x.days.last?Math.round((Date.parse(k)-Date.parse(x.days.last))/86400000):0
  x.days={n:x.days.n+1,last:k,prev:x.days.last,at:t,...(away>=2?{back:k}:{})}
 }
 const say=text=>{x.chat=[...(x.chat||[]).slice(-59),{id:uuid(),role:'assistant',text,at:t}]}
 const nap=napOf(x,t)
 if(nap){
  if(!x.pet.napping){
   const q=E.tick(x.pet,t)
   if(!q.passed&&!q.rest){
    x.pet={...q,sleeping:true,napping:true}
    say(pick(nap.why==='bed'?LINES.bedNow:LINES.restNow,k+nap.why))
    if(nap.why==='bed')d.bed=1
   }
  }else x.pet.sleeping=true
  x.nap=nap
 }else{
  if(x.pet.napping){
   const q=E.tick(x.pet,t)
   x.pet={...q,sleeping:false};delete x.pet.napping
   // 아침이 아닐 때 깨면 아침 인사는 하지 않는다.
   const h=Math.floor(minOf(t,tz)/60),calm=LINES.wakeUp.filter(s=>!/아침|햇살|어젯밤/.test(s))
   if(!q.passed)say(pick(h>=4&&h<11||!calm.length?LINES.wakeUp:calm,k))
  }
  delete x.nap
  recall(x,t,k,say)
 }
}
const MILE=[3,5,7,10,14,20,30,50,70,100,150,200,300,365,500,730,1000]
// 어제 한 말을 기억했다가 먼저 물어봐 준다. 아래에 적힌 일의 이름과 날짜만 기억하고, 한 번 물으면 지운다.
const EVENTS=[['시험',/시험|받아쓰기|단원\s*평가/],['발표',/발표/],['대회',/대회|시합|경기/],['운동회',/운동회/],['공연',/공연|학예회|연주회/],['소풍',/소풍|체험\s*학습|현장\s*학습/],['여행',/여행/],['캠핑',/캠핑/],['생일',/생일/],['면접',/면접/],['회의',/회의/],['개학',/개학/],['병원',/병원|치과/]]
const ASKS={병원:['지난번에 말한 병원은 어떻게 됐어? 지금은 좀 괜찮아?'],생일:['지난번에 말한 생일은 어땠어? 재미있는 일 있었어?'],여행:['지난번에 말한 여행은 어땠어? 제일 기억나는 게 뭐야?'],default:['지난번에 말한 {일}, 어땠어? 궁금했어!','{일} 있다고 했던 거 기억나. 어땠는지 들려줄래?','지난번에 말한 {일} 말이야, 잘 마쳤어?']}
const CHEER={병원:'오늘 병원 가는 날이지? 씩씩하게 다녀와!',생일:'오늘 생일 이야기했던 날이네! 즐겁게 보내!',default:'오늘 {일} 있는 날이지? 편한 마음으로 다녀와. 응원할게!'}
const shift=(k,n)=>new Date(Date.parse(k)+n*86400000).toISOString().slice(0,10)
export function later(x,text,t,uuid){
 const s=String(text),k=dayKey(t,tzOf(x)),ev=EVENTS.find(([,re])=>re.test(s));if(!ev||s.length>120)return
 const at=s.search(ev[1]),list=(x.later||[]).filter(a=>a.day>=shift(k,-3))
 // 취소됐다고 하면 잊는다.
 if(/취소|안\s*(?:해|가|봐)|없어졌|미뤄/.test(s)){x.later=list.filter(a=>a.what!==ev[0]);return}
 if(/없|끝났|(?:봤|했|갔|왔)(?:어|다|지)|언제|[?？]\s*$|알려/.test(s))return
 const m=[...s.slice(0,at).matchAll(/오늘|내일\s*모레|내일|모레|글피|(\d{1,2})\s*일\s*(?:뒤|후)|(다음\s*주\s*)?([월화수목금토일])요일/g)].at(-1);if(!m)return
 let n={오늘:0,내일:1,모레:2,글피:3}[m[0]]??(/^내일/.test(m[0])?2:m[1]?+m[1]:null)
 if(n==null){const now=new Date(k).getUTCDay(),to='일월화수목금토'.indexOf(m[3]);n=(to-now+7)%7;if(m[2])n=(to+6)%7-(now+6)%7+7}
 if(n>31)return
 const day=shift(k,n);x.later=[...list.filter(a=>!(a.what===ev[0]&&a.day===day)),{id:uuid(),what:ev[0],day,...(n?{}:{cheer:true})}].slice(-5)
}
// 물어볼 때가 됐으면 그 말을 대화에 남기고 잊는다. 하루에 하나만.
function recall(x,t,k,say){
 if(!x.later?.length||x.asked?.day===k||x.first&&!x.first.done)return
 const line=(set,a)=>{const v=set[a.what]||set.default;return (Array.isArray(v)?pick(v,a.id):v).replace('{일}',a.what)}
 x.later=x.later.filter(a=>a.day>=shift(k,-3))
 const past=x.later.find(a=>a.day<k),now=!past&&minOf(t,tzOf(x))<720&&x.later.find(a=>a.day===k&&!a.cheer),a=past||now
 if(!a)return
 const text=line(past?ASKS:CHEER,a)
 if(past)x.later=x.later.filter(o=>o!==a);else a.cheer=true
 x.asked={day:k,say:text};say(text)
}
// 하루에 처음 만나면 때에 맞게 반긴다.
const HI={morning:['좋은 아침이야! 오늘은 뭐부터 할 거야?','잘 잤어? 나도 방금 기지개 켰어!'],day:['반가워! 오늘은 어떤 하루야?','어서 와! 마침 놀고 있었어.'],evening:['오늘 하루도 애썼어. 저녁은 먹었어?','어서 와! 오늘 제일 좋았던 일은 뭐야?'],night:['늦은 시간이네. 잠깐 얼굴 보고 푹 쉬자!','조용한 밤이야. 오늘도 수고했어.']}
// 화면을 열었을 때 동물이 먼저 꺼내는 말 하나.
export function nudge(x,t){
 if(!x.pet||x.pet.passed)return
 const k=dayKey(t,tzOf(x)),soon=soonOf(x,t)
 if(soon){
  const all=soon.why==='bed'?LINES.bedSoon:LINES.restSoon,fit=all.filter(s=>!/\d+분/.test(s)||soon.min>=(soon.why==='bed'?8:4))
  return {kind:soon.why==='bed'?'bedSoon':'restSoon',min:soon.min,say:pick(fit,k+soon.why)}
 }
 const f=x.first
 if(f&&!f.done){
  const step=!f.feed?'feed':!f.talk?'talk':'game'
  return {kind:'first',step,say:pick(LINES[{feed:'firstFeed',talk:'firstTalk',game:'firstGame'}[step]],x.pet.id)}
 }
 if(f?.done&&!f.skip&&t-f.done<180000)return {kind:'firstDone',say:pick(LINES.firstDone,x.pet.id)}
 if(x.asked?.day===k)return {kind:'later',say:x.asked.say}
 const n=x.days?.n
 if(x.days?.last===k&&MILE.includes(n))return {kind:'milestone',n,say:pick(LINES.milestone,k).replace('{n}',n)}
 if(x.days?.back===k)return {kind:'back',say:pick(LINES.back,k)}
 if(n>1&&x.days.last===k&&t-(x.days.at||0)<180000)return {kind:'hello',say:x.pet.owner+', '+pick(HI[E.part(x.days.at,x.pet)],k)}
}
// 아이가 부모에게 허락을 구한다: 이별 준비, 회춘약, 사이트 바로가기.
export function ask(x,t,b,uuid,check,str){
 check(['fare','young','link'].includes(b.what))
 const a={id:uuid(),what:b.what,at:t}
 if(b.what==='link'){a.text=str(b.text,80);a.url=str(b.url,2000);check(new URL(a.url).protocol==='https:')}
 x.asks=[...(x.asks||[]).filter(o=>!(o.what===a.what&&o.text===a.text&&o.url===a.url)),a].slice(-5)
 return a
}
// 부모의 답. 허락하면 하루 동안 한 번 열리고, 바로가기는 바로 만들어 준다.
export function allow(x,t,b,uuid,check){
 const a=(x.asks||[]).find(a=>a.id===b.ask)
 check(a,404,'이미 답했거나 없는 부탁이에요.')
 x.asks=x.asks.filter(o=>o!==a)
 let text='엄마 아빠가 이번에는 다음에 하자고 하셨어.'
 if(b.ok===true){
  if(a.what==='link'){
   x.memory=[{id:uuid(),kind:'command',url:a.url,text:a.text,at:t},...(x.memory||[]).filter(m=>!(m.kind==='command'&&m.text===a.text))]
   text='엄마 아빠가 허락해 주셨어! 이제 "'+a.text+'"라고 말하면 열어 줄게.'
  }else{
   x.allow={...x.allow,[a.what]:t+86400000}
   text='엄마 아빠가 허락해 주셨어! 설정에서 다시 눌러 줘. 하루 동안 열려 있어.'
  }
 }
 x.chat=[...(x.chat||[]).slice(-59),{id:uuid(),role:'assistant',text,at:t}]
}
