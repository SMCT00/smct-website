'use strict'
// 휴대폰(회사 홈페이지의 대표 전용 자리)에서는 이 컴퓨터로 이어 주는 주소를 쓴다.
// 식구들은 초대받은 자리(/pet/)로 들어온다.
const guest=!!location.pathname?.startsWith('/pet/'),away=guest||/^\/(ceo\/pet|mypet)(\/|$)/.test(location.pathname||''),API=guest?'/api/pet/kin/':away?'/api/pet/':'/api/'
const E=Engine,$=s=>document.querySelector(s),now=()=>Date.now(),random=()=>crypto.randomUUID()
function el(tag,text,cls){
 const n=document.createElement(tag)
 if(text!=null)n.textContent=text
 if(cls)n.className=cls
 return n
}
function button(label,fn,cls){
 const b=el('button',label,cls)
 b.type='button'
 b.onclick=()=>run(fn)
 return b
}
let noticeTimer
function notice(s){
 $('#notice').textContent=s
 clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('#notice').textContent='',5000)
}
async function run(fn){
 try{await fn()}catch(e){notice(e.code==='rate_limited'?'지금은 이용 한도에 도달했어요. 잠시 뒤 다시 말해 주세요.':e.code==='not_granted'?'이 기능을 사용할 권한이 없어요.':e.userMessage||'처리하지 못했어요. 연결을 확인하고 다시 시도해 주세요.')}
}
function fail(userMessage){throw {userMessage}}
function ask(title,body,yes,fn){
 const d=$('dialog')
 d.querySelector('h2').textContent=title
 d.querySelector('p').textContent=body
 d.querySelector('div').replaceChildren(button('취소',()=>d.close()),button(yes,()=>{d.close();return fn()},'primary'))
 d.showModal()
}
// 내 AI를 잇기 전에 무엇이 어디로 가는지 보여 주고 동의를 받는다. 미리 눌러 두지 않는다.
let given=''
function consent(id,url=''){
 const c=lists.catalog?.find(c=>c.id===id),f=lists.friends?.find(f=>f.id===id),tag=P?.id+id+url
 if(!c||id==='ollama'||given===tag||f&&!f.ask&&id!=='custom')return Promise.resolve(true)
 let host=url;try{host=new URL(url).host}catch{}
 const [who,land,policy]=c.to||[host||'직접 적은 주소의 회사','그 회사에 확인해 주세요'],d=$('dialog'),box=el('div',null,'terms'),list=el('dl')
 for(const [k,v] of [
  ['받는 곳',who+' ('+land+')'+(id==='openrouter'?'와 그곳이 고른 AI 회사':'')],
  ['보내는 것','내가 한 말, 지난 대화, 기억과 배움 카드, 동물 이름과 나를 부르는 이름'],
  ['보내는 때','말을 걸거나 공부를 시킬 때마다 인터넷으로'],
  ['쓰는 까닭','동물이 대답하고 공부하기 위해서'],
  ['보관',(c.training||'')+' 얼마나 두는지는 그 회사의 개인정보 방침을 따라요.'],
  ['요금','내 계정으로 나와요. 천지창조가 받는 돈은 없어요.'],
  ['동의하지 않으면',lists.base?.on?'기본 AI로 그대로 이야기해요.':'이 AI만 쓰지 않아요.'],
  ['거두기','AI 화면에서 언제든 끊을 수 있고, 그때 열쇠도 지워요. 이미 보낸 말은 그 회사에 지워 달라고 해야 해요.']
 ])list.append(el('dt',k),el('dd',v))
 box.append(list);if(policy)box.append(link(policy,who+' 개인정보 방침'))
 const ticks=['만 18세 이상이에요.','내 말이 위와 같이 '+(land==='그 회사에 확인해 주세요'?'다른 회사':'외국 회사')+'로 가는 데 동의해요.'].map(t=>{const l=el('label',null,'tick'),i=el('input');i.type='checkbox';l.append(i,el('span',t));box.append(l);return i})
 return new Promise(done=>{
  let ok=false
  const yes=button('동의하고 연결',()=>{ok=true;given=tag;d.close()},'primary')
  yes.disabled=true
  for(const i of ticks)i.onchange=()=>{yes.disabled=!ticks.every(i=>i.checked)}
  d.querySelector('h2').textContent=c.name+'에 내 말을 보낼까요?'
  d.querySelector('p').textContent='';d.querySelector('p').after(box)
  d.querySelector('div.row').replaceChildren(button('동의하지 않기',()=>d.close()),yes)
  d.addEventListener('close',()=>{box.remove();done(ok)},{once:true})
  d.showModal();d.scrollTop=0
 })
}
function editFields(title,fields,submit){
 const inputs=fields.map(([name,value='',rows])=>{
  const label=el('label',name),input=el(rows?'textarea':'input')
  if(rows)input.rows=rows
  input.value=value
  label.append(input)
  return {label,input}
 })
 ask(title,'','저장',()=>submit(...inputs.map(x=>x.input.value.trim())))
 $('dialog').querySelector('p').append(...inputs.map(x=>x.label))
 inputs[0].input.focus()
}
for(const id of ['#homePersona','#setupPersona']){
 const select=$(id)
 for(const [value,name] of Object.entries(E.personas)){
  const o=el('option',name);o.value=value;select.append(o)
 }
 select.onchange=()=>run(async()=>{
  speech=''
  try{await save('persona',{persona:select.value})}finally{select.value=P.persona||'auto'}
 })
}
function safe(url){
 try{return typeof url==='string'&&url.startsWith('https://')&&new URL(url).protocol==='https:'}catch{return false}
}
function link(url,title){
 const a=el('a',title)
 a.href=url;a.target='_blank';a.rel='noopener'
 return a
}
const paths={
 feed:'M2 11h20q-1 10-10 10T2 11 M6 8a3 3 0 0 1 4-3q3-5 6 0q3 0 3 3',
 play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M5 5q10 1 14 14 M3 16Q16 15 16 3',
 clean:'M20 2l-9 10 M8 10l6 5-4 7-9-7z M5 18l3-3',
 wash:'M2 12h20l-2 7H4z M5 12V5a3 3 0 0 1 6 0 M16 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 sleep:'M20 16A10 10 0 0 1 8 3a10 10 0 1 0 12 13z',
 wake:'M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M12 1v2m0 18v2M1 12h2m18 0h2',
 pet:'M12 21L3 12C-3 4 7 0 12 7c5-7 15-3 9 5z',
 mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0z M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8',
 poop:'M5 21Q0 20 3 15Q1 11 7 10Q6 7 10 7Q13 6 10 2Q18 3 17 10Q23 11 21 15Q25 21 19 21Z'}
function svg(tag,attrs){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
 return n
}
function icon(k){
 const s=svg('svg',{viewBox:'0 0 24 24',fill:k==='poop'?'#a36034':'none',stroke:'currentColor','stroke-width':1.7,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true})
 s.append(svg('path',{d:paths[k]}))
 return s
}
// 사진 도착 전에도 친구를 구분할 수 있는 동물 그림
function fallback(k){
 const s=svg('svg',{viewBox:'0 0 300 400',class:'fallback'})
 const coat={dog:'#c2773e',cat:'#e18535',rabbit:'#fff5e5',monkey:'#864528',turtle:'#87a354',parrot:'#9aa3a8',lizard:'#c9a56b',chameleon:'#4fa36a',snake:'#e0763a',whale:'#5f86a8'}[k]
 const oval=(cx,cy,rx,ry,fill)=>s.append(svg('ellipse',{cx,cy,rx,ry,fill}))
 oval(150,321,100,13,'#64381330')
 oval(150,270,73,54,k==='turtle'?'#456036':coat)
 for(const x of [95,205]){
  if(k==='cat')s.append(svg('path',{d:'M'+(x-23)+' 188l9-73 55 49',fill:coat}))
  else if(k!=='turtle')oval(x, k==='rabbit'?123:190,k==='rabbit'?22:38,k==='rabbit'?81:k==='dog'?59:39,k==='dog'?'#874423':coat)
  if(k==='rabbit')oval(x,117,10,55,'#eaa792')
  oval(x,307,28,17,coat)
 }
 oval(150,210,83,74,coat)
 if(k==='monkey'){oval(124,214,44,50,'#ffd09b');oval(176,214,44,50,'#ffd09b')}
 oval(150,239,38,28,'#fff0d2')
 for(const x of [115,185]){
  oval(x,205,8,11,'#3e2317');oval(x-2,201,3,3,'white');oval(x,228,12,5,'#ee9975')
 }
 oval(150,228,10,7,'#48271a')
 s.append(svg('path',{d:'M150 234q-7 15-17 6 M150 234q7 15 17 6',stroke:'#48271a','stroke-width':3,fill:'none'}))
 return s
}
function art(k,stage,character=false){
 const box=el('div',null,'art'),img=el('img')
 img.alt=E.species[k]
 img.onerror=()=>box.replaceChildren(fallback(k),el('span',E.species[k],'tag'))
 box.append(img)
 globalThis.Face?.attach(box,character?'char_'+k:k+'_'+stage)
 img.src='img/'+(character?'char_'+k+'.png':k+'_'+stage+'.webp')
 return box
}
// 글로 적기용 마이크를 바로 끈다(화면을 옮기거나 앱을 가렸을 때).
function hush(){const m=ear;if(m){m.abort();m.onend?.()}}
function show(id){
 if(page!==id&&id!=='home'){hush();if(page==='home')silence()}
 if(session&&!['home','mini'].includes(id))endDialogue()
 if(page!==id)globalThis.scrollTo?.(0,0)
 page=id
 if(id!=='heart')globalThis.Heart?.close()
 if(!['town','park','clinic','shop'].includes(id))globalThis.Town?.close()
 document.querySelectorAll('main').forEach(m=>m.hidden=m.id!==id)
 $('nav').hidden=['gate','mini'].includes(id)||!P
 $('#brand').hidden=!$('nav').hidden&&innerWidth<440
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id))
 document.body.className=id==='mini'?'compact '+(floating?'float':location.hash.slice(1)):''
}
function selectPet(k,scroll){
 selected=k
 $('#chosen').textContent='함께할 친구 · '+E.species[k]
 tell('안녕! 나는 '+E.species[k]+'야. 나랑 같이 살래?')
 for(const n of document.querySelectorAll('[data-pet]'))n.setAttribute('aria-pressed',n.dataset.pet===k)
 if(scroll){
  const n=$('#reel [data-pet='+k+']')
  $('#reel').scrollLeft+=n.getBoundingClientRect().left+n.clientWidth/2-($('#reel').getBoundingClientRect().left+$('#reel').clientWidth/2)
 }
}
for(const [k,label] of Object.entries(E.species)){
 const b=button('',()=>selectPet(k,true),'pick'),dot=button('',()=>selectPet(k,true))
 b.dataset.pet=dot.dataset.pet=k
 b.setAttribute('aria-label',label);dot.setAttribute('aria-label',label)
 b.append(art(k,'baby'),el('b',label));dot.append(el('i'))
 $('#reel').append(b);$('#pager').append(dot)
}
$('#reel').onscroll=()=>{
 const box=$('#reel').getBoundingClientRect()
 const dist=n=>Math.abs(n.getBoundingClientRect().left+n.clientWidth/2-box.left-box.width/2)
 selectPet([...$('#reel').children].sort((a,b)=>dist(a)-dist(b))[0].dataset.pet)
}

function form(id,fn){
 const f=$(id)
 f.onsubmit=e=>{
  e.preventDefault()
  const b=f.querySelector('button:not([type=button])')
  if(b.disabled)return
  const values=[...f.querySelectorAll('input')].map(i=>i.value.trim())
  if(values.some(x=>!x))return notice('빈칸을 채워 주세요.')
  b.disabled=true
  run(async()=>{try{await fn(...values)}finally{b.disabled=false}})
 }
}
const labels={feed:'밥',play:'놀기',clean:'치우기',wash:'씻기',sleep:'재우기',wake:'깨우기',pet:'쓰다듬기',rest:'쓰다듬기'}
// 동물이 먼저 꺼내는 말. 첫날 안내와 잘 시간은 늘 보이고, 반가운 인사와 기념일은 그날 처음 2분만 보인다.
let nudged={},firstShown=''
function nudgeLine(){
 const n=lists.nudge
 if(!n?.say||!P)return ''
 if(['first','firstDone','bedSoon','restSoon'].includes(n.kind))return n.say
 const key=P.id+n.kind+(lists.days?.last||''),t=now()
 if(nudged.key!==key){
  let at=0;try{const old=JSON.parse(localStorage.getItem('nudge')||'{}');if(old.key===key)at=old.at}catch{}
  nudged={key,at:at||t};if(!at)try{localStorage.setItem('nudge',JSON.stringify(nudged))}catch{}
 }
 return t-nudged.at<120000?n.say:''
}
function speakLine(q){
 const w=E.want(q,now())
 return speech||nudgeLine()||begLine(q)||w.say
}
// 먹고 싶은 간식: 가끔 하나가 떠오르고, 조금 지나면 조른다. "다음에"를 누르면 그때는 더 조르지 않는다.
let hushed='',begs=Math.floor(Math.random()*6)
const wish=q=>{const c=session||lists.nudge?.kind==='first'?null:globalThis.Items?.crave(q,now(),lists.craved);return c&&hushed!==q.id+c.slot?c:null}
const BEG=[n=>n+', 먹고 싶다…',n=>'아까부터 '+n+' 생각만 나!',n=>'킁킁, 어디서 '+n+' 냄새 안 나?'],PLEAD=[n=>n+'! '+n+'! 한 입만, 응?',n=>'발 동동! '+n+' 먹고 싶어!',n=>n+' 주면 꼬옥 안아 줄게!',n=>'꿈에도 '+n+' 나왔단 말이야!',n=>'딱 하나만! '+n+' 하나만!']
function begLine(q){
 const c=wish(q);if(!c)return ''
 const l=c.late?PLEAD:BEG;return l[begs%l.length](Items.of(c.id).name)
}
function wishView(q){
 const c=wish(q),box=$('#wish');box.hidden=!c;if(!c)return
 const it=Items.of(c.id);box.classList.toggle('late',c.late);box.setAttribute('aria-label',it.name+' 먹고 싶대요. 간식 주기')
 if(box.dataset.id!==c.id){box.dataset.id=c.id;const i=el('img');i.alt='';i.src=Items.img(c.id);box.replaceChildren(i)}
}
// 가방의 간식을 먹인다. 없으면 먼저 산다.
async function snack(it,buy){
 if(P.sleeping||napNow(P))await save('care',{action:'wake'})
 const want=wish(E.tick(P,now()))?.id===it.id
 if(buy)await save('shop',{op:'buy',id:it.id})
 await save('shop',{op:'feed',id:it.id});ateSnack(it,want)
}
function ateSnack(it,want){
 speech=told=want?['이거야, 이거! '+it.name+' 최고!','와아! 먹고 싶던 '+it.name+'! 고마워!'][begs++%2]:['냠냠! ','우와! ','최고야! '][Math.floor(Math.random()*3)]+it.name+' 정말 맛있다!'
 location.hash='home';route();if($('#sound').checked&&!session)say(speech).catch(()=>{});else mime(speech)
 setTimeout(()=>{globalThis.Film?.care(lookOf(P),'feed','간식');hearts()},400)
}
const snackPic=(it,label,fn,cls)=>{const b=button('',fn,'snackPick'+(cls?' '+cls:'')),i=el('img');i.alt='';i.src=Items.img(it.id);b.append(i,el('span',label));return b}
// 먹이기: 밥은 늘 공짜로 준다. 간식은 아이템샵에서 산 것만 가방에서 꺼내 준다.
function feedMenu(only){
 const d=$('dialog'),q=E.tick(P,now()),c=wish(q),want=c&&Items.of(c.id),bag=lists.bag||{},have=lists.credit?.n||0,go=fn=>()=>{d.close();return fn()}
 d.querySelector('h2').textContent=only&&want?want.name+', 먹고 싶대요!':'뭘 먹을까요?'
 d.querySelector('p').textContent=want&&!bag[want.id]&&have<want.price?'크레딧이 '+(want.price-have)+' 모자라요. 게임을 하면 모을 수 있어요.':''
 const list=[]
 if(!only)list.push(button('밥 주기',go(()=>care('feed','밥')),'primary'))
 if(want&&bag[want.id])list.push(snackPic(want,want.name+' 주기',go(()=>snack(want)),'wanted'))
 else if(want&&have>=want.price)list.push(snackPic(want,want.name+' 사 주기 · '+want.price+' 크레딧',go(()=>snack(want,true)),'wanted'))
 if(!only)for(const id of Object.keys(bag)){const it=Items.of(id);if(it&&bag[id]>0&&id!==want?.id)list.push(snackPic(it,it.name+' · '+bag[id]+'개',go(()=>snack(it))))}
 list.push(button('간식 사러 가기',go(()=>{globalThis.Town?.tab('food');location.hash='shop'})))
 list.push(only&&c?button('다음에',go(()=>{hushed=q.id+c.slot;speech='알았어! 다음에 꼭이야.';route()})):button('취소',()=>d.close()))
 d.querySelector('div').replaceChildren(...list);d.showModal()
}
const iga=w=>w+((w.charCodeAt(w.length-1)-44032)%28>0?'이가':'가')
// 사는 곳 시계로 읽은 시각: "아침 7시". 날이 바뀌면 "내일 아침 7시".
function clockAt(t,tz=540){
 const d=new Date(t+tz*6e4),h=d.getUTCHours(),m=d.getUTCMinutes(),next=d.toISOString().slice(0,10)!==new Date(now()+tz*6e4).toISOString().slice(0,10)
 return (next?'내일 ':'')+(h<5?'새벽 ':h<12?'아침 ':h<18?'낮 ':'저녁 ')+(h%12||12)+'시'+(m?' '+m+'분':'')
}
// 약속한 시간에 잠든 동안인가(일어날 시각이 지났으면 아니다).
const napNow=q=>!q.passed&&q.napping&&lists.nap?.until>now()?lists.nap:null
const gameNames=()=>Object.fromEntries([...(globalThis.Games?.list||[])].map(([id,v])=>[id,v.name]))
const petCard=(p,t)=>({id:p.id,species:p.species,owner:p.owner,stage:E.stageOf(p,t),tz:p.tz??540,area:p.area,games:gameNames()})
// 말놀이 단추: AI 없이 정해진 말로 답하는 집에서 끝말잇기·수수께끼·이야기 짓기를 바로 시작한다.
function chips(){
 const kind=lists.playing,mode=lists.playMode,plain=!!lists.kin&&!lists.base?.on&&!(lists.friends||[]).length
 $('#chips').hidden=!kind&&!plain
 if(!kind&&!plain)return
 const list=kind==='chain'?[['힌트','힌트'],['그만','그만하기']]:kind==='story'?[['끝','이야기 끝내기'],['그만','그만하기']]:
  kind==='riddle'?[...({more:[['하나 더','하나 더']],guess:[['딩동댕','딩동댕! 맞았어']],pose:[]})[mode]||[['힌트','힌트'],['답 알려 줘','답 알려 줘']],['그만','그만하기']]:
  [['끝말잇기 하자','끝말잇기'],['수수께끼 내 줘','수수께끼'],['이야기 지어 보자','이야기 짓기']]
 $('#chips').replaceChildren(...list.map(([say,label])=>button(label,()=>chat(say,false))))
}
// 사는 곳의 계절과 시각에 맞춰 방과 마당을 꾸민다. 시간대가 바뀌었으면(이사·여행) 서버에도 한 번 알린다.
let zoned=''
function scenery(q,t){
 if(!globalThis.World)return
 const z=World.here(),me={...q,...z}
 World.dress(t,me)
 for(const n of ['#scene','#yard'])$(n).classList.toggle('night',E.part(t,me)==='night')
 if(zoned!==z.tz+z.area&&[P,...(lists.family||[])].some(p=>p&&!p.passed&&(p.tz!==z.tz||p.area!==z.area))){zoned=z.tz+z.area;api('zone',z).then(sync).catch(()=>{zoned=''})}
}
// 나이에 맞는 모습: 아기는 dog, 자라면 dog_teen·dog_adult·dog_old
const lookOf=p=>globalThis.Grow?.look(p.species,E.stageOf(p,now()))||p.species
let gauge={}
// 첫날 안내의 단추를 누르면 그 일을 바로 한다.
function firstGo(k){
 if(k==='feed')return care('feed')
 if(k==='game'){location.hash='games';return}
 $('#words').scrollIntoView?.({block:'center'});$('#words').focus()
}
function home(q){
 const t=now(),stage=E.stageOf(q,t),touch=$('#touch'),live=globalThis.Film?.has(q.species),shape=lookOf(q),key=q.id+q.species+(live?'live':'')+stage+(live&&globalThis.Wear?.key(q.species)||'')
 globalThis.Film?.sleep(q.sleeping||!!q.rest);globalThis.Film?.sulk(q.sulking);$('#cloud').hidden=!q.sulking
 if(touch.dataset.key!==key){
  touch.dataset.key=key
  touch.replaceChildren(live?Film.make(shape,shape!==q.species?48:Film.picture(q.species,'idle')?.time?53:{baby:46,teen:50}[stage]||54):art(q.species,stage))

 }
 $('#scene').classList.toggle('asleep',q.sleeping);globalThis.Town?.room($('#scene'),lists.room);$('#scene').classList.toggle('hatted',!!lists.wear?.[q.id]?.hat)
 $('#scene').classList.toggle('dim',q.sleeping||E.night(t,q.tz));scenery(q,t)
 $('#speech').textContent=speakLine(q);tell($('#speech').textContent);wishView(q)
 $('#identity strong').textContent=q.name
 // 키우는 대로 생긴 별명이 있으면 나이 옆에 적는다.
 const nick=E.nicks(lists.tally?.[q.id])[0]?.name
 $('#identity span').textContent=Math.floor(E.ageOf(q,t))+'살 · 태어난 지 '+Math.floor((t-q.bornAt)/E.D)+'일'+(nick?' · '+nick:'')+(q.rest?' · 병원에서 쉬는 중':'')
 $('#peekGo').hidden=!globalThis.Peek
 $('#daily').hidden=q.farewellAt==null
 $('#daily').textContent=E.farewellDay(q,t)+'일째 · '+E.farewellLine(q,records('memory'),t)
 // 함께 논 날(하루 빠져도 줄지 않는다)과 지난 7일
 const dn=lists.days?.n||0,tz=q.tz??540
 globalThis.Rooms?.home($('#daycare'))
 $('#streak').hidden=!dn
 if(dn){
  const dots=el('span',null,'dots');let on=0
  for(let i=6;i>=0;i--){const day=new Date(t-i*864e5+tz*6e4).toISOString().slice(0,10),had=!!lists.log?.[day];if(had)on++;dots.append(el('i',null,(had?'on':'')+(i?'':' now')))}
  dots.setAttribute('role','img');dots.setAttribute('aria-label','지난 7일 가운데 '+on+'일 함께 놀았어요')
  $('#streak').replaceChildren(el('b','함께 논 날 '+dn+'일'),dots)
 }
 // 약속한 시간에 잠든 동물: 언제 일어나는지 알려 준다. 곧 잘 시간이면 미리 알려 준다.
 const nap=napNow(q),nudge=lists.nudge,soon=!nap&&['bedSoon','restSoon'].includes(nudge?.kind)
 $('#napBar').hidden=!nap&&!soon&&!q.rest
 $('#napBar').textContent=q.rest?'오래 배가 고파서 기운이 빠졌어요. '+clockAt(q.rest,tz)+'에 집에 와요. 밥을 주거나 쓰다듬거나 씻겨 주면 10분씩 빨리 나아요.':nap?(nap.why==='limit'?'오늘은 많이 놀아서 쉬고 있어요. ':'약속한 잘 시간이라 자고 있어요. ')+clockAt(nap.until,tz)+'에 일어나요. 깨우면 10분 동안 같이 놀 수 있어요.':soon?nudge.kind==='bedSoon'?nudge.min+'분 뒤에 잘 시간이에요.':'오늘 노는 시간이 '+nudge.min+'분 남았어요.':''
 // 첫날 안내: 밥 주기 → 말 걸기 → 게임 한 판
 const first=nudge?.kind==='first'?nudge.step:''
 $('#guideBox').hidden=!first
 if(first)$('#guideBox').replaceChildren(el('b','처음 만난 날이에요. 차례대로 해 봐요'),...[['feed','밥 주기'],['talk','말 걸기'],['game','게임 한 판']].map(([k,label],i)=>k===first?button((i+1)+' '+label,()=>firstGo(k),'now'):el('span',(lists.first?.[k]?'✓ ':(i+1)+' ')+label,lists.first?.[k]?'done':'')),button('안내 그만 보기',()=>save('first',{skip:true})))
 // 스무 살이 되면 환상의 동물로 변할지 고를 수 있다. 고르기 전까지 조용히 놓아둔다.
 const way=E.myth(q,t),ready=!!globalThis.Myth&&way.state==='ready'&&!q.sleeping&&!q.rest
 $('#evolve').hidden=!ready
 if(ready)$('#evolve').replaceChildren(el('b',q.name+'의 꿈'),el('span','이제 '+Myth.iga(way.name)+' 될 수 있어요.'),button('보러 가기',()=>evolve()))
 $('#words').classList.toggle('hint',first==='talk');$('nav a[href="#games"]').classList.toggle('hint',first==='game')
 // 한 걸음을 마치면 방금 한 말을 잠깐 보여 준 뒤 다음 걸음을 말해 준다.
 if(first!==firstShown){firstShown=first;if(first&&speech)setTimeout(()=>{if(lists.nudge?.step===first&&page==='home'&&!session&&!busy){speech='';route()}},4500)}
 $('#bars').replaceChildren()
 for(const [key,label] of Object.entries({food:'먹이',energy:'체력',hygiene:'청결',fun:'재미',love:'사랑'})){
  const box=el('label',label),meter=el('meter')
  meter.max=100;meter.value=q[key];box.dataset.key=key
  const up=gauge.id===q.bornAt?Math.round(q[key]-gauge[key]):0
  box.append(meter,el('b',String(Math.round(q[key]))));if(up>=2)box.append(el('i','+'+up,'plus'));$('#bars').append(box)
 }
 gauge={id:q.bornAt,food:q.food,energy:q.energy,hygiene:q.hygiene,fun:q.fun,love:q.love}
 $('#care').replaceChildren()
 for(const k of ['feed','play','clean','wash',q.sleeping?'wake':'sleep','pet']){
  const b=button(labels[k],()=>choose(k))
  // 자는 동안에도 단추는 모두 눌린다(먼저 깨운 뒤 한다). 첫날에는 다음에 누를 단추가 반짝인다.
  b.classList.toggle('hint',first==='feed'&&k==='feed')
  b.prepend(icon(k));$('#care').append(b)
 }
 $('#mess').replaceChildren()
 for(let i=0;i<q.poop;i++){
  const b=button('',()=>care('clean'))
  b.setAttribute('aria-label','똥 치우기');b.append(icon('poop'));$('#mess').append(b)
 }
}
// 환상의 동물 고르기. look이면 저장하지 않고 변하는 장면만 본다.
function evolve(look){
 const pet={species:P.species,name:P.name}
 silence();Myth.open(pet,{look,choose:to=>save('evolve',{to}),done:()=>{if($('#sound').checked)globalThis.Games?.ding()}})
}
function choose(k){
 // 병원에서는 밥도 간식을 고르지 않고 바로 먹여 준다.
 if(P.rest)return care(k)
 if(k==='feed')return feedMenu()
 const options={play:['개인기','공놀이','간지럼','산책','게임']}[k]
 if(!options)return care(k)
 const d=$('dialog')
 d.querySelector('h2').textContent='어떻게 놀까요?'
 d.querySelector('p').textContent=''
 d.querySelector('div').replaceChildren(...options.map(type=>button(type,()=>{d.close();if(type==='게임'){location.hash='games';return}if(type==='산책'&&globalThis.World)return stroll();return care(k,type)},'primary')),button('취소',()=>d.close()))
 d.showModal()
}
// 산책 갈 곳 고르기: 다녀오면 그곳에서 찍은 사진이 사진첩에 남는다.
function stroll(){
 const d=$('dialog:not(#photo)'),got=lists.photos||{},go=place=>{d.close();return walk(place)}
 d.querySelector('h2').textContent='어디로 갈까요?';d.querySelector('p').textContent=''
 const grid=el('div',null,'shots')
 for(const [p,label] of Object.entries(World.places)){
  const b=button('',()=>go(p),'shot'),img=el('img');img.alt='';img.src='img/place_'+p+'.webp'
  b.append(img,el('span',label+(got[P.species+'_'+p]?' ✓':'')));grid.append(b)
 }
 d.querySelector('div').replaceChildren(grid,button('우리 집 마당',()=>go('')),button('취소',()=>d.close()))
 d.showModal()
}
async function walk(place){
 const pet=P
 globalThis.Film?.go(place);await care('play','산책')
 if(!place)return
 await api('photo',{place});lists.photos={...lists.photos,[pet.species+'_'+place]:now()}
 setTimeout(()=>{if(P?.id===pet.id&&page==='home'&&!session&&!$('dialog[open]')){World.open(pet.species,place,pet.name);hearts()}},10600)
}
if(globalThis.World)World.onwalk=place=>{location.hash='home';run(()=>walk(place))}
// 어른이 되면 가끔 상상 구름이 떠오른다. 처음은 화면을 연 지 1분쯤 뒤, 그다음은 3~5분에 한 번.
let dreamAt=Date.now()+50000,dreams=Math.floor(Math.random()*4)
function dreaming(){
 const d=globalThis.Myth&&Date.now()>=dreamAt&&E.dream(P,now(),dreams)
 if(!d)return false
 dreamAt=Date.now()+180000+Math.random()*120000;dreams++
 Myth.cloud($('#scene'),P.species,d.k);$('#speech').textContent=d.say;tell(d.say);return true
}
// 가만히 두어도 가끔 개인기를 부리거나 계절 이야기를 꺼낸다.
let idleAt=Date.now()+20000
setInterval(()=>{
 if(document.hidden||page!=='home'||!P||session||P.sleeping||P.rest||Date.now()<idleAt||$('dialog[open]'))return
 idleAt=Date.now()+25000+Math.random()*25000
 if(dreaming())return
 // 먹고 싶은 간식이 있으면 가끔 몸을 흔들며 조른다.
 const q=E.tick(P,now()),c=wish(q)
 if(c&&Math.random()<(c.late?.6:.35)){begs++;speech='';$('#speech').textContent=begLine(q);tell($('#speech').textContent);wishView(q);globalThis.Film?.show(lookOf(P))||animate('jump');$('#wish').classList.remove('beg');void $('#wish').offsetWidth;$('#wish').classList.add('beg');return}
 if(!globalThis.Film?.show(lookOf(P))||!globalThis.World||E.tick(P,now()).sulking||Math.random()<.5)return
 $('#speech').textContent=World.line(now(),{...P,...World.here()})
},3000)
function animate(act){
 if(globalThis.Film?.has(P?.species))return
 const n=$('#touch')
 n.style.animation='none'
 void n.offsetWidth
 if(act&&act!=='none')n.style.animation=act+' .8s ease-in-out'
}
$('#touch').onclick=()=>run(()=>care('pet'))
// 들여다보기: 멀리서 → 가까이 → 얼굴 → 마음속(별명, 같이 한 일, 자라는 길)
$('#peekGo').onclick=()=>run(()=>{if(session)endDialogue();globalThis.Peek?.open(P,{tally:lists.tally?.[P.id],days:lists.days?.n||0,back:$('#peekGo')})})


function learned(){
 globalThis.World?.album($('#album'),P,lists.photos)
 // 그림일기와 같이 지은 이야기
 const D=globalThis.Diary
 $('#diary').hidden=!D
 if(D)D.show($('#diaryList'),petCard(P,now()),lists.log||{},now())
 $('#tales').hidden=!lists.tales?.length
 $('#taleList').replaceChildren(...(lists.tales||[]).map(m=>{
  const row=el('div',null,'item');row.append(el('span',m.text),button('지우기',()=>ask('이야기를 지울까요?',m.text.slice(0,80),'지우기',()=>save('memory',{tale:m.id})),'danger'));return row
 }))
 const asking=(lists.asks||[]).filter(a=>a.what==='link')
 $('#commandNote').textContent=young()?'엄마 아빠가 허락하면 만들어져요.'+(asking.length?' 지금 허락을 기다리는 것: '+asking.map(a=>a.text).join(', '):''):''
 const box=$('#learned')
 $('#storyTitle').textContent=P.name+((P.name.charCodeAt(P.name.length-1)-44032)%28?'이가':'가')+' 기억하는 이야기'
 box.replaceChildren()
 // 들려준 앞일: 그날이 지나면 한 번 물어보고 잊는다. 미리 지울 수도 있다.
 if(lists.later?.length){
  box.append(el('h2','나중에 물어볼 이야기'))
  for(const m of lists.later){const row=el('div',null,'item');row.append(el('span',Number(m.day.slice(5,7))+'월 '+Number(m.day.slice(8))+'일 · '+m.what),button('지우기',()=>save('memory',{later:m.id}),'danger'));box.append(row)}
 }
 for(const [k,label] of Object.entries({fact:'나에 대해 아는 것',moment:'함께한 날들',command:'말로 여는 사이트'})){
  const a=records('memory').filter(m=>m.kind===k)
  if(k==='command'&&!a.length)continue
  box.append(el('h2',label))
  if(!a.length)box.append(el('p','아직 기록이 없어요.'))
  for(const m of a){
   const row=el('div',null,'item')
   row.append(el('span',m.text))
   if(k==='command'&&safe(m.url))row.append(link(m.url,'열기'))
   if(k==='moment')row.append(el('time',new Date(m.at).toLocaleDateString('ko-KR')))
   row.append(button('지우기',()=>ask('기록을 지울까요?',m.text,'지우기',()=>save('memory',{id:m.id})),'danger'))
   box.append(row)
  }
 }
}
function preview(){
 const age=Number($('#age').value),t=now()
 const days=age<=10?age*3:age<=20?30+(age-10)*7.5:age<=30?105+(age-20)*73:835-3650*Math.log((40-age)/10)
 const q=E.create(P.species,P.name,P.owner,t-Math.ceil(days*E.D))
 q.persona=P.persona; q.myth=P.myth; q.lastAt=t
 const pic=el('div',null,'preview')
 pic.append(art(q.species,E.stageOf(q,t)))
 $('#example').replaceChildren(el('h3',age+'살 · '+E.voiceOf(q,t)),el('p',E.want(q,t).say),pic)
}
$('#age').oninput=preview
function memorial(){
 const box=$('#memorial'),q=E.tick(P,now()),all=[...(lists.memorial||[])]
 box.replaceChildren(el('h1','AI 추모관'),el('p','함께한 날들을 이곳에 고이 간직해요.'))
 if(q.passed&&!all.some(m=>m.id===q.id)){
  if(!lists.memory||!lists.memorial){box.append(el('p','추억을 모으고 있어요.'));return}
  all.unshift({id:q.id,name:q.name,species:q.species,myth:q.myth==='on',at:q.lastAt,bornAt:q.bornAt,moments:records('memory').filter(m=>m.kind==='moment').map(m=>m.text)})
 }
 if(!all.length)box.append(el('p','아직 떠난 친구가 없어요.'))
 for(const m of all){
  const a=el('article'),pic=el('div',null,'portrait')
  pic.append(art(m.species,m.myth?'myth':'old'))
  a.append(pic,el('h2',m.name),el('p','함께한 '+Math.floor((m.at-m.bornAt)/E.D)+'일'))
  for(const line of m.moments)a.append(el('p',line))
  a.append(el('h3','마지막 편지'),m.letter?el('blockquote',m.letter):opening.has(m.id)?el('p','편지를 펼치고 있어요…'):button('편지 열기',()=>openLetter(m)))
  box.append(a)
 }
 if(q.passed)box.append(button('새 친구 맞이하기',async()=>{
  adopting=true;$('#intro').reset();show('join')
 },'primary'))
 if(floating)box.prepend(button('집으로',backHome))
}
function backHome(){
 location.hash='home'
}
function mini(q){
 const box=$('#mini'),w=E.want(q,now()),pic=globalThis.Film?.has(q.species)?Film.make(lookOf(q),92/Math.max(1,globalThis.Grow?.meta(lookOf(q))?.k||1)):art(q.species,E.stageOf(q,now()),floating||location.hash==='#glass')
 box.onclick=null
 if(floating)box.replaceChildren(el('p',w.say,'bubble'),pic,button('집으로',backHome))
 else if(location.hash==='#glass'){box.replaceChildren(pic,el('p',w.say));box.onclick=backHome}
 else{
  const controls=el('div',null,'row')
  controls.append(button(labels[w.key],()=>care(w.key==='rest'?'pet':w.key),'primary'),button('집',backHome))
  const short={feed:'배고파',play:'같이 놀자',wash:'목욕할래',clean:'치워 줘',pet:'안아 줘',sleep:'졸려',wake:'잘 잤어',rest:'조금 더 잘래'}
  box.replaceChildren(pic,el('p',short[w.key]),controls)
 }
}
let miming,told=''
let session=0,serial=0,recognizer,context,playback,actual='',quiet=0
let P,lists={},page,selected,speech='',adopting=false,etag='',pip,busy=false,napTold=''
const floating=false,opening=new Set(),records=k=>lists[k]||[]
async function openLetter(m){
 if(opening.has(m.id))return
 opening.add(m.id);memorial()
 try{await save('letter',{id:m.id})}finally{opening.delete(m.id);if(page==='memorial')memorial()}
}
const click=(id,fn)=>$(id).onclick=()=>run(fn)
let lost=false
// 답이 오지 않는 연결은 기다리다 놓아준다. 그래야 다시 말을 걸 수 있다.
const late=path=>globalThis.AbortSignal?.timeout?.(path==='study'?240000:path==='lesson'?120000:['talk','connect','models'].includes(path)?75000:30000)
async function api(path,data){
 const r=await fetch(API+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:late(path)}:{headers:path==='state'&&etag?{'If-None-Match':etag}:{},signal:late(path)})
 if(r.status===304)return
 if(r.status===401){
  if(P){pip?.close();location.reload();fail('기기 연결이 끊겼어요.')}
  P=null;lists={};etag='';speech='';pip?.close();show('join')
  if(path==='state'){const home=await r.json().catch(()=>({}));pact(home);firstChoice((!guest||home.adult===true)&&!home.base,home.share===true);return}
 }
 const value=await r.json()
 if(!r.ok)fail(value.error)
 if(path==='state')value.tag=r.headers.get('etag')
 return value
}
// 들어오기 전에 개인정보 안내를 읽고 동의한다. 만 14세 미만은 보호자가 적고, 전화로 확인해야 열린다.
let agreed=0,pactOn='',pactTimer
const PRIVACY='https://www.smct00.co.kr/pet/privacy.html'
const PACT=child=>[
 ['무엇을',(child?'아이 이름(초대한 분이 적은 것), 부르는 이름, 고른 성별, 동물과 나눈 말, 들려준 이야기, 게임·돌봄 기록, 시간대. 보호자 이름과 전화번호':'부르는 이름, 고른 성별, 동물과 나눈 말, 들려준 이야기, 게임·돌봄 기록, 시간대')],
 ['왜','동물이 기억하고 대답하고, 여러 기기에서 이어서 키우려고'],
 ['언제까지','그만둘 때까지. 그만두면 지워요.'],
 ['누가 보나요',child?'이 집에서 부모로 정한 어른이 대화를 볼 수 있어요. 힘든 말을 하면 그 어른이나 초대한 분께 알려요.':'같은 집 사람은 공원에서 한 말을 봐요. 만 14~17세는 부모로 정한 어른이 대화도 볼 수 있어요.'],
 ['어디에','미국 회사 클라우드플레어의 서버에 잠가서 보관해요.'],
 ['동의하지 않으면','앱을 쓸 수 없어요. 다른 불이익은 없고, 시작한 뒤에도 언제든 거둘 수 있어요.']]
function pact(home){
 const k=home.need||'',box=$('#pact')
 if(!guest||!k||k==='self'&&agreed===home.terms){box.hidden=true;$('#join').classList.remove('pacting');pactOn='';clearInterval(pactTimer);return}
 if(pactOn===k)return
 pactOn=k;box.hidden=false;$('#join').classList.add('pacting')
 clearInterval(pactTimer)
 if(k==='wait'){
  box.replaceChildren(el('h1','보호자의 동의가 전해졌어요'),el('p','초대한 분이 보호자께 전화로 확인하면 저절로 열려요. 조금만 기다려 주세요.'),el('p','닷새 안에 확인하지 못하면 적은 이름과 전화번호는 지워요.'),button('다시 적기',()=>{pactOn='';pact({...home,need:'guardian'})}))
  pactTimer=setInterval(()=>{if(!document.hidden&&pactOn==='wait')sync().catch(()=>{})},10000)
  return
 }
 const child=k==='guardian',list=el('dl'),f=el('form',null,'terms')
 for(const [a,b] of PACT(child))list.append(el('dt',a),el('dd',b))
 const tick=text=>{const l=el('label',null,'tick'),i=el('input');i.type='checkbox';i.required=true;l.append(i,el('span',text));return l}
 const field=(label,more)=>{const l=el('label',label,'pactField'),i=el('input');Object.assign(i,{required:true,...more});l.append(i);return [l,i]}
 const full=el('a','개인정보 처리방침 모두 보기');full.href=PRIVACY;full.target='_blank';full.rel='noopener'
 f.append(list,full)
 const [n,name]=field('보호자 이름',{maxLength:20,autocomplete:'name'}),[p,phone]=field('보호자 휴대폰 번호',{type:'tel',inputMode:'tel',maxLength:14,placeholder:'010-0000-0000',autocomplete:'tel'})
 const r=el('label','아이와의 관계','pactField'),rel=el('select');rel.append(...['부모','조부모','그 밖의 법정대리인'].map(v=>new Option(v,v)));r.append(rel)
 if(child)f.append(n,p,r)
 f.append(tick(child?'나는 이 아이의 법정대리인이고, 위와 같이 아이와 나의 개인정보를 모으고 쓰는 데 동의해요.':'나는 만 14세 이상이고, 위와 같이 개인정보를 모으고 쓰는 데 동의해요.'),tick('동물의 말과 영상은 AI가 만들었고, 사람이 아니며 틀릴 수 있다는 것을 알았어요.'),el('button',child?'동의하고 확인 전화 받기':'동의하고 시작하기','primary'))
 f.onsubmit=e=>{e.preventDefault();run(async()=>{
  if(child){await api('guard',{name:name.value,phone:phone.value,rel:rel.value,agree:home.terms});pactOn='';pact({...home,need:'wait'})}
  else{agreed=home.terms;pact(home)}
  scrollTo(0,0)
 })}
 box.replaceChildren(el('h1',child?'보호자께 보여 주세요':'시작하기 전에 읽어 주세요'),el('p',child?'이 앱은 엄마 아빠 같은 보호자가 허락해야 시작할 수 있어요. 여기부터는 보호자가 읽고 적어 주세요.':'천지창조가 무엇을 모으고 어떻게 쓰는지 알려 드려요.'),f)
}
// 처음 태어날 때 고르는 AI. 어린이의 집에는 띄우지 않는다.
function firstChoice(adult,share){
 $('#pickAI').hidden=$('#pickNote').hidden=!adult
 if(!adult||$('#firstAI').options.length)return
 const list=[...(share?[['share','초대한 사람의 제미나이 같이 쓰기']]:[]),['openrouter','로그인으로 연결 (무료 AI 모음 · 오픈라우터)'],['gemini','제미나이 (내 열쇠)'],['openai','챗GPT (내 열쇠 · 유료)'],['anthropic','클로드 (내 열쇠 · 유료)'],['groq','그록 (내 열쇠)'],['','나중에 고르기']]
 $('#firstAI').replaceChildren(...list.map(([v,n])=>new Option(n,v)))
 const note=()=>{const v=$('#firstAI').value;$('#pickNote').textContent=v==='share'?'하루 40번까지 바로 이야기할 수 있어요.':v==='openrouter'?'태어나면 로그인 화면이 열려요. 구글 계정으로도 들어갈 수 있고, 무료로 하루 50번이에요.':v?'태어나면 열쇠를 넣는 곳이 열려요.':'AI가 없으면 간단한 말만 해요.'}
 $('#firstAI').onchange=note;note()
}
async function linkFirst(){
 const v=$('#pickAI').hidden?'':$('#firstAI').value
 $('#pickAI').hidden=$('#pickNote').hidden=true
 if(v==='openrouter')return login()
 if(!v||v==='share')return
 location.hash='friends';route();connect(v)
}
// 로그인으로 연결: 열쇠를 복사하지 않고, 로그인하고 돌아오면 바로 이어진다.
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
async function login(){
 if(!await consent('openrouter'))return notice('연결하지 않았어요.')
 const verifier=b64(crypto.getRandomValues(new Uint8Array(48))),state=b64(crypto.getRandomValues(new Uint8Array(16)))
 localStorage.setItem('ailogin',JSON.stringify({verifier,state,at:now(),agree:lists.agree}))
 const back=(away?location.origin:'http://localhost:'+location.port)+location.pathname
 location.assign('https://openrouter.ai/auth?'+new URLSearchParams({callback_url:back,code_challenge:b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))),code_challenge_method:'S256',state,key_label:'천지창조'}))
}
async function loggedIn(q){
 const saved=JSON.parse(localStorage.getItem('ailogin')||'{}');localStorage.removeItem('ailogin')
 if(!P||!saved.state||saved.state!==q.get('state')||now()-saved.at>600000)return notice('로그인을 확인하지 못했어요. AI 화면에서 다시 눌러 주세요.')
 notice('AI를 잇고 있어요. 30초쯤 걸려요.')
 await save('connect',{id:'openrouter',code:q.get('code'),verifier:saved.verifier,quick:true,agree:saved.agree})
 notice('연결됐어요! 이제 말을 걸어 보세요.')
}
let liveId=null
async function sync(){
 const s=await api('state')
 if(!s||s.pet.id===P?.id&&s.rev<lists.rev)return
 if(P?.id!==s.pet.id){speech='';actual='';if(P)endDialogue()}
 // 부모가 동물이 되어 한 말은 도착하는 대로 아이에게 들려준다.
 const live=s.chat.findLast(c=>c.live),heard=liveId;liveId=live?.id||''
 lists=s;P=s.pet;etag=s.tag
 const arrived=live&&heard!==null&&heard!==live.id
 if(arrived)speech=told=live.text
 route()
 if(arrived&&$('#sound').checked&&!session)say(speech).catch(()=>{});else if(arrived)mime(speech)
}
async function save(path,data={}){
 const result=await api(path,data)
 await sync()
 return result
}
// 화면이 바뀔 때마다 돌아다니는 아이에게 알려 준다.
function route(){
 draw()
 globalThis.Roam?.set({species:P?lookOf(P):'',page,busy:!P||adopting||away===false&&innerWidth>1100||!!session||P.sleeping||!!P.rest||P.passed||['join','gate','mini','family','memorial','kids','games','shop','heart','town','park','clinic'].includes(page)})
}
function draw(){
 if(!P||adopting){show('join');return}
 if(guest){$('nav a[href="#friends"]').hidden=!lists.kin?.adult;if(!lists.kin?.adult)for(const o of document.querySelectorAll('option[value=tease]'))o.remove()}
 globalThis.Wear?.set(Object.fromEntries([P,...(lists.family||[])].filter(Boolean).map(p=>[p.species,lists.wear?.[p.id]||{}])))
 $('#quitBox').hidden=!lists.kin
 if(lists.kin){const kid=!lists.kin.adult&&!lists.kin.teen;$('#quitBox p').textContent=kid?'그만두고 싶으면 알려 주세요. 보호자와 이야기한 다음에 자료를 지워요.':'동의를 거두고 그만두면 동물과 대화, 기억이 모두 지워져요.';$('#quit').textContent=kid?'그만두고 싶어요':'그만두고 모두 지우기'}
 $('#kidsTab').hidden=!lists.parent;$('#noAI').hidden=!lists.kin?.adult||lists.friends.length>0||!!lists.base?.on;$('#together').hidden=!lists.kin||lists.kin.adult;$('#appleTip').hidden=!apple||installed
 activity(Object.entries(lists.calling||{}).filter(([,end])=>end>now()).map(([id])=>id))
 $('#homePersona').value=$('#setupPersona').value=P.persona||'auto'
 const q=E.tick(P,now()),hash=/^#in=/.test(location.hash)?'setup':location.hash.slice(1)
 // 약속한 시간에 잠든 동안에는 마당·게임·공부를 쉬고 집을 보여 준다.
 const resting=!!napNow(q)&&['family','games','shop','memory','town','park'].includes(hash)
 if(resting&&napTold!==hash)notice(iga(P.name)+' 자고 있어요. 일어나면 같이 해요.')
 napTold=resting?hash:''
 if(q.passed&&!['setup','family'].includes(hash)||hash==='memorial'){show('memorial');memorial();return}
 if(['watch','glass'].includes(hash)){show('mini');mini(q);return}
 if(hash==='family'&&!resting){show(hash);family(q);return}
 if(hash==='games'&&!resting){show(hash);gameList();return}
 if(hash==='heart'){show(hash);Heart.open($('#heart'),{talk:true,api,run,look:()=>lookOf(P),after:sync,ding:()=>{if($('#sound').checked)globalThis.Games?.ding()}});return}
 if(['town','park','clinic','shop'].includes(hash)&&!(resting&&hash!=='clinic')){show(hash);Town.open(hash);return}
 if(hash==='kids'&&lists.parent){show(hash);run(kids);return}
 if(hash==='memory'&&!resting){show(hash);globalThis.Learn?.show();book();return}
 if(hash==='story'){show(hash);learned();return}
 if(hash==='friends'&&(!guest||lists.kin?.adult)){show(hash);friends();return}
 if(hash==='setup'){show(hash);setup(q);$('#apple').hidden=!apple||installed;$('#outside').hidden=!droid;$('#outside .call').href=outside(q);if(droid&&!look)api('lookKey',{}).then(r=>{look=r.look;$('#outside .call').href=outside(P)}).catch(()=>{});return}
 show('home');home(q);historyView();chips()
}
// 안드로이드에서는 바탕화면 앱에 아이의 종류와 이름만 건넨다. 앱이 없으면 받는 곳으로 간다.
const inKakao=/KAKAOTALK/i.test(navigator.userAgent||'')
// 입장표는 #이 아니라 ? 뒤에 붙인다: 카톡이 사파리로 넘길 때 #이 깨져 회사 첫 화면이 열렸다(2026-12-24).
const pass=String(location.href).match(/[#?&]in=([a-f0-9]{64})(?![a-f0-9])/)?.[1],entry=token=>location.origin+location.pathname+(token?'?in='+token:'')
const openOut=(address=entry(pass))=>{location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(address)}
const droid=away&&/Android/i.test(navigator.userAgent||'')
// 아이패드는 스스로를 맥이라고 말해서 손가락 화면인지도 본다.
const apple=away&&(/iPhone|iPad|iPod/i.test(navigator.userAgent||'')||/Macintosh/.test(navigator.userAgent||'')&&navigator.maxTouchPoints>1),installed=navigator.standalone===true
// 홈 화면 앱이 지금 주소(연결 표가 붙은)로 열리도록 시작 주소를 정해 둔 파일은 다른 기기에만 붙인다.
if(!(apple&&guest)){const l=el('link');l.rel='manifest';l.href='manifest.webmanifest';document.head?.append(l)}
// 아이폰 화면에 넣기: 주소에 입장표가 붙은 채로 넣어야 새 앱에서 같은 친구가 나온다.
let putDone
async function put(){
 // 사파리 27부터 공유는 주소 왼쪽 세 줄(≡) 안에 있다. 26은 오른쪽 점 세 개, 아이패드는 위쪽에 바로 있다.
 const ua=navigator.userAgent||'',phone=/iPhone|iPod/i.test(ua),lines=+(ua.match(/Version\/(\d+)/)?.[1]||27)>=27
 $('#putMenu').hidden=!phone;$('#putMenu i').textContent=lines?'≡':'⋯'
 $('#putMenu b').textContent=lines?'세 줄':'점 세 개 버튼'
 $('#putMenu small').textContent=lines?'화면 아래 주소 바로 왼쪽에 있어요.':'화면 아래 주소 오른쪽에 있어요.'
 $('#putWhere').textContent=phone?'이 그림이 화면 아래에 바로 보이면 그걸 눌러도 돼요.':'화면 위쪽에 있어요.'
 let address=entry()
 if(guest){
  const token=new URL((await api('link',{app:true})).link).searchParams.get('in')
  address=entry(token)
  // 카톡 안에는 홈 화면에 넣는 단추가 없다. 사파리로 옮겨서 이어 간다.
  if(inKakao)return openOut(address)
  // 사파리를 새로 고쳐도 새 앱이 쓸 표를 먼저 써 버리지 않게 적어 둔다.
  try{localStorage.setItem('given',token)}catch{}
  history.replaceState(null,'','?in='+token)
 }
 $('#appleCopy').hidden=!guest;$('#appleCopy input').value=address
 $('#put').hidden=false
 return new Promise(done=>{putDone=done})
}
click('#appleGo',()=>put());click('#appleTip',()=>put())
click('#putStay',()=>{$('#put').hidden=true;try{localStorage.setItem('stay','1')}catch{};history.replaceState(null,'',location.pathname);if(P)route();putDone?.()})
click('#appleCopy button',()=>navigator.clipboard.writeText($('#appleCopy input').value).then(()=>notice('복사했어요.')))
let look=''
const outside=m=>'intent://pet?species='+encodeURIComponent(m.species)+'&name='+encodeURIComponent(m.name)+(guest?'':'&ceo=1')+(look?'&look='+look:'')+'#Intent;scheme=cheonji;package=kr.co.smct.cheonji;S.browser_fallback_url='+encodeURIComponent(location.origin+location.pathname+'#setup')+';end'
let kid
function family(q){
 const t=now(),all=[...(q.passed?[]:[q]),...(lists.family||[]).filter(p=>!p.passed)].map(p=>({id:p.id,home:!!p.home,asleep:!!(p.sleeping||p.rest),sulking:!!E.tick(p,t).sulking,name:p.name,species:p.species,stage:E.stageOf(p,t),age:Math.floor(E.ageOf(p,t))}))
 all.sort((a,b)=>a.id<b.id?-1:1)
 scenery(q,t)
 const out=all.filter(m=>!m.home),inside=all.filter(m=>m.home)
 globalThis.Yard?.show($('#yard'),out,id=>{kid=id;family(E.tick(P,now()))})
 $('#allHome').hidden=!out.some(m=>m.id!==P.id)
 $('#atHome').hidden=!inside.length
 $('#atHome').querySelector('div').replaceChildren(...inside.map(m=>button(m.name,()=>save('house',{id:m.id,home:false}))),...(inside.length>1?[button('모두 부르기',()=>save('house',{home:false}),'primary')]:[]))
 const m=out.find(m=>m.id===kid),box=$('#chosenKid')
 box.hidden=!m
 $('#oneHome').hidden=!m||m.id===P.id
 $('#oneHome').onclick=()=>run(()=>save('house',{id:m.id,home:true}))
 if(m){
  box.querySelector('strong').textContent=m.name
  box.querySelector('span').textContent=E.species[m.species]+' · '+m.age+'살'+(m.id===P.id?' · 지금 같이 노는 중':'')
  box.querySelector('button').onclick=()=>run(async()=>{
   if(m.id!==P.id){await api('switch',{id:m.id});speech='';await sync()}
   location.hash='home'
  })
 }
 const missing=Object.keys(E.species).filter(k=>!all.some(m=>m.species===k))
 $('#bring').hidden=!missing.length
 $('#bring').querySelector('div').replaceChildren(...missing.map(k=>button(E.species[k],()=>ask(E.species[k]+' 입양할까요?','아이템샵 입양비 '+Items.ADOPT+' 크레딧이에요. 지금 '+(lists.credit?.n||0)+' 크레딧이 있어요.','입양하기',()=>save('bring',{species:[k]})))))
}
globalThis.Town?.connect({api,run,save,ask,notice,pet:()=>P,now:()=>E.tick(P,now()),data:()=>lists,look:lookOf,species:E.species,night:()=>E.part(now(),{...P,...globalThis.World?.here()})==='night',today:()=>Diary.dayKey(now(),P.tz),clock:at=>clockAt(at,P.tz??540),calm:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,
 wants:it=>wish(E.tick(P,now()))?.id===it.id,ate:ateSnack})
click('#wish',()=>feedMenu(true))
click('#allHome',()=>save('house',{home:true}))
for(const [id,name,k] of [['#allEat','eat','feed'],['#allPlay','ball','play'],['#allWash','wash','wash'],['#allSleep','sleep']])click(id,async()=>{
 globalThis.Yard?.all(name)
 // 지금 같이 노는 아이는 정말로 배부르고 즐거워진다.
 if(k)try{await save('care',{action:k,type:{feed:'밥',play:'공놀이'}[k]})}catch{}
})
window.addEventListener('hashchange',()=>{adopting=false;route()})
function popup(title,text){
 const d=$('dialog')
 d.querySelector('h2').textContent=title
 d.querySelector('p').textContent=text
 d.querySelector('div').replaceChildren(button('확인',()=>d.close()))
 d.showModal()
}
if(guest){$('#joinDevice').hidden=true;$('#joinDevice').previousElementSibling.hidden=true}
form('#intro',(name,owner)=>guest?born(name,owner):editFields('이 기기 이름',[['기기 이름','내 컴퓨터']],async device=>{
 const r=await api('adopt',{name,owner,species:selected,sex:$('#ownerSex').value||undefined,device:device||'내 컴퓨터'})
 adopting=false;location.hash='home';await sync()
 // 복구 글자를 적고 닫은 다음에 AI를 잇는다.
 if(r.recovery){popup('복구 글자를 안전한 곳에 적어 두세요. 한 번만 보여 드려요.',r.recovery);$('dialog').addEventListener('close',()=>run(linkFirst),{once:true})}
 else await linkFirst()
}))
click('#joinDevice',()=>editFields('기기 연결',[['연결 번호 또는 복구 글자'],['기기 이름','새 기기']],async(code,device)=>{
 if(code){adopting=false;await save('join',{code,device:device||'새 기기'})}
}))
click('#pair',async()=>popup('다른 기기에서 5분 안에 한 번만 입력하세요.',(await api('pair',{})).code))
form('#rename',(name,owner)=>save('rename',{name,owner}))
form('#teach',async text=>{await save('memory',{text});$('#teach').reset()})
// 어린이와 청소년의 집에서는 사이트 바로가기를 부모가 허락해야 만들어진다.
form('#command',async(text,url)=>{
 if(young()){await save('ask',{what:'link',text,url});notice('엄마 아빠께 허락을 부탁했어요.')}else await save('memory',{text,url})
 $('#command').reset()
})
// 식구 휴대폰에서는 기기 이름을 묻지 않고 바로 태어난다.
async function born(name,owner){
 await api('adopt',{name,owner,species:selected,sex:$('#ownerSex').value||undefined,agree:agreed||undefined})
 adopting=false;await sync();await linkFirst()
}
function qrPic(link,label){
 const g=QR(link),draw=(tag,a)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n}
 const pic=draw('svg',{viewBox:'0 0 49 49',role:'img','aria-label':label,'shape-rendering':'crispEdges'})
 pic.append(draw('rect',{width:49,height:49,fill:'#fff'}),draw('path',{d:g.flatMap((l,y)=>l.map((v,x)=>v?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'')).join(''),fill:'#000'}))
 return pic
}
// 내 다른 기기 잇기: 식구는 한 번 쓰는 그림을, 주인은 자기 주소를 비춘다(주인은 문자 인증이 문을 지킨다).
click('#more>button',async()=>{
 const link=guest?(await api('link',{})).link:'https://www.smct00.co.kr/mypet/',box=$('#more>div')
 box.querySelector('.qr').replaceChildren(qrPic(link,'다른 기기 연결 QR'))
 box.querySelector('small').textContent='새 기기의 카메라로 비추고, 뜨는 주소를 누르면 끝나요. '+(guest?'10분 안에 한 번만 쓸 수 있어요. 기기마다 새로 눌러 주세요.':'처음 한 번만 휴대폰 문자 인증을 해요. 내 기기에만 쓰고, 식구 휴대폰은 위의 가족 초대로 열어 주세요.')
 box.querySelector('input').value=link;box.hidden=false;box.scrollIntoView({block:'nearest'})
})
click('#more .row button',()=>navigator.clipboard.writeText($('#more input').value).then(()=>notice('복사했어요.')))
// 가족 초대: 초대 링크를 만들어 식구에게 보내면 각자 자기 집을 갖는다.
async function kinfolk(path='kin',data={}){
 const r=await api(path,data)
 if(r.link){
  const box=$('#kinLink');box.hidden=false
  box.querySelector('b').textContent=r.name+'의 초대'
  box.querySelector('input').value=r.link
  const pic=qrPic(r.link,r.name+' 초대 QR')
  $('#kinQR').replaceChildren(pic);box.scrollIntoView({block:'nearest'})
  return kinfolk()
 }
 $('#kinList').replaceChildren(...r.kin.map(k=>{
  const row=el('div',null,'item')
  const sign=k.adult||k.teen?'':k.ok==='phone'?' · 보호자 동의 확인함':k.ok==='owner'?' · 보호자로서 동의함':k.guard?' · 전화 확인을 기다려요':' · 보호자 동의 전'
  row.append(el('span',(k.house?k.house+' ':'')+k.name+' · '+(k.adult?'어른':k.teen?'만 14~17세':'만 14세 미만')+' · '+(k.home?'키우는 중':'아직 안 들어옴')+sign),button('새 초대',()=>kinfolk('invite',{id:k.id})),
   ...(k.adult?[]:[button(k.teen?'만 14세 미만으로 바꾸기':'만 14세가 넘었어요',()=>k.teen?kinfolk('teen',{id:k.id,on:false}):ask(k.name+'이(가) 기본 AI와 이야기해도 될까요?','만 14~17세만 켜 주세요. 보호자로서 허락하는 거예요. 주고받는 말은 안전 검사를 하고, 부모가 볼 수 있어요.','허락하기',()=>kinfolk('teen',{id:k.id,on:true})))]),
   ...(k.adult?[...(baseSet?.on?[]:[1]).map(()=>button(k.share?'제미나이 같이 쓰기 끄기':'제미나이 같이 쓰기 켜기',()=>k.share?kinfolk('share',{id:k.id,on:false}):ask(k.name+'님과 내 제미나이를 같이 쓸까요?','하루 40번까지 쓰고, 요금은 내 열쇠로 나와요.','같이 쓰기',()=>kinfolk('share',{id:k.id,on:true})))),button(k.parent?'부모 해제':'부모로 정하기',()=>kinfolk('parent',{id:k.id,on:!k.parent}))]:[]),
   button('초대 없애기',()=>ask(k.name+'의 초대를 없앨까요?','대화와 기억, 동물과 보호자 정보가 모두 지워지고 되돌릴 수 없어요. 다시 초대하면 처음부터 키워야 해요.','모두 지우기',()=>kinfolk('uninvite',{id:k.id})),'danger'))
  if(k.guard){
   const call=el('a',k.guard.phone+' 전화하기');call.href='tel:'+k.guard.phone
   row.append(el('p','보호자 '+k.guard.name+' ('+k.guard.rel+')'),call)
   if(!k.ok)row.append(button('전화로 확인했어요',()=>ask('보호자와 통화하셨나요?','전화로 '+k.guard.name+' 님이 '+k.name+'의 보호자가 맞는지, 개인정보 처리방침을 읽고 동의하는지 물어보고 "네"라고 답했을 때만 눌러 주세요.','통화로 동의 확인함',()=>kinfolk('confirm',{id:k.id,at:k.guard.at})),'primary'),button('동의하지 않는대요',()=>kinfolk('deny',{id:k.id})))
  }else if(!k.adult&&!k.teen&&!k.ok&&!k.house)row.append(button('내가 보호자로서 동의하기',()=>ask(k.name+'의 보호자이신가요?','개인정보 처리방침을 읽었고, 아이의 자료를 모으고 쓰는 데 보호자로서 동의한다는 뜻이에요.','동의하기',()=>kinfolk('confirm',{id:k.id,mine:true}))))
  if(k.quit)row.append(el('p','그만두고 자료를 지워 달라고 했어요. 보호자와 확인한 뒤 초대 없애기를 눌러 주세요.'))
  return row
 }))
}
// 육아: 아이의 대화를 보고 동물이 되어 말한다.
let kidId='',kidSeen=''
async function kids(path='kids',data={}){
 let r=await api(path,data)
 const home=r.kids.filter(k=>k.home)
 if(!home.some(k=>k.id===kidId))kidId=home[0]?.id||''
 if(home.find(k=>k.id===kidId)?.fresh)r=await api('kids',{id:kidId})
 if(page!=='kids')return
 $('#kidPick').replaceChildren(...r.kids.map(k=>{
  const b=button(k.name+(k.home?k.fresh?' · 새 말 '+k.fresh:'':' · 아직 안 들어옴'),()=>{kidId=k.id;return kids()},k.id===kidId?'primary':'')
  b.disabled=!k.home;return b
 }))
 const k=r.kids.find(k=>k.id===kidId)
 $('#kidRoom').hidden=!k
 if(!k)return
 $('#kidRoom strong').textContent=k.name+'의 '+k.pet
 $('#kidPause').textContent=k.paused?'대화 다시 열기':'대화 쉬게 하기'
 click('#kidPause',()=>kids('guide',{id:k.id,paused:!k.paused}))
 $('#kidSay input').placeholder=k.pet+' 말투로 말해 주세요'
 kidExtras(k)
 const box=$('#kidChat'),sign=k.id+k.chat.length+(k.chat.at(-1)?.at||'')+(k.chat.at(-1)?.text||'')
 if(sign===kidSeen&&box.childNodes.length)return
 kidSeen=sign
 box.replaceChildren(...(k.chat.length?k.chat.map(c=>{
  const row=el('p',c.text,(c.role==='user'?'':'mine')+(c.help?' help':''))
  row.prepend(el('small',c.role==='user'?k.name+(c.help?' · 꼭 살펴봐 주세요':c.ask?' · 궁금해한 것':''):c.from?k.pet+' · '+c.from+'의 말':k.pet))
  return row
 }):[el('p','아직 나눈 이야기가 없어요. 아이가 말을 걸면 여기에 보여요. 아래 칸에서 먼저 말을 걸어 줄 수도 있어요.')]))
 box.scrollTop=box.scrollHeight
}
form('#kidSay',async text=>{await kids('speak',{id:kidId,text});$('#kidSay input').value=''})
// 육아 화면의 나머지: 아이가 허락을 구한 일, 잠자리 약속, 한 주 요약, 그림일기, 궁금해한 것
let ruleSig='',extraSig=''
function kidExtras(k){
 const t=now(),who=iga(k.name),today=new Date(t+k.tz*6e4).toISOString().slice(0,10)
 $('#kidAsks').replaceChildren(...k.asks.map(a=>{
  const row=el('div',null,'item ask')
  row.append(el('span',who+' '+({fare:'동물과 이별 준비를 하고 싶어 해요. 열흘 뒤 동물이 추모관으로 떠나요.',young:'동물에게 회춘약을 먹이고 싶어 해요. 동물이 다섯 살 젊어져요.',link:'"'+a.text+'"라고 말하면 사이트가 열리게 하고 싶어 해요. '+a.url})[a.what]),
   ...(a.what==='link'&&safe(a.url)?[link(a.url,'주소 열어 보기')]:[]),button('허락',()=>kids('allow',{id:k.id,ask:a.id,ok:true}),'primary'),button('다음에',()=>kids('allow',{id:k.id,ask:a.id,ok:false})))
  return row
 }))
 // 쓰는 중인 칸은 건드리지 않고, 저장된 약속이 바뀌었을 때만 다시 채운다.
 const sig=k.id+JSON.stringify(k.rules)
 if(sig!==ruleSig){ruleSig=sig;$('#ruleBed').value=k.rules?.bed||'';$('#ruleWake').value=k.rules?.wake||'';$('#ruleLimit').value=String(k.rules?.limit||0)}
 const span=m=>m>=60?Math.floor(m/60)+'시간'+(m%60?' '+m%60+'분':''):m+'분',napping=k.nap&&k.nap.until>t
 $('#ruleNow').textContent=(napping?(k.nap.why==='limit'?'오늘 노는 시간을 다 써서 ':'약속한 시각이라 ')+iga(k.pet)+' 자고 있어요. '+clockAt(k.nap.until,k.tz)+'에 일어나요. ':k.rules?'약속이 켜져 있어요. ':'아직 정한 약속이 없어요. ')+'오늘 논 시간은 '+span(Math.round((k.log[today]?.ms||0)/60000))+'이에요.'
 click('#ruleSave',async()=>{await kids('rules',{id:k.id,bed:$('#ruleBed').value,wake:$('#ruleWake').value,limit:Number($('#ruleLimit').value)});notice('약속을 저장했어요. 아이 화면에는 1분 안에 나타나요.')})
 click('#ruleClear',async()=>{await kids('rules',{id:k.id});notice('약속을 없앴어요.')})
 const asked=k.chat.filter(c=>c.ask),sign=k.id+today+JSON.stringify([k.log,k.days,asked.map(c=>c.text)])
 if(sign===extraSig)return
 extraSig=sign
 $('#kidWonder').replaceChildren(...(asked.length?[el('h3','아이가 궁금해한 것'),...asked.map(c=>el('p',c.text)),el('small','동물이 모른다고 하고 적어 둔 물음이에요. 위 칸에서 동물이 되어 답해 줄 수 있어요.')]:[]))
 const D=globalThis.Diary
 if(!D)return
 const w=D.week(k.log,t,k.tz),n=(...keys)=>keys.reduce((a,key)=>a+(w.sum[key]||0),0),bars=el('div',null,'week'),top=Math.max(30,...w.rows.map(r=>r.min))
 for(const r of w.rows){const col=el('span'),bar=el('i');bar.style.height=(r.on?Math.round(4+r.min/top*56):2)+'px';col.append(bar,el('b',r.label),el('small',r.on?span(r.min):'·'));bars.append(col)}
 const parts=[['밥·간식',n('feed','snack'),'번'],['놀이',n('ball','tickle','walk','trick'),'번'],['씻기·치우기',n('wash','clean'),'번'],['쓰다듬기',n('pet'),'번'],['말 걸기',n('talk'),'번'],['게임',n('game'),'판'],['공부',n('learn'),'번'],['수수께끼',n('riddle'),'개'],['끝말잇기',n('chainWin','chainLose'),'판'],['같이 지은 이야기',n('story'),'편'],['약속한 시간에 잔 날',n('bed'),'일']].filter(p=>p[1]).map(p=>p[0]+' '+p[1]+p[2])
 $('#kidSum').replaceChildren(el('p','지난 7일 가운데 '+w.days+'일 함께 놀았어요. 모두 '+span(w.min)+(k.days?' · 처음부터 세면 '+k.days.n+'일':'')),bars,el('p',parts.length?parts.join(' · '):'이번 주에는 아직 한 일이 없어요.'))
 D.show($('#kidDiary'),{id:k.petId,species:k.species,owner:k.owner,stage:k.stage,tz:k.tz,area:k.area,games:gameNames()},k.log,t,3)
}
setInterval(()=>{if(P&&page==='kids'&&!document.hidden)run(()=>kids())},5000)
// 인터넷 서버와 노트북 가운데 어디서 돌릴지 고른다. 언제든 되돌릴 수 있다.
let asked=0
async function where(change){
 if(away||!change&&now()-asked<20000)return
 asked=now()+(change?120000:0)
 const box=$('#where'),b=box.querySelector('button')
 b.disabled=true
 try{
  const w=await api('where',change)
  box.hidden=!w.ready
  box.querySelector('p').textContent=w.cloud?'인터넷 서버에서 돌고 있어요. 이 컴퓨터를 꺼도 식구들 휴대폰은 그대로 돼요.'+(w.saved?' 이 컴퓨터에 사본을 받은 때: '+new Date(w.saved).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'numeric'}):''):'이 컴퓨터에서 돌고 있어요. 컴퓨터를 끄면 식구들 휴대폰도 멈춰요.'
  b.textContent=w.cloud?'이 컴퓨터로 되돌리기':'인터넷 서버로 옮기기'
  b.onclick=()=>run(async()=>{
   if(!confirm(w.cloud?'대화와 기억을 모두 이 컴퓨터로 가져오고, 여기서 다시 돌릴까요?':'대화와 기억, 잠근 AI 열쇠를 인터넷 서버로 옮길까요?'))return
   b.textContent='옮기는 중';await where({cloud:!w.cloud})
  })
 }catch(e){asked=0;if(change)setTimeout(()=>where(),100);throw e}finally{b.disabled=false}
 asked=now()
}
function setup(q){
 run(()=>where())
 $('#kin').hidden=away
 if(!away&&!$('#kin').dataset.ready){$('#kin').dataset.ready=1;run(async()=>{try{await basics();await kinfolk()}catch(e){delete $('#kin').dataset.ready;throw e}})}
 if(!guest&&away&&!$('#base').dataset.ready){$('#base').dataset.ready=1;run(async()=>{try{await basics()}catch(e){delete $('#base').dataset.ready;throw e}})}
 for(const s of document.querySelectorAll('.mine'))s.hidden=guest
 if(guest&&!lists.kin?.adult)for(const o of document.querySelectorAll('option[value=tease]'))o.remove()
 voiceSettings()
 const fields=$('#rename').querySelectorAll('input')
 for(const [i,value] of [q.name,q.owner].entries()){
  const field=fields[i]
  if(field.dataset.pet!==q.id||field.value===field.defaultValue)field.value=value
  field.defaultValue=value;field.dataset.pet=q.id
 }
 $('#devices').replaceChildren(...lists.devices.map(d=>{
  const row=el('div',null,'item')
  row.append(el('span',d.name+(d.id===lists.device?' (이 기기)':'')+' · '+new Date(d.last).toLocaleString('ko-KR')),button('끊기',()=>ask('기기를 끊을까요?',d.name+(lists.devices.length===1?' · 마지막 기기예요. 복구 글자가 있어야 돌아올 수 있어요.':''),'끊기',()=>save('disconnect',{id:d.id})),'danger'))
  return row
 }))
 alarm()
 // 어린이와 청소년의 집: 회춘약과 이별 준비는 부모가 허락한 뒤 하루 동안만 열린다.
 const waits=what=>(lists.asks||[]).some(a=>a.what===what),locked=what=>young()&&!(lists.allow?.[what]>now())
 const beg=what=>async()=>{await save('ask',{what});notice('엄마 아빠께 허락을 부탁했어요.')},begging=what=>waits(what)?'허락을 기다리는 중이에요':'엄마 아빠께 허락 구하기'
 $('#youngNote').hidden=$('#fareNote').hidden=!young()
 $('#young').disabled=E.ageOf(q,now())<20||q.farewellAt!=null||locked('young')&&waits('young')
 $('#young').textContent=locked('young')?begging('young'):'회춘약 먹이기'
 click('#young',locked('young')?beg('young'):()=>ask('회춘약을 먹일까요?','다섯 살 젊어져요. 한 달에 한 번 쓸 수 있어요.','먹이기',()=>save('young')))
 // 환상의 동물: 스무 살부터 언제든 바꾼다. 변하는 장면 미리 보기는 어른에게만 보인다.
 const way=E.myth(q,now()),dreamt=way.name
 $('#mythBox').hidden=!globalThis.Myth||way.state==='off'
 if(globalThis.Myth){
  $('#mythBox p').textContent={young:'어른이 되면 가끔 꿈을 꾸고, 스무 살이 되면 환상의 동물로 변할 수 있어요. '+way.left+'일쯤 남았어요.',dream:'요즘 꿈을 꾸고 있어요. 스무 살이 되면 '+Myth.iga(dreamt)+' 될 수 있어요. '+way.left+'일쯤 남았어요.',ready:'이제 '+Myth.iga(dreamt)+' 될 수 있어요.',keep:'지금 모습 그대로 지내고 있어요.',on:'지금은 '+dreamt+' 모습이에요.'}[way.state]||''
  $('#mythBox .row').replaceChildren(...[['ready','keep'].includes(way.state)&&button(Myth.ro(dreamt)+' 변하기',()=>evolve(),'primary'),way.state==='on'&&button('어른 모습으로 돌아가기',()=>save('evolve',{to:'keep'})),!young()&&button('변하는 장면 미리 보기',()=>evolve(true))].filter(Boolean))
 }
 const cancel=q.farewellAt!=null,shut=!cancel&&locked('fare')
 $('#fare').textContent=cancel?'이별 취소하기':shut?begging('fare'):'이별 준비하기'
 $('#fare').disabled=shut&&waits('fare');$('#fare').classList.toggle('danger',!cancel&&!shut)
 click('#fare',cancel?()=>save('fare',{cancel}):shut?beg('fare'):()=>ask('이별을 준비할까요?','열흘 동안 추억을 돌아봐요.','계속',()=>ask('열흘 뒤 추모관으로 보낼까요?','떠난 뒤에는 다시 키울 수 없어요.','이별 시작',()=>save('fare'))))
 preview()
}
// 쓰다듬으면 하트가 떠오른다.
// 놀이터: 게임 고르는 화면. 최고 기록은 서버에 있어서 어느 기기에서나 같다.
// 동물 선생님
globalThis.Learn?.connect($('#class'),{me:()=>({species:P.species,look:lookOf(P),name:P.name}),adult:()=>!lists.kin||lists.kin.adult===true,ai:()=>!!lists.base?.on||(!lists.kin||lists.kin.adult)&&lists.friends?.some(f=>f.state==='깨어 있음'),saved:()=>lists.learn,
 save:x=>run(()=>save('learn',x)),done:x=>run(()=>save('learn',x)),lesson:(subject,level)=>api('lesson',{subject,level}),cheer:good=>{if(good)globalThis.Games?.ding()}})
// 크레딧은 게임을 끝까지 하면 모인다. 물건은 나중에 넣는다.
function gameList(){
 $('#games .wallet b').textContent=(lists.credit?.n||0).toLocaleString('ko-KR')
 const g=globalThis.Games;if(!g||g.playing)return
 $('#gameList').replaceChildren(...[...g.list].map(([id,v])=>{
  const b=button('',()=>{silence();g.open(id)},'game '+id),img=el('img'),best=lists.games?.[id],text=el('span')
  img.alt='';img.src='img/char_'+v.icon+'.png'
  text.append(el('strong',v.name),el('small',v.age+(best?' · 내 최고 기록 '+best:'')));b.append(img,text);return b
 }))
 if(!young()){const b=button('',()=>location.assign(away?'party':'party.html'),'game grown');b.append(el('span'));b.firstChild.append(el('strong','🔒 어른 모임 놀이'),el('small','만 19세 이상 · 비밀번호로 열어요'));$('#gameList').append(b)}
}
globalThis.Games?.connect({sound:()=>$('#sound').checked,me:()=>P&&{species:P.species,name:P.name},look:s=>{const p=[P,...(lists.family||[])].find(p=>p&&!p.passed&&p.species===s);return p?lookOf(p):s},pets:()=>[P,...(lists.family||[]).filter(p=>!p.passed)].map(p=>({species:p.species,name:p.name})),
 best:id=>lists.games?.[id]||0,fuel:()=>lists.fuel??100,own:id=>lists.items?.[id],car:()=>lists.car,gear:()=>lists.gear,shop:tab=>{Town.tab(tab);location.hash='shop'},refuel:async()=>{await save('shop',{op:'fuel'});return lists.fuel},names:E.species,call:api,level:()=>lists.learn?.level,songs:()=>lists.songs,done:async(id,score,more)=>{let c;await run(async()=>{await save('game',{id,score,...more});c=lists.credit});return c},closed:()=>{globalThis.scrollTo?.(0,0);if(P)route()}})
// 게임 조각은 집이 뜬 뒤에 받으므로 다 오면 목록을 다시 그린다.
window.addEventListener?.('load',()=>{if(P&&page==='games')route()})
globalThis.Rooms?.connect({save,run,notice,say:tell,pet:()=>P,data:()=>lists,time:now,look:()=>lookOf(P),sound:()=>$('#sound').checked,calm:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,shop:tab=>{Town.tab(tab);location.hash='shop'},closed:()=>{if(P)route()}})
function hearts(){
 const box=el('div',null,'hearts');box.setAttribute('aria-hidden','true')
 for(let i=0;i<5;i++)box.append(icon('pet'))
 $('#scene .hearts')?.remove();$('#scene').append(box);setTimeout(()=>box.remove(),3600)
}
// 같은 일을 해도 말풍선이 차례로 바뀐다.
const LINES={wash:['보송보송해!','거품이 구름 같아!','뽀득뽀득, 반짝반짝!','물장구 한 번만 더!'],feed:['냠냠, 맛있다!','한 입만 더!','배가 든든해!','이 맛이야!'],간식:['바삭바삭!','달콤해!','아껴 먹어야지!','너도 한 입?'],play:['한 번 더 놀자!','오늘 최고야!','나 잡아 봐라!','깔깔, 재밌다!'],공놀이:['공이다! 잡았다!','하나, 둘, 슛!','더 높이 던져 줘!','내가 받았어!'],간지럼:['헤헤, 거기 좋아!','까르르, 그만그만!','발바닥은 반칙이야!','한 번만 더!'],산책:['우와, 밖이다! 같이 걷자!','바람이 시원해!','저기 뭐가 있어!','발맞춰 걷자!'],개인기:['짠! 연습 많이 했어!','이건 어때?','박수 주세요!','나 좀 멋지지?'],clean:['깔끔해졌어!','휴, 살 것 같다!','반짝반짝하네!'],pet:['손이 참 따뜻해.','스르르 녹는다…','나도 좋아해!','조금만 더!'],sleep:['새근새근…','꿈에서 만나…','포근하다…'],wake:['잘 잤어!','기지개 쭈욱!','좋은 꿈 꿨어!']}
const said={}
function nextLine(type,k){
 const key=LINES[type]?type:k,l=LINES[key];if(!l)return ''
 said[key]=said[key]==null?Math.floor(Math.random()*l.length):(said[key]+1)%l.length;return l[said[key]]
}
async function care(k,type){
 idleAt=Date.now()+30000
 const pouted=E.tick(P,now()).sulking,napped=!!napNow(P),sick=!!P.rest
 // 자고 있으면 먼저 깨운 뒤 한다.
 if((P.sleeping||napped)&&!P.rest&&['feed','play','wash'].includes(k))await save('care',{action:'wake'})
 try{await save('care',{action:k,type})}catch(e){
  // 화면을 보는 사이에 잠들었으면(화면은 1분쯤 늦게 안다) 깨워서 한 번 더 한다.
  if(!/먼저 깨워/.test(e.userMessage)){await sync();throw e}
  await save('care',{action:'wake'});await save('care',{action:k,type})
 }
 speech=nextLine(type,k)||{공놀이:'공이다! 잡았다!',간지럼:'헤헤, 거기 좋아! 더 쓰다듬어 줘!',산책:'우와, 밖이다! 같이 걷자!',개인기:'짠! 연습 많이 했어!'}[type]||{feed:'냠냠, 맛있다!',play:'한 번 더 놀자!',clean:'깔끔해졌어!',wash:'보송보송해!',pet:'손이 참 따뜻해.',sleep:'새근새근…',wake:'잘 잤어!'}[k]
 if(k==='pet'&&P.sleeping)speech='음냐… 새근새근…'
 if(k==='wake'&&napped)speech='하암, 십 분만 놀고 다시 잘게!'
 if(sick)speech=P.rest?({feed:'따뜻해. 힘이 나!',pet:'와 줘서 고마워.',wash:'개운하다!'})[k]||speech:'다 나았어! 집에 왔다!'
 // 투정을 부리던 아이: 불만이 풀리면 동물마다 다른 말로 풀리고, 덜 풀렸으면 무엇이 남았는지 귀띔한다.
 if(pouted&&!P.sleeping&&!P.rest){const q=E.tick(P,now());speech=q.sulking?'조금 풀렸어. '+({feed:'밥',play:'놀기',pet:'쓰다듬기',wash:'씻기'})[E.mood(q)]+'까지 하면 다 풀릴걸?':E.relief(q);if(!q.sulking)hearts()}
 told=speech
 if($('#sound').checked&&!session)say(speech).catch(()=>{});else mime(speech)
 $('#speech').textContent=speech;if(!globalThis.Film?.care(lookOf(P),k,type))animate(({play:'jump',pet:'dance',feed:'nod'})[k]||'bow')
 if(k==='pet'||type==='간지럼')hearts()
 if(pip&&!pip.closed)pip.document.querySelector('p').textContent=speech
}
function historyView(){
 const box=$('#history')
 const opened=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.chat))
 const top=box.scrollTop,keep=opened.size||box.scrollHeight-top-box.clientHeight>12
 box.replaceChildren()
 for(const c of lists.chat){
  const row=el('p',c.text,c.role==='user'?'mine':'')
  for(const s of c.sources||[])if(safe(s.url))row.append(link(s.url,s.title))
  box.append(row)
  if(c.by&&!c.voted){
   const votes=el('div',null,'votes')
   votes.append(button('좋아',()=>save('feedback',{id:c.id,good:true})),
    button('틀렸어',()=>editFields('바로잡기',[['어떻게 바로잡을까요?','',3]],fix=>fix&&save('feedback',{id:c.id,fix}))))
   box.append(votes)
  }
  if(c.answers?.length){
   const d=el('details');d.dataset.chat=c.id;d.open=opened.has(c.id);d.append(el('summary','친구들 답 보기'))
   for(const a of c.answers)d.append(el('p',a.name+' · '+a.answer))
   box.append(d)
  }
  if(c.team)box.append(button('같이 알아볼까?',()=>chat(c.question,true)))

 }
 box.scrollTop=keep?top:box.scrollHeight
}
function activity(ids){
 $('#mode').replaceChildren(...lists.friends.filter(f=>ids.includes(f.id)).map(f=>el('span',' ✦ '+f.name+' ', 'busy')))
 for(const n of document.querySelectorAll('[data-ai]'))n.classList.toggle('busy',ids.includes(n.dataset.ai))
}
async function chat(text,team,turn=0){
 if(busy&&text&&!turn)notice('아직 생각하고 있어요. 대답한 뒤에 보내 주세요.')
 if(!text||busy||session&&!turn)return
 if(!turn&&$('#sound').checked)unlock()
 busy=true
 const ready=lists.friends.filter(f=>f.state==='깨어 있음').sort((a,b)=>b.leader-a.leader||b.score-a.score)
 activity(ready.slice(0,team?4:1).map(f=>f.id))
 let asking=false
 const timer=setInterval(async()=>{if(asking)return;asking=true;try{const p=await api('progress');if(busy&&p)activity(p.calling)}catch{}finally{asking=false}},away?3000:650)
 $('#send').textContent='듣는 중'
 try{
  const r=await save('talk',{text,team,spoken:!!turn})
  if($('#words').value.trim()===text)$('#words').value=''
  speech=told=r.say;$('#speech').textContent=speech;animate(r.act)
  if(!turn&&!$('#sound').checked)mime(speech)
  if(turn?turn===session:$('#sound').checked&&!session){
   if(turn)phase('말하는 중')
   // 글로 말할 때는 소리가 끝나길 기다리지 않고 다음 말을 바로 받는다.
   if(turn)await say(speech);else say(speech).catch(()=>{})
  }
 }finally{clearInterval(timer);busy=false;activity([]);$('#send').textContent='보내기'}
}
form('#talk',text=>chat(text,false))
click('#team',()=>chat($('#words').value.trim(),true))
$('#mic').hidden=$('#micInfo').hidden=!globalThis.Ear?.ok
if(globalThis.Ear)Ear.at=API
$('#mic').append(icon('mic'))
// 오늘은 여기까지: 붙잡지 않고 인사한 뒤 조용해진다.
const BYE=['그래, 오늘 재미있었어! 푹 쉬어.','좋아, 여기까지! 나도 포근한 데서 쉴게.','잘 쉬어! 다음에 편할 때 또 보자.','오늘도 고마웠어. 좋은 시간 보내!']
click('#bye',()=>{hush();if(session)endDialogue();else silence();speech=told=BYE[Math.floor(Math.random()*BYE.length)];route();$('#scene').scrollIntoView?.({block:'start'});if(!P.sleeping&&!P.rest)animate('bow')})
let ear=null
click('#mic',()=>{
 if(session||busy||playback)return
 // 한 번 더 누르면 그만 듣는다.
 if(ear)return ear.stop()
 const words=$('#words'),was=words.placeholder,mic=ear=new Ear()
 words.placeholder='듣고 있어요…';$('#mic').classList.add('on')
 mic.onhear=()=>words.placeholder='알아듣는 중…'
 mic.onresult=e=>words.value=e.results[0][0].transcript
 mic.onerror=e=>notice(micTrouble(e.error))
 mic.onend=()=>{clearTimeout(limit);ear=null;words.placeholder=was;$('#mic').classList.remove('on')}
 const limit=setTimeout(()=>mic.stop(),20000)
 mic.start()
})
if(window.documentPictureInPicture)$('#install').append(button('화면에 띄워 놓기',async()=>{
 pip=await documentPictureInPicture.requestWindow({width:290,height:390})
 const css=el('link');css.rel='stylesheet';css.href=new URL('style.css',document.baseURI).href
 pip.document.head.append(css)
 pip.document.addEventListener('click',interrupt,true)
 const box=el('div');box.id='mini'
 box.append(art(P.species,'',true),el('p',speakLine(E.tick(P,now()))),button('밥',()=>care('feed')),button('쓰다듬기',()=>care('pet')))
 pip.document.body.append(box,el('footer','AI가 만든 말이에요. 틀릴 수 있어요.'))
}))

function friends(){
 $('#free').checked=lists.free
 const orbit=$('#orbit')
 orbit.replaceChildren(art(P.species,E.stageOf(P,now())))
 for(const f of lists.friends){
  const n=el('section'),name=el('strong',(f.leader?'★ 대장 · ':'')+f.name)
  name.dataset.ai=f.id;name.classList.toggle('busy',lists.calling?.[f.id]>now())
  n.append(name,el('p',f.state+' · 오늘 '+f.count+'/'+f.limit+'회 · '+f.score+'점'),el('small',f.model),el('br'),
   button('대장 지정',()=>save('leader',{id:f.id})),button('하루 한도',()=>editFields('하루 한도',[['하루 호출 상한',f.limit]],v=>v&&save('limit',{id:f.id,limit:Number(v)}))),button('모델 변경',()=>connect(f.id,true)),...(f.ask?[button('내용 보고 동의하기',async()=>{if(await consent(f.id,f.id==='custom'?f.url:''))await save('agree',{id:f.id,agree:lists.agree})},'primary')]:[]),button('동의 거두고 끊기',()=>ask('동의를 거두고 끊을까요?',f.name+'에는 이제 아무 말도 보내지 않고, 넣어 둔 열쇠도 지워요.','끊기',async()=>{given='';await save('remove',{id:f.id});notice('끊었어요. 이제 보내지 않아요.')}),'danger'))
  orbit.append(n)
 }
 const ready=!!lists.base?.on,none=!lists.friends.length&&!ready
 $('#baseOn').hidden=!ready
 const top=lists.friends.filter(f=>f.state==='깨어 있음'&&!f.ask).sort((a,b)=>b.leader-a.leader||b.score-a.score)[0]
 $('#whoAnswers').textContent=top?top.name+' (내가 연결한 AI)':'천지창조 기본 AI. 무료이고 따로 할 일이 없어요.'
 $('#mine').hidden=!ready
 $('#myAI').replaceChildren(...[['openrouter','로그인만 하면 끝','무료 AI 모음 · 구글 계정으로 돼요 · 하루 50번'],['openai','챗GPT','따로 등록이 필요해요 · 쓴 만큼 요금'],['anthropic','클로드','따로 등록이 필요해요 · 쓴 만큼 요금'],['groq','다른 AI','그록, 코히어, 미스트랄 등에서 골라요']]
  .filter(([id])=>!lists.friends.some(f=>f.id===id)).map(([id,name,line])=>{const b=button('',()=>pick(id),id==='openrouter'?'primary':'');b.append(el('strong',name),el('small',line));return b}))
 $('#add').hidden=ready
 $('#freeBox').hidden=ready&&!lists.friends.length&&$('#connect').hidden
 $('#easy').hidden=!none;$('#pcBox').hidden=!lists.pcKey||away
 if(none&&$('#connect').hidden)connect('gemini',false,false)
}
$('#free').onchange=()=>run(()=>save('free',{enabled:$('#free').checked}))
// 내 AI 고르기: 요금이 나오는 것은 먼저 물어 본 뒤에만 켠다.
function pick(id){
 if(id==='openrouter')return login()
 if(lists.free&&lists.catalog.find(c=>c.id===id)?.paid)return ask('요금이 나오는 AI예요','쓴 만큼 그 회사의 내 계정으로 나와요. 유료 AI를 쓸 수 있게 바꾸고 이어 갈까요?','이어 가기',async()=>{await save('free',{enabled:false});connect(id);friends()})
 connect(id);friends()
}
let switching=false
function connect(id,change=false,move=true){
 switching=change
 $('#connect').hidden=false
 $('#kind').replaceChildren(...lists.catalog.map(c=>new Option(c.name,c.id)))
 $('#kind').value=id
 $('#kind').disabled=change
 guide()
 if(move)$('#connect').scrollIntoView()
 if(change)return loadModels()
}
function guide(){
 const c=lists.catalog.find(c=>c.id===$('#kind').value)
 $('#guide').replaceChildren(el('p',c.info+' '+c.training))
 if(c.link)$('#guide').append(link(c.link,c.id==='ollama'?'설치 안내':'열쇠 받는 곳'))
 $('#key').value=''
 $('#key').hidden=switching||c.id==='ollama'
 $('#account').hidden=switching||c.id!=='cloudflare'
 $('#customName').hidden=$('#address').hidden=switching||c.id!=='custom'
 $('#model').replaceChildren()
 $('#test').disabled=true
 $('#go').hidden=switching;$('#login').hidden=switching||c.id!=='openrouter'
 $('#connect details').open=switching
}
// 휴대폰에서는 열쇠를 이 자리에서 잠가 컴퓨터만 풀 수 있게 보낸다.
async function locked(body){
 if(!away||!body.key)return body
 const {key,...rest}=body,bytes=new TextEncoder().encode(key)
 if(!lists.seal||bytes.length>440)fail('이 열쇠는 컴퓨터에서 등록해 주세요.')
 const lock=await crypto.subtle.importKey('jwk',{...lists.seal,alg:'RSA-OAEP-256'},{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])
 return {...rest,sealed:btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({name:'RSA-OAEP'},lock,bytes))))}
}
function config(){
 const id=$('#kind').value
 if(switching)return {id}
 return {id,key:$('#key').value.trim(),account:$('#account').value.trim(),url:$('#address').value.trim(),name:$('#customName').value.trim()}
}
async function loadModels(){
 const c=config()
 if(!await consent(c.id,c.url))return
 const {models}=await api('models',await locked({...c,agree:lists.agree}))
 $('#model').replaceChildren(...models.map(m=>new Option(m,m)))
 $('#test').disabled=!models.length
 if(!models.length)notice('대화할 수 있는 모델이 없어요.')
}
click('#add',()=>connect(lists.base?.on?'openrouter':'gemini'));click('#login',login)
$('#kind').onchange=guide
click('#models',loadModels)
async function quick(btn,body){
 if(!await consent(body.id,body.url))return
 const label=btn.textContent
 btn.disabled=true;btn.textContent='연결하는 중… 30초쯤 걸려요'
 try{
  await save('connect',{...await locked(body),quick:true,agree:lists.agree})
  $('#connect').hidden=true;$('#key').value='';notice('연결됐어요! 이제 말을 걸어 보세요.');location.hash=''
 }finally{btn.disabled=false;btn.textContent=label}
}
click('#pcGo',()=>quick($('#pcGo'),{id:'gemini',pc:true}))
click('#go',()=>quick($('#go'),config()))
click('#test',async()=>{
 const c=config();if(!await consent(c.id,c.url))return
 $('#test').disabled=true
 try{
  await save('connect',{...await locked(c),model:$('#model').value,agree:lists.agree})
  $('#connect').hidden=true;$('#key').value='';notice('연결됐어요.')
 }finally{$('#test').disabled=false}
})
const spent=n=>n<60?n+'초':Math.floor(n/60)+'분'+(n%60?' '+n%60+'초':'')
function book(){
 const box=$('#cards'),j=lists.job
 $('#progress').textContent=j?.stage||''
 $('#studyTime').textContent='보통 20초에서 1분쯤 걸려요.'+(lists.studySec?' 지난번에는 '+spent(lists.studySec)+' 걸렸어요.':'')
 const none=!!lists.kin&&!lists.kin.adult&&!lists.base?.on
 // 어른에게만 보인다. 아이는 선생님 수업만 한다.
 $('#research').hidden=!!lists.kin&&!lists.kin.adult
 $('#study').disabled=!!j?.active||none
 if(none)$('#studyTime').textContent='지금은 AI와 하는 공부를 할 수 없어요. 엄마 아빠와 같이 해 보자!'
 if(j?.stage==='멈춤'&&!$('#topic').value){$('#topic').value=j.topic;$('#article').value=j.article}
 $('#study').textContent=j?.stage==='멈춤'?'다시 시작':$('#article').value?'요점 뽑아 줘':'조사해 와'
 box.replaceChildren()
 for(const c of lists.cards){
  const n=el('article')
  n.append(el('small',[c.date,c.source,...c.participants].join(' · ')),el('h2',c.topic),...c.points.map(x=>el('p','• '+x)),el('p','확실하지 않은 점 · '+(c.uncertain||'없음')))
  if(c.article){const d=el('details');d.append(el('summary','근거 글'),el('blockquote',c.article));n.append(d)}
  n.append(button('고치기',()=>editFields('카드 고치기',[['주제',c.topic],['요점 · 한 줄에 하나씩',c.points.join('\n'),5],['불확실한 점',c.uncertain,2]],
   (topic,text,uncertain)=>save('card',{id:c.id,topic,points:text.split('\n').map(x=>x.trim()).filter(Boolean),uncertain}))),button('지우기',()=>ask('카드를 지울까요?',c.topic,'지우기',()=>save('card',{id:c.id,remove:true}))))
  box.append(n)
 }
}
$('#article').oninput=()=>$('#study').textContent=$('#article').value?'요점 뽑아 줘':'조사해 와'
click('#study',async()=>{
 const article=$('#article').value.trim(),text=$('#topic').value.trim()||article.slice(0,50)
 if(!text)return notice('주제나 글을 넣어 주세요.')
 $('#study').disabled=true
 activity(lists.friends.filter(f=>f.state==='깨어 있음').map(f=>f.id))
 const timer=setInterval(()=>run(async()=>{const p=await api('progress');$('#progress').textContent=(p.stage||'')+(p.sec!=null?' · '+spent(p.sec)+'째':'');activity(p.calling)}),away?3000:700)
 try{
  try{await api('study',{text,article})}catch(e){
   // 휴대폰에서는 오래 걸리면 연결이 먼저 끊긴다. 공부는 계속되니 끝날 때까지 지켜본다.
   let p=await api('progress')
   if(!p.active&&p.stage!=='완료')throw e
   while(p.active){await new Promise(r=>setTimeout(r,3000));p=await api('progress')}
   if(p.stage!=='완료')throw e
  }
  $('#topic').value=$('#article').value=''
 }finally{clearInterval(timer);activity([]);$('#study').disabled=false;await sync();book()}
})
selectPet('dog')
// 들어올 표가 없을 때: 막다른 길로 두지 않고 연결 주소를 붙여 넣게 한다.
function again(line){
 const f=el('form'),i=el('input'),b=el('button','들어가기','primary')
 $('#gate h2').textContent=line
 i.required=true;i.placeholder='받은 주소 붙여 넣기';i.setAttribute('aria-label','연결 주소')
 f.append(i,b);f.onsubmit=e=>{e.preventDefault();run(async()=>{
  const token=i.value.match(/(?:#|%23|[?&])in=([a-f0-9]{64})/)?.[1]
  if(!token)fail('주소를 처음부터 끝까지 복사해 붙여 넣어 주세요.')
  await api('enter',{token});location.reload()
 })}
 $('#gate form')?.remove();$('#gate p')?.remove()
 $('#gate').append(el('p',installed?'사파리의 넣기 안내 맨 아래에서 주소를 복사해 와 붙여 넣으면 키우던 친구가 이어져요.':'받은 초대 주소가 있으면 여기에 붙여 넣어도 돼요.'),f)
}
run(async()=>{
 let late=''
 const token=guest&&pass
 // 카톡 안에서는 말로 대화와 아이콘 만들기가 안 되어, 초대를 쓰기 전에 크롬·사파리로 옮긴다.
 if(token&&inKakao){
  $('#gate h2').textContent='크롬이나 사파리로 옮겨 열게요.'
  await new Promise(go=>{$('#gate').append(button('다른 브라우저로 열기',()=>openOut(),'primary'),button('주소 복사',()=>navigator.clipboard.writeText(entry(token)).then(()=>notice('복사했어요. 사파리나 크롬 주소 칸에 붙여 넣으세요.'))),button('그냥 여기서 열기',go));openOut()})
 }
 if(token){
  const came=location.href
  history.replaceState(null,'',location.pathname)
  // 표가 끝났어도 이 기기가 이미 들어와 있으면 그대로 연다.
  // 아이폰 홈 화면 앱은 늘 같은 주소로 열린다. 이미 쓴 표면 다시 내지 않는다.
  // 다만 연결이 풀려 있으면 같은 표로 다시 들어가 본다.
  let had=[];try{had=['entered','given'].map(k=>localStorage.getItem(k))}catch{}
  const inside=had.includes(token)&&await fetch(API+'state').then(r=>r.status!==403,()=>true)
  if(!inside)try{await api('enter',{token});try{localStorage.setItem('entered',token)}catch{}}catch(e){if(!e.userMessage)history.replaceState(null,'',came);late=e.userMessage||'초대 링크를 열지 못했어요.'}
  // 초대로 들어온 아이폰에는 화면에 넣는 그림 안내부터 보여 준다.
  if(apple&&!installed&&!inKakao&&!late&&!localStorage.getItem('stay'))await put().catch(()=>{})
 }
 const back=/[?&]code=/.test(location.search||'')?new URLSearchParams(location.search):new Map()
 if(back.has('code'))history.replaceState(null,'',location.pathname)
 await globalThis.Film?.ready
 try{await sync()}catch(e){if(!P&&!e.userMessage){lost=true;$('#gate h2').textContent='연결을 기다리고 있어요. 이어지면 바로 열게요.'}else if(guest&&!P)again(late||e.userMessage);throw e}
 if(back.has('code'))await loggedIn(back)
 seen()
})
// 처음 여는데 인터넷이 끊겼으면 이어질 때까지 조용히 다시 해 본다.
setInterval(()=>{if(document.hidden)return;if(P)run(sync);else if(lost)sync().then(()=>{lost=false;seen()}).catch(()=>{})},5000)
// 새 판이 올라오면 스스로 바꿔 낀다: 켜 둔 앱이 옛 화면에 머물지 않게. 말하거나 쓰거나 노는 중에는 기다린다.
const mine=document.querySelector('script[src*="app.js?v="]')?.src
let looked=Date.now()
async function fresh(){
 if(!away||!mine||document.hidden||Date.now()-looked<120000)return
 looked=Date.now()
 try{
  const page_=await (await fetch(location.pathname,{cache:'no-store'})).text(),next=page_.match(/app\.js\?v=[a-f0-9]+/)?.[0]
  if(!next||mine.includes(next))return
  const typing=[...document.querySelectorAll('input:not([type]),textarea')].some(i=>i===document.activeElement||i.id==='words'&&i.value)
  if(Games.playing||session||busy||adopting||typing||document.querySelector('dialog[open]')||Town.trying){looked=Date.now()-90000;return}
  location.reload()
 }catch{}
}
setInterval(fresh,30000)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)fresh()
 // 앱을 가리면 마이크와 말소리를 바로 끈다(작은 창을 띄워 둔 때는 그대로).
 if(document.hidden&&!(pip&&!pip.closed)){hush();if(session)endDialogue();else silence()}
 if(!document.hidden&&P)run(sync);seen()
})
// 앱이 화면에 보이는 동안 바탕화면 아이를 앱 안으로 불러들이고, 닫거나 가리면 내보낸다.
function seen(open=!document.hidden){
 if(!away&&P)fetch(API+'seen',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({open})}).catch(()=>{})
}
setInterval(()=>{if(!document.hidden)seen()},4000)
// 비서 알람: 휴대폰 화면이 열려 있으면 때가 된 알람을 아이가 말해 준다(바탕화면과 함께 써도 한 번만).
let lastRemind=''
setInterval(()=>{if(P&&!adopting&&!document.hidden)run(async()=>{
 const m=await api('mini'),r=m.remind
 $('#kidsTab').textContent='육아'+(m.kidsNew?' '+m.kidsNew:'')
 if(!r||r.id===lastRemind)return
 lastRemind=r.id;const line='⏰ '+r.what+' 시간이야!'
 notice(line);try{navigator.vibrate?.([250,120,250])}catch{}
 await save('remindDone',{id:r.id});speech=line;route()
})},15000)
window.addEventListener('pagehide',()=>{hush();if(session)endDialogue();seen(false)})
setInterval(()=>{if(P&&!adopting&&['home','mini'].includes(page)){speech='';route()}},60000)
if(!away&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
// 휴대폰 알림: 이 기기에서 받기·끄기, 동물이 먼저 건네는 안부 횟수. 받는 주소는 서버에만 두고 화면에는 번호만 온다.
const swAt=away?'sw.js':'/sw.js',canPush=()=>'serviceWorker' in navigator&&!!globalThis.PushManager&&!!globalThis.Notification
const myPush=()=>{try{return localStorage.getItem('pushId')||''}catch{return ''}}
function alarm(){
 const mine=myPush(),all=lists.push||[],on=!!mine&&all.includes(mine),ok=canPush()
 $('#pushInfo').textContent=on?'이 기기에서 알림을 받고 있어요.':!ok?(apple?installed?'이 아이폰에서는 알림을 받을 수 없어요. iOS 16.4부터 받을 수 있어요.':'아이폰은 홈 화면에 앱으로 넣은 뒤, 그 앱에서 알림을 켤 수 있어요.':'이 브라우저에서는 알림을 받을 수 없어요. 크롬으로 열어 주세요.'):
  '알림을 켜면 '+(young()?'':'아이가 힘든 말을 하거나 허락을 구할 때 바로 알려 드리고, ')+'동물이 하루 한두 번 먼저 안부를 전해요.'
 $('#pushOn').hidden=!ok&&!on;$('#pushOn').textContent=on?'이 기기 알림 끄기':'이 기기에서 알림 받기'
 $('#pushTest').hidden=!on;$('#helloPick').hidden=!all.length
 $('#hello').value=String(lists.hello??1)
}
click('#pushOn',async()=>{
 const mine=myPush()
 if(mine&&(lists.push||[]).includes(mine)){
  await api('push',{off:mine});try{localStorage.removeItem('pushId')}catch{}
  try{await (await (await navigator.serviceWorker.getRegistration(swAt))?.pushManager.getSubscription())?.unsubscribe()}catch{}
  await sync();route();return notice('이 기기 알림을 껐어요.')
 }
 if(!canPush())return
 if(await Notification.requestPermission()!=='granted')return notice('알림이 막혀 있어요. 휴대폰 설정에서 이 앱(브라우저)의 알림을 허용한 뒤 다시 눌러 주세요.')
 const reg=await navigator.serviceWorker.register(swAt);await navigator.serviceWorker.ready
 const {key}=await api('push',{}),raw=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)),want={userVisibleOnly:true,applicationServerKey:raw}
 // 예전에 다른 열쇠로 받아 둔 것이 남아 있으면 지우고 새로 받는다.
 const sub=await reg.pushManager.subscribe(want).catch(async()=>{await (await reg.pushManager.getSubscription())?.unsubscribe();return reg.pushManager.subscribe(want)})
 const j=sub.toJSON(),r=await api('push',{sub:{endpoint:j.endpoint,keys:{p256dh:j.keys.p256dh,auth:j.keys.auth}}})
 try{localStorage.setItem('pushId',r.id)}catch{}
 await sync();route();notice('알림을 켰어요. 시험 알림을 하나 보낼게요.')
 await api('push',{test:true}).catch(()=>{})
})
click('#pushTest',async()=>{const r=await api('push',{test:true});notice('기기 '+r.sent+'대로 시험 알림을 보냈어요.')})
$('#hello').onchange=()=>run(()=>save('push',{hello:Number($('#hello').value)}))
// 알림을 눌러 들어오면 그 화면(육아 등)으로 간다.
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener?.('message',e=>{const go=e.data?.go;if(typeof go==='string'&&/^#[a-z]{0,12}$/.test(go))location.hash=go})
// 소리가 없어도 말풍선이 뜨면 글자에 맞춰 입을 움직인다.
function mime(text){
 if(playback||!text||!globalThis.Face)return 0
 clearTimeout(miming)
 const from=performance.now(),long=text.length*175+150
 Face.start(text,()=>(performance.now()-from)/175)
 miming=setTimeout(()=>{if(!playback)Face.stop()},long)
 return long
}
function tell(text){
 // 들여다보는 동안에는 그 화면의 말풍선에만 입을 맞춘다. 집 화면의 말은 닫은 뒤에 한다.
 if(text===told||globalThis.Peek?.isOpen)return
 told=text;mime(text)
}
function natural(){
 return lists.friends?.some(f=>f.id==='gemini')&&(lists.voiceLimit??60)>0
}
const young=()=>!!lists.kin&&!lists.kin.adult
function browserVoice(){
 // 어린이의 집에서는 글을 밖(구글 등)으로 보내지 않는, 기기에 들어 있는 목소리만 쓴다.
 const all=window.speechSynthesis?.getVoices?.()||[]
 return globalThis.Face?.choose(young()?all.filter(v=>v.localService):all)
}
function petVoice(){return P.voice||({cat:'Leda',turtle:'Gacrux',rabbit:'Achernar'})[P.species]||'Puck'}
function voiceSettings(){
 const v=browserVoice(),name=petVoice()
 // 제미나이 목소리 칸은 어른이 제미나이를 쓸 수 있는 집에서만 보인다(아이와 기본 AI 집에서는 못 쓴다).
 const gem=!young()&&!lists.base?.on
 $('#gemVoice').hidden=$('#gemLimit').hidden=$('#voiceCost').hidden=!gem
 $('#voiceName').value=name
 $('#talkSound').value=P.talk||'cry'
 $('#petSex').value=P.sex||''
 $('#voiceLimit').value=lists.voiceLimit??60
 $('#voiceInfo').textContent='현재 목소리 · '+(actual||(natural()?'제미나이 '+($('#voiceName').selectedOptions?.[0]?.textContent||name):'이 기기의 목소리'))+
 (gem&&(!natural()||actual&&!actual.startsWith('제미나이'))&&!/natural|online|google/i.test(v?.name||'')?' · 제미나이를 연결하면 훨씬 자연스러워져요':'')
 const g=lists.catalog?.find(f=>f.id==='gemini')
 $('#voiceCost').textContent=g?[g.info,g.training].join(' '):''
}
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(page==='setup')voiceSettings()})
$('#talkSound').onchange=$('#petSex').onchange=()=>run(()=>save('sound',{talk:$('#talkSound').value,sex:$('#petSex').value}))
$('#voiceName').onchange=$('#voiceLimit').onchange=()=>run(async()=>{
 actual=''
 await save('voiceSettings',{voice:$('#voiceName').value,limit:Number($('#voiceLimit').value)})
})
click('#preview',()=>say('안녕! 오늘은 어떤 이야기를 들려줄래?'))
function unlock(){
 try{context??=new AudioContext();context.resume().catch(()=>{})}catch{}
}
function silence(){
 playback?.abort()
 playback=null
 globalThis.Face?.stop()
}
function play(text,buffer,signal){
 if(signal.aborted)return
 return new Promise(resolve=>{
  let source,u
  function done(){
   signal.removeEventListener('abort',cancel)
   globalThis.Face?.stop()
   resolve()
  }
  function cancel(){
   if(source)source.stop()
   if(u)speechSynthesis.cancel()
   done()
  }
  signal.addEventListener('abort',cancel)
  if(buffer&&context.state==='running'){
   source=context.createBufferSource()
   const node=context.createAnalyser()
   node.fftSize=1024
   source.buffer=buffer;source.connect(node);node.connect(context.destination)
   const start=context.currentTime
   source.onended=()=>{if(!signal.aborted)done();node.disconnect()}
   source.start()
   if(buffer.cry)text='아어우아'.repeat(Math.ceil(buffer.duration/.8))
   Face.start(text,()=>text.length*(context.currentTime-start)/buffer.duration,node)
   actual=buffer.cry?'울음소리':'제미나이 '+($('#voiceName').selectedOptions?.[0]?.textContent||petVoice())
  }else if(window.speechSynthesis&&(!young()||browserVoice())){
   u=new SpeechSynthesisUtterance(text)
   u.lang='ko-KR'
   const v=browserVoice()
   if(v)u.voice=v
   actual=v?.name||'브라우저 기본'
   globalThis.Face?.boundary(u)
   signal.addEventListener('abort',()=>{u.onstart=u.onboundary=null},{once:true})
   let began=false,late=false
   const starts=u.onstart
   // 브라우저 목소리가 막히거나 시작되지 않으면 입만이라도 움직이고 다음으로 넘어간다.
   const silent=()=>{
    if(began||late||signal.aborted)return
    late=true;clearTimeout(waiting);speechSynthesis.cancel()
    const from=performance.now()
    globalThis.Face?.start(text,()=>(performance.now()-from)/175)
    setTimeout(()=>{if(!signal.aborted)done()},text.length*175+150)
   }
   const waiting=setTimeout(silent,1500)
   u.onstart=e=>{if(late)return;began=true;clearTimeout(waiting);starts?.(e)}
   u.onend=u.onerror=()=>{if(signal.aborted)return;if(began)done();else silent()}
   signal.addEventListener('abort',()=>clearTimeout(waiting),{once:true})
   speechSynthesis.speak(u)
  }else{
   // 낼 목소리가 없으면 입만 움직인다.
   actual='소리 없이 입만'
   const from=performance.now()
   globalThis.Face?.start(text,()=>(performance.now()-from)/175)
   setTimeout(()=>{if(!signal.aborted)done()},text.length*175+150)
  }
  if(page==='setup')voiceSettings()
 })
}
async function say(text){
 silence();unlock()
 const job=playback=new AbortController(),signal=job.signal
 const parts=[]
 const first=text.match(/^.{1,599}?[.!?。…](?:\s|$)/s)?.[0]
 if(first&&text.length>45){parts.push(first.trim());text=text.slice(first.length)}
 parts.push(...(text.match(/.{1,600}/gs)||[]))
 async function get(part){
  // 말로 대화할 때는 울음소리 대신 사람 말로 대답한다.
  if(!globalThis.Face||!natural()&&(P.talk==='human'||session)||!context||!parts[part]||signal.aborted)return
  try{
   const r=await fetch(API+'voice',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({text:parts[part],part,human:!!session||undefined})})
   if(r.ok){
    const sound=await context.decodeAudioData(await r.arrayBuffer())
    sound.cry=r.headers.has('X-Cry')
    return sound
   }
  }catch{}
 }
 try{
  let next=get(0)
  for(let i=0;i<parts.length&&!signal.aborted;i++){
   // 목소리가 늦으면 기다리지 않고 휴대폰 목소리로 바로 대답한다.
   const audio=await(session?Promise.race([next,new Promise(r=>setTimeout(r,2500))]):next)
   next=get(i+1)
   // 아이폰은 마이크를 쓰고 나면 소리가 잠깐 멈춰 있어 다시 켠 뒤 낸다.
   if(audio&&context.state!=='running')await Promise.race([context.resume?.().catch(()=>{}),new Promise(r=>setTimeout(r,600))])
   await play(parts[i],audio,signal)
  }
 }finally{if(playback===job)silence()}
}
function phase(label){
 $('#phase').textContent=label
 $('#dialogue').textContent=session?'대화 끝내기':'말로 대화'
}
function endDialogue(label=''){
 session=0;if(globalThis.Ear)Ear.rest('auto')
 recognizer?.abort();recognizer=null
 silence();phase(label)
}
function interrupt(e){
 if(!session||!playback||$('#dialogue').contains(e.target))return
 // 단추와 메뉴는 한 번에 눌린다. 빈 곳이나 동물을 누르면 말만 멈춘다.
 if(!e.target?.closest?.('a,button:not(#touch),input,select,textarea,summary,label')){e.preventDefault();e.stopImmediatePropagation()}
 silence()
}
document.addEventListener('click',interrupt,true)
let bad=0
function micTrouble(code){
 if(code==='limit')return '오늘 들을 수 있는 시간을 다 썼어요. 글로 말해 주세요.'
 if(code==='not-allowed')return inKakao?'카톡 안에서는 마이크가 막혀요. 크롬이나 사파리로 열어 주세요.':apple?'마이크가 막혀 있어요. 아이폰 설정의 앱 → Safari → 마이크에서 허용으로 바꿔 주세요.':'마이크가 막혀 있어요. 주소창 옆 자물쇠에서 마이크를 허용해 주세요.'
 if(code==='audio-capture')return '마이크를 찾지 못했어요. 다른 앱이 쓰고 있는지 봐 주세요.'
 return '듣기 연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.'
}
function listen(id){
 if(session!==id)return
 const mic=recognizer=new Ear()
 mic.onspeech=()=>{if(id===session)$('#phase').textContent='듣고 있어요…'}
 mic.onhear=()=>{if(id===session)$('#phase').textContent='알아듣는 중…'}
 phase('말해 주세요. 듣고 있어요')
 let text='',error=''
 mic.onresult=e=>{
  text=[...e.results].map(r=>r[0].transcript).join(' ').trim()
  if(text&&id===session)$('#phase').textContent='“'+text+'”'
 }
 mic.onerror=e=>{
  if(id!==session||['no-speech','aborted'].includes(e.error))return
  error=e.error
 }
 const timeout=setTimeout(()=>{if(recognizer===mic)mic.stop()},20000)
 mic.onend=async()=>{
  clearTimeout(timeout)
  if(id!==session)return
  recognizer=null
  // 잠깐 끊긴 것은 두 번까지 다시 듣는다.
  if(error&&!text){
   if(error==='network'&&++bad<3){setTimeout(()=>listen(id),600);return}
   return endDialogue(micTrouble(error))
  }
  if(/^그만[.!? ]*$/.test(text))return endDialogue()
  if(!text){
   if(++quiet>5)return endDialogue('잠시 쉴게요. 다시 누르면 들을게요.')
  }else{
   quiet=bad=0;phase('생각 중')
   $('#speech').textContent='생각 중…'
   try{await chat(text,false,id)}catch(e){
    if(id!==session)return
    speech=told=e.userMessage||'지금은 생각이 잘 안 나. 다시 한번 말해 줄래?'
    $('#speech').textContent=speech;await say(speech).catch(()=>{})
   }
  }
  if(id===session)setTimeout(()=>listen(id),250)
 }
 try{mic.start()}catch{endDialogue('마이크를 시작할 수 없어요.')}
}
click('#dialogue',()=>{
 if(session)return endDialogue()
 if(ear){ear.abort();ear.onend()}
 if(!globalThis.Ear?.ok)return ask('여기서는 말을 들을 수 없어요.',inKakao?'카톡 안에서는 듣기가 안 돼요. 크롬이나 사파리로 열어야 해요. 그쪽에서 처음 여는 거라면 새 초대를 받아 들어와 주세요.':'크롬이나 사파리에서 열어 주세요.',inKakao?'다른 브라우저로 열기':'알겠어요',()=>{if(inKakao)openOut()})
 if(busy)return
 silence();unlock();quiet=bad=0
 // 아이폰은 누른 순간에 한 번 소리를 열어 두어야 나중에 말할 수 있다.
 try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch{}
 Ear.rest('playback')
 listen(session=++serial)
})

// 그만두기: 어른과 청소년은 바로 지우고, 어린이는 보호자에게 부탁이 간다.
click('#quit',()=>{
 const kid=young()&&!lists.kin?.teen
 ask(kid?'그만두고 싶다고 알릴까요?':'그만두고 모두 지울까요?',kid?'보호자와 이야기한 다음에 지워요. 그때까지 동물은 그대로 있어요.':'동물과 대화, 기억이 모두 지워지고 되돌릴 수 없어요.',kid?'알리기':'모두 지우기',()=>run(async()=>{
  await api('quit',{sure:true})
  if(kid)return notice('알렸어요. 보호자와 이야기해 보세요.')
  try{localStorage.clear()}catch{}
  location.reload()
 }))
})
let baseSet
$('#kinAdult').onchange=()=>{
 const v=$('#kinAdult').value
 $('#kinShare').parentElement.hidden=v!=='1'||!!baseSet?.on
 const other=!!$('#kinHouse').value.trim()
 $('#kinMineBox').hidden=v!=='0'||other;$('#kinMine').required=v==='0'&&!other
 $('#kinHouseNote').hidden=!other
 $('#kinHouseNote').textContent=v==='0'?'그 집 보호자가 초대를 열어 동의하고, 전화로 확인한 뒤에 시작해요. 그 집의 대화와 공원은 우리 집과 나뉘어요.':'그 집의 대화와 공원은 우리 집과 나뉘어요. 집 이름이 같으면 한집이 돼요.'
 $('#kinYoung').hidden=v==='1'
 $('#kinYoung').textContent=v==='2'?'초대하면 AI와의 대화를 허락하는 거예요. 다른 집 아이는 그 집 보호자께 먼저 물어봐 주세요. 주고받는 말은 안전 검사를 하고, 부모가 볼 수 있어요.':'아직 AI와는 이야기하지 못해요. 간단한 말로 놀고, 부모가 동물이 되어 말해 줄 수 있어요.'
}
// 앱 기본 AI: 우리 서버의 무료 AI. 식구 모두 등록 없이 이야기한다.
async function basics(change){
 if(guest)return
 const b=baseSet=await api('base',change||{}),box=$('#base')
 box.hidden=!b.set
 box.querySelector('p').textContent=b.on?'켜져 있어요. 식구 모두 등록 없이 무료로 이야기해요. 오늘 무료로 쓸 수 있는 양의 '+b.used+'%를 썼고, 아침 9시에 새로 채워져요. 다 쓰면 요금 대신 짧은 말로만 대답해요.':'꺼져 있어요. 각자 연결한 AI로만 이야기하고, 제미나이는 쓴 만큼 요금이 나가요.'
 $('#baseSwitch').textContent=b.on?'기본 AI 끄기':'기본 AI 켜기'
 $('#kinAdult').onchange()
 return b
}
click('#baseSwitch',async()=>{await basics({on:!baseSet.on});await sync();if(!away)await kinfolk()})
click('#baseLimit',()=>editFields('하루 대화 횟수',[['어른 한 사람',baseSet.adult],['청소년 한 사람',baseSet.teen]],(adult,teen)=>basics({adult:Number(adult),teen:Number(teen)})))
$('#kinHouse').oninput=()=>$('#kinAdult').onchange()
$('#kinForm').onsubmit=e=>{
 e.preventDefault()
 const adult=$('#kinAdult').value==='1'
 run(async()=>{await kinfolk('invite',{name:$('#kinName').value,house:$('#kinHouse').value,mine:$('#kinMine').checked,adult,teen:$('#kinAdult').value==='2',share:adult&&!baseSet?.on&&$('#kinShare').checked});$('#kinName').value='';$('#kinMine').checked=false})
}
click('#kinCopy',async()=>{await navigator.clipboard.writeText($('#kinLink input').value);notice('복사했어요. 카톡에 붙여 넣어 보내세요.')})
