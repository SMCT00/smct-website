// 동물 올림픽: 몸을 풀고 같은 경기로 기록에 도전해요.
;(()=>{
const best={run:['dog','lizard'],jump:['rabbit','cat'],swim:['whale','turtle'],climb:['monkey','snake'],echo:['parrot','chameleon']}
const names={run:'달리기',jump:'높이뛰기',swim:'헤엄치기',climb:'나무 타기',echo:'따라 말하기'}
const friends={dog:'강아지',lizard:'도마뱀',rabbit:'토끼',cat:'고양이',whale:'고래',turtle:'거북이',monkey:'원숭이',snake:'뱀',parrot:'앵무새',chameleon:'카멜레온'}
const notes=[523,659,784,880]
const tips={run:'왼발 오른발 번갈아! 울타리는 폴짝!',jump:'꾹 누르다가 초록 칸에서 떼요',swim:'위아래로 끌어 해파리를 피해 진주를 모아요',climb:'가지가 없는 쪽으로 가서 바나나를 따요',echo:'빛과 소리를 기억해요'}
const total=(score,k,s)=>Math.round(score*(best[k]?.includes(s)?1.2:1))
const pace=t=>Math.min(1,Math.max(0,(t-5)/35))
const power=t=>1-Math.abs(t%2-1)
const land=(p,target,r)=>Math.abs(p-target)<=r
const arc=p=>4*p*(1-p)
const match=(seq,i,v)=>seq[i]!==v?'again':i+1===seq.length?'done':'go'
const near=(a,b,r)=>Math.abs(a-b)<=r
const who=name=>name+((name.charCodeAt(name.length-1)-44032)%28?'이':'가')+' 잘해요'
Games.add('talent',{name:'동물 올림픽',age:'초등학생부터',icon:'rabbit',song:'drops',
 how:'좋아하는 경기를 골라요. 20초 동안 연습하고 40초 동안 기록을 세워요. 특기라면 점수가 20% 더 올라요!',
 logic:{best,total,pace,power,land,arc,match,near},
 start(stage,api){
  const {make,me}=api,pick=make('div','tPick')
  function key(label,cls,fn){
   const b=make('button',cls,label);b.type='button'
   b.onpointerdown=e=>{e.preventDefault();if(!api.over)fn(e)}
   b.onclick=e=>{if(!e.detail&&!api.over)fn(e)}
   return b
  }
  pick.append(make('h2',null,'어떤 경기를 해 볼까요?'))
  for(const [k,pair] of Object.entries(best)){
   const good=pair.includes(me.species),pal=api.pets.find(p=>pair.includes(p.species))
   const b=key('','tChoice '+k,()=>{if(pick.parentNode){api.chime();pick.remove();play(k)}})
   const duo=make('span','tDuo'),info=make('span','tInfo')
   for(const s of pair)duo.append(api.animal(s,'idle',38))
   info.append(make('strong',null,names[k]),make('small',null,pal?.name?who(pal.name):pair.map(s=>friends[s]).join(' · ')))
   b.append(duo,info);if(good)b.append(make('b',null,'특기 +20%'))
   pick.append(b)
  }
  stage.append(pick)
  function play(k){
   const root=make('div','tMeet '+k),field=make('div','tField'),keys=make('div','tKeys'),hint=make('div','tHint',tips[k])
   const clock=make('div','tClock'),fill=make('i'),secs=make('b'),hero=make('div','tHero')
   clock.append(fill,secs);root.append(clock,field,hint,keys);stage.append(root)
   const pet=api.animal(me.species,k==='run'?'roam':'idle',60)
   hero.append(pet);field.append(hero)
   const size=()=>pet.set(pet.act,Math.min(108,field.clientWidth*.17,field.clientHeight*(k==='jump'?.19:.24)))
   size();const watch=new ResizeObserver(size);watch.observe(field);api.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
   let practice=true,t=0,score=0,slow=0,joy=0,step,reset
   const result=()=>total(score,k,me.species)
   const win=(n,silent=false)=>{
    const before=result()
    score=Math.min(167,score+n)
    if(!practice)api.points(result())
    if(!silent){api.chime(1);api.pop(practice||result()===before?'좋아!':'+'+(result()-before),.5,.32)}
    if(k!=='run'&&!joy){pet.set('love');joy=.45}
   }
   const bump=()=>{slow=.8;api.oops();hero.classList.add('tSlow')}
   const put=(el,x,y)=>{el.style.left=x*100+'%';el.style.top=y*100+'%'}
   const part=cls=>{const el=make('i',cls);field.append(el);return el}
   const pad=(label,fn,i=0)=>{
    const b=key(label,'tPad',e=>{api.tone(notes[i],190);fn(e)})
    keys.append(b);return b
   }
   if(k==='run'){
    const hills=part('tHills'),grass=part('tGrass'),road=part('tRoad'),gate=part('tGate')
    let last,boost,air,x,d,wait
    const feet=['왼발','오른발'].map((label,i)=>pad(label,()=>{
     if(i===last)return
     last=i;boost=.52;feet.forEach((b,j)=>b.classList.toggle('tNext',j!==i))
    },i))
    pad('뛰기',()=>{if(!air)air=.92},2)
    reset=()=>{last=-1;boost=air=d=0;x=1.08;wait=5;feet.forEach(b=>b.classList.remove('tNext'))}
    step=(dt,p)=>{
     boost=Math.max(0,boost-dt);air=Math.max(0,air-dt)
     const move=boost?dt*(.32+p*.33):0,h=arc(air/.92)*.36
     if(Math.floor((d+move)*6)>Math.floor(d*6))win(1,true)
     d+=move;put(hero,.23,.79-h)
     ;[hills,grass,road].forEach((a,i)=>a.style.backgroundPositionX=-d*field.clientWidth*[.14,.43,1][i]+'px')
     if(t>=wait)x-=move
     if(x<=.23){if(h>.08)win(5);else bump();x=1.08;wait=t+.7}
     put(gate,x,.79)
    }
   }else if(k==='jump'){
    const base=part('tCloud'),next=part('tCloud'),meter=part('tMeter'),zone=make('i'),pin=make('b')
    meter.append(zone,pin)
    let fingers=new Set(),charge,air,target,r,pow,side,hit,floors
    const aim=()=>{
     target=t<5?.55:.32+Math.random()*.46;r=.22-.12*pace(t)
     zone.style.left=(target-r)*100+'%';zone.style.width=r*200+'%'
    }
    reset=()=>{fingers.clear();charge=air=pow=floors=0;side=1;aim()}
    const b=pad('꾹 눌러요',e=>{if(!air&&e.type==='pointerdown'){fingers.add(e.pointerId);b.setPointerCapture(e.pointerId)}})
    b.onpointerup=e=>{
     if(!fingers.delete(e.pointerId)||fingers.size)return
     hit=land(pow,target,r);air=.75;api.tone(540+pow*420);pet.set('show1')
    }
    b.onlostpointercapture=e=>{if(fingers.delete(e.pointerId)&&!fingers.size)charge=pow=0}
    api.onpause=hidden=>{if(hidden){fingers.clear();charge=pow=0}}
    step=(dt,p)=>{
     if(fingers.size){charge+=dt*(.85+.55*p);pow=power(charge)}
     pin.style.left=pow*100+'%'
     if(air&&(air=Math.max(0,air-dt))===0){
      if(hit){side*=-1;floors++;win(7);aim()}else{pet.set('idle');bump()}
      charge=pow=0
     }
     const u=air?1-air/.75:0,x=.5-side*.21,y=.22+target*.28,scroll=hit?u*u:0
     put(base,x,.81+y*scroll);put(next,1-x,.81-y+y*scroll)
     put(hero,x+side*.42*(hit?u:arc(u)*.65),.81-(hit?y*(u-scroll):0)-arc(u)*(.13+.23*pow))
     field.style.backgroundPositionY=(floors+scroll)*110+'px'
    }
   }else if(k==='echo'){
    const seq=[],pads=['도','미','솔','라'].map((s,i)=>pad(s,()=>tap(i),i))
    let i,delay,listening,lit
    function flash(v,sound){
     pads.forEach((b,j)=>b.classList.toggle('tLit',v===j));lit=.32
     if(sound)api.tone(notes[v],320)
    }
    function show(){listening=true;i=0;delay=.65;hint.textContent=tips.echo}
    function add(){seq.push(Math.floor(Math.random()*4));show()}
    function tap(v){
     if(listening)return
     flash(v,false)
     const state=match(seq,i,v)
     if(state==='again'){show();hint.textContent='다시 들어 봐요';return}
     if(state==='done'){win(seq.length*4,true);add();return}
     hint.textContent=++i+'개 맞았어요! 남은 소리 '+(seq.length-i)+'개'
    }
    reset=()=>{seq.length=0;add();put(hero,.5,.6)}
    step=(dt,p)=>{
     if(lit>0&&(lit-=dt)<=0)pads.forEach(b=>b.classList.remove('tLit'))
     if(!listening||(delay-=dt)>0)return
     if(i===seq.length){listening=false;i=0;hint.textContent='따라 눌러요! 모두 '+seq.length+'개';return}
     flash(seq[i++],true);delay=.85-.39*p
    }
   }else{
    const tree=k==='climb',back=part(tree?'tTree':'tWater'),items=[]
    let lane,y,goal,gap,n,d
    if(tree)['왼쪽','오른쪽'].forEach((s,i)=>pad(s,()=>lane=i,i))
    else{
     keys.remove()
     const drag=new Set(),move=e=>{const box=field.getBoundingClientRect();if(drag.has(e.pointerId))goal=Math.max(.16,Math.min(.84,(e.clientY-box.top)/box.height))}
     field.onpointerdown=e=>{api.tone(494);drag.add(e.pointerId);field.setPointerCapture(e.pointerId);move(e)}
     field.onpointermove=move;field.onlostpointercapture=e=>drag.delete(e.pointerId)
    }
    reset=()=>{items.splice(0).forEach(a=>a.el.remove());lane=n=d=gap=0;y=goal=.5}
    step=(dt,p)=>{
     const speed=.29+.36*p
     d+=dt*speed;back.style.backgroundPosition=tree?'0 '+d*field.clientHeight+'px':-d*field.clientWidth+'px 0'
     y+=Math.sign(goal-y)*Math.min(Math.abs(goal-y),dt*1.6)
     put(hero,tree?lane?.69:.31:.22,tree?.8:y+.09)
     if((gap-=dt)<=0){
      const v=t<5?(tree?0:.5):tree?Math.floor(Math.random()*2):.17+Math.random()*.66
      const spawn=(pos,bad)=>items.push({pos,bad,x:.86,el:part(tree?bad?'tBranch':'tFruit':bad?'tJelly':'tPearl')})
      spawn(v,false);if(t>=5&&(tree||n%2))spawn(tree?1-v:v>.5?v-.32:v+.32,true)
      gap=1.85-.86*p;n++
     }
     for(let j=items.length-1;j>=0;j--){
      const a=items[j];a.x-=dt*speed
      if(tree)put(a.el,a.pos?.69:.31,.71-a.x);else put(a.el,.22+a.x,a.pos)
      if(a.x>0)continue
      if(tree?lane===a.pos:near(y,a.pos,a.bad?.09:.13)){if(a.bad)bump();else win(6)}
      a.el.remove();items.splice(j,1)
     }
    }
   }
   function begin(){
    t=score=slow=joy=0;hero.classList.remove('tSlow');if(k!=='run')pet.set('idle')
    reset();step(0,0);if(practice)api.score('연습');else{api.points(0);api.pop('출발!',.5,.3,true);api.chime()}
   }
   begin()
   api.every(ms=>{
    if(api.over)return
    const dt=ms/1000
    t+=dt
    if(practice&&t>=20){practice=false;begin()}
    if(t>=40){watch.disconnect();root.remove();api.end({score:result(),line:names[k]+' 끝! 함께해서 즐거웠어!'});return}
    const limit=practice?20:40
    secs.textContent=(practice?'연습 ':'경기 ')+Math.ceil(limit-t)+'초'
    fill.style.transform='scaleX('+(1-t/limit)+')'
    if(joy>0&&(joy-=dt)<=0)pet.set('idle')
    if(slow>0&&(slow-=dt)<=0)hero.classList.remove('tSlow')
    step(dt*(slow>0?.35:1),pace(t))
   })
  }
 }
})
})()
