// 놀이터: 동물과 함께 하는 짧은 게임. 게임마다 파일이 하나씩 있고, 여기서는 시작·끝·소리·그림을 맡는다.
// 광고·결제·뽑기는 없다. 져도 아이의 상태는 나빠지지 않는다.
;(()=>{
const list=new Map(),RATE=24000
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
const button=(text,fn,cls)=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b}
let audio,now=null,hooks={}
const quiet=()=>!hooks.sound?.()
function unlock(){try{audio??=new AudioContext();if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}}
// 짧은 효과음. at은 audio 시계 기준 시각(없으면 바로).
function tone(freq,ms=120,{type='sine',gain=.16,at}={}){
 if(!audio||quiet())return
 const t=at??audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+ms/1000)
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+ms/1000+.02)
}
// 이어 맞힐수록 음이 올라가는 "잘했어" 소리. 다섯 음만 써서 노래와 부딪히지 않는다.
const steps=[0,2,4,7,9,12,14,16,19,21,24]
function chime(k=0){for(let i=0;i<3;i++)tone(523.25*2**(steps[Math.min(steps.length-1,Math.min(k,8)+i)]/12),190,{type:'triangle',gain:.2,at:audio&&audio.currentTime+i*.07})}
function thud(){tone(150,90,{type:'triangle',gain:.3});tone(392,60,{gain:.07})}
function oops(){tone(250,130,{type:'triangle',gain:.13});tone(196,190,{type:'triangle',gain:.13,at:audio&&audio.currentTime+.11})}
// 게임 노래: 노래 끄기는 모든 게임에 함께 통한다. 화면을 떠나면 멈춘다.
let muted=false
function player(signal){
 let id,src,gain,rate=1,dead=false
 const loud=()=>!muted&&!quiet()&&!document.hidden
 const stop=()=>{try{src?.stop()}catch{}try{src?.disconnect();gain?.disconnect()}catch{}src=gain=null}
 const go=async()=>{
  const want=id;if(!want||!audio||!globalThis.Music||!loud()||src)return
  try{
   const b=await Music.get(want);if(dead||src||id!==want||!loud())return
   gain=audio.createGain();gain.gain.value=.3;gain.connect(audio.destination)
   src=audio.createBufferSource();src.buffer=b;src.loop=true;src.playbackRate.value=rate;src.connect(gain);src.start()
  }catch{stop()}
 }
 const sync=()=>{if(loud())go();else stop()}
 signal.addEventListener('abort',()=>{dead=true;stop()},{once:true})
 return {loud,sync,play(next){if(next!==id){stop();id=next}sync()},speed(r){rate=r;if(src)src.playbackRate.setTargetAtTime(r,audio.currentTime,.3)},low(on){if(gain)gain.gain.setTargetAtTime(on?.1:.3,audio.currentTime,.1)}}
}
// 영어 낱말은 기기의 영어 목소리로 한 번 읽어 준다.
function speak(text){
 if(quiet()||!globalThis.speechSynthesis)return
 try{const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}
}
const calm=()=>globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches
// 색종이와 떠오르는 글자. 자리만 옮기고 흐리게 하는 움직임이라 휴대폰이 느려지지 않는다.
function confetti(stage,x=.5,y=.4,n=18){
 if(calm()||!stage.animate)return
 const box=make('div','bits'),w=stage.clientWidth,h=stage.clientHeight;box.setAttribute('aria-hidden','true')
 for(let i=0;i<n;i++){
  const bit=make('i'),a=Math.PI*2*i/n+Math.random()*.5,far=70+Math.random()*110;bit.style.cssText='left:'+x*w+'px;top:'+y*h+'px;background:'+['#ff5d5d','#ffc93c','#46c16f','#4aa8ff','#b779ff'][i%5];box.append(bit)
  bit.animate([{transform:'translate(0,0) scale(.4)'},{transform:`translate(${Math.cos(a)*far}px,${Math.sin(a)*far-50}px) rotate(${200+i*40}deg)`,opacity:1,offset:.45},{transform:`translate(${Math.cos(a)*far*1.2}px,${Math.sin(a)*far+150}px) rotate(${500+i*60}deg)`,opacity:0}],{duration:900+Math.random()*350,easing:'cubic-bezier(.15,.7,.4,1)',fill:'forwards'})
 }
 stage.append(box);setTimeout(()=>box.remove(),1300)
}
function pop(stage,text,x=.5,y=.35,big){
 const p=make('b','popText'+(big?' big':''),text);p.style.left=x*100+'%';p.style.top=y*100+'%';p.setAttribute('aria-hidden','true');stage.append(p)
 p.animate?.([{transform:'translate(-50%,-30%) scale(.5)',opacity:0},{transform:'translate(-50%,-60%) scale(1.15)',opacity:1,offset:.18},{transform:'translate(-50%,-70%) scale(1)',opacity:1,offset:.7},{transform:'translate(-50%,-130%) scale(1)',opacity:0}],{duration:big?1100:850,easing:'ease-out',fill:'forwards'})
 setTimeout(()=>p.remove(),big?1100:850)
}
const voices=new Map()
// 울음소리 조각들. 한 번 받은 것은 다시 받지 않는다.
function voice(species){
 if(!voices.has(species))voices.set(species,fetch('/pet/sound/'+species+'.bin').then(async r=>{
  if(!r.ok||/html/.test(r.headers.get('content-type')||'')){voices.delete(species);return []}
  const buf=await r.arrayBuffer(),n=new Int32Array(buf,0,1)[0],out=[]
  let at=4+n*4
  for(const len of new Int32Array(buf,4,n)){out.push(new Int16Array(buf,at,len));at+=len*2}
  return out
 }).catch(()=>{voices.delete(species);return []}))
 return voices.get(species)
}
async function cry(species,signal){
 if(!audio||quiet())return
 const pieces=await voice(species)
 if(!pieces.length||signal?.aborted)return false
 const a=pieces[Math.floor(Math.random()*pieces.length)],b=audio.createBuffer(1,a.length,RATE),d=b.getChannelData(0)
 for(let i=0;i<a.length;i++)d[i]=a[i]/32768
 const s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start()
 signal?.addEventListener('abort',()=>{try{s.stop()}catch{}},{once:true})
 return true
}
// 동물 그림. 키(선 높이)를 px로 주면 동작에 맞는 크기로 그린다. set(이름)으로 동작을 바꾼다.
function animal(species,name='idle',tall=120){
 const box=make('span','pet'),look=hooks.look?.(species)||species;let shown
 box.species=species
 box.set=(next,size=tall)=>{
  tall=size;const p=Film.picture(look,next)||Film.picture(look,'idle')||{src:'img/char_'+species+'.png',ratio:1}
  box.act=next;box.time=p.time||4000;box.speed=p.speed||.4;box.style.height=p.ratio*tall+'px'
  if(shown!==p.src){
   shown=p.src;const img=p.node?p.node():make('img');img.alt='';img.draggable=false;if(!p.node)img.src=p.src
   const old=[...box.querySelectorAll(':scope>img,:scope>canvas')];box.append(img);globalThis.Wear?.cover(img,box,look,Film.picture(look,next)?next:'idle')
   // 새 그림이 뜰 때까지 앞 그림을 둔다.
   if(old.length){img.style.visibility='hidden';img.onload=()=>{old.forEach(o=>o.remove());img.style.visibility=''}}
  }
  return box
 }
 return box.set(name)
}
function close(){
 if(!now)return
 now.stop.abort();now=null
 try{globalThis.speechSynthesis?.cancel()}catch{}
 document.querySelector('#arena').replaceChildren();document.querySelector('#arena').hidden=true
 document.body.classList.remove('playing');hooks.closed?.()
}
// 화면을 가리거나 앱을 바꾸면 쉬게 한다: 게임은 api.paused를 보거나 onpause를 쓴다.
document.addEventListener('visibilitychange',()=>{if(now){now.api.onpause?.(document.hidden);now.song.sync()}})
function open(id,opt){
 const g=list.get(id);if(!g)return
 close();unlock()
 const arena=document.querySelector('#arena'),stop=new AbortController(),signal=stop.signal
 const top=make('div','gameTop'),title=make('strong',null,g.name),score=make('span','gameScore'),stage=make('div','stage '+id)
 const song=player(signal),name=()=>muted?'노래 켜기':'노래 끄기',mute=button(name(),()=>{muted=!muted;mute.textContent=name();unlock();song.sync()},'mute')
 top.append(button('그만하기',close),title,score,mute);arena.replaceChildren(top,stage);arena.hidden=false;document.body.classList.add('playing')
 const later=(fn,ms)=>{const t=setTimeout(()=>{if(!signal.aborted)fn()},ms);signal.addEventListener('abort',()=>clearTimeout(t),{once:true});return t}
 const api={signal,later,make,button,animal,tone,cry:s=>cry(s,signal),audible:()=>!!audio&&!quiet(),voice,get audio(){return audio},chime,thud,oops,loud:song.loud,speed:song.speed,confetti:(...a)=>confetti(stage,...a),pop:(...a)=>pop(stage,...a),
  // 점수가 내 기록을 넘는 순간을 한 번 축하한다.
  points(n,unit='점'){score.textContent=n+unit;if(api.best&&n>api.best&&!api.record){api.record=true;pop(stage,'신기록!',.5,.25,true);confetti(stage,.5,.3,26);chime(5)}},
  me:hooks.me?.()||{species:'dog',name:'친구'},pets:hooks.pets?.()||[],best:hooks.best?.(id)||0,fuel:hooks.fuel?.()??100,refuel:hooks.refuel,own:id=>!!hooks.own?.(id),car:hooks.car?.(),gear:hooks.gear?.(),opt,shop:tab=>{close();hooks.shop?.(tab)},songs:hooks.songs?.()||{},level:hooks.level?.(),speak,call:hooks.call,
  names:hooks.names||{},species:Object.keys(hooks.names||{}),
  score:t=>{score.textContent=t},
  every(fn){let last=performance.now(),id=0;const step=t=>{if(signal.aborted)return;const dt=Math.min(250,t-last);last=t;id=requestAnimationFrame(step);if(!document.hidden)fn(dt,t)};id=requestAnimationFrame(step);signal.addEventListener('abort',()=>cancelAnimationFrame(id),{once:true})},
  // 끝: 점수를 남기고 함께 기뻐한다. 점수가 없는 놀이는 score를 빼고 부른다.
  end(o={}){if(signal.aborted||api.over)return;api.over=true;result(o,[button('한 번 더',()=>open(id),'primary'),button('다른 게임',close)])},
  // 한 종목의 끝: 결과와 크레딧을 보여 주고 게임 안에 그대로 머문다.
  finish({back,again,...o}={}){
   if(signal.aborted||api.over)return
   const leave=fn=>()=>{box.remove();song.low(false);api.record=false;fn()},box=result(o,[button('한 번 더',leave(()=>again()),'primary'),button('다른 종목',leave(()=>back())),button('올림픽 끝내기',close)])
   if(o.score>api.best)api.best=o.score
  }}
 function result({score:n,unit='점',line='재미있었어! 고마워!',species=api.me.species,more},buttons){
   song.speed(1);song.low(true)
   const best=n!=null&&n>api.best,box=make('div','gameEnd'),pet=animal(species,'love',Math.min(190,stage.clientHeight*.3))
   box.append(pet)
   if(n!=null)box.append(make('b',null,n+unit),make('small',null,best?(api.best?'내 최고 기록이에요!':'첫 기록이에요!'):'내 최고 기록 '+api.best+unit))
   const paid=make('p','paid');paid.setAttribute('role','status');box.append(make('p',null,line),paid)
   const row=make('div','row');row.append(...buttons);box.append(row)
   stage.append(box);confetti(stage,.5,.35,best?34:20);[523,659,784,1047].forEach((f,i)=>later(()=>tone(f,i<3?160:420,{type:'triangle',gain:.2}),i*120));later(()=>api.cry(species),420)
   // 받은 크레딧은 서버가 정해서 알려 준다.
   Promise.resolve(hooks.done?.(id,n,more)).then(c=>{if(c&&!signal.aborted)paid.replaceChildren(...(c.last?[make('i','coin'),make('b',null,'+'+c.last+' 크레딧'),make('span',null,'모은 크레딧 '+c.n)]:[make('span',null,'오늘 크레딧은 다 모았어요. 내일 또 모아요!')]))}).catch(()=>{if(!signal.aborted)paid.textContent='연결이 끊겨서 크레딧이 담겼는지 모르겠어요. 아이템샵에서 확인해 주세요.'})
   return box
 }
 now={id,stop,api,song}
 if(g.song!==false)song.play(g.song||id)
 const how=make('div','gameHow'),pet=animal(api.me.species,'idle',150)
 how.append(pet,make('h2',null,g.name),make('p',null,g.how),button('시작',()=>{unlock();how.remove();g.start(stage,api)},'primary'))
 stage.append(how)
}
// 악보 가게에서 미리 듣기: 앞 소절만 들려준다.
let humming=[]
function hum(tune,pace=.36){
 unlock();for(const o of humming)clearTimeout(o);humming=[];let at=60
 for(const [key,len] of tune.slice(0,20)){const f=440*2**((key-69)/12);humming.push(setTimeout(()=>{tone(f,Math.max(260,len*pace*1100),{type:'triangle',gain:.2});tone(f*2,180,{gain:.05})},at));at+=len*pace*1000}
}
globalThis.Games={hum,ding(){unlock();tone(660,120);if(audio&&!quiet())tone(880,180,{at:audio.currentTime+.11})},add:(id,g)=>list.set(id,g),list,open,close,get playing(){return !!now},connect:h=>{hooks=h}}
})()
