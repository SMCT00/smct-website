// 한마음 마당: 우리 식구끼리만 들어오는 방 하나. 각자 몰래 고르고, 모두 고르면 함께 열어 본다.
export const ASK=['비 오는 날 제일 신나게 뛰어나갈 아이는?','숨바꼭질을 제일 잘할 것 같은 아이는?','밤에 몰래 간식을 먹을 것 같은 아이는?','우리 집 청소를 제일 잘 도와줄 아이는?','노래 대회에서 상을 탈 것 같은 아이는?','아침에 제일 늦게 일어날 아이는?','무서운 영화를 끝까지 볼 아이는?','길을 잃어도 집을 찾아올 아이는?','선생님이 되면 제일 인기 있을 아이는?','비밀을 제일 못 지킬 것 같은 아이는?','생일잔치를 제일 신나게 할 아이는?','바닷가에 같이 가고 싶은 아이는?','내가 슬플 때 먼저 와 줄 것 같은 아이는?','달리기 시합에서 꼴찌여도 웃을 아이는?','거울을 제일 오래 볼 것 같은 아이는?','눈사람을 같이 만들고 싶은 아이는?','라면을 제일 맛있게 먹을 아이는?','잔소리를 제일 많이 할 것 같은 아이는?','우주여행에 데려가고 싶은 아이는?','춤을 제일 잘 출 것 같은 아이는?','엄마를 제일 닮은 아이는?','아빠를 제일 닮은 아이는?','장난을 제일 많이 칠 아이는?','하루만 바뀌어 살아 보고 싶은 아이는?']
const FRESH=20000,ROUNDS=5
const here=(r,t)=>r.players.filter(p=>t-p.seen<FRESH)
export function deal(players,names,rand=Math.random){
 const mine=[];for(const p of players)if(mine.length<4&&!mine.some(o=>o.species===p.species&&o.name===p.pet))mine.push({species:p.species,name:p.pet})
 const rest=Object.keys(names).filter(k=>!mine.some(o=>o.species===k)).sort(()=>rand()-.5)
 while(mine.length<4&&rest.length){const k=rest.pop();mine.push({species:k,name:names[k]})}
 const asks=ASK.map((_,i)=>i).sort(()=>rand()-.5).slice(0,ROUNDS)
 return {options:mine,asks}
}
// 지금 있는 사람이 모두 골랐으면 연다.
function settle(r,t){
 // 혼자 남으면 기다리는 화면으로 돌아간다.
 if(['pick','show'].includes(r.phase)&&here(r,t).length<2){r.phase='wait';r.picks={}}
 if(r.phase!=='pick')return
 const now=here(r,t).filter(p=>p.in),picks=now.map(p=>r.picks[p.id])
 if(now.length<2||picks.some(n=>n==null))return
 r.phase='show';r.same=new Set(picks).size===1;if(r.same)r.hearts++
}
export async function match(store,update,who,b,t,names,check){
 const KEY='match/'+(who.house||'now'),old=await store.get(KEY),mine=old?.players?.find(p=>p.id===who.id)
 // 보기만 할 때는 4초에 한 번만 적어 둔다.
 if(b||mine&&t-mine.seen>4000)await update(store,KEY,r=>{
  if(!r.players||t-(r.at||0)>600000)Object.assign(r,{players:[],phase:'wait',picks:{},hearts:0,q:0,asks:[],options:[]})
  let me=r.players.find(p=>p.id===who.id)
  const op=b?.op
  if(op==='enter'){
   if(r.phase==='end'||!here(r,t).length)Object.assign(r,{phase:'wait',players:me?[me]:[],picks:{},hearts:0,q:0})
   if(!me){check(r.players.length<16,409,'방이 꽉 찼어요.');r.players.push(me={id:who.id})}
   Object.assign(me,{name:who.name,species:who.species,pet:who.pet,seen:t,in:!!me.in||r.phase==='wait'})
  }
  if(!me)return
  me.seen=t
  if(op==='leave'){r.players=r.players.filter(p=>p!==me);if(!here(r,t).length)r.phase='wait'}
  if(op==='start'&&['wait','end'].includes(r.phase)){
   const now=here(r,t);check(now.length>1,409,'두 명이 모이면 시작할 수 있어요.')
   Object.assign(r,deal(now,names),{phase:'pick',q:0,picks:{},hearts:0});for(const p of r.players)p.in=true
  }
  if(op==='pick'&&r.phase==='pick'&&b.q===r.q){check(Number.isInteger(b.n)&&b.n>=0&&b.n<r.options.length);me.in=true;r.picks[me.id]=b.n}
  if(op==='next'&&r.phase==='show'&&b.q===r.q){
   if(r.q+1>=ROUNDS)r.phase='end';else{r.q++;r.phase='pick';for(const p of r.players)p.in=true}
   r.picks=r.phase==='end'?r.picks:{}
  }
  if(op)r.at=t
  settle(r,t)
 })
 const r=await store.get(KEY)
 if(!r?.players?.some(p=>p.id===who.id))return {phase:'out'}
 const open=r.phase==='show'
 return {phase:r.phase,q:r.q,rounds:ROUNDS,ask:ASK[r.asks[r.q]]||'',options:r.options,hearts:r.hearts,same:open&&r.same,mine:r.picks[who.id]??null,
  players:here(r,t).map(p=>({name:p.name,species:p.species,pet:p.pet,me:p.id===who.id,done:r.picks[p.id]!=null,...(open?{n:r.picks[p.id]??null}:{})}))}
}
