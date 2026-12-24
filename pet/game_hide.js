;(()=>{
const score=misses=>Math.max(1,3-misses)
function pickSpot(previous,random,count=5){
 const skip=previous>=0&&previous<count
 const n=Math.floor(random*(count-Number(skip)))
 return skip&&n>=previous?n+1:n
}
const spots=[0,1,2,3,4]
function shuffle(items,rng){
 const bag=items.slice(),out=[]
 while(bag.length)out.push(bag.splice(Math.floor(rng()*bag.length),1)[0])
 return out
}
function flashRound(round,rng=Math.random){
 const [from,to,...rest]=shuffle(spots,rng)
 return {from,answer:round<3?from:to,peek:Math.max(450,900-(round-1)*41),decoys:rest.slice(0,round<5?1:2)}
}
function memoryRound(level,species,rng=Math.random){
 const n=Math.min(5,3+Math.floor((level-1)/2))
 const kinds=shuffle([...new Set(species)],rng).slice(0,n)
 const start=shuffle(spots,rng).slice(0,n),answers=start.slice(),swaps=[]
 for(let i=0;i<Math.min(12,level);i++){
  const a=Math.floor(rng()*n),last=swaps[i-1]||[]
  const options=spots.slice(0,n).filter(b=>b!==a&&!(last.includes(a)&&last.includes(b)))
  const b=options[Math.floor(rng()*options.length)]
  swaps.push([a,b])
  ;[answers[a],answers[b]]=[answers[b],answers[a]]
 }
 return {kinds,start,swaps,answers,order:shuffle(spots.slice(0,n),rng),speed:Math.max(360,960-65*(level-1))}
}
const flashScore=(ms,streak)=>5+Math.ceil(Math.max(0,6000-ms)/500)+Math.min(10,streak*2)
const memoryScore=level=>32+level*8
Games.add('hide',{
 name:'동물 숨바꼭질',age:'모든 나이',icon:'rabbit',
 how:'숨은 친구를 천천히 찾거나 번개처럼 빠르게 따라가 봐요. 기억 놀이에서는 친구들이 자리를 바꾼 뒤 어디에 숨었는지 맞혀 봐요.',
 logic:{score,pickSpot,flashRound,memoryRound,flashScore,memoryScore},
 start(stage,api){
  const {make,signal}=api,menu=make('div','seek modes')
  menu.append(make('strong',null,'어떻게 놀까?'))
  const modes=[
   ['아장아장','7살까지','살랑살랑, 다섯 친구를 찾아요'],
   ['번개 숨기','초등학생','6초 안에 쏙! 세 판째부터 움직여요'],
   ['기억 숨바꼭질','중고생·어른','바뀐 자리를 기억해요']
  ]
  modes.forEach(([title,age,tip],mode)=>{
   const btn=make('button')
   btn.type='button'
   btn.append(make('b',null,title),make('small',null,age),make('span',null,tip))
   btn.addEventListener('click',()=>{menu.remove();play(mode)},{signal,once:true})
   menu.append(btn)
  })
  stage.append(menu)
  function play(mode){
  const team=mode?[]:[api.me.species]
  if(!mode)for(const pool of [api.pets.map(p=>p.species),api.species]){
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
   const tap=()=>mode?answer(i):choose(i)
   hit.addEventListener('pointerdown',e=>{if(e.isPrimary!==false&&e.button===0)tap()},{signal})
   hit.addEventListener('click',e=>{if(e.detail===0)tap()},{signal})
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
   if(i===spot){api.chime(round);api.confetti(.5,.4,16)}else api.tone(330,135,{type:'triangle'})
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
  const memory=mode===2
  let golden=false,hearts=3,streak=0,plan,index,elapsed,positions,actors,bar,badge,resume
  function status(){
   badge.textContent=(memory?round+'단계':round+'/12판')+'  '+'♥'.repeat(hearts)+'♡'.repeat(3-hearts)
   api.points(total)
  }
  function next(){
   actors?.forEach(p=>p.remove())
   index=time=elapsed=0
   const pool=Object.keys(api.names)
   plan=memory?memoryRound(round,pool):flashRound(round)
   if(memory)positions=plan.start.slice()
   else kind=pool[Math.floor(Math.random()*pool.length)]
   actors=(memory?plan.kinds:[kind]).map(s=>{
    const p=api.animal(s,'idle',64)
    yard.append(p)
    return p
   })
   phase=memory?'enter':'peek'
   note.textContent=memory?'한 마리씩 기억해 봐!':round<3?'어디에 숨을까?':'움직임을 따라가 봐!'
   // 다섯 판에 한 번쯤은 금빛 친구가 나와 점수가 두 배다.
   golden=!memory&&round>1&&Math.random()<.22
   actors[0].classList.toggle('golden',golden)
   if(golden)note.textContent='금빛 친구다! 찾으면 두 배!'
   api.speed(1+Math.min(.28,(round-1)*.025))
   status()
   arrange()
  }
  function arrange(){
   w=yard.clientWidth
   h=yard.clientHeight
   span=Math.min(w,h*1.5)
   size=Math.min(span*.25,h*.21)
   holes.forEach((a,i)=>{
    a.x=w/2+([-.26,.26,0,-.29,.29][i])*span
    a.y=h*[.48,.48,.27,.055,.055][i]
    Object.assign(a.hit.style,{left:px(a.x-size*.56),bottom:px(a.y-6),width:px(size*1.12),height:px(size+6)})
    Object.assign(a.art.style,{width:px(size),height:px(size*.62)})
   })
   actors.forEach(p=>{
    p.set('idle',size*.83)
    p.style.maxHeight=px(size*.86)
    p.firstElementChild.style.maxWidth=px(size*1.3)
   })
   paint()
  }
  function show(id,from,to,f,lift,scale=1){
   const a=holes[from],b=holes[to],p=actors[id]
   p.style.opacity=1
   p.style.transform='scale('+scale+')'
   place(p,mix(a.x,b.x,f),mix(a.y,b.y,f)+size*lift)
  }
  function paint(){
   actors.forEach(p=>p.style.opacity=0)
   if(!memory)bar.style.transform='scaleX('+Math.max(0,1-elapsed/6000)+')'
   holes.forEach((a,i)=>{
    const sway=!memory&&phase!=='result'&&plan.decoys.includes(i)?Math.sin(elapsed*.025+i)*7:0
    a.art.style.transform='rotate('+sway+'deg)'
    a.hit.classList.toggle('lit',phase==='result'&&i===spot)
   })
   if(phase==='peek'){
    const f=Math.min(1,time/90,(plan.peek-time)/110)
    show(0,plan.from,plan.from,0,.34*f,f)
   }else if(phase==='dash'){
    const f=time/500
    show(0,plan.from,plan.answer,f,.14+.12*Math.sin(Math.PI*f),.63)
   }else if(phase==='enter'){
    const f=time/800,k=Math.min(1,(1-f)*4)
    show(index,positions[index],positions[index],0,.18+.54*(1-f),k)
   }else if(phase==='swap'){
    const [a,b]=plan.swaps[index],f=time/plan.speed
    const t=Math.max(0,Math.min(1,(f-.14)/.72)),arc=Math.sin(Math.PI*t)
    const k=Math.min(1,f*10,(1-f)*10)
    show(a,positions[a],positions[b],t,.27+.46*arc,k*.83)
    show(b,positions[b],positions[a],t,.27-.4*arc,k*.83)
   }else if(phase==='result')show(memory?plan.order[index]:0,spot,spot,0,.35)
  }
  function ask(){
   phase='ask'
   spot=plan.answer
   if(!memory){note.textContent='숨은 곳을 눌러 봐!';return}
   const id=plan.order[index]
   spot=plan.answers[id]
   kind=plan.kinds[id]
   const name=api.names[kind],particle=(name.charCodeAt(name.length-1)-44032)%28?'은':'는'
   note.replaceChildren(api.animal(kind,'idle',28),name+particle+' 어디?')
  }
  function answer(i){
   if(phase!=='ask'||signal.aborted||api.paused)return
   phase='result'
   time=0
   wrong=i!==spot
   if(wrong){
    hearts--;api.oops()
    streak=0
    note.textContent='여기 숨었어!'
   }else{
    const gain=(memory?memoryScore(round):flashScore(elapsed,streak++))*(golden?2:1),a=holes[i],at=[a.x/w,1-(a.y+size*.8)/h]
    api.chime(memory?index:streak-1);api.pop((!memory&&streak>1?streak+'연속! ':'')+'+'+gain,...at,golden||streak>=4)
    api.confetti(...at,golden?30:streak>=3?20:10)
    total+=gain
    note.textContent=(!memory&&streak>1?streak+'연속! ':'찾았다! ')+'+'+gain+'점'
    api.cry(kind)
   }
   status()
   paint()
  }
  function tick(dt){
   if(signal.aborted||api.paused||phase==='done')return
   if(resume){resume=false;return}
   time+=dt
   if(phase==='result'){
    if(time<(wrong?1250:800))return
    if(!hearts||(!memory&&round===12)){
     phase='done'
     yard.remove()
     api.end({score:total,line:(memory?round+'단계':round+'판')+'까지 왔어! 함께 놀아 줘서 고마워!'})
     return
    }
    time=0
    if(memory&&!wrong&&++index<plan.order.length)ask()
    else{
     if(!memory||!wrong)round++
     next()
    }
   }else if(!memory){
    elapsed+=dt
    if(phase==='peek'&&time>=plan.peek){
     time-=plan.peek
     if(round<3)ask()
     else phase='hide'
    }
    if(phase==='hide'&&time>=120){time-=120;phase='dash'}
    if(phase==='dash'&&time>=500)ask()
    if(elapsed>=6000)answer(-1)
   }else if(phase==='enter'&&time>=800){
    time-=800
    if(++index===actors.length){
     phase='swap'
     index=0
     note.textContent='둘이 자리를 바꿔요!'
    }
   }else if(phase==='swap'&&time>=plan.speed){
    time-=plan.speed
    const [a,b]=plan.swaps[index]
    ;[positions[a],positions[b]]=[positions[b],positions[a]]
    if(++index===plan.swaps.length){index=0;ask()}
   }
   paint()
  }
  if(mode){
   yard.classList.add('challenge')
   badge=make('b','lives')
   bar=make('i','clockBar')
   yard.append(badge)
   if(!memory)yard.append(bar)
   round=1
   next()
   const resize=new ResizeObserver(arrange)
   resize.observe(yard)
   signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
   api.onpause=()=>{resume=true}
   api.every(tick)
   return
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
 }
})
})()
