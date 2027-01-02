// 동물 올림픽: 몸을 풀고 같은 경기로 기록에 도전해요.
;(()=>{
const best={run:['dog','lizard'],jump:['rabbit','cat'],swim:['whale','turtle'],climb:['monkey','snake'],echo:['parrot','chameleon']}
const names={run:'달리기',jump:'높이뛰기',swim:'헤엄치기',climb:'나무 타기',echo:'따라 말하기'}
const friends={dog:'강아지',lizard:'도마뱀',rabbit:'토끼',cat:'고양이',whale:'고래',turtle:'거북이',monkey:'원숭이',snake:'뱀',parrot:'앵무새',chameleon:'카멜레온'}
const notes=[523,659,784,880]
const tips={run:'왼발 오른발을 빠르게 번갈아 친구들을 앞질러요! 울타리와 별은 뛰기!',jump:'손가락을 좌우로 끌어 구름을 밟고 하늘 끝까지! 번개구름은 피해요',swim:'위아래로 끌어 해파리를 피해 진주를 모아요',climb:'가시 가지를 피하며 바나나를 따요. 점점 빨라져요',echo:'빛과 소리를 기억해요'}
// 나무 타기 난이도: 빠르기, 점점 빨라지는 폭, 나오는 사이, 좁아지는 폭, 가장 짧은 사이, 가지가 나오는 때, 가지만 나오는 때, 겹쳐 나오는 때, 바나나 점수
const climbs=[
 {name:'하',note:'천천히, 가지가 드문드문',speed:.3,more:.2,gap:1.75,less:.35,least:1.2,from:6,only:.9,twice:9,late:.3,win:5},
 {name:'중',note:'점점 빨라져요',speed:.36,more:.38,gap:1.45,less:.55,least:.62,from:3,only:.3,twice:.6,late:.2,win:6},
 {name:'상',note:'처음부터 빠르고 가지가 많아요',speed:.52,more:.38,gap:1.12,less:.42,least:.56,from:1,only:.05,twice:.3,late:.27,win:8}]
const total=(score,k,s)=>Math.round(score*(best[k]?.includes(s)?1.2:1))
const pace=t=>Math.min(1,Math.max(0,(t-3)/25))
// 난이도: 시간이 갈수록, 이어서 잘할수록 어려워지고 실수하면 한 걸음 쉬워진다(0~1.6).
const level=(t,heat)=>Math.min(1.6,pace(t)*.8+heat)
const warm=(heat,good)=>Math.min(.9,Math.max(0,heat+(good?.07:-.22)))
// 달리기 순위: 나보다 앞선 친구 수 + 1
const place=(mine,others)=>1+others.filter(d=>d>mine).length
// 구름 밟기: 내려오는 길에 구름 높이를 지나고 폭 안에 있을 때
const lands=(from,to,x,c)=>to<=c.y&&from>=c.y&&Math.abs(x-c.x)<c.w/2+.045
const arc=p=>4*p*(1-p)
const match=(seq,i,v)=>seq[i]!==v?'again':i+1===seq.length?'done':'go'
const near=(a,b,r)=>Math.abs(a-b)<=r
const who=name=>name+((name.charCodeAt(name.length-1)-44032)%28?'이':'가')+' 잘해요'
Games.add('talent',{name:'동물 올림픽',age:'초등학생부터',icon:'rabbit',song:'drops',
 how:'좋아하는 경기를 골라요. 10초 동안 연습하고 40초 동안 기록을 세워요. 잘할수록 어려워지고 점수도 커져요. 실수하면 점수가 깎여요!',
 logic:{climbs,best,total,pace,level,warm,place,lands,arc,match,near},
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
   const b=key('','tChoice '+k,()=>{if(pick.parentNode){api.chime();pick.remove();k==='climb'?rungs():play(k)}})
   const duo=make('span','tDuo'),info=make('span','tInfo')
   for(const s of pair)duo.append(api.animal(s,'idle',38))
   info.append(make('strong',null,names[k]),make('small',null,pal?.name?who(pal.name):pair.map(s=>friends[s]).join(' · ')))
   b.append(duo,info);if(good)b.append(make('b',null,'특기 +20%'))
   pick.append(b)
  }
  stage.append(pick)
  function rungs(){
   const box=make('div','tPick tRungs');box.append(make('h2',null,'나무 타기, 얼마나 어렵게 할까요?'))
   climbs.forEach((c,i)=>{const b=key('','tChoice climb',()=>{if(box.parentNode){api.chime();box.remove();play('climb',c)}}),info=make('span','tInfo');info.append(make('strong',null,c.name),make('small',null,c.note));b.append(make('span','tGrade g'+i,'🍌'.repeat(i+1)),info);box.append(b)})
   stage.append(box)
  }
  function play(k,c){
   const root=make('div','tMeet '+k),field=make('div','tField'),keys=make('div','tKeys'),hint=make('div','tHint',tips[k])
   const clock=make('div','tClock'),fill=make('i'),secs=make('b'),hero=make('div','tHero')
   clock.append(fill,secs);root.append(clock,field,hint,keys);stage.append(root)
   const pet=api.animal(me.species,k==='run'?'roam':'idle',60)
   hero.append(pet);field.append(hero)
   const size=()=>pet.set(pet.act,Math.min(108,field.clientWidth*(k==='run'?.27:.17),field.clientHeight*(k==='jump'?.13:k==='run'?Math.max(.2,46/(field.clientHeight||230)):.24)))
   size();const watch=new ResizeObserver(size);watch.observe(field);api.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
   let practice=true,t=0,score=0,slow=0,joy=0,heat=0,last_='',step,reset
   const result=()=>total(score,k,me.species)
   const win=(n,silent=false)=>{
    const before=result()
    if(!silent||k==='echo')heat=warm(heat,true)
    score=Math.min(250,score+(silent?n:Math.round(n*(.8+level(t,heat)*.5))))
    if(!practice)api.points(result())
    if(!silent){api.chime(1);api.pop(practice||result()===before?'좋아!':'+'+(result()-before),.5,.32)}
    if(k!=='run'&&!joy){pet.set('love');joy=.45}
   }
   const miss=()=>{heat=warm(heat,false);if(!practice&&score){const was=result();score=Math.max(0,score-4);api.points(result());api.pop(String(result()-was),.5,.32)}}
   const bump=()=>{miss();slow=.8;api.oops();hero.classList.add('tSlow')}
   const put=(el,x,y)=>{el.style.left=x*100+'%';el.style.top=y*100+'%'}
   const part=cls=>{const el=make('i',cls);field.append(el);return el}
   const pad=(label,fn,i=0)=>{
    const b=key(label,'tPad',e=>{api.tone(notes[i],190);fn(e)})
    keys.append(b);return b
   }
   if(k==='run'){
    const hills=part('tHills'),stand=part('tStand'),road=part('tRoad'),tape=part('tTape'),star=part('tStar'),rank=make('b','tRank'),rush=part('tRush')
    const kinds=[...api.pets.map(p=>p.species).filter(s=>s&&s!==me.species),...Object.keys(friends).filter(s=>s!==me.species&&s!=='whale')].filter((s,i,a)=>s!=='whale'&&a.indexOf(s)===i).slice(0,3)
    // 친구 셋은 안쪽 줄, 나는 맨 앞줄
    const rivals=kinds.map((s,i)=>{const el=make('div','tHero tRival'),p=api.animal(s,'roam',60);el.append(p);field.append(el);return {el,p,y:.72+i*.08,gate:part('tGate tSmall')}}),gate=part('tGate')
    const fit=()=>rivals.forEach((q,i)=>q.p.set('roam',Math.max(36,Math.min(84,field.clientWidth*.24,field.clientHeight*.17))*(.84+i*.08)))
    fit();const see=new ResizeObserver(fit);see.observe(field);api.signal.addEventListener('abort',()=>see.disconnect(),{once:true})
    field.append(rank)
    let last,at,rate,air,x,d,v,wait,tight,sx,got,was,fast,told
    const feet=['왼발','오른발'].map((label,i)=>pad(label,()=>{
     if(i===last){if(!slow){rate=0;bump()}return}
     // 빠르게 번갈아 밟을수록 빨라진다.
     rate=Math.min(1,.27/Math.max(.1,t-at));at=t;last=i;feet.forEach((b,j)=>b.classList.toggle('tNext',j!==i))
    },i))
    pad('뛰기',()=>{if(!air){air=.74;api.tone(660,120)}},2)
    reset=()=>{
     last=-1;at=-9;rate=air=d=v=0;x=1.08;wait=3;tight=0;sx=-1;got=false;was=4;fast=told=false;feet.forEach(b=>b.classList.remove('tNext'))
     rivals.forEach((q,i)=>Object.assign(q,{d:.05*i,v:0,hop:0,wave:i*2.1}));field.classList.remove('tFast');api.speed(1)
    }
    step=(dt,p)=>{
     air=Math.max(0,air-dt)
     const end=practice?10:40,sprint=!practice&&end-t<9
     if(sprint&&!fast){fast=true;field.classList.add('tFast');api.speed(1.18);api.pop('마지막 스퍼트!',.5,.22,true);api.chime(4)}
     if(t-at>.55)rate=Math.max(0,rate-dt*2.4)
     const top=(.3+.3*p)*(sprint?1.22:1),h=arc(air/.74)*.23
     v+=(rate?top*(.5+.65*rate)-v:-v)*Math.min(1,dt*6)
     const move=v*dt
     if(Math.floor((d+move)*3)>Math.floor(d*3))win(1,true)
     d+=move;put(hero,.3,.97-h)
     ;[hills,stand,road].forEach((a,i)=>a.style.backgroundPositionX=-d*field.clientWidth*[.14,.5,1][i]+'px')
     // 친구들: 저마다 빠르기가 다르고, 너무 벌어지면 조금 기다리거나 따라붙는다.
     rivals.forEach((q,i)=>{
      q.wave+=dt*(.7+i*.3);const own=(.3+.3*p)*(sprint?1.15:1)*(1+.035*i+.09*Math.sin(q.wave)),pull=Math.max(-.13,Math.min(.17,(d-q.d)*.42))
      q.v+=(Math.max(0,own+pull)*(t<.35?0:1)-q.v)*Math.min(1,dt*3);q.d+=q.v*dt
      const X=.3+q.d-d;if(Math.abs(x-X)<.07&&!q.hop)q.hop=.6;q.hop=Math.max(0,q.hop-dt)
      put(q.el,Math.max(-.3,Math.min(1.3,X)),q.y-arc(q.hop/.6)*.12);put(q.gate,x,q.y)
     })
     const now=place(d,rivals.map(q=>q.d));rank.textContent=now+'등';rank.classList.toggle('tFirst',now===1)
     if(now<was&&t>2&&!practice){score=Math.min(250,score+3);api.points(result());api.tone(880,120);if(now===1)api.pop('1등이에요!',.5,.3,true)}
     was=now
     if(t>=wait)x-=move
     if(x<=.3){
      if(h>.07)win(5);else bump()
      tight=!tight&&p>.5&&Math.random()<.5;x=tight?.74:1.08;wait=t+(tight?0:Math.random()*.5)
      if(!tight&&sx<0&&Math.random()<.7){sx=1.5;got=false}
     }
     put(gate,x,.97)
     // 별은 뛰어올라야 닿는다.
     if(sx>-.2){sx-=move;if(!got&&Math.abs(sx-.3)<.05&&h>.12){got=true;win(6)}}else sx=-1
     star.hidden=got||sx<-.1;put(star,sx,.72)
     // 결승 테이프
     const left=end-t;tape.hidden=practice||left>1.6;put(tape,.3+Math.max(0,left)*.62,.62)
     if(!practice&&left<.1&&!told){told=true;const bonus=[40,25,12,0][now-1];score=Math.min(250,score+bonus);api.points(result());last_=now+'등으로 들어왔어!'}
    }
   }else if(k==='jump'){
    keys.remove()
    const dusk=part('tDusk'),night=part('tNight'),tall=make('b','tRank'),clouds=[],stars=[]
    field.append(tall)
    let x,y,v,cam,goal,top,floors,n,peak
    const drag=new Set(),move=e=>{const b=field.getBoundingClientRect();if(drag.has(e.pointerId))goal=Math.max(.07,Math.min(.93,(e.clientX-b.left)/b.width))}
    field.onpointerdown=e=>{drag.add(e.pointerId);field.setPointerCapture(e.pointerId);move(e)}
    field.onpointermove=move;field.onlostpointercapture=e=>drag.delete(e.pointerId)
    window.addEventListener('keydown',e=>{if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();goal=Math.max(.07,Math.min(.93,goal+(e.code==='ArrowLeft'?-.13:.13)))}},{signal:api.signal})
    const cloud=(x,y,kind,w)=>{const c={x,home:x,y,kind,w,el:part('tCloud t'+kind),go:0};c.el.style.width=w*100+'%';clouds.push(c);return c}
    function more(p){
     while(top<cam+1.25){
      const near=clouds.at(-1)?.home??.5
      top+=.17+Math.min(.13,.1*p)+Math.random()*.03;n++
      const X=Math.max(.14,Math.min(.86,near+(Math.random()<.5?-1:1)*(.16+Math.random()*.3))),w=Math.max(.17,.28-.07*p)
      const roll=Math.random(),kind=n<4?'Soft':n%9===0?'Spring':p>.25&&roll<.3?'Move':p>.5&&roll<.5?'Thin':'Soft'
      cloud(X,top,kind,w)
      if(n>4&&p>.45&&Math.random()<.2)cloud(X>.5?X-.42:X+.42,top+.08,'Bolt',.17)
      if(n%3===0){const s={x:Math.max(.1,Math.min(.9,X+(Math.random()-.5)*.3)),y:top+.16,el:part('tStar')};stars.push(s)}
     }
    }
    reset=()=>{
     for(const a of [clouds,stars])a.splice(0).forEach(c=>c.el.remove())
     x=goal=.5;y=.16;v=0;cam=0;top=.12;floors=n=0;peak=0;cloud(.5,.12,'Soft',.4);more(0)
    }
    step=(dt,p)=>{
     const q=dt*(1+.22*p),from=y
     x+=Math.sign(goal-x)*Math.min(Math.abs(goal-x),dt*2)
     v-=2.5*q;y+=v*q
     hero.style.scale=v>0?'1 1.05':'1 .97'
     for(const c of clouds){
      if(c.kind==='Move')c.x=Math.max(.12,Math.min(.88,c.home+Math.sin(t*1.7+c.y*9)*.17))
      if(c.go)c.go+=dt
      if(c.kind==='Bolt'){if(!c.go&&Math.abs(x-c.x)<.1&&Math.abs(y+.05-c.y)<.07){c.go=.01;v=Math.min(v,.1);miss();api.oops();api.pop('찌릿!',.5,.32)}}
      else if(v<0&&!c.go&&lands(from,y,x,c)){
       y=c.y;v=c.kind==='Spring'?2.05:1.42;api.tone(c.kind==='Spring'?880:520+Math.min(360,floors*9),110,{type:'triangle',gain:.13})
       if(c.kind==='Thin')c.go=.01
       if(c.y>peak+.01){peak=c.y;floors++;win(c.kind==='Spring'?6:3,c.kind!=='Spring');heat=warm(heat,true)-.04;if(floors%10===0)api.pop(floors+'층 돌파!',.5,.24,true)}
      }
     }
     for(const s of stars)if(!s.got&&Math.hypot((x-s.x)*.6,y+.06-s.y)<.07){s.got=true;s.el.remove();win(5)}
     cam+=Math.max(0,y-.5-cam)*Math.min(1,dt*7);more(p)
     // 떨어지면 구름이 받아 준다.
     if(y<cam-.06){miss();api.oops();y=cam+.05;v=1.55;goal=x;for(const c of clouds)if(c.kind==='Bolt')c.go=.01}
     for(const a of [clouds,stars])for(let i=a.length-1;i>=0;i--){const c=a[i];if(c.got||c.y<cam-.08){c.el.remove();a.splice(i,1)}else{put(c.el,c.x,1-(c.y-cam)+(c.kind==='Thin'&&c.go?c.go*c.go*1.4:0));c.el.style.opacity=c.go?Math.max(0,1-c.go*2.2):1}}
     put(hero,x,1-(y-cam))
     tall.textContent=Math.round(cam*20)+' m';dusk.style.opacity=Math.min(1,Math.max(0,cam/4-.3));night.style.opacity=Math.min(1,Math.max(0,cam/4-1.3))
     field.style.backgroundPositionY=Math.max(0,100-cam*16)+'%';dusk.style.backgroundPositionY=Math.max(0,125-cam*13)+'%';night.style.backgroundPositionY=Math.max(0,140-cam*7)+'%'
    }
   }else if(k==='echo'){
    const seq=[],pads=['도','미','솔','라'].map((s,i)=>pad(s,()=>tap(i),i))
    let i,delay,listening,lit
    function flash(v,sound){
     pads.forEach((b,j)=>b.classList.toggle('tLit',v===j));lit=.24
     if(sound)api.tone(notes[v],320)
    }
    function show(){listening=true;i=0;delay=.65;hint.textContent=tips.echo}
    function add(){seq.push(Math.floor(Math.random()*4));show()}
    function tap(v){
     if(listening)return
     flash(v,false)
     const state=match(seq,i,v)
     if(state==='again'){miss();api.oops();if(seq.length>3)seq.pop();show();hint.textContent='다시 들어 봐요';return}
     if(state==='done'){win(seq.length*4,true);add();return}
     hint.textContent=++i+'개 맞았어요! 남은 소리 '+(seq.length-i)+'개'
    }
    reset=()=>{seq.length=0;if(!practice)for(let j=0;j<2;j++)seq.push(Math.floor(Math.random()*4));add();put(hero,.5,.6)}
    step=(dt,p)=>{
     if(lit>0&&(lit-=dt)<=0)pads.forEach(b=>b.classList.remove('tLit'))
     if(!listening||(delay-=dt)>0)return
     if(i===seq.length){listening=false;i=0;hint.textContent='따라 눌러요! 모두 '+seq.length+'개';return}
     flash(seq[i++],true);delay=.68-.24*p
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
     const speed=tree?c.speed+c.more*p:.36+.38*p
     d+=dt*speed;back.style.backgroundPosition=tree?'0 '+d*field.clientHeight+'px':-d*field.clientWidth+'px 0'
     y+=Math.sign(goal-y)*Math.min(Math.abs(goal-y),dt*1.7)
     put(hero,tree?lane?.69:.31:.22,tree?.8:y+.09)
     if((gap-=dt)<=0){
      const v=t<5?(tree?0:.5):tree?Math.floor(Math.random()*2):.17+Math.random()*.66
      const spawn=(pos,bad,late=0)=>items.push({pos,home:pos,bad,x:.86+late,el:part(tree?bad?'tBranch':'tFruit':bad?'tJelly':'tPearl')})
      if(tree){
       // 가지만 나오거나, 바나나 바로 뒤에 가지가 오기도 한다.
       const only=t>=c.from&&p>c.only&&Math.random()<.3
       spawn(only?lane:v,only);if(t>=c.from&&!only){spawn(1-v,true);if(p>c.twice&&Math.random()<.45)spawn(v,true,c.late)}
      }else{
       spawn(v,false);if(t>=3)spawn(v>.5?v-.26:v+.26,true);if(p>.7&&Math.random()<.6)spawn(.17+Math.random()*.66,true,.24)
      }
      gap=tree?Math.max(c.least,c.gap-c.less*p):Math.max(.62,1.45-.55*p);n++
     }
     for(let j=items.length-1;j>=0;j--){
      const a=items[j];a.x-=dt*speed
      if(tree)put(a.el,a.pos?.69:.31,.71-a.x);else{if(a.bad&&p>.5)a.pos=Math.max(.14,Math.min(.86,a.home+Math.sin(t*2.4+a.home*9)*.1*Math.min(1,p)));put(a.el,.22+a.x,a.pos)}
      if(a.x>0)continue
      if(tree?lane===a.pos:near(y,a.pos,a.bad?.09:.1)){if(a.bad)bump();else win(tree?c.win:6)}
      a.el.remove();items.splice(j,1)
     }
    }
   }
   function begin(){
    t=score=slow=joy=0;heat=practice?0:Math.min(.3,api.best/600);hero.classList.remove('tSlow');if(k!=='run')pet.set('idle')
    reset();step(0,0);if(practice)api.score('연습');else{api.points(0);api.pop('출발!',.5,.3,true);api.chime()}
   }
   begin()
   api.every(ms=>{
    if(api.over)return
    const dt=ms/1000
    t+=dt
    if(practice&&t>=10){practice=false;begin()}
    if(t>=40){if(k==='run'&&!told){t=39.95;step(0,level(t,heat))}watch.disconnect();root.remove();api.end({score:result(),line:last_||names[k]+(c?' '+c.name:'')+' 끝! 함께해서 즐거웠어!'});return}
    const limit=practice?10:40
    secs.textContent=(practice?'연습 ':'경기 ')+Math.ceil(limit-t)+'초'
    fill.style.transform='scaleX('+(1-t/limit)+')'
    if(joy>0&&(joy-=dt)<=0)pet.set('idle')
    if(slow>0&&(slow-=dt)<=0)hero.classList.remove('tSlow')
    step(dt*(slow>0?.35:1),level(t,heat))
   })
  }
 }
})
})()
