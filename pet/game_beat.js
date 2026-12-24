;(()=>{
const tempos={turtle:88,chameleon:88,snake:96,whale:96,cat:108,lizard:108,parrot:108,monkey:116,rabbit:116,dog:120}
function chart(bpm,level,seed=37){
 const beat=60/bpm,notes=[]
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i*beat<62;i+=2){
  const time=i*beat,r=rand(),more=rand()
  const hold=time>12&&r<.2, pair=time>23&&r>=.2&&r<.34+.1*level
  notes.push({time,type:hold?'hold':pair?'pair':'tap',duration:hold?beat:0})
  if(pair)notes.push({time:time+beat/2,type:'second',duration:0})
  if(!hold&&more<[.08,.48,1][level])notes.push({time:time+beat,type:'tap',duration:0})
 }
 return notes
}
const judge=delta=>Math.abs(delta)<=.065?'딱!':Math.abs(delta)<=.145?'좋아':'놓침'
const score=(perfect,good,total,bonus=0)=>Math.round((100*perfect+70*good)/Math.max(1,total))+bonus
// 반주: 직접 지은 여덟 마디를 그 자리에서 소리로 만들어 되풀이한다(음원 파일 없음).
function song(beat,rate){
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
 const tune=[[0,72],[1.5,76],[2,74],[4,71],[5.5,74],[7,67],[8,71],[9,74],[10.5,76],[12,72],[13.5,69],[16,72],[17,76],[18.5,79],[20,77],[21.5,74],[23,71],[24,74],[25.5,71],[27,67],[28,69],[30,72]]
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
Games.add('beat',{name:'박자 산책',age:'초등학생부터',song:false,icon:'dog',
 how:'발자국이 발밑 원에 닿을 때 어디든 톡 눌러요. 긴 띠는 끝까지 꾹, 보라색 두 개는 연달아 두 번 눌러요.',
 logic:{chart,judge,score,tempos},
 start(stage,api){
 const {signal,audio,me}=api,bpm=tempos[me.species]||108,beat=60/bpm
 const world=api.make('div','walk')
 stage.append(world)
 function add(cls,text,parent=world){
  const el=api.make('div',cls,text)
  parent.append(el)
  return el
 }
 add('sun')
 const layers=['clouds','hills','grove','road'].map(c=>add('layer '+c))
 const ring=add('target'),track=add('track'),progress=add('distance',null,track)
 const stats=add('stats'),message=add('reply'),hint=add('hint','발자국이 원에 오면 톡')
 const menu=add('choice'),buttons=add('levels',null,menu)
 menu.prepend(api.make('b','', '어떤 걸음으로 갈까요?'))
 const group=[api.animal(me.species,'roam')],friends=Object.keys(tempos).filter(s=>s!==me.species).reverse()
 world.append(group[0])
 let width,x,step,height,notes=[],index=0,perfect=0,good=0,combo=0,bonus=0
 let mode='menu',time=0,count=0,last=0,held,pointer,flash=-5,jump=-5
 let buffer,source,master,began=0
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
 function silence(){
  try{source?.stop()}catch{}
  source?.disconnect();source=null
  master?.disconnect();master=null
 }
 function music(){
  if(!running()){silence();return}
  if(!buffer||time-count<-.2)return
  // 소리가 끊겼다 이어져 박자와 어긋나면 지금 자리에서 다시 튼다.
  if(source&&audio.currentTime>began&&Math.abs(audio.currentTime-began-(time-count))>.09)silence()
  if(!source){
   master=audio.createGain();master.connect(audio.destination)
   source=audio.createBufferSource();source.buffer=buffer;source.loop=true
   source.connect(master)
   const pos=time-count
   source.start(audio.currentTime+Math.max(0,-pos),Math.max(0,pos)%buffer.duration)
   began=audio.currentTime-pos
  }
  master.gain.value=api.loud?.()===false?0:.48
 }
 if(audio)song(beat,audio.sampleRate).then(b=>{if(!signal.aborted)buffer=b}).catch(()=>{})
 function layout(){
  width=stage.clientWidth
  const h=stage.clientHeight
  x=width*.32;step=Math.max(96,width*.245);height=Math.min(width*.34,h*.24,210)
  ring.style.left=x+'px'
  group.forEach((pet,i)=>{
   pet.set('roam',height*(i ? .46 : 1))
   pet.style.left=(i?x*(i%2 ? .55 : .23):x)+'px'
   pet.style.bottom=i?24+Math.ceil(i/2)*9+'%':'24%'
   pet.style.zIndex=6-i
  })
  draw()
 }
 function draw(){
  const pos=(time-count)/beat
  layers.forEach((el,i)=>el.style.transform='translateX('+(-((pos+8)*[5,14,34,66][i]%480))+'px)')
  ring.style.transform='translate(-50%,50%) scale('+(1+.14*(1-pos+Math.floor(pos))**4)+')'
  group[0].style.transform='translateY('+(-18*Math.sin(Math.PI*Math.min(1,(time-jump)/.32)))+'px)'
  for(let i=index;i<notes.length;i++){
   const n=notes[i],left=x+(n.time-time+count)*step/beat
   if(left>width+60){if(!n.el)break;n.el.hidden=true;continue}
   if(!n.el)n.el=add('print '+n.type,n.type==='hold'?'꾹':'')
   n.el.hidden=false
   n.el.style.left=Math.max(n===held?x:-60,left)+'px'
   if(n.duration)n.el.style.width=42+Math.max(0,left+step-Math.max(x,left))+'px'
  }
  progress.style.transform='scaleX('+Math.min(1,time/64)+')'
  if(mode==='count')message.textContent=Math.ceil(count/beat)
  else if(mode==='play'&&time-flash>.44)message.textContent=held?'꾹 눌러요':''
 }
 function tally(){
  stats.textContent=combo+' 연속'
  api.score(score(perfect,good,index,bonus)+'점');world.classList?.toggle('fever',combo>=15)
 }
 function resolve(result){
  notes[index++].el?.remove();held=null;flash=time
  if(result==='놓침'){if(combo>=10)api.oops?.();combo=0}
  else{
   if(result==='딱!')perfect++;else good++
   jump=time
   if(++combo%10===0){
    bonus+=2;api.pop?.(combo+'번 연속!',.5,.22,combo>=20);api.confetti?.(.32,.55,12+Math.min(20,combo/2));api.chime?.(combo/10)
    if(group.length<5){
     const pet=api.animal(friends.shift(),'roam')
     group.push(pet);world.append(pet);layout();api.cry(pet.species)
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
  menu.hidden=true;mode='count';count=beats*beat
  clock(true);draw()
 }
 ;['살살','보통','빠르게'].forEach((label,i)=>buttons.append(api.button(label,()=>{
  notes=chart(bpm,i,Math.floor(Math.random()*4294967296));tally();begin(4)
 })))
 world.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||mode!=='play'&&mode!=='count'||e.target.closest('button'))return
  clock()
  if(count>.145||held)return
  advance()
  const n=notes[index]
  if(!n)return
  const grade=judge(time-count-n.time)
  // 맞힐수록 음이 한 계단씩 올라간다.
  api.tone(grade==='놓침'?300:523.25*2**([0,2,4,7,9,12,14,16,19,21][combo%10]/12),110,{gain:.15,type:'triangle'})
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
  if(!hidden||!['play','count'].includes(mode))return
  clock();mode='pause';silence()
  if(held){time=held.time;held=null}
  flash=-5;jump=-5
  buttons.replaceChildren(api.button('이어서',()=>begin(3)))
  menu.firstChild.textContent='잠깐 쉬어 가요';menu.hidden=false;message.textContent=''
 }
 const observer=new ResizeObserver(layout)
 observer.observe(stage);layout()
 function cleanup(){observer.disconnect();silence();api.onpause=null}
 signal.addEventListener('abort',cleanup,{once:true})
 api.every(()=>{
  if(mode!=='play'&&mode!=='count')return
  clock()
  // 소리가 말썽이어도 걸음은 멈추지 않는다.
  try{music()}catch{source=null}
  if(mode==='play')advance()
  hint.textContent=held?'띠가 사라질 때까지 꾹':notes[index]?.type==='pair'?'보라색은 톡톡':notes[index]?.duration?'긴 띠는 꾹':'발자국이 원에 오면 톡'
  draw()
  if(time>=64){
   mode='done';cleanup();world.remove()
   api.end({score:score(perfect,good,notes.length,bonus),unit:'점',line:'함께 걸어서 즐거웠어! 연속 보너스 '+bonus+'점'})
  }
 })
}})
})()
