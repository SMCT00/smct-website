;(()=>{
const tempos={turtle:88,chameleon:88,snake:96,whale:96,cat:108,lizard:108,parrot:108,monkey:116,rabbit:116,dog:120}
// 고르는 노래. 들길 산책만 내 동물의 걸음 빠르기를 따르고, 나머지는 노래마다 빠르기가 정해져 있다.
const songs={walk:['들길 산책','느긋하게 걸어요'],star:['작은 별','별밤 캠핑장'],joy:['환희의 노래','벚꽃 길'],wave:['파도 산책','모래 해변'],bells:['징글벨','눈 오는 숲'],cancan:['캉캉','불 켜진 놀이공원']}
const tune=[[0,72],[1.5,76],[2,74],[4,71],[5.5,74],[7,67],[8,71],[9,74],[10.5,76],[12,72],[13.5,69],[16,72],[17,76],[18.5,79],[20,77],[21.5,74],[23,71],[24,74],[25.5,71],[27,67],[28,69],[30,72]]
// 가락이 성긴 곳에는 어울리는 음을 하나씩 더해 걸음이 비지 않게 한다.
const walk=[...tune,[6,71],[14,72],[22,77],[26,74]].sort((a,b)=>a[0]-b[0]).map(([at,n],i,all)=>[at,n,Math.min(2,(all[i+1]?.[0]??32)-at-.5)])
// 발자국은 노래 가락을 그대로 따라온다. 그래서 누르면 내가 그 노래를 치는 것처럼 들린다.
// 살살은 큰 박만, 보통은 한 박씩(되풀이할 때는 두 번 톡톡도), 빠르게는 가락 거의 전부.
function chart(tune,beats,bpm,level){
 const beat=60/bpm,loops=Math.max(1,Math.round(62/(beats*beat))),all=new Set(tune.map(n=>n[0])),out=[]
 for(let l=0;l<loops;l++){
  let run=0,before=-9
  for(const [at,pitch,len] of tune){
   if(level===0?at%2:level===1?at%1&&!(l&&at%4>=3&&all.has(at-.5)):0)continue
   run=at-before===.5?run+1:0
   if(run>3){run=-1;continue}
   before=at;out.push({at:l*beats+at,pitch,len})
  }
 }
 const notes=out.map((n,i)=>{
  const gap=(out[i+1]?.at??loops*beats)-n.at,close=i&&n.at-out[i-1].at===.5
  const hold=n.at>=8&&n.len>=1.5&&gap>=2&&!close
  return {time:n.at*beat,pitch:n.pitch,type:close?'second':gap===.5?'pair':hold?'hold':'tap',duration:hold?(n.len-.5)*beat:0,star:false}
 })
 // 네 마디가 끝날 때마다 금빛 발자국이 하나 온다.
 for(let b=16;b<=loops*beats;b+=16){let k=notes.length-1;while(k>=0&&(notes[k].time>=(b-.01)*beat||notes[k].type!=='tap'))k--;if(k>=0&&notes[k].time>=(b-16)*beat)notes[k].star=true}
 notes.end=loops*beats*beat
 return notes
}
const stars=(score,total)=>{const r=score/total;return r>=85?3:r>=60?2:1}
const judge=delta=>Math.abs(delta)<=.065?'딱!':Math.abs(delta)<=.145?'좋아':'놓침'
const score=(perfect,good,total,bonus=0)=>Math.round((100*perfect+70*good)/Math.max(1,total))+bonus
// 반주: 직접 지은 여덟 마디를 그 자리에서 소리로 만들어 되풀이한다(음원 파일 없음).
function songOf(beat,rate){
 const beats=32,c=new OfflineAudioContext(1,Math.round(beats*beat*rate),rate),out=c.createGain(),soft=c.createBiquadFilter()
 soft.type='lowpass';soft.frequency.value=5200;out.gain.value=.8;out.connect(soft);soft.connect(c.destination)
 const hz=n=>440*2**((n-69)/12)
 const note=(n,at,len,type,gain,to=hz(n))=>{
  const o=c.createOscillator(),g=c.createGain(),t=at*beat,e=Math.min(beats*beat,t+len*beat)
  o.type=type;o.frequency.setValueAtTime(hz(n),t);if(to!==hz(n))o.frequency.exponentialRampToValueAtTime(to,t+.11)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0008,e)
  o.connect(g);g.connect(out);o.start(t);o.stop(e)
 }
 const noise=c.createBuffer(1,rate*.2,rate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 const hiss=(at,len,gain,low)=>{
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=at*beat
  s.buffer=noise;f.type='highpass';f.frequency.value=low;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+len)
 }
 // 화음 네 개(파·솔·미·라 바탕)와 두 번 다르게 부르는 가락
 const chords=[[53,57,60,64],[55,59,62,65],[52,55,59,62],[57,60,64,67]]
 for(let bar=0;bar<8;bar++){
  const b=bar*4,ch=chords[bar%4]
  for(const n of ch){note(n,b,1.8,'triangle',.075);note(n,b+2.5,1.3,'triangle',.055)}
  note(ch[0]-12,b,1.3,'sine',.3);note(ch[0]-12,b+1.5,.5,'sine',.2);note(ch[2]-12,b+2.5,1.2,'sine',.24)
  for(let i=0;i<4;i++){
   if(i%2===0)note(57,b+i,.4,'sine',.62,45)
   else hiss(b+i,.14,.2,1500)
   hiss(b+i,.035,.07,6500);hiss(b+i+.5,.05,.09,6500)
  }
 }
 for(const [at,n] of tune){note(n,at,1.1,'sine',.17);note(n+12,at,.5,'sine',.035)}
 return c.startRendering()
}
let chosen='walk'
Games.add('beat',{name:'박자 산책',age:'초등학생부터',song:false,icon:'dog',
 how:'발자국이 발밑 원에 닿을 때 어디든 톡 눌러요. 누를 때마다 노래 가락이 나와요. 긴 띠는 끝까지 꾹, 보라색은 연달아 톡톡, 금빛 발자국은 점수를 더 줘요.',
 logic:{chart,judge,score,tempos,songs,walk,stars},
 start(stage,api){
 const {signal,audio,me}=api,M=globalThis.Music,keys=Object.keys(songs).filter(k=>k==='walk'||M?.tunes[k])
 let bpm=108,beat=60/bpm,song=keys.includes(chosen)?chosen:'walk'
 const world=api.make('div','walk')
 stage.append(world)
 function add(cls,text,parent=world){
  const el=api.make('div',cls,text)
  parent.append(el)
  return el
 }
 add('sun')
 const place=add('place')
 const layers=['clouds','hills','grove','road'].map(c=>add('layer '+c))
 const wave=add('wave'),ring=add('target'),track=add('track'),progress=add('distance',null,track)
 const stats=add('stats'),message=add('reply'),hint=add('hint','발자국이 원에 오면 톡')
 const menu=add('choice'),buttons=add('levels',null,menu)
 const list=api.make('div','songs'),cards=new Map()
 menu.prepend(api.make('b','','어떤 노래로 걸을까요?'),list)
 const shine=n=>'★'.repeat(n)+'☆'.repeat(3-n)
 for(const k of keys){
  const c=api.button('',()=>choose(k)),won=api.songs?.[k]||0,mark=api.make('i','won'+(won?'':' none'),shine(won))
  mark.setAttribute?.('aria-label','모은 별 '+won+'개')
  c.append(api.make('strong','',songs[k][0]),api.make('small','',songs[k][1]),mark);cards.set(k,c);list.append(c)
 }
 const hats=['party','crown','beanie','straw','ribbon'].filter(h=>globalThis.Items?.of(h))
 const spots=[[.13,27,.62],[.66,32,.56],[.87,28,.6],[.47,36,.46],[.24,38,.42],[.78,39,.4]]
 const arrive=[[{translate:'0 -420px',rotate:'-14deg'},{translate:'0 0',rotate:'0deg'}],[{translate:'-320px 0',rotate:'-720deg'},{translate:'0 0',rotate:'0deg'}],[{translate:'-240px -40px'},{translate:'-160px 0'},{translate:'-80px -60px'},{translate:'0 0'}],[{scale:'.1',rotate:'540deg'},{scale:'1',rotate:'0deg'}]]
 const group=[api.animal(me.species,'roam')],friends=Object.keys(tempos).filter(s=>s!==me.species).reverse()
 world.append(group[0])
 let width,tall,x,step,height,notes=[],index=0,perfect=0,good=0,combo=0,bonus=0
 let mode='menu',time=0,count=0,last=0,held,pointer,flash=-5,jump=-5
 let buffer,source,master,began=0,lucky=0,end=64,heard=0,asked=0
 const running=()=>audio?.state==='running'
 function clock(reset=false){
  // 시간은 늘 화면 시계로 잰다. 아이폰은 소리 시계가 켜진 척 멈춰 있을 때가 있어 발자국까지 함께 섰다(2026-12-24).
  const now=performance.now()/1000,dt=reset?0:Math.min(.25,Math.max(0,now-last))
  last=now
  if(mode==='count'){
   count-=dt
   if(count<=0){mode='play';time-=count;count=0}
  }else if(mode==='play')time+=dt
  return time
 }
 // 노래를 고르면 바로 들려주고, 길의 모습도 그 노래에 맞게 바뀐다.
 function choose(k){
  song=chosen=k;bpm=k==='walk'?tempos[me.species]||108:M.tunes[k].bpm;beat=60/bpm
  silence();buffer=null;heard=0;world.className='walk at-'+k
  for(const [id,c] of cards)c.setAttribute?.('aria-pressed',String(id===k))
  const mine=++asked
  if(audio)Promise.resolve(k==='walk'?songOf(beat,audio.sampleRate):M.get(k)).then(b=>{if(!signal.aborted&&mine===asked)buffer=b}).catch(()=>{})
  layout()
 }
 function silence(){
  try{source?.stop()}catch{}
  source?.disconnect();source=null
  master?.disconnect();master=null
 }
 function music(){
  if(!running()){silence();return}
  const at=mode==='menu'?heard:time-count
  if(!buffer||at<-.2)return
  // 소리가 끊겼다 이어져 박자와 어긋나면 지금 자리에서 다시 튼다.
  if(source&&audio.currentTime>began&&Math.abs(audio.currentTime-began-at)>.09)silence()
  if(!source){
   master=audio.createGain();master.connect(audio.destination)
   source=audio.createBufferSource();source.buffer=buffer;source.loop=true
   source.connect(master)
   const pos=at
   source.start(audio.currentTime+Math.max(0,-pos),Math.max(0,pos)%buffer.duration)
   began=audio.currentTime-pos
  }
  master.gain.value=api.loud?.()===false?0:.48
 }
 function layout(){
  width=stage.clientWidth
  const h=tall=stage.clientHeight
  place.style.width=Math.max(width,h*1.5)+'px'
  x=width*.32;step=Math.max(104,width*.27);height=Math.min(width*.34,h*.24,210)
  ring.style.left=wave.style.left=x+'px'
  group.forEach((pet,i)=>{
   const [left,up,size]=i?spots[i-1]:[.32,24,1];pet.set('roam',height*size)
   pet.style.left=(i?width*left:x)+'px'
   pet.style.bottom=up+'%'
   pet.style.zIndex=i?Math.round(45-up)>>2:6
  })
  draw()
 }
 function draw(){
  const pos=(time-count)/beat
  layers.forEach((el,i)=>el.style.transform='translateX('+(-((pos+8)*[5,14,34,66][i]%480))+'px)')
  // 길은 노래가 흐르는 동안 왼쪽 끝에서 오른쪽 끝까지 천천히 지나간다.
  const wide=Math.max(width||0,(tall||0)*1.5)
  place.style.transform='translateX('+(-(wide-(width||0))*Math.max(0,Math.min(1,mode==='menu'?0:(time-count)/end)))+'px)'
  ring.style.transform='translate(-50%,50%) scale('+(1+.14*(1-pos+Math.floor(pos))**4)+')'
  group[0].style.transform='translateY('+(-18*Math.sin(Math.PI*Math.min(1,(time-jump)/.32)))+'px)'
  for(let i=index;i<notes.length;i++){
   const n=notes[i],left=x+(n.time-time+count)*step/beat
   if(left>width+60){if(!n.el)break;n.el.hidden=true;continue}
   if(!n.el)n.el=add('print '+n.type+(n.star?' gold':''),n.type==='hold'?'꾹':'')
   n.el.hidden=false
   n.el.style.left=Math.max(n===held?x:-60,left)+'px'
   if(n.duration)n.el.style.width=50+Math.max(0,left+n.duration/beat*step-Math.max(x,left))+'px'
  }
  progress.style.transform='scaleX('+Math.min(1,time/end)+')'
  if(mode==='count')message.textContent=Math.ceil(count/beat)
  else if(mode==='play'&&time-flash>.44)message.textContent=held?'꾹 눌러요':''
 }
 // 맞힐 때마다 뒤의 친구들이 차례로 폴짝 뛴다.
 function hop(p,i){p.animate?.([{translate:'0 0'},{translate:'0 -'+(12+i*3)+'px',easing:'ease-in'},{translate:'0 0'}],{duration:330,delay:i*45,easing:'ease-out'})}
 function tally(){
  stats.textContent=combo+' 연속'
  api.score(score(perfect,good,index,bonus+lucky)+'점');world.classList?.toggle('fever',combo>=15)
 }
 function resolve(result){
  const n=notes[index++];n.el?.remove();held=null;flash=time
  if(result==='놓침'){if(combo>=10)api.oops?.();combo=0}
  else{
   if(result==='딱!')perfect++;else good++
   jump=time
   wave.animate?.([{transform:'translate(-50%,50%) scale(.8)',opacity:.95},{transform:'translate(-50%,50%) scale('+(result==='딱!'?2.1:1.5)+')',opacity:0}],{duration:320,easing:'ease-out'})
   if(n.star){lucky+=3;api.pop?.('금빛 발자국 +3',.4,.42);api.confetti?.(.32,.7,12);api.chime?.(4)}
   group.forEach((p,i)=>i&&hop(p,i))
   if(++combo%5===0){
    if(combo%10===0){bonus+=2;api.pop?.(combo+'번 연속!',.5,.22,combo>=20);api.confetti?.(.32,.55,12+Math.min(20,combo/2));api.chime?.(combo/10)}
    if(group.length<7&&friends.length){
     // 친구가 파티 모자를 쓰고 저마다 다르게 등장한다: 풍선을 타고, 굴러서, 통통 튀어서, 빙글 돌며.
     const kind=friends.shift(),W=globalThis.Wear,hat=hats[group.length%hats.length],make=()=>api.animal(kind,'roam'),pet=W?W.with({hat},make):make(),n=group.length
     pet.classList?.add('friend','dance'+n%4);pet.style.setProperty?.('--beat',beat*2+'s')
     group.push(pet);world.append(pet);layout();api.cry(pet.species)
     pet.animate?.(arrive[n%4],{duration:900,easing:'cubic-bezier(.3,1.3,.5,1)'})
     api.pop?.((api.names?.[kind]||'친구')+' 등장!',.25,.34)
    }
   }
  }
  message.textContent=result==='놓침'?'놓침, 다음에 톡!':result
  tally()
 }
 function advance(){
  if(held&&time>=held.time+held.duration)resolve(held.grade)
  while(!held&&notes[index]&&time-notes[index].time>.145)resolve('놓침')
 }
 function begin(beats){
  silence();menu.hidden=true;mode='count';count=beats*beat
  clock(true);draw()
 }
 ;['살살','보통','빠르게'].forEach((label,i)=>buttons.append(api.button(label,()=>{
  notes=song==='walk'?chart(walk,32,bpm,i):chart(M.read(M.tunes[song].tune),64,bpm,i);end=notes.end;tally();begin(4)
 })))
 world.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||mode!=='play'&&mode!=='count'||e.target.closest('button'))return
  clock()
  if(count>.145||held)return
  advance()
  const n=notes[index]
  if(!n)return
  const grade=judge(time-count-n.time)
  // 맞히면 그 자리의 노래 가락이 난다.
  if(grade==='놓침')api.tone(300,110,{gain:.12,type:'triangle'})
  else{const f=440*2**((n.pitch-69)/12);api.tone(f,n.duration?420:230,{gain:.24,type:'triangle'});api.tone(f*2,120,{gain:.07})}
  if(grade==='놓침'){message.textContent='조금만 기다려요';flash=time;return}
  if(n.duration){
   held=n;n.grade=grade;pointer=e.pointerId;world.setPointerCapture(pointer)
   message.textContent='꾹 눌러요';flash=time
  }else resolve(grade)
 },{signal})
 function release(e){
  if(!held||pointer!==e.pointerId)return
  clock();resolve(time>=held.time+held.duration-.09?held.grade:'놓침')
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(type,release,{signal})
 api.onpause=hidden=>{
  if(hidden&&mode==='menu')silence()
  if(!hidden||!['play','count'].includes(mode))return
  clock();mode='pause';silence()
  if(held){time=held.time;held=null}
  flash=-5;jump=-5
  list.hidden=true;buttons.replaceChildren(api.button('이어서',()=>begin(3)))
  menu.firstChild.textContent='잠깐 쉬어 가요';menu.hidden=false;message.textContent=''
 }
 const observer=new ResizeObserver(layout)
 observer.observe(stage);choose(song)
 function cleanup(){observer.disconnect();silence();api.onpause=null}
 signal.addEventListener('abort',cleanup,{once:true})
 api.every(dt=>{
  if(mode==='menu'){if(buffer){heard+=dt/1000;try{music()}catch{source=null}}return}
  if(mode!=='play'&&mode!=='count')return
  clock()
  // 소리가 말썽이어도 걸음은 멈추지 않는다.
  try{music()}catch{source=null}
  if(mode==='play')advance()
  hint.textContent=held?'띠가 사라질 때까지 꾹':notes[index]?.type==='pair'?'보라색은 톡톡':notes[index]?.duration?'긴 띠는 꾹':'발자국이 원에 오면 톡'
  draw()
  if(time>=end){
   mode='done';cleanup();world.remove()
   const total=score(perfect,good,notes.length,bonus+lucky),won=stars(100*perfect+70*good,notes.length)
   api.end({score:total,unit:'점',line:songs[song][0]+' '+shine(won)+(won<3?' 별 세 개까지 조금만 더!':' 별을 다 모았어!'),more:{song,stars:won}})
  }
 })
}})
})()
