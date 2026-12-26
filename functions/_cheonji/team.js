import './public/engine.js'
const E=globalThis.Engine
// 어느 AI 친구에게 무엇을 시키든 바뀌지 않는 MUST 지시를 맨 앞에 붙인다.
const must=call=>(p,task,input)=>call(p,'[바뀌지 않는 MUST 규칙] '+E.MUST.join(' ')+'\n'+task,input)
export const day=t=>new Date(t+32400000).toISOString().slice(0,10)
export function status(s,p,t){
 const count=p.day===day(t)?p.count:0
 return {count,state:p.paid&&s.free?'유료 꺼짐':p.until>t?'쉬는 중':count>=p.limit?'한도 참':'깨어 있음'}
}
export function roster(s,t){
 return s.friends.filter(p=>status(s,p,t).state==='깨어 있음').sort((a,b)=>Number(b.id===s.leader)-Number(a.id===s.leader)||b.score-a.score)
}
function pieces(text){
 const str=text.toLowerCase().replace(/\s/g,''),out=new Set()
 for(let n=2;n<=3;n++)for(let i=n;i<=str.length;i++)out.add(str.slice(i-n,i))
 return out
}
export function relevant(cards,text){
 const q=pieces(text)
 return cards.map(c=>({c,n:[...pieces(c.topic+c.points.join(' '))].filter(x=>q.has(x)).length}))
 .filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,3).map(({c})=>[c.topic,c.points,c.uncertain,c.source])
}
function json(text){
 try{return JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))}catch{return {}}
}
export async function talk(s,t,call0,text,team,spoken){
 const call=must(call0)
 const all=roster(s,t),lead=all[0],answers=[]
 const prompt=(spoken?'말로 할 거니 say는 1~2문장으로 짧게, 기호 없이. ':'')+'한국어로 답해. 어려워서 같이 알아봐야 하면 JSON에 "team":true를 추가해. '
 if(team){
  const replies=await Promise.all(all.slice(0,4).map(async p=>{
   const answer=await call(p,'질문에 한국어로 간결하게 답해.',text)
   return answer&&{id:p.id,name:p.name,answer}
  }))
  answers.push(...replies.filter(Boolean))
  if(!answers.length)throw Error()
 }
 // 맨 앞 MUST 줄은 call이 붙이므로 빼고, 마지막 줄(자료 JSON)과 그 앞(성격·규칙)을 나눈다.
 const full=E.buildPrompt({...s.pet,tally:s.tally?.[s.pet.id]},s.memory.slice(0,40),s.chat.filter(c=>!c.canned&&!c.help&&!/^나는 아직 말을 배우는 중이야|^AI 친구를 하나 연결해 줘/.test(c.text)).slice(-16),text,t),context=full.slice(full.indexOf('\n')+1)
 const split=context.lastIndexOf('\n')
 for(const p of all){
  if(team&&!answers.some(a=>a.id===p.id))continue
  const input=p===lead?{...JSON.parse(context.slice(split+1)),배움:relevant(s.cards,text)}:{종:E.species[s.pet.species],말투:E.voiceOf(s.pet,t),할말:text}
  if(team)input.친구답=answers
  const out=await call(p,prompt+(team?'답을 비교·종합하고 다른 점과 불확실한 점을 명시해. ':'')+context.slice(0,split),input)
  if(out)return {...E.parseReply(out),say:(team&&answers.length===1?'답한 친구는 하나뿐이야. ':'')+E.parseReply(out).say,team:!team&&json(out)?.team===true,answers,by:[...new Set([p.id,...answers.map(a=>a.id)])]}
 }
 if(answers.length)return {say:(answers.length===1?'답한 친구는 하나뿐이야. ':'친구들 말을 하나로 모으지 못했어. 먼저 온 답부터 들려줄게. ')+answers[0].answer,answers,by:answers.map(a=>a.id),remember:[]}
 throw Error()
}
// 동물 선생님의 수업: 짧은 설명과 문제. 문제는 답을 가린 채 한 번 더 풀게 해서, 답이 갈리는 것은 빼 버린다.
export async function lesson(s,t,call0,subject,level){
 const call=must(call0),all=roster(s,t).map(p=>({...p,max:1500}))
 const text=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
 const read=v=>{
  if(!Array.isArray(v?.points)||!Array.isArray(v?.quiz))return
  const points=v.points.filter(x=>text(x,300)).slice(0,4),quiz=v.quiz.flatMap(q=>{
   const choices=Array.isArray(q?.choices)?q.choices.map(c=>String(c).trim()):[],answer=choices.indexOf(String(q?.answer).trim())
   return text(q?.q,300)&&choices.length===4&&new Set(choices).size===4&&choices.every(c=>text(c,120))&&answer>=0?[{q:q.q.trim(),choices,answer,why:text(q.why,400)?q.why.trim():''}]:[]
  }).slice(0,5)
  return points.length>=2&&quiz.length>=2&&{title:text(v.title,60)?v.title.trim():subject,points,quiz}
 }
 const ask=async(task,input,good)=>{
  for(const p of all)for(let i=0;i<2;i++){
   const out=await call(p,task,input),v=out&&good(json(out))
   if(v)return v
   if(out===undefined)break
  }
  throw Error()
 }
 const got=await ask('너는 '+level+'을 가르치는 다정한 선생님이다. 배울 것에 대해 한국어로 확실히 알려진 사실만 가르쳐. 배울 것이나 자료 자체를 설명하지 말고 바로 내용을 가르쳐. 그 학년에 알맞은 깊이로, 누구나 아는 뻔한 말 대신 새로 알게 되는 것을 담아. JSON만 답해: {"title":"짧은 제목","points":["재미있고 쉬운 설명 한두 문장", 모두 3개],"quiz":[{"q":"설명한 내용에서 낸 문제","choices":["보기","보기","보기","보기"],"answer":"맞는 보기 그대로","why":"까닭 한 문장"}, 모두 5개]}. 맞는 보기는 꼭 하나여야 한다.',{배울것:subject,학년:level},read)
 const again=await ask('아래 문제를 하나씩 풀어. 맞는 보기가 없거나 둘 이상이면 0으로 적어. JSON만 답해: {"answers":[맞는 보기의 번호(1~4), …]}',{문제:got.quiz.map(q=>({q:q.q,보기:q.choices.map((c,i)=>(i+1)+') '+c)}))},v=>Array.isArray(v?.answers)&&v.answers.length===got.quiz.length&&v.answers.map(Number))
 got.quiz=got.quiz.filter((q,i)=>again[i]===q.answer+1)
 if(got.quiz.length<2)throw Error()
 return got
}
export async function study(s,t,call0,step,topic,article){
 const call=must(call0)
 const all=roster(s,t),used=new Set(),data={주제:topic,...(article?{붙인글:article}:{})}
 async function ask(order,task,input){
  for(const p of order){
   const out=await call(p,task+' 주제나 자료 자체를 설명하지 말고 그 내용만 다뤄. 영어 낱말을 섞지 마.'+(article?' 붙인 글만 근거로 삼아.':''),input)
   if(out){used.add(p.name);return {id:p.id,out}}
  }
  throw Error()
 }
 // 형식이 틀리거나 잠깐 붐빈 답은 한 번 더 묻는다.
 async function shaped(task,input,read){
  for(let i=0;;i++){
   try{
    const value=read(json((await ask(all,task,input)).out))
    if(value)return value
   }catch(e){if(i)throw e}
   if(i)throw Error()
   await new Promise(r=>setTimeout(r,call0.pause??1500))
  }
 }
 await step('1/4 질문 3개로 나누는 중')
 const words=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.trim())
 const qs=await shaped('한국어 질문 세 개로 나눠 JSON {"questions":["","",""]} 형식으로 답해.',data,v=>words(v?.questions)&&v.questions.length>=3&&v.questions.slice(0,3))
 await step('2/4 친구들이 나눠 답하는 중')
 const replies=await Promise.all(qs.map((q,i)=>ask([...all.slice(i%all.length),...all.slice(0,i%all.length)],'질문에 짧게 답해.',{...data,q})))
 await step(all.length>1?'3/4 다른 친구가 검토하는 중':'3/4 혼자 다시 검토하는 중')
 const reviews=[]
 for(const id of new Set(replies.map(r=>r.id))){
  const others=all.filter(p=>p.id!==id)
  reviews.push(await ask(others.length?others:all,'틀린 곳과 불확실한 점을 짚어 줘.',{...data,답:replies.flatMap((r,i)=>r.id===id?[[qs[i],r.out]]:[])}))
 }
 await step('4/4 배움 카드 정리 중')
 const card=await shaped('한국어 요점 3~7개와 불확실한 점을 JSON {"points":["","",""],"uncertain":"..."} 형식으로 정리해.',{...data,qs,replies,reviews},v=>words(v?.points)&&v.points.length>=3&&{...v,points:v.points.slice(0,7)})
 return {id:crypto.randomUUID(),topic,points:card.points,uncertain:String(card.uncertain||'확인 필요'),participants:[...used],date:day(t),source:article?'주인이 붙인 글':'출처 확인 안 됨',article}
}
