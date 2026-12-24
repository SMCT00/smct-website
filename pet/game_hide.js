;(()=>{
const score=misses=>Math.max(1,3-misses)
function pickSpot(previous,random,count=5){
 const skip=previous>=0&&previous<count
 const n=Math.floor(random*(count-Number(skip)))
 return skip&&n>=previous?n+1:n
}
Games.add('hide',{
 name:'동물 숨바꼭질',age:'9세 이하',icon:'rabbit',
 how:'마당에 숨은 친구 다섯을 찾아요. 귀나 꼬리가 보이거나 살랑이는 곳을 눌러 봐요.',
 logic:{score,pickSpot},
 start(stage,api){
  const {make,signal}=api,team=[api.me.species]
  for(const pool of [api.pets.map(p=>p.species),api.species]){
   const bag=[...new Set(pool)].filter(s=>s&&!team.includes(s))
   while(team.length<5&&bag.length)team.push(bag.splice(Math.floor(Math.random()*bag.length),1)[0])
  }
  const yard=make('div','seek'),note=make('strong','hint')
  note.setAttribute('role','status')
  stage.append(yard)
  yard.append(note)
  const places=[
   ['덤불','bush',.24,.4,.74,'#77ae42'],['나무 상자','crate',.76,.385,.74,'#be813f'],
   ['바위','rock',.5,.235,.92,'#8f9997'],['꽃 화분','pot',.21,.08,.95,'#da7851'],
   ['나무 그루터기','stump',.78,.05,1,'#976338']
  ]
  let w,h,span,size,pet,kind,spot=-1,previous,round=0,total=0,misses,time,phase
  let wrong,flash,moveFrom,moveAt,help,cryAt
  const crowd=[],px=n=>n+'px',mix=(a,b,t)=>a+(b-a)*t
  const holes=places.map(([label,cls,u,v,k,color],i)=>{
   const hit=make('button','hideout'),art=make('span','cover '+cls)
   hit.type='button'
   hit.setAttribute('aria-label',label)
   art.append(make('i'),make('i'),make('i'))
   hit.append(art)
   hit.addEventListener('pointerdown',e=>{if(e.isPrimary!==false&&e.button===0)choose(i)},{signal})
   hit.addEventListener('click',e=>{if(e.detail===0)choose(i)},{signal})
   yard.append(hit)
   return {hit,art,u,v,k,color}
  })
  function layout(){
   w=stage.clientWidth
   h=stage.clientHeight
   span=Math.min(w,h*1.15)
   size=Math.min(span*.34,h*.227)
   for(const a of holes){
    a.x=w/2+(a.u-.5)*span
    a.y=h*a.v
    a.d=size*a.k
    const wide=Math.min(span*.47,a.d*1.48)
    Object.assign(a.hit.style,{left:px(a.x-wide/2),bottom:px(a.y-6),width:px(wide),height:px(a.d+6)})
    Object.assign(a.art.style,{width:px(a.d),height:px(a.d*.62)})
   }
   if(pet)fit()
   crowd.forEach(p=>p.set('love',size*.58))
   draw()
  }
  function fit(){
   pet.set(phase==='found'?'love':phase==='walk'?'roam':'idle',
    size*(phase==='found'?1.16:phase==='walk'?.93:holes[spot].k*(kind==='turtle'?.44:.64)))
  }
  function begin(){
   previous=spot
   kind=team[round]
   spot=pickSpot(previous,Math.random(),['parrot','whale'].includes(kind)?2:5)
   phase='seek'
   time=misses=help=flash=0
   moveAt=5700+Math.random()*3100
   cryAt=1800
   note.textContent=(round+1)+'번째 친구는 어디 있을까?'
   api.score('별 '+total)
   pet=api.animal(kind,'idle',size)
   pet.addEventListener('pointerdown',e=>{
    if(e.isPrimary!==false&&e.button===0)choose(spot)
   },{signal})
   yard.append(pet)
   fit()
   draw()
  }
  function choose(i){
   if(phase!=='seek'||flash>210||signal.aborted||api.paused)return
   api.tone(i===spot?740:380,135)
   if(i!==spot){
    wrong=i
    flash=520
    misses++
    note.textContent=misses>=3?'여기야! 고개를 쏙 내밀었어':misses===1?'괜찮아, 다른 곳도 살펴봐!':'살랑이는 곳을 잘 봐!'
    cryAt=time+350
    return
   }
   phase='found'
   time=flash=0
   total+=score(misses)
   note.textContent='찾았다! 별 '+score(misses)+'개를 모았어!'
   api.score('별 '+total)
   api.cry(kind)
   fit()
   draw()
  }
  function gather(){
   phase='party'
   time=0
   holes.forEach(a=>a.hit.hidden=true)
   note.textContent='다섯 친구가 모두 모였어!'
   for(const s of team){
    const p=api.animal(s,'love',size*.58)
    crowd.push(p)
    yard.append(p)
   }
  }
  function place(p,x,y){
   p.style.left=px(x)
   p.style.bottom=px(y)
  }
  function draw(){
   if(phase==='party'){
    crowd.forEach((p,i)=>place(p,w/2+span*[-.18,.18,-.31,0,.31][i],
     h*(i<2?.34:.12)+size*.09*Math.abs(Math.sin(time*.003+i))))
    return
   }
   if(!pet)return
   const a=holes[spot],d=a.d,t=time%4200
   const wave=phase==='seek'&&t>2450&&t<3300?Math.sin((t-2450)*Math.PI/850):0
   holes.forEach((b,i)=>{
    const sway=i===spot?wave*Math.sin(t*.025)*5:0
    const press=i===wrong?Math.sin(flash*Math.PI/520)*.1:0
    b.art.style.transform='rotate('+sway+'deg) scale('+(1-press)+')'
   })
   const img=pet.firstElementChild
   img.style.clipPath='none'
   pet.style.opacity=1
   pet.style.filter=''
   pet.style.transform=''
   pet.style.zIndex=3
   if(phase==='found'){
    const f=Math.min(1,time/850)
    place(pet,mix(a.x,w/2,f),mix(a.y,h*.28,f)+size*(.5*Math.sin(f*Math.PI)+.07*Math.abs(Math.sin(time*.005))))
   }else if(phase==='walk'){
    const b=holes[moveFrom],f=time/2600
    pet.style.transform=a.x<b.x?'scaleX(-1)':''
    place(pet,mix(b.x,a.x,f),mix(b.y,a.y,f)+size*.04*Math.abs(Math.sin(f*13)))
   }else{
    pet.style.zIndex=1
    const side=['snake','lizard','turtle'].includes(kind)
    const peek=.36-round*.046+wave*.1+help*.49
    const dir=a.x>w/2?-1:1
    const height=parseFloat(pet.style.height)
    if(side){
     const offset=d*(.32+peek*.31)
     place(pet,a.x+dir*offset,a.y+d*(kind==='turtle'?.04:.09))
     pet.style.transform='scaleX('+dir+')'
     img.style.clipPath='inset(0 calc(50% - '+px(d*(.16+peek*.31))+') 0 36%)'
    }else{
     const visible=Math.min(h*.86-a.y-d*.59,height*(peek+(kind==='rabbit'?.04:0)))
     place(pet,a.x,a.y+d*.59+visible-height)
     img.style.clipPath='inset(0 0 '+Math.max(0,100-100*visible/height-8)+'%)'
    }
    if(kind==='chameleon'){
     pet.style.opacity=.69+help*.3
     pet.style.filter='drop-shadow(0 0 5px '+a.color+')'
    }
   }
  }
  layout()
  begin()
  const observer=new ResizeObserver(layout)
  observer.observe(stage)
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  api.every(dt=>{
   if(phase==='done'||signal.aborted)return
   time+=dt
   flash=Math.max(0,flash-dt)
   if(phase==='seek'){
    if(misses>=3)help=Math.min(1,help+dt/480)
    if(time>=cryAt){api.cry(kind);cryAt=time+7200}
    if(kind==='monkey'&&time>=moveAt&&!misses){
     moveFrom=spot
     const options=holes.map((_,i)=>i).filter(i=>i!==previous&&i!==spot)
     spot=options[Math.floor(Math.random()*options.length)]
     phase='walk'
     time=0
     note.textContent='살금살금 어디로 갈까?'
     fit()
    }
   }else if(phase==='walk'&&time>=2600){
    phase='seek'
    time=0
    moveAt=Infinity
    cryAt=1200
    note.textContent='이번엔 어디에 숨었을까?'
    fit()
   }else if(phase==='found'&&time>=Math.min(5000,pet.time)){
    pet.remove()
    pet=null
    if(++round===5)gather()
    else begin()
   }else if(phase==='party'&&time>=4500){
    phase='done'
    crowd.length=0
    yard.remove()
    observer.disconnect()
    api.end({score:total,unit:'별',line:'우리 다섯을 다 찾아 줘서 고마워!'})
    return
   }
   draw()
  })
 }
})
})()
