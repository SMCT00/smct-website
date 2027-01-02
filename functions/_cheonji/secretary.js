// 비서 일: 알림(몇 분 뒤·몇 시에 알려 줘), 메모, 할 일 목록. AI 친구 없이도 되고, 시간은 한국 시간으로 계산한다.
const KST=9*3600000,MIN=60000,DAY=86400000
const num=s=>{
 if(/^\d+$/.test(s))return +s
 const w={한:1,두:2,세:3,네:4,다섯:5,여섯:6,일곱:7,여덟:8,아홉:9,열:10,열한:11,열두:12,반:30}
 return w[s]??NaN
}
const tidy=s=>s.replace(/^(에|에는|쯤|쯤에)\s*/,'').replace(/\s*(좀|꼭)?\s*(나한테|내게)?\s*$/,'').replace(/으라고$/,'기').replace(/(시|하|가|오|보|자|주|사|치|내|켜|꺼|타|써|두|놓|널|걸|열|털)라고$/,'$1기').replace(/(을|를|이라고|라고)$/,'').trim()
export function hhmm(at){const d=new Date(at+KST);return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 '+d.getUTCHours()+'시'+(d.getUTCMinutes()?' '+d.getUTCMinutes()+'분':'')}
export function parse(text,t){
 const s=text.replace(/\s+/g,' ').trim()
 let m=s.match(/^(?:(\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*시간)?\s*(?:(\d+)\s*분|(반))?\s*(?:뒤|후)에?\s*(.+?)\s*(?:알려|깨워|말해)\s*(?:줘|주라|줄래|주세요|줘요)?[.!?]?$/)
 if(m&&(m[1]||m[2]||m[3])){
  const h=m[1]?num(m[1]):0,mi=m[3]?30:m[2]?+m[2]:0
  if(h*60+mi>0&&h*60+mi<=7*24*60)return {kind:'remind',at:t+(h*60+mi)*MIN,what:tidy(m[4])||'약속한 시간'}
 }
 m=s.match(/^(오늘|내일|모레)?\s*(오전|오후|아침|저녁|밤|낮|새벽)?\s*(\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두)\s*시\s*(?:(\d{1,2})\s*분|(반))?\s*에?\s*(.+?)\s*(?:알려|깨워|말해)\s*(?:줘|주라|줄래|주세요|줘요)?[.!?]?$/)
 if(m){
  let h=num(m[3]);const mi=m[5]?30:m[4]?+m[4]:0,w=m[2]||'',pm=/오후|저녁/.test(w)||w==='밤'&&h>=5&&h<12||w==='낮'&&h>=1&&h<=6,am=/오전|아침|새벽/.test(w)||w==='밤'&&h<5
  if(!(h>=0&&h<=24&&mi<60))return null
  if(pm&&h<12)h+=12;if(am&&h===12)h=0
  // 밤 12시는 자정, 밤 1~4시는 새벽, 낮 1~6시는 오후로 알아듣는다.
  if(w==='밤'&&h===12)h=24
  const now=new Date(t+KST),base=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-KST,plus={내일:1,모레:2}[m[1]]||0
  let at=base+plus*DAY+h*3600000+mi*MIN
  if(!plus&&at<=t&&!pm&&!am&&h<12&&at+12*3600000>t)at+=12*3600000
  // "오늘"이라고 했는데 이미 지난 시각이면 내일로 바꾸지 않고 알려 준다.
  if(m[1]==='오늘'&&at<=t)return {kind:'late'}
  if(!plus&&at<=t)at+=DAY
  return {kind:'remind',at,what:tidy(m[6])||'약속한 시간'}
 }
 m=s.match(/^메모\s*(?:해\s*(?:줘|주라|줄래|주세요)?|좀)?\s*[:：,]?\s*(.+)$/)||s.match(/^(.+?)\s*(?:라고|이라고|을|를)?\s*메모\s*(?:해\s*(?:줘|주라|줄래|주세요)|좀\s*해\s*줘)[.!?]?$/)
 if(m&&m[1].trim()&&!/^(보여|목록|뭐|뭐야|뭐\s*있어|다\s*보여)/.test(m[1].trim()))return {kind:'memo',text:m[1].trim().slice(0,300)}
 if(/^(메모|적어\s*둔\s*거)\s*(목록|보여|뭐|다)/.test(s))return {kind:'memos'}
 if(/^(오늘\s*)?(할\s*일|알림|일정|약속)\s*(목록|보여|뭐|알려|있어|있니|다)/.test(s)||/^(오늘\s*)?뭐\s*해야\s*(돼|해|하지)/.test(s))return {kind:'list'}
 if(/^(알림|할\s*일)\s*(다\s*)?(지워|취소|없애)/.test(s))return {kind:'clear'}
 m=s.match(/^(\d+|하루|이틀|사흘|나흘|닷새|일주일)\s*(?:일)?\s*(?:동안|만)?\s*(?:돌보미(?:한테|에게)?\s*)?(?:맡길게|맡겨\s*줘|맡아\s*줘|돌봐\s*줘)/)
 if(m)return {kind:'sit',days:{하루:1,이틀:2,사흘:3,나흘:4,닷새:5,일주일:7}[m[1]]||+m[1]}
 if(/^(나\s*)?(다녀왔어|돌아왔어|데리러\s*왔어)/.test(s))return {kind:'unsit'}
 return null
}
// 상태(s)에 반영하고 동물이 할 말을 돌려준다. 알림은 30개, 메모는 100개까지 둔다.
export function apply(x,job,t,uuid){
 x.reminders=(x.reminders||[]).filter(r=>!r.done||t-r.at<DAY)
 x.memos=x.memos||[]
 if(job.kind==='late')return '그 시간은 벌써 지났어. 내일로 할까? "내일"을 붙여서 다시 말해 줘!'
 if(job.kind==='remind'){
  if(x.reminders.filter(r=>!r.done).length>=30)return '알림이 너무 많아. 몇 개 끝내고 다시 말해 줘!'
  x.reminders.push({id:uuid(),at:job.at,what:job.what.slice(0,200)});x.reminders.sort((a,b)=>a.at-b.at)
  return '알았어! '+hhmm(job.at)+'에 "'+job.what+'" 꼭 알려 줄게.'
 }
 if(job.kind==='memo'){x.memos.unshift({id:uuid(),at:t,text:job.text});x.memos=x.memos.slice(0,100);return '메모해 뒀어! "'+job.text+'"'}
 if(job.kind==='memos')return x.memos.length?'적어 둔 거야. '+x.memos.slice(0,5).map((m,i)=>(i+1)+'. '+m.text).join(' '):'아직 적어 둔 메모가 없어.'
 if(job.kind==='clear'){const n=x.reminders.filter(r=>!r.done).length;x.reminders=[];return n?'알림 '+n+'개를 다 지웠어.':'지울 알림이 없어.'}
 const left=x.reminders.filter(r=>!r.done)
 return left.length?'남은 할 일이야. '+left.slice(0,5).map(r=>hhmm(r.at)+' '+r.what).join(', '):'남은 알림은 없어. 편하게 쉬어!'
}
export const due=(s,t)=>(s.reminders||[]).find(r=>!r.done&&r.at<=t)
