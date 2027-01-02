'use strict'
// 그림일기: 서버가 날마다 적어 둔 숫자(밥 몇 번, 어디로 산책…)로 동물이 쓴 일기를 만든다.
// 같은 날은 언제 어느 기기에서 열어도 같은 글이 나온다. 오지 않은 날은 동물이 혼자 보낸 평온한 하루로 적는다.
globalThis.Diary=(()=>{
 const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
 const pick=(a,seed)=>a[hash(seed)%a.length]
 const dayKey=(t,tz=540)=>new Date(t+tz*60000).toISOString().slice(0,10)
 const tail=w=>{const c=String(w).charCodeAt(String(w).length-1)-44032;return c>=0&&c<11172?c%28:0}
 const JOSA={이:['이','가'],은:['은','는'],을:['을','를'],과:['과','와'],이랑:['이랑','랑']}
 const josa=(w,j)=>j==='으로'?(tail(w)&&tail(w)!==8?'으로':'로'):(JOSA[j]||['',''])[tail(w)?0:1]
 // {호칭:이} → 엄마가 · 아이가 / {곳:으로} → 바닷가로. 채울 값이 없으면 그대로 둔다(그런 글은 고르지 않는다).
 const fill=(line,v)=>line.replace(/\{([^}:]+)(?::([^}]+))?\}/g,(m,k,j)=>v[k]==null||v[k]===''?m:j?v[k]+josa(v[k],j):String(v[k]))
 const line=(list,seed,v)=>{const ok=list.map(l=>fill(l,v)).filter(l=>!l.includes('{'));return ok.length?pick(ok,seed):''}
 const SPECIAL=['story','riddle','chainWin','chainLose','learn','game','walk','trick'],CARE=['ball','tickle','feed','snack','wash','clean','pet','talk']
 const POSE={feed:'eat',snack:'eat',ball:'ball',game:'ball',trick:'ball',walk:'ball',wash:'wash',clean:'wash'}
 const NOPOSE=['monkey'],PLACES={beach:'바닷가',blossom:'벚꽃길',maple:'단풍 숲',snow:'눈밭',camp:'캠핑장',park:'놀이공원'}
 const VISIT=['{호칭:이} 들러 줘서 얼굴을 봤다.','{호칭:과} 눈을 맞추고 인사했다.','{호칭:이} 와 줘서 꼬리가 절로 움직였다.']
 const rot=(a,n)=>a.length?a.slice(n%a.length).concat(a.slice(0,n%a.length)):a
 const dateOf=day=>{const d=new Date(day+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 '+'일월화수목금토'[d.getUTCDay()]+'요일'}
 const seasonOf=(day,c)=>globalThis.Engine?.season?.(Date.parse(day+'T03:00:00Z'),{tz:c.tz,area:c.area})||['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][+day.slice(5,7)-1]
 // 하루 치 일기. d가 없으면 오지 않은 날이다. c: {id,species,owner,stage,tz,area,games}
 function entry(day,d,c,today){
  const e=write(day,d,c,today),who=d?.heart?.who
  if(!(who?.length>1))return e
  // 마음 발자국: 완성된 하트와 고른 색만 남긴다.
  const names=who.map(w=>w.name),all=names.length>3?'우리 식구 '+names.length+'명':names.slice(0,-1).map(n=>n+josa(n,'과')).join(' ')+' '+names.at(-1)
  return {...e,heart:who,text:[...(e.title==='오늘의 일기'&&today?[]:e.text),fill('{식구:이} 고른 색 발자국으로 하트를 만들었다.',{식구:all})],title:e.title==='오늘의 일기'&&today?'마음 발자국 하트':e.title}
 }
 function write(day,d,c,today){
  const B=globalThis.DiaryBank,seed=c.id+day,grown=c.stage&&c.stage!=='baby',still='img/'+c.species+'_'+(c.stage||'baby')+'.webp'
  const pose=p=>grown||NOPOSE.includes(c.species)?still:'img/pose/'+c.species+'_'+p+'.webp'
  if(!d)return {day,date:dateOf(day),alone:true,title:pick(B.titles.alone,seed),text:[pick(B.alone,seed)],img:pose('sleep'),still}
  // 그림이 산책 간 곳이면 글에도 산책이 꼭 들어간다.
  const has=k=>d[k]>0,out=has('walk')&&PLACES[d.place]?['walk']:[]
  const keys=[...out,...rot(SPECIAL.filter(k=>has(k)&&!out.includes(k)),hash(seed+'s')).slice(0,2-out.length),...rot(CARE.filter(has),hash(seed+'c'))].slice(0,3)
  const played=Object.keys(d).filter(k=>k.startsWith('g_')).sort((a,b)=>d[b]-d[a])[0]
  const v=k=>({호칭:c.owner,n:d[k],곳:PLACES[d.place]||'마당',놀이:c.games?.[played?.slice(2)]||'게임',과목:d.subject||''})
  const body=keys.map(k=>line(B[k],seed+k,v(k))||(k==='learn'?fill('{호칭:과} 선생님 놀이를 하며 새로운 것을 배웠다.',v(k)):'')).filter(Boolean)
  const text=[]
  if(!body.length){
   if(today)return {day,date:dateOf(day),today,title:'오늘의 일기',text:['오늘 일기는 아직 쓰는 중이야. 같이 놀면 여기에 적어 둘게!'],img:pose('love'),still}
   text.push(fill(pick(VISIT,seed),v()))
  }else{
   text.push(pick(hash(seed+'o')%3?B.open.any:B.open[seasonOf(day,c)]||B.open.any,seed+'open'),...body)
   if(body.length<3&&hash(seed+'f')%2===0&&B.flavor[c.species])text.push(pick(B.flavor[c.species],seed+'flavor'))
  }
  if(!today)text.push(pick(d.bed?B.sleepWell:B.close,seed+'close'))
  const main=keys[0],title=main?pick(B.titles[{chainWin:'chain',chainLose:'chain'}[main]||main]||B.titles.alone,seed+'t'):'반가운 얼굴'
  return {day,date:dateOf(day),today,title,text,img:d.place&&PLACES[d.place]?'img/card/'+c.species+'_'+d.place+'.webp':pose(POSE[main]||'love'),still}
 }
 // 처음 만난 날부터 오늘까지, 새 날이 위로 오게. 오지 않은 날이 이어지면 한 장으로 묶는다.
 function list(c,log,t,max=14){
  const today=dayKey(t,c.tz),days=Object.keys(log||{}).filter(k=>k<=today).sort(),out=[]
  if(!days.length)return out
  const first=Math.max(Date.parse(days[0]),Date.parse(today)-34*86400000)
  let gap=null
  for(let at=Date.parse(today);at>=first&&out.length<max;at-=86400000){
   const day=new Date(at).toISOString().slice(0,10),d=log[day]
   if(d){gap=null;out.push(entry(day,d,c,day===today))}
   else if(gap){gap.from=day;gap.date=dateOf(day).replace(/ .요일$/,'')+' ~ '+gap.to}
   else{gap=entry(day,null,c);gap.to=gap.date.replace(/ .요일$/,'');out.push(gap)}
  }
  return out
 }
 // 부모용 한 주 요약: 오늘까지 7일
 function week(log,t,tz=540){
  const rows=[],sum={}
  for(let i=6;i>=0;i--){
   const day=dayKey(t-i*86400000,tz),d=log?.[day]
   rows.push({day,label:'일월화수목금토'[new Date(day+'T00:00:00Z').getUTCDay()],on:!!d,min:Math.round((d?.ms||0)/60000)})
   for(const [k,n] of Object.entries(d||{}))if(typeof n==='number')sum[k]=(sum[k]||0)+n
  }
  return {rows,days:rows.filter(r=>r.on).length,min:Math.round((sum.ms||0)/60000),sum}
 }
 const span=min=>min>=60?Math.floor(min/60)+'시간'+(min%60?' '+min%60+'분':''):min+'분'
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
 function card(e){
  const a=el('article',null,'diary'+(e.alone?' alone':'')+(e.today?' today':'')),pic=el('div',null,'pic'),img=el('img'),side=el('div')
  img.alt='';img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src=e.still};img.src=e.img
  pic.append(img);side.append(el('time',e.date+(e.today?' · 오늘':'')),el('h3',e.title),el('p',e.text.join(' ')))
  if(e.heart&&globalThis.Heart)side.append(Heart.draw(e.heart,'heartSteps heartCard'))
  a.append(pic,side);return a
 }
 // 상자에 일기를 그린다. 앞의 몇 장만 보이고 나머지는 접어 둔다. 내용이 같으면 다시 그리지 않는다(접힌 것이 닫히지 않게).
 function show(box,c,log,t,open=4){
  const all=list(c,log,t),sign=c.id+c.owner+c.stage+JSON.stringify(all.map(e=>[e.day,e.date,e.text,e.heart]))
  if(box.dataset.sign===sign)return
  box.dataset.sign=sign
  if(!all.length)return box.replaceChildren(el('p','아직 쓴 일기가 없어요. 오늘 같이 놀면 첫 일기가 생겨요.'))
  const more=el('details',null,'fold');more.append(el('summary','지난 일기 더 보기'),...all.slice(open).map(card))
  box.replaceChildren(...all.slice(0,open).map(card),...(all.length>open?[more]:[]))
 }
 return {entry,list,week,show,span,dayKey,fill}
})()
