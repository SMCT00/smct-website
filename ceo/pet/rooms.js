// 날마다 챙기는 일과 카드 찾기·3D 방을 여는 곳. 큰 화면 조각은 처음 열 때만 받아서 앱이 빨리 켜진다.
;(()=>{
const V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
const L=globalThis.Life,I=globalThis.Items
const el=(t,text,cls)=>{const n=document.createElement(t);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
let h,now,audio
const got=new Map()
// 화면 조각 하나를 글과 꾸밈까지 받아 온다. 실패하면 다음에 다시 받는다.
function part(name){
 if(!got.has(name))got.set(name,new Promise((ok,no)=>{
  const c=el('link');c.rel='stylesheet';c.href=name+'.css'+tag;document.head.append(c)
  const s=el('script');s.src=name+'.js'+tag;s.onload=ok;s.onerror=()=>{got.delete(name);s.remove();no(Error('화면을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'))};document.head.append(s)
 }))
 return got.get(name)
}
function tone(f,ms=120,gain=.12,after=0){
 if(!h.sound())return
 try{audio??=new AudioContext();if(audio.state!=='running')audio.resume().catch(()=>{});const t=audio.currentTime+after,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+ms/1000+.02)}catch{}
}
const chime=()=>[523,659,784].forEach((f,i)=>tone(f,220,.14,i*.09))
// 보채는 그림: 집과 같은 영상을 쓴다.
function animal(act='idle',tall=200){
 const look=h.look(),box=el('span',null,'pet'),q=Film.picture(look,act)||Film.picture(look,'idle')||{src:'img/char_'+h.pet().species+'.png',ratio:1}
 const i=q.node?q.node():el('img');if(!q.node)i.src=q.src;i.alt='';i.draggable=false;box.style.height=(q.ratio||1)*tall+'px';box.append(i);globalThis.Wear?.cover(i,box,look,act);return box
}
function close(){
 if(!now)return
 const back=now.back;now.stop.abort();now=null;const r=document.querySelector('#rooms');r.hidden=true;r.replaceChildren();document.body.classList.remove('inRoom');h.closed();back?.focus?.({preventScroll:true})
}
async function open(title,file,draw){
 const back=document.activeElement;close();await part(file)
 const stop=new AbortController(),r=document.querySelector('#rooms'),top=el('div',null,'roomTop'),box=el('div',null,'roomBox'),shut=el('button','닫기');shut.type='button';shut.onclick=close
 top.append(shut,el('strong',title));top.hidden=file!=='hunt';r.replaceChildren(top,box);r.hidden=false;document.body.classList.add('inRoom');now={stop,back}
 draw(box,{signal:stop.signal,calm:h.calm(),tone,chime,close})
}
const today=()=>L.day(h.time(),h.pet().tz??540),seed=()=>String(h.data().gift||h.pet().bornAt)
const left=()=>{const k=today(),s=h.data();return 20-(s.hunt?.day===k?s.hunt.found.length:0)}
const due=()=>L.due(h.pet(),h.data().life?.[h.pet().id],h.time())
const hunt=()=>open('숨은 카드 찾기','hunt',(box,a)=>{
 const k=today(),s=h.data();Hunt.open(box,{...a,day:k,places:L.PLACES,spots:L.spots(seed(),k),found:s.hunt?.day===k?s.hunt.found:[],find:i=>h.save('life',{op:'find',i})})
})
const album=()=>open('내 카드첩','hunt',(box,a)=>Hunt.album(box,{...a,have:h.data().deck||{},worth:L.WORTH,sell:async id=>{const [species,level]=id.split('-');return h.save('life',{op:'sell',species,level:+level})}}))
const gift=(c,line)=>open('카드 선물','hunt',(box,a)=>{const d=el('div',null,'giftCard'),b=el('button','카드첩 보기','primary');b.onclick=()=>h.run(album);d.append(el('h2',line),Hunt.card({...c,count:1}),b);box.append(d);a.chime()})
// 손으로 직접 해 주는 일: 끝까지 하면 서버에 적는다.
function caring(kind,op,title,done){
 const p=h.pet(),ill=due().ill;let sent=false
 return open(title,'caring',(box,a)=>Caring.open(box,{...a,kind,species:p.species,name:p.name,ill:ill||undefined,animal,done:()=>{if(!sent){sent=true;h.run(async()=>{await h.save('life',{op});h.say(done)})}}}))
}
const brush=()=>caring('brush','brush',{am:'아침',noon:'점심',pm:'저녁'}[L.part(h.time(),h.pet().tz)]+' 양치','뽀득뽀득! 이가 반짝반짝해!')
const exam=()=>caring('exam','exam','진찰실','와, 다 나았다! 고마워!')
const checkup=()=>caring('checkup','checkup','건강 검진','나 튼튼하대! 칭찬받았어!')
const salon=()=>due().hair<.15?h.notice(h.pet().name+', 아직 말끔해요. 며칠 뒤에 또 와요.'):(h.data().credit?.n||0)<L.SALON?h.notice('미용실은 '+L.SALON+' 크레딧이에요. 게임으로 모아 봐요.'):caring('salon','salon','마을 미용실','나 오늘 멋지지?')
// 쉬: 변기를 사기 전에는 나무 변소에 간다.
async function pee(){
 await h.save('life',{op:'pee'});location.hash='home'
 const scene=document.querySelector('#scene'),own=h.data().room?.toilet,i=el('img',null,'loo'+(own?'':' hut'));i.alt='';i.src=(own?I.img(own):'img/item_outhouse.webp')+tag
 scene.querySelector('.loo')?.remove();scene.append(i);scene.classList.add('peeing');for(let n=0;n<7;n++)tone(1100+n%3*130,70,.05,.5+n*.16)
 h.say(own?'쉬이… 아, 시원해!':'나무집에 얼른 다녀올게!');setTimeout(()=>{i.remove();scene.classList.remove('peeing');if(!own)h.say('아, 시원하다! 손도 씻었어!')},3200)
}
const room=()=>open('우리 방 둘러보기','room3d',(box,a)=>{const s=h.data();Room3D.open(box,{...a,room:s.room||{},items:I,own:s.items||{},theme:s.room?.theme,animal:t=>animal('idle',t),place:async(id,on)=>{await h.save('shop',{op:'use',id,on});return h.data().room||{}},buy:tab=>{close();h.shop(tab)}})})
async function stroll(){const r=await h.save('life',{op:'stroll'});await gift(r.card,h.pet().name+', 공원에서 카드를 주워 왔어요!')}
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await h.run(fn)}finally{b.disabled=false}};return b}
// 마을 지도 아래: 지도에 집이 없는 곳들
function town(box){
 const n=left(),sig=String(n);if(box.dataset.key===sig)return
 box.dataset.key=sig;box.replaceChildren(btn('✂️ 미용실 · '+L.SALON+' 크레딧',salon),btn('🃏 숨은 카드 찾기'+(n?' · '+n+'장 남음':' · 오늘은 다 찾았어요'),hunt),btn('📒 내 카드첩',album),btn('🚗 마음대로 드라이브',()=>globalThis.Games?.open('drive','free')))
}
// 집 화면의 챙길 일. 안 해도 나빠지지 않아서 할 수 있는 것만 조용히 보여 준다.
function home(box){
 const d=due(),s=h.data(),p=h.pet(),hairy=L.HAIRY.includes(p.species),list=[]
 if(d.ill)list.push(btn('🤒 '+L.ILL[d.ill]+' · 병원 가기',()=>{location.hash='clinic'},'ill'))
 if(d.pee)list.push(btn('🚽 쉬 마려워요',pee))
 if(d.brush)list.push(btn('🪥 '+L.BRUSH[d.brush]+' 양치',brush))
 if(d.hair>.6)list.push(btn(hairy?'✂️ 털이 덥수룩해요':'🧽 등이 간질간질해요',salon))
 if(d.check&&!d.ill)list.push(btn('🩺 이달의 건강 검진',checkup))
 if(d.plump)list.push(el('span','요즘 통통해졌어요. 산책하면 가벼워져요.','plump'))
 const sig=JSON.stringify([p.id,list.map(n=>n.textContent)]);if(box.dataset.key===sig&&box.children.length)return
 box.dataset.key=sig;const row=el('div',null,'row due');row.append(...list)
 const go=el('div',null,'row');go.append(btn('🏠 방 둘러보고 꾸미기',room),btn('🃏 숨은 카드 찾기',hunt));box.replaceChildren(...list.length?[row]:[],go)
}
globalThis.Rooms={connect(x){h=x},part,home,hunt,album,brush,exam,checkup,salon,pee,room,stroll,due,close,get open(){return !!now},
 town,left,strolled:()=>h.data().stroll===today()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&now)close()})
window.addEventListener('hashchange',close)
})()
