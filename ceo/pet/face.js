'use strict'
globalThis.Face=(()=>{
 const faces=new Set()
 let current,frame,blinking=false
 // 입 모양 순서: 다묾, 이·으, 반쯤, 오·우, 아. 아래 그림부터 차례로 겹친다.
 const A=[0,0,0,0,1],AE=[0,.35,.65,0,0],EO=[0,0,1,0,0],O=[0,0,0,1,0],U=[.15,0,0,.85,0],I=[.1,.9,0,0,0],SHUT=[1,0,0,0,0]
 const vowels=[A,AE,A,AE,EO,AE,EO,AE,O,A,AE,AE,O,U,EO,AE,I,U,I,I,I]
 const glides={2:I,3:I,6:I,7:I,9:O,10:O,11:O,12:I,14:U,15:U,16:U,17:I}
 const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
 function syllable(c){
  const n=c.charCodeAt(0)-44032
  if(!(n>=0&&n<11172)){const v=/[a-z0-9]/i.test(c)?mix(SHUT,EO,.7):SHUT;return [v,v,v,v]}
  const m=Math.floor(n/28)%21,v=vowels[m],g=glides[m]||v
  return [[6,7,8,17].includes(Math.floor(n/588))?SHUT:mix(g,SHUT,.45),g,v,
   [10,11,14,16,17,18,26].includes(n%28)?SHUT:mix(v,SHUT,n%28?.45:.15)]
 }
 const times=[0,.28,.5,.74,1]
 function pose(text,pos){
  const i=Math.floor(pos),at=pos-i
  if(i<0||i>=text.length)return SHUT
  const keys=[...syllable(text[i]),i+1<text.length?syllable(text[i+1])[0]:SHUT]
  let k=0
  while(k<3&&at>=times[k+1])k++
  const x=Math.min(1,(at-times[k])/(times[k+1]-times[k]))
  return mix(keys[k],keys[k+1],x*x*(3-2*x))
 }
 // 소리가 작으면 크게 벌리지 않고, 소리가 없으면 다문다.
 function voiced(w,e){
  const big=w[4]*Math.min(1,.25+e*1.1),out=[0,w[1],w[2]+w[4]-big,w[3],big].map(v=>v*Math.min(1,e*2.2))
  out[0]=1-out[1]-out[2]-out[3]-out[4]
  return out
 }
 function shape(c,phase=.5){
  const n=c.charCodeAt(0)-44032
  if(!(n>=0&&n<11172))return /[a-z0-9]/i.test(c)?.55:0
  if(phase<.24&&[6,7,8,17].includes(Math.floor(n/588))||
     phase>.73&&[10,11,14,16,17,18,26].includes(n%28))return 0
  return [1,1,1,1,.72,1,.72,.8,.45,.8,.75,.45,.45,.4,.6,.6,.4,.4,.25,.3,.25][Math.floor(n/28)%21]
 }
 function opening(c,phase,rms){
  return rms<.006?0:shape(c,phase)*Math.min(1,rms*16)
 }
 function choose(list){
  const rank=v=>/natural|online/i.test(v.name)?0:/google/i.test(v.name)?1:2
  return list.filter(v=>/^ko(?:-|$)/i.test(v.lang)).sort((a,b)=>rank(a)-rank(b))[0]
 }
 function attach(box,name){
  const layers=['wide','round','open','blink'].map(k=>{
   const img=document.createElement('img')
   img.className='piece';img.alt='';img.style.opacity=0;img.onerror=()=>{img.style.visibility='hidden'}
   // 입 그림이 없는 아이는 찾지 않는다(헛걸음 방지).
   if(lips[name])img.src='img/mouth/'+name+'_'+k+'.webp';else img.style.visibility='hidden'
   box.append(img)
   return img
  })
  // 입이 넓은 아이들은 입 안만 조금씩 벌어지는 그림 여섯 장을 쓴다.
  const bites=!stepped.has(name)?null:[1,2,3,4,5,6].map(n=>{
   const img=document.createElement('img')
   img.className='piece';img.alt='';img.style.opacity=0;img.style.transition='none'
   img.src='img/mouth/'+name+'_open'+n+'.webp';box.append(img)
   return img
  })
  faces.add({box,layers,name,bites})
 }
 // 사진마다 윗입술 자리(가로, 세로 비율). 벌린 입 그림을 여기에 고정하고 아래턱처럼 접었다 편다.
 const lips={cat_baby:[0.5,0.5808],dog_adult:[0.4936,0.4613],dog_baby:[0.5014,0.5836],cat_teen:[0.5023,0.4903],dog_teen:[0.4922,0.4703],dog_old:[0.4954,0.4627],cat_adult:[0.5005,0.5428],turtle_adult:[0.5833,0.6913],cat_old:[0.4995,0.5407],turtle_teen:[0.5718,0.7017],turtle_old:[0.6225,0.6119],turtle_baby:[0.5958,0.7175],monkey_baby:[0.488,0.605],monkey_adult:[0.4784,0.509],monkey_teen:[0.4788,0.442],monkey_old:[0.4972,0.5145],rabbit_baby:[0.5078,0.6699],rabbit_teen:[0.5097,0.6098],rabbit_adult:[0.5129,0.6119],rabbit_old:[0.5166,0.5773],char_dog:[0.5769,0.3105],char_cat:[0.3702,0.3596],char_turtle:[0.5041,0.4719],char_monkey:[0.3966,0.3575],char_rabbit:[0.5092,0.3965],char_parrot:[0.3,0.44],char_lizard:[0.4137,0.1849],char_chameleon:[0.235,0.52],char_whale:[0.4533,0.4935],char_snake:[0.4379,0.2723]}
 const stepped=new Set(['char_turtle','char_lizard','char_chameleon','char_whale','char_snake'])
 const widest={dog_baby:.8,char_dog:.85,char_cat:.72}
 function jaw(weights,most=1){
  const open=Math.min(1,weights[4]+weights[2]*.5)*most
  return {open,show:Math.min(1,open/.12),x:.86+.14*open,y:.1+.9*open,wide:Math.min(1,weights[1]*1.2),round:Math.min(1,weights[3]*1.15)*Math.max(0,1-open*1.5)}
 }
 function origin(img,at){
  const W=img.clientWidth,H=img.clientHeight,w=img.naturalWidth,h=img.naturalHeight
  const k=(getComputedStyle(img).objectFit==='contain'?Math.min:Math.max)(W/w,H/h)
  return (W/2+(at[0]-.5)*w*k).toFixed(1)+'px '+(H/2+(at[1]-.5)*h*k).toFixed(1)+'px'
 }
 function paint(weights=SHUT,energy=0){
  for(const f of faces){
   const {box,layers:[wide,round,open,eye],name}=f
   if(!box.isConnected){faces.delete(f);continue}
   const j=jaw(weights,widest[name])
   wide.style.opacity=j.wide;round.style.opacity=j.round;open.style.opacity=j.open>.01?j.show:0
   if(f.bites){
    const k=Math.round(j.open*6);open.style.opacity=0
    f.bites.forEach((img,i)=>{img.style.opacity=i+1===k?1:0})
   }else if(j.open>.01&&lips[name]){
    const size=open.clientWidth+'x'+open.clientHeight
    if(f.size!==size&&open.naturalWidth){f.size=size;open.style.transformOrigin=origin(open,lips[name])}
    open.style.transform='scale('+j.x.toFixed(3)+','+j.y.toFixed(3)+')'
   }
   eye.style.opacity=blinking?1:0
   const t=performance.now()
   box.style.rotate=current?(Math.sin(t/830)*.9+Math.sin(t/1370)*.6).toFixed(3)+'deg':''
   box.style.translate=current?'0 '+(energy*.5).toFixed(3)+'%':''
   box.style.scale=current?String(1+.006*Math.sin(t/900)):''
  }
 }
 function stop(){
  current=null
  if(frame)cancelAnimationFrame(frame)
  frame=0;paint()
 }
 function tick(){
  frame=0
  if(!current||document.hidden)return
  const p=current,t=performance.now()
  if(t-p.last<15){frame=requestAnimationFrame(tick);return}
  let goal=1
  if(p.node){
   p.node.getFloatTimeDomainData(p.buf)
   let sum=0
   for(const x of p.buf)sum+=x*x
   const rms=Math.sqrt(sum/p.buf.length)
   goal=rms<.006?0:Math.min(1,rms*9)
  }
  const dt=t-p.last,ease=ms=>1-Math.exp(-dt/ms)
  p.energy+=(goal-p.energy)*ease(goal>p.energy?35:70)
  p.weights=mix(p.weights,voiced(pose(p.text,p.position()),p.energy),ease(48))
  p.last=t;paint(p.weights,p.energy)
  frame=requestAnimationFrame(tick)
 }
 function start(text,position,node){
  stop()
  current={text,position,node,buf:node&&new Float32Array(node.fftSize),last:performance.now()-20,energy:0,weights:SHUT}
  tick()
 }
 function boundary(u){
  let time,index=0
  u.onstart=()=>{time=performance.now();start(u.text,()=>index+(performance.now()-time)/175)}
  u.onboundary=e=>{index=e.charIndex;time=performance.now()}
 }
 if(typeof document!=='undefined'){
  const schedule=()=>{setTimeout(()=>{
   if(!document.hidden){
    blinking=true;if(!current)paint()
    setTimeout(()=>{blinking=false;if(!current)paint()},130)
   }
   schedule()
  },3000+Math.random()*3000)}
  schedule()
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){cancelAnimationFrame(frame);paint();for(const {box} of faces){box.style.rotate=box.style.scale=box.style.translate=''}}
   else tick()
  })
 }
 return {lipOf:name=>lips[name]||[.5,.5],get weights(){return current?.weights},shape,pose,jaw,voiced,opening,choose,attach,start,boundary,stop,get active(){return !!current}}
})()
