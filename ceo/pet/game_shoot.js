;(()=>{
const W=336,H=360,SHIP_Y=311,TAU=Math.PI*2
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
const patterns=[
 ['..222..','.11111.','11...11'],
 ['.3...3.','23.2.32','.22222.','..1.1..'],
 ['...4...','..323..','.42.24.','41...14'],
 ['4.....4','.34343.','234.432','.1...1.'],
 ['.43.34.','32.4.23','..434..','3.212.3']
]
const limit=[24,26,32,28,30]
const colors=['#8deaff','#64ffb0','#ffe27a','#e2a0ff','#ff9b65','#ff78aa','#ffe27a','#82f0ff','#fff2ad']
const gifts=['두 갈래 총','방패','천천히']
const dots=[
 ['0001000','0012100','0012100','0112110','1111111','1103011','0003000'],
 ['0011100','0111110','1121211','1111111','0111110','0100010'],
 ['0001000','1001001','0111110','1121211','0111110','0100010','1000001'],
 ['0011100','0111110','0121210','1111111','1101011','0101010','1000001'],
 ['1000001','1101011','0111110','1121211','1111111','0100010','1000001'],
 ['010000010','111000111','111111111','011111110','112111211','111232111','010111010','000101000'],
 ['0011100','0001000','1111111','1221221','1111111','0111110','0111110'],
 ['0011100','0100010','1002001','1022201','1002001','0100010','0011100'],
 ['1001001','0103010','0033300','1332331','0033300','0103010','1001001']
]
function formation(round,group=0){
 const rows=patterns[round-1]
 if(!rows)return []
 return rows.flatMap((row,y)=>Array.from(row,(kind,x)=>({
  x:W/2+(x-3)*(group?36:39)+(group&&y%2?7:0),
  y:59+y*27+(group?9:0), kind:Number(kind), lane:(x+y+group)%2
 })).filter(enemy=>enemy.kind))
}
function curve(a,b,c,d,t){
 const u=1-t
 return {
  x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,
  y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y
 }
}
function entryPath(round,lane,home,progress){
 const t=clamp(progress,0,1)
 const mirror=x=>lane?W-x:x
 const routes=[
  [[-28,20],[38,190],[258,163]],
  [[34,-30],[-52,161],[274,202]],
  [[208,-28],[-44,25],[12,233]],
  [[-30,126],[136,225],[303,30]],
  [[95,-32],[323,10],[-10,260]]
 ]
 const [a,b,c]=routes[round-1].map(([x,y])=>({x:mirror(x),y}))
 return curve(a,b,c,home,ease(t))
}
function collides(a,b){
 const x=a.x-b.x,y=a.y-b.y
 return x*x+y*y<=(a.r+b.r)**2
}
function divePath(origin,home,side,t){
 const tip={x:clamp(origin.x+side*72,42,W-42),y:SHIP_Y-34}
 if(t<.57)return curve(origin,{x:origin.x-side*62,y:origin.y+48},{x:tip.x+side*52,y:tip.y-64},tip,t/.57)
 return curve(tip,{x:tip.x-side*45,y:tip.y+21},{x:home.x+side*95,y:home.y+95},home,ease((t-.57)/.43))
}

globalThis.Games?.add('shoot',{
 name:'별나라 지킴이',age:'초등학생부터',icon:'cat',song:'wave',
 how:'아래쪽을 누르고 좌우로 끌면 우주선이 움직여요. 총알은 저절로 나가요. 컴퓨터에서는 ← →로 움직이고 스페이스를 누르면 더 빨리 쏴요. 적의 총알을 피하고 선물을 받아 다섯 판을 지켜요!',
 logic:{formation,entryPath,collides,divePath},
 start(stage,api){
  const {make,signal}=api
  const root=make('div','shootCabinet'),hud=make('div','shootHud'),field=make('div','shootField')
  const canvas=make('canvas','shootCanvas'),scoreText=make('b'),roundText=make('b'),livesText=make('b')
  const bossBar=make('div','shootBoss'),meter=make('progress'),notice=make('div','shootNotice')
  const joyBox=make('div','shootJoy'),banner=make('strong'),detail=make('span')
  const dragStrip=make('div','shootDrag','좌우로 끌어요  ·  ← → / 스페이스')
  const ctx=canvas.getContext('2d')
  if(!ctx){api.end({score:0,line:'이 기기에서 게임 화면을 열 수 없어요.'});return}
  canvas.setAttribute('aria-label','별나라 우주선 경기장')
  meter.setAttribute('aria-label','대장 체력')
  bossBar.append(make('span',null,'대장'),meter)
  notice.setAttribute('role','status')
  joyBox.setAttribute('aria-hidden','true')
  notice.append(joyBox,banner,detail)
  field.append(canvas,bossBar,notice)
  for(const [name,value] of [['점수',scoreText],['판',roundText],['남은 배',livesText]]){
   const cell=make('div')
   cell.append(make('span',null,name),value)
   hud.append(cell)
  }
  root.append(hud,field,dragStrip)
  stage.append(root)

  let atlas=null
  if(typeof Image==='function'){
   const image=new Image()
   image.onload=()=>{
    if(!signal.aborted&&image.naturalWidth===image.naturalHeight&&image.naturalWidth>=3)atlas=image
   }
   image.src='img/space_items.webp'
  }
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const ship={x:W/2,y:SHIP_Y,r:8}
  const layers=[{speed:8,size:1,color:'#526592',n:47},{speed:21,size:2,color:'#7796c8',n:29},{speed:43,size:2,color:'#b9dcf1',n:14}]
  for(const layer of layers){
   layer.stars=Array.from({length:layer.n},()=>({x:Math.random()*W,y:Math.random()*H}))
  }
  const held=new Set()
  let width=1,zoom=1,offsetX=0,offsetY=0,drag=null,hidden=!!document.hidden
  let score=0,lives=3,round=1,phase='intro',clock=0,age=0,ended=false
  let group=0,diveAt=0,bossSent=false,bonusSent=0,bonusHits=0,shotWait=0,notes=0,shake=0,joy=0,noticeLeft=0
  let invincible=0,twin=0,shield=false,slow=0,dropIndex=0,kills=0
  let enemies=[],shots=[],danger=[],drops=[],sparks=[],flashes=[]
  const chirp=(freq,ms,gain=.037)=>api.tone(freq,ms,{type:'square',gain})
  const live=()=>!ended&&!api.over&&!signal.aborted
  const flashing=()=>invincible>0&&Math.floor(invincible*9)%2===0

  function syncHud(){
   scoreText.textContent=String(score)
   roundText.textContent=round+' / 5'
   livesText.textContent=String(lives)
   api.score?.(score+'점')
  }
  function award(points){score+=points;syncHud()}
  function announce(title,sub='',seconds=1.4){
   banner.textContent=title
   detail.textContent=sub
   detail.hidden=!sub
   notice.hidden=false
   noticeLeft=seconds
  }
  function celebrate(){
   joyBox.replaceChildren(api.animal(api.me.species,'love',34))
   joy=1.25
  }
  function clearInput(){
   held.clear()
   const previous=drag
   drag=null
   if(previous&&root.hasPointerCapture(previous.id))root.releasePointerCapture(previous.id)
  }
  function finish(won){
   if(!live())return
   ended=true
   clearInput()
   api.end({score,line:won?'다섯 판을 모두 지켰어요!':'별나라를 지켜 줘서 고마워요!'})
  }
  function changePhase(next){
   phase=next
   clock=0
   danger=[]
   if(next==='intro'){
    enemies=[]; shots=[]; drops=[]
    group=0; bossSent=false; kills=0
    announce(round+'판',round===3?'대장이 오는 판이에요':'별나라를 지켜요!',1.1)
   }
   if(next==='wave'){
    addGroup()
    diveAt=4.4-round*.31
   }
   if(next==='clear'){
    award(24)
    celebrate()
    const next=enemies.some(e=>e.max)?'대장이 달아났어요':round===5?'별나라가 안전해졌어요':'다음은 보너스 판이에요'
    announce(round+'판을 지켰어요!',next,1.5)
    chirp(880,105,.055)
   }
   if(next==='bonus'){
    enemies=[]; shots=[]; drops=[]
    bonusSent=0; bonusHits=0
    announce('잘 맞히기 보너스 판','지나가는 적을 맞혀요!',1.35)
    chirp(698,90)
   }
   if(next==='result'){
    enemies=[]; shots=[]
    if(bonusHits===9)award(24)
    announce(bonusHits+'마리 맞혔어요!',bonusHits===9?'모두 맞히기 점수 +24':'다음 판으로 가요',1.45)
   }
  }
  function addGroup(){
   const count=group++
   const squad=formation(round,count)
   const lanes=[0,0]
   for(const enemy of squad){
    const delay=lanes[enemy.lane]++*(.19-round*.011)+enemy.lane*.26
    enemies.push({...enemy,hx:enemy.x,hy:enemy.y,r:10,hp:1,entered:clock+delay,active:false,shot:false})
   }
  }
  function addBoss(){
   bossSent=true
   enemies.push({kind:5,x:W/2,y:-46,r:26,hp:24,max:24,entered:clock,active:true,fire:clock+2.75})
   announce('대장이 왔어요!','총알을 피해 맞혀요',1.45)
   chirp(118,150,.06)
  }
  function addBonus(index){
   enemies.push({kind:1+index%4,x:-30,y:34,r:11,hp:1,entered:clock,active:false,bonus:true,lane:index%2,band:index%3})
  }
  function burst(x,y,color,strong=false){
   const count=strong?24:9
   for(let i=0;i<count;i++){
    const angle=TAU*i/count+Math.random()*.3,speed=36+Math.random()*108
    sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.25+Math.random()*.37,color:i%3?color:'#fff5cf'})
   }
   flashes.push({x,y,life:.22,size:strong?44:23})
   shake=Math.max(shake,strong ? .23 : .095)
  }
  function fire(){
   const fast=held.has('Space')
   for(const side of twin>0?[-1,1]:[0]){
    shots.push({x:ship.x+side*7,y:SHIP_Y-14,vx:side*48,r:3})
   }
   shotWait=fast ? .145 : .225
   if(notes<=0){chirp(fast?720:560,34,.018);notes=.145}
  }
  function attack(enemy,spread=0){
   if(danger.length>=24)return
   const speed=92+round*14
   const aim=clamp((ship.x-enemy.x)/Math.max(45,SHIP_Y-enemy.y),-.68,.68)
   for(const offset of spread?[-spread,0,spread]:[0]){
    danger.push({x:enemy.x,y:enemy.y+enemy.r*.7,vx:(aim+offset)*speed,vy:speed,r:4})
   }
  }
  function homeOf(enemy){
   return {x:enemy.hx+Math.sin(clock*(1.45+round*.16)+enemy.hy*.015)*(9+round*2),y:enemy.hy+Math.sin(clock*1.2)*3}
  }
  function updateEnemy(enemy,dt){
   const time=clock-enemy.entered
   if(time<0)return
   enemy.active=true
   if(enemy.bonus){
    const t=clamp(time/(2.7-enemy.band*.12),0,1)
    const p=curve({x:-28,y:49},{x:W*.23,y:230+enemy.band*15},{x:W*.77,y:37+enemy.band*16},{x:W+28,y:164},t)
    enemy.x=enemy.lane?W-p.x:p.x
    enemy.y=p.y
    if(t===1)enemy.gone=true
    return
   }
   if(phase==='clear'){
    enemy.y-=dt*138
    if(enemy.y<-55)enemy.gone=true
    return
   }
   if(enemy.max){
    enemy.x=W/2+Math.sin(time*1.28)*88
    enemy.y=mix(-46,72,ease(clamp(time/1.75,0,1)))+Math.sin(time*2)*8
    if(clock>=enemy.fire){
     attack(enemy,.26)
     enemy.fire=clock+(enemy.hp<=12?1.32:1.85)
    }
    return
   }
   const home=homeOf(enemy),arrival=1.78-round*.09
   if(time<arrival){
    Object.assign(enemy,entryPath(round,enemy.lane,home,time/arrival))
    return
   }
   if(enemy.dive){
    const t=Math.max(0,(clock-enemy.dive.time)/(3.18-round*.19))
    Object.assign(enemy,t<1?divePath(enemy.dive.origin,home,enemy.dive.side,t):home)
    if(!enemy.shot&&t>.35){attack(enemy);enemy.shot=true}
    if(t>=1)enemy.dive=null
   }else Object.assign(enemy,home)
  }
  function startDive(){
   const candidates=enemies.filter(e=>e.active&&!e.max&&!e.dive&&clock-e.entered>2.1)
   const count=round<3?1:round<5?2:3
   for(let i=0;i<count&&candidates.length;i++){
    const [enemy]=candidates.splice(Math.floor(Math.random()*candidates.length),1)
    enemy.shot=false
    enemy.dive={origin:{x:enemy.x,y:enemy.y},side:enemy.x<W/2?1:-1,time:clock+i*.22}
   }
   diveAt=clock+Math.max(1.25,3.45-round*.34)
  }
  function kill(enemy){
   enemy.gone=true
   burst(enemy.x,enemy.y,colors[enemy.kind],!!enemy.max)
   if(enemy.bonus){
    bonusHits++
    award(7)
    chirp(820+bonusHits*36,55,.048)
    return
   }
   if(enemy.max){
    award(165)
    danger=[]
    celebrate()
    announce('대장을 물리쳤어요!','',1.25)
    chirp(990,145,.065)
    return
   }
   award(9+enemy.kind)
   chirp(270+enemy.kind*52,66)
   if(++kills%5===3){
    drops.push({x:clamp(enemy.x,18,W-18),y:Math.min(enemy.y,SHIP_Y-42),r:12,kind:dropIndex++%3})
   }
  }
  function takeHit(){
   if(invincible>0)return
   invincible=1.65
   burst(ship.x,ship.y,shield?colors[7]:'#ff9b88',true)
   if(shield){
    shield=false
    chirp(380,95,.065)
    return
   }
   lives--
   syncHud()
   chirp(121,130,.065)
   if(!lives)finish(false)
  }
  function updateShots(dt){
   for(const shot of shots){
    shot.x+=shot.vx*dt
    shot.y-=347*dt
    if(shot.y<-8||shot.x<0||shot.x>W){shot.gone=true;continue}
    const enemy=enemies.find(e=>e.active&&!e.gone&&collides(shot,e))
    if(!enemy)continue
    shot.gone=true
    if(--enemy.hp===0)kill(enemy)
    else if(enemy.hp%3===0)chirp(204,38,.022)
   }
   const speed=slow>0 ? .57 : 1
   for(const bullet of danger){
    bullet.x+=bullet.vx*dt*speed
    bullet.y+=bullet.vy*dt*speed
    if(bullet.y>H+5||bullet.x<0||bullet.x>W)bullet.gone=true
    else if(invincible<=0&&collides(ship,bullet)){
     bullet.gone=true
     takeHit()
     if(!live())return
    }
   }
   for(const drop of drops){
    drop.y+=94*dt
    if(drop.y>H+14){drop.gone=true;continue}
    if(!collides(ship,drop))continue
    drop.gone=true
    if(drop.kind===0)twin=9
    if(drop.kind===1)shield=true
    if(drop.kind===2)slow=8
    chirp(1010,85,.053)
    announce(gifts[drop.kind]+' 받았어요!',drop.kind===2?'적의 총알이 느려져요':'',.95)
   }
   shots=shots.filter(s=>!s.gone)
   danger=danger.filter(b=>!b.gone)
   drops=drops.filter(d=>!d.gone)
  }
  function update(dt){
   age+=dt;clock+=dt
   invincible-=dt;twin-=dt;slow-=dt;shake-=dt;notes-=dt
   if(noticeLeft>0&&(noticeLeft-=dt)<=0)notice.hidden=true
   if(joy>0&&(joy-=dt)<=0)joyBox.replaceChildren()
   const direction=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'))
   if(direction&&!drag)ship.x=clamp(ship.x+direction*228*dt,16,W-16)
   if(phase==='intro'&&clock>=1.12)changePhase('wave')
   if(phase==='clear'&&clock>=1.55){
    if(round===5){finish(true);return}
    changePhase('bonus')
   }
   if(phase==='result'&&clock>=1.45){
    round++;syncHud();changePhase('intro')
   }
   if(phase==='wave'||phase==='bonus'){
    shotWait-=dt
    if(shotWait<=0)fire()
   }
   if(phase==='wave'){
    if(group===1&&(clock>=11.5+round*.35||clock>=8.5&&!enemies.length))addGroup()
    if(round===3&&!bossSent&&clock>=12.4)addBoss()
    if(clock>=diveAt)startDive()
   }
   if(phase==='bonus'&&bonusSent<9&&clock>=.75+bonusSent*.59)addBonus(bonusSent++)
   for(const enemy of enemies)updateEnemy(enemy,dt)
   if(phase==='wave'&&invincible<=0&&enemies.some(e=>e.active&&!e.gone&&collides(ship,e)))takeHit()
   if(!live())return
   if(phase==='wave'||phase==='bonus')updateShots(dt)
   if(!live())return
   enemies=enemies.filter(e=>!e.gone)
   if(phase==='wave'&&(clock>=limit[round-1]||group===2&&(round!==3||bossSent)&&!enemies.length)){
    shots=[];drops=[]
    changePhase('clear')
   }
   if(phase==='bonus'&&clock>=8.35)changePhase('result')
   for(const dot of sparks){dot.x+=dot.vx*dt;dot.y+=dot.vy*dt;dot.vy+=110*dt;dot.life-=dt}
   for(const flash of flashes)flash.life-=dt
   sparks=sparks.filter(dot=>dot.life>0)
   flashes=flashes.filter(flash=>flash.life>0)
  }

  function rect(x,y,w,h,color){
   ctx.fillStyle=color
   ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  function sprite(kind,x,y,size){
   if(atlas){
    const cell=atlas.naturalWidth/3
    ctx.drawImage(atlas,kind%3*cell,Math.floor(kind/3)*cell,cell,cell,Math.round(x-size/2),Math.round(y-size/2),size,size)
    return
   }
   const art=dots[kind],u=Math.max(1,Math.floor(size/art[0].length))
   const palette=['',colors[kind],kind===0?'#173258':'#192047','#fff2ad']
   for(let row=0;row<art.length;row++){
    for(let col=0;col<art[row].length;col++){
     const shade=Number(art[row][col])
     if(shade)rect(x+(col-art[row].length/2)*u,y+(row-art.length/2)*u,u,u,palette[shade])
    }
   }
  }
  function draw(){
   ctx.setTransform(zoom,0,0,zoom,offsetX,offsetY)
   const left=-offsetX/zoom,top=-offsetY/zoom,span=canvas.width/zoom,depth=canvas.height/zoom
   const sky=ctx.createLinearGradient(0,top,0,top+depth)
   sky.addColorStop(0,'#121932');sky.addColorStop(.6,'#0d1128');sky.addColorStop(1,'#1c2144')
   ctx.fillStyle=sky
   ctx.fillRect(left,top,span,depth)
   for(const layer of layers){
    for(const star of layer.stars)rect(left+star.x/W*span,top+(star.y/H*depth+age*layer.speed)%depth,layer.size,layer.size,layer.color)
   }
   ctx.save()
   ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip()
   rect(0,0,1,H,'#273555')
   rect(W-1,0,1,H,'#273555')
   rect(0,339,W,1,'#364976')
   if(shake>0&&!reduced?.matches)ctx.translate(Math.sin(age*247)*shake*13,Math.cos(age*203)*shake*9)
   for(const enemy of enemies)if(enemy.active)sprite(enemy.kind,enemy.x,enemy.y,enemy.max?63:25)
   for(const shot of shots){
    rect(shot.x-1,shot.y-6,3,12,'#78e9ff')
    rect(shot.x,shot.y-6,1,8,'#f2ffff')
   }
   for(const bullet of danger){
    rect(bullet.x-3,bullet.y-4,6,8,'#ff7e99')
    rect(bullet.x-1,bullet.y-2,2,4,'#ffe1ae')
   }
   for(const drop of drops){
    sprite(drop.kind===1?7:6,drop.x,drop.y,25)
    if(drop.kind===2){
     rect(drop.x-3,drop.y-3,6,6,'#26284f')
     rect(drop.x,drop.y-2,1,4,'#f9fabd')
     rect(drop.x,drop.y+1,2,1,'#f9fabd')
    }
   }
   if(lives){
    ctx.globalAlpha=flashing() ? .37 : 1
    sprite(0,ship.x,ship.y,35)
    ctx.globalAlpha=1
    if(shield||slow>0){
     ctx.strokeStyle=shield?'#8ef3ff':'#d7acff'
     ctx.lineWidth=1.5
     ctx.beginPath();ctx.arc(ship.x,ship.y,21,0,TAU);ctx.stroke()
    }
   }
   for(const flash of flashes){
    ctx.globalAlpha=flash.life/.22
    sprite(8,flash.x,flash.y,flash.size)
   }
   for(const dot of sparks){
    ctx.globalAlpha=Math.min(1,dot.life*3)
    rect(dot.x,dot.y,3,3,dot.color)
   }
   ctx.restore()
   const boss=phase==='wave'&&enemies.find(e=>e.max)
   bossBar.hidden=!boss
   if(boss){meter.max=boss.max;meter.value=boss.hp}
  }
  function resize(){
   clearInput()
   const bounds=field.getBoundingClientRect(),dpr=Math.min(2,globalThis.devicePixelRatio||1)
   width=Math.max(1,bounds.width)
   canvas.width=Math.max(1,Math.round(width*dpr))
   canvas.height=Math.max(1,Math.round(bounds.height*dpr))
   zoom=Math.min(canvas.width/W,canvas.height/H)
   offsetX=(canvas.width-W*zoom)/2;offsetY=(canvas.height-H*zoom)*.76
   field.style.setProperty('--shoot-top',offsetY/canvas.height*100+'%')
   field.style.setProperty('--shoot-center',(offsetY+H*zoom*.47)/canvas.height*100+'%')
   ctx.imageSmoothingEnabled=false
   draw()
  }
  function pointerDown(event){
   if(!live()||hidden||drag||event.button!==0||!event.isPrimary||!field.contains(event.target)&&event.target!==dragStrip)return
   drag={id:event.pointerId,x:event.clientX}
   root.setPointerCapture(drag.id)
  }
  function pointerMove(event){
   if(!drag||drag.id!==event.pointerId)return
   const delta=(event.clientX-drag.x)*canvas.width/(width*zoom)
   ship.x=clamp(ship.x+delta,16,W-16)
   drag.x=event.clientX
  }
  function pointerEnd(event){
   if(drag?.id!==event.pointerId)return
   drag=null
  }
  for(const [event,fn] of Object.entries({
   pointerdown:pointerDown,pointermove:pointerMove,pointerup:pointerEnd,
   pointercancel:pointerEnd,lostpointercapture:pointerEnd
  }))root.addEventListener(event,fn,{signal})
  globalThis.addEventListener('keydown',event=>{
   const key=event.code==='Space'||event.key===' '?'Space':event.key
   if(!live()||hidden||!['Space','ArrowLeft','ArrowRight'].includes(key)||
    event.altKey||event.ctrlKey||event.metaKey||event.target?.closest?.('button,input,select,textarea,[contenteditable]'))return
   event.preventDefault()
   if(key==='Space'&&!held.has(key)&&shotWait>.055)shotWait=.055
   held.add(key)
  },{signal})
  globalThis.addEventListener('keyup',event=>held.delete(event.code==='Space'||event.key===' '?'Space':event.key),{signal})
  globalThis.addEventListener('blur',clearInput,{signal})
  api.onpause=value=>{hidden=value;clearInput()}
  const observer=new ResizeObserver(()=>{if(live())resize()})
  observer.observe(field)
  signal.addEventListener('abort',()=>{clearInput();observer.disconnect()},{once:true})
  syncHud()
  changePhase('intro')
  resize()
  api.every(dt=>{
   if(!live()||hidden)return
   let remaining=clamp(dt,0,250)/1000
   while(remaining>0&&live()){
    const step=Math.min(remaining,1/120)
    update(step)
    remaining-=step
   }
   if(live())draw()
  })
 }
})
})()
