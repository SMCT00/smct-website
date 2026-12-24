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
const voices=new Map()
// 울음소리 조각들. 한 번 받은 것은 다시 받지 않는다.
function voice(species){
 if(!voices.has(species))voices.set(species,fetch('/pet/sound/'+species+'.bin').then(async r=>{
  if(!r.ok||/html/.test(r.headers.get('content-type')||''))return []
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
 if(!pieces.length||signal?.aborted)return
 const a=pieces[Math.floor(Math.random()*pieces.length)],b=audio.createBuffer(1,a.length,RATE),d=b.getChannelData(0)
 for(let i=0;i<a.length;i++)d[i]=a[i]/32768
 const s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start()
 signal?.addEventListener('abort',()=>{try{s.stop()}catch{}},{once:true})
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
   const old=[...box.querySelectorAll('img,canvas')];box.append(img)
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
 document.querySelector('#arena').replaceChildren();document.querySelector('#arena').hidden=true
 document.body.classList.remove('playing');hooks.closed?.()
}
// 화면을 가리거나 앱을 바꾸면 쉬게 한다: 게임은 api.paused를 보거나 onpause를 쓴다.
document.addEventListener('visibilitychange',()=>{if(now)now.api.onpause?.(document.hidden)})
function open(id){
 const g=list.get(id);if(!g)return
 close();unlock()
 const arena=document.querySelector('#arena'),stop=new AbortController(),signal=stop.signal
 const top=make('div','gameTop'),title=make('strong',null,g.name),score=make('span','gameScore'),stage=make('div','stage '+id)
 top.append(button('그만하기',close),title,score);arena.replaceChildren(top,stage);arena.hidden=false;document.body.classList.add('playing')
 const later=(fn,ms)=>{const t=setTimeout(()=>{if(!signal.aborted)fn()},ms);signal.addEventListener('abort',()=>clearTimeout(t),{once:true});return t}
 const api={signal,later,make,button,animal,tone,cry:s=>cry(s,signal),voice,get audio(){return audio},
  me:hooks.me?.()||{species:'dog',name:'친구'},pets:hooks.pets?.()||[],best:hooks.best?.(id)||0,call:hooks.call,
  names:hooks.names||{},species:Object.keys(hooks.names||{}),
  score:t=>{score.textContent=t},
  every(fn){let last=performance.now(),id=0;const step=t=>{if(signal.aborted)return;const dt=Math.min(250,t-last);last=t;id=requestAnimationFrame(step);if(!document.hidden)fn(dt,t)};id=requestAnimationFrame(step);signal.addEventListener('abort',()=>cancelAnimationFrame(id),{once:true})},
  // 끝: 점수를 남기고 함께 기뻐한다. 점수가 없는 놀이는 score를 빼고 부른다.
  end({score:n,unit='점',line='재미있었어! 고마워!',species=api.me.species}={}){
   if(signal.aborted||api.over)return
   api.over=true
   const best=n!=null&&n>api.best,box=make('div','gameEnd'),pet=animal(species,'love',Math.min(190,stage.clientHeight*.3))
   box.append(pet)
   if(n!=null)box.append(make('b',null,n+unit),make('small',null,best?(api.best?'내 최고 기록이에요!':'첫 기록이에요!'):'내 최고 기록 '+api.best+unit))
   box.append(make('p',null,line))
   const row=make('div','row');row.append(button('한 번 더',()=>open(id),'primary'),button('다른 게임',close));box.append(row)
   stage.append(box);[523,659,784].forEach((f,i)=>later(()=>tone(f,220),i*120));later(()=>api.cry(species),420)
   hooks.done?.(id,n)
  }}
 now={id,stop,api}
 const how=make('div','gameHow'),pet=animal(api.me.species,'idle',150)
 how.append(pet,make('h2',null,g.name),make('p',null,g.how),button('시작',()=>{unlock();how.remove();g.start(stage,api)},'primary'))
 stage.append(how)
}
globalThis.Games={ding(){unlock();tone(660,120);if(audio&&!quiet())tone(880,180,{at:audio.currentTime+.11})},add:(id,g)=>list.set(id,g),list,open,close,get playing(){return !!now},connect:h=>{hooks=h}}
})()
