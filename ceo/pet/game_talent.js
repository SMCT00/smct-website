// 동물 올림픽: 몸을 풀고 같은 경기로 기록에 도전해요.
;(()=>{
const best={run:['dog','lizard'],jump:['rabbit','cat'],swim:['whale','turtle'],climb:['monkey','snake'],echo:['parrot','chameleon']}
const names={run:'달리기',jump:'높이뛰기',type:'글자 비',swim:'바다 탐험',climb:'나무 타기',echo:'따라 말하기'}
const friends={dog:'강아지',lizard:'도마뱀',rabbit:'토끼',cat:'고양이',whale:'고래',turtle:'거북이',monkey:'원숭이',snake:'뱀',parrot:'앵무새',chameleon:'카멜레온'}
const notes=[523,659,784,880]
const tips={run:'왼발 오른발을 빠르게 번갈아 친구들을 앞질러요! 울타리와 별은 뛰기!',jump:'손가락을 좌우로 끌어 구름을 밟고 하늘 끝까지! 번개구름은 피해요',type:'낱말을 완성해요',swim:'꾹 눌러 잠수해요 · 떼면 떠올라요',climb:'사과를 따서 새집에 줘요!',echo:'빛과 소리를 기억해요'}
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
  const {make,me}=api,records={},events={...best,type:best.echo}
  let tick
  api.every(ms=>{if(!api.over)tick?.(ms)})
  function back(){return key('종목 고르기','tBack',menu)}
  function key(label,cls,fn){
   const b=make('button',cls,label);b.type='button'
   b.onpointerdown=e=>{e.preventDefault();if(!api.over)fn(e)}
   b.onclick=e=>{if(!e.detail&&!api.over)fn(e)}
   return b
  }
  menu()
  function menu(){
  api.score('이번 판')
  const pick=make('div','tPick')
  pick.append(make('h2',null,'어떤 경기를 해 볼까요?'))
  for(const [k,pair] of Object.entries(events)){
   const good=pair.includes(me.species),pal=api.pets.find(p=>pair.includes(p.species))
   const b=key('','tChoice '+k,()=>{if(pick.parentNode){api.chime();pick.remove();k==='climb'?rungs():k==='type'?modes():play(k)}})
   const duo=make('span','tDuo'),info=make('span','tInfo')
   for(const s of pair)duo.append(api.animal(s,'idle',38))
   info.append(make('strong',null,names[k]),make('small',null,pal?.name?who(pal.name):pair.map(s=>friends[s]).join(' · ')))
   b.append(duo,info);if(good)b.append(make('b',null,'특기 +20%'))
   const n=records[k]
   if(n!=null)info.append(make('span','tMedal',(n>=150?'🥇':n>=90?'🥈':n>=40?'🥉':'')+n+'점'))
   pick.append(b)
  }
  stage.replaceChildren(pick)
  }
  function modes(){
   const box=make('div','tPick tRungs')
   box.append(back(),make('h2',null,'글자 비'))
   for(const mode of ['글자 고르기','키보드로 치기']){
    const b=make('button','tChoice',mode);b.type='button'
    b.onclick=()=>{if(box.parentNode)play('type',mode)}
    box.append(b)
   }
   stage.replaceChildren(box)
  }
  function rungs(){
   const box=make('div','tPick tRungs');box.append(back(),make('h2',null,'나무 타기, 얼마나 어렵게 할까요?'))
   climbs.forEach((c,i)=>{const b=key('','tChoice climb',()=>{if(box.parentNode){api.chime();box.remove();play('climb',c)}}),info=make('span','tInfo');info.append(make('strong',null,c.name),make('small',null,c.note));b.append(make('span','tGrade g'+i,'🍎'.repeat(i+1)),info);box.append(b)})
   stage.append(box)
  }
  function play(k,c){
   const root=make('div','tMeet '+k),field=make('div','tField'),keys=make('div','tKeys'),hint=make('div','tHint',tips[k])
   const clock=make('div','tClock'),fill=make('i'),secs=make('b'),hero=make('div','tHero')
   const life=new AbortController(),bar=make('div','tBar')
   let alive=true
   function stop(){
    alive=false;tick=null;life.abort();api.signal.removeEventListener('abort',stop)
    if(k==='run'&&!api.signal.aborted)api.speed(1)
   }
   api.signal.addEventListener('abort',stop,{once:true})
   function finish(){
    if(!alive)return
    const n=result()
    records[k]=Math.max(records[k]??0,n)
    stop();root.remove()
    api.finish({score:n,line:last_||names[k]+' 끝! 함께해서 즐거웠어!',back:menu,again:()=>play(k,c)})
   }
   clock.append(fill,secs);bar.append(key('종목 고르기','tBack',()=>{if(alive){stop();menu()}}),clock)
   root.append(bar,field,hint,keys);stage.replaceChildren(root)
   const pet=api.animal(me.species,k==='run'?'roam':'idle',60)
   hero.append(pet);field.append(hero)
   const size=()=>pet.set(pet.act,Math.min(108,field.clientWidth*(k==='run'?.27:.17),field.clientHeight*(k==='jump'?.13:k==='run'?Math.max(.2,46/(field.clientHeight||230)):.24)))
   size();const watch=new ResizeObserver(size);watch.observe(field);life.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
   let practice=true,t=0,score=0,slow=0,joy=0,heat=0,last_='',step,reset
   const result=()=>total(score,k==='type'?'echo':k,me.species)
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
   function tile(i){
    const el=part('tTile tItem'+i)
    el.style.backgroundPosition=i%3*50+'% '+Math.floor(i/3)*50+'%'
    el.textContent=(k==='swim'?['🫧','🐚','⭕','🐡','🪼','🎁','🐟','🪸','⭐']:['🪺','🐿️','🌿','🐝','🍎','🦉','🌵','🌰','🎁'])[i]
    return el
   }
   if(k==='swim'||k==='climb'){
    const sheet=new Image()
    sheet.onload=()=>{if(alive)field.classList.add('tLoaded')}
    sheet.src='img/'+(k==='swim'?'sea':'tree')+'_items.webp'
   }
   if(k==='run'){
    const hills=part('tHills'),stand=part('tStand'),road=part('tRoad'),tape=part('tTape'),star=part('tStar'),rank=make('b','tRank'),rush=part('tRush')
    const kinds=[...api.pets.map(p=>p.species).filter(s=>s&&s!==me.species),...Object.keys(friends).filter(s=>s!==me.species&&s!=='whale')].filter((s,i,a)=>s!=='whale'&&a.indexOf(s)===i).slice(0,3)
    // 친구 셋은 안쪽 줄, 나는 맨 앞줄
    const rivals=kinds.map((s,i)=>{const el=make('div','tHero tRival'),p=api.animal(s,'roam',60);el.append(p);field.append(el);return {el,p,y:.72+i*.08,gate:part('tGate tSmall')}}),gate=part('tGate')
    const fit=()=>rivals.forEach((q,i)=>q.p.set('roam',Math.max(36,Math.min(84,field.clientWidth*.24,field.clientHeight*.17))*(.84+i*.08)))
    fit();const see=new ResizeObserver(fit);see.observe(field);life.signal.addEventListener('abort',()=>see.disconnect(),{once:true})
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
    window.addEventListener('keydown',e=>{if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();goal=Math.max(.07,Math.min(.93,goal+(e.code==='ArrowLeft'?-.13:.13)))}},{signal:life.signal})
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
   }else if(k==='swim'){
    keys.remove()
    const water=part('tWater'),ride=tile(6),air=make('progress','tAir'),items=[]
    air.max=100;air.setAttribute('aria-label','숨');bar.append(air)
    const held=new Set()
    field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);held.add(e.pointerId)}
    field.onlostpointercapture=field.onpointercancel=field.onpointerup=e=>held.delete(e.pointerId)
    window.addEventListener('blur',()=>held.clear(),{signal:life.signal})
    let y,v,breath,rescue,chain,dash,manta,d,next,n
    const spawn=(i,x,y)=>items.push({i,x,y,el:tile(i)})
    reset=()=>{
     items.splice(0).forEach(a=>a.el.remove())
     y=.22;v=chain=dash=manta=d=n=0;next=.43;breath=100;rescue=false
    }
    step=(dt,p)=>{
     dash=Math.max(0,dash-dt);manta=Math.max(0,manta-dt)
     v+=((rescue?-.85:held.size?.69:-.59)-v)*(1-Math.exp(-8*dt))
     y=Math.max(.12,Math.min(.88,y+v*dt))
     if(y===.12||y===.88)v=0
     if(y<.16){breath=Math.min(100,breath+80*dt);if(breath>=55)rescue=false}
     else if(!rescue&&!manta&&(breath-=10*dt)<=0){rescue=true;miss();api.pop('숨 쉬러 올라가요!',.5,.4)}
     d+=dt*(.32+.065*p)*(manta?1.6:dash?1.38:1)
     water.style.backgroundPositionX=-d*field.clientWidth*.45+'px'
     while(next<d+1.18){
      const j=n%10,group=Math.floor(n/10)
      const h=group%2?.48+.26*Math.sin(j*.77):.24+.48*arc(j/9)
      spawn(j===5?0:j===4||j===9?1:2,next,h)
      if(j===2||j===7)spawn(j===2?3:4,next,h>.48?h-.32:h+.32)
      if(j===8&&group%2===0)spawn(5,next,.89)
      if(j===0&&group%2)spawn(6,next,.77)
      if(j===3)spawn(7+group%2,next,.96)
      next+=.175;n++
     }
     for(let a=items.length-1;a>=0;a--){
      const {i,x,y:h,el}=items[a],left=x-d
      put(el,left,h)
      if(left>.22||i>=7&&left>-.1)continue
      if(i<7&&!rescue&&near(y,h,i===3||i===4?.085:.125)){
       if(i===3||i===4){if(!manta){bump();chain=dash=0}}
       else{
        if(i===0)breath=Math.min(100,breath+55)
        if(i===6)manta=3
        if(i===2&&++chain===3){dash=3;chain=0;api.pop('돌고래 대시!',.5,.23,true)}
        win((i===5?15:i===1?3+Math.floor(h*10):2)*(dash?2:1))
       }
      }else if(i===2)chain=0
      el.remove();items.splice(a,1)
     }
     air.value=Math.max(0,breath);air.classList.toggle('low',breath<25)
     ride.hidden=!manta;put(ride,.22,Math.min(.92,y+.07));ride.classList.add('tRide')
     put(hero,.22,y);hero.classList.toggle('tGlow',!!(dash||manta))
     hint.textContent=rescue?'숨을 채워요!':manta?'만타와 함께! 무적'+(dash?' · 2배':''):dash?'돌고래 대시 · 점수 2배':chain?'금빛 고리 '+chain+'/3 · 세 개면 대시!':tips.swim
    }
   }else if(k==='climb'){
    const trunk=part('tTree'),buddy=tile(1),meter=make('progress','tHeight'),items=[]
    const grade=climbs.indexOf(c),goal=[26,34,46][grade],bonus=[20,30,45][grade]
    meter.max=goal;meter.setAttribute('aria-label','나무 높이');field.append(meter)
    let lane,h,next,apples,friend,hop,won
    ;['왼쪽','오른쪽'].forEach((s,i)=>pad(s,()=>{if(!won)lane=i},i))
    function add(i,pos){
     const el=tile(i)
     if(i===3||i===6)el.classList.add('tDanger')
     if(!pos&&(i===2||i===6))el.style.scale='-1 1'
     items.push({i,pos,at:next,el})
    }
    reset=()=>{
     items.splice(0).forEach(a=>a.el.remove())
     lane=h=apples=friend=hop=0;next=1;won=false
    }
    step=(dt,p)=>{
     if(won)return
     const gap=Math.max(c.least,c.gap-c.less*p)
     h=Math.min(goal,h+dt/gap)
     friend=Math.max(0,friend-dt)
     if(hop>0){const jump=Math.min(hop,dt*4);hop-=jump;h=Math.min(goal,h+jump)}
     while(next<=h+4&&next<goal){
      const side=next===1?0:Math.floor(Math.random()*2)
      add([4,4,0,1,7,2,4,5,0,7,4,1,2,5][next%14],side)
      if(next>=c.from&&(grade||next%2))add(next%3?6:3,1-side)
      next++
     }
     for(let j=items.length-1;j>=0;j--){
      const {i,pos,at,el}=items[j]
      put(el,pos?.69:.31,.76-(at-h)*.26)
      if(at>h)continue
      if(pos===lane&&!hop){
       if(i===3||i===6){bump();h=Math.max(0,h-.45)}
       else if(i===0&&!apples)api.pop('사과가 필요해요',.5,.32)
       else{
        if(i===4)apples++
        if(i===0){apples--;api.pop('아기새가 냠냠!',.5,.2)}
        if(i===1){friend=4;api.pop('도토리 선물!',.5,.2)}
        if(i===2)hop=2
        if(i===5){apples++;api.pop('부엉이의 사과!',.5,.2)}
        win((i===7||i===0?c.win*2:c.win)*(friend?2:1))
       }
      }
      el.remove();items.splice(j,1)
     }
     meter.value=h;trunk.style.backgroundPositionY=h*field.clientHeight*.26+'px'
     field.classList.toggle('leaves',h>=goal*.33)
     field.classList.toggle('sky',h>=goal*.7)
     put(hero,lane?.69:.31,.84-(hop?.16*arc(hop/2):0))
     buddy.hidden=!friend;put(buddy,lane?.56:.44,.73)
     hint.textContent=Math.floor(h)+'/'+goal+'칸 · 🍎 '+apples+(friend?' · 다람쥐 2배':t<4?' · 새집에 줘요':' · 가시와 벌 조심!')
     last_=goal+'칸 중 '+Math.floor(h)+'칸 올랐어요!'
     if(h===goal&&!practice){
      won=true;buddy.hidden=true;trunk.hidden=true
      field.classList.add('summit');part('tDeck');put(hero,.41,.71);pet.set('love')
      const chest=tile(8);put(chest,.62,.61)
      score+=bonus;api.points(result());api.confetti();api.chime(5)
      hint.textContent=last_='꼭대기 도착! 보물 +'+bonus+'점'
      api.later(()=>{if(alive){chest.textContent='💰';chest.classList.add('open')}},350)
      api.later(finish,1800)
      tick=null
     }
    }
   }else if(k==='type'){
    const words=('토끼 사자 기린 고래 나비 참새 오리 하마 여우 곰돌이 강아지 고양이 병아리 다람쥐 코끼리 원숭이 얼룩말 호랑이 거북이 앵무새 개구리 잠자리 달팽이 무당벌레 고슴도치 카멜레온 아기상어 청개구리 다람쥐굴 사슴벌레 바다거북 바다사자 북극여우 아기고래 아기토끼 아기오리 노랑나비 '+
     '사과 포도 딸기 수박 참외 과자 우유 달걀 김밥 만두 두부 국수 치즈 고구마 감자 당근 바나나 복숭아 토마토 옥수수 소시지 떡볶이 주먹밥 비빔밥 불고기 초콜릿 오렌지 얼음과자 딸기우유 초코우유 감자튀김 고기만두 계란말이 볶음국수 치즈김밥 수박주스 사과주스 김치찌개 된장찌개 '+
     '하늘 구름 바다 나무 꽃잎 강물 새싹 햇살 바람 햇빛 모래 별빛 달빛 풀밭 파도 무지개 소나기 민들레 해바라기 나뭇잎 개나리 진달래 은하수 별자리 눈사람 눈송이 산들바람 소나무 단풍나무 사과나무 종이배 파란하늘 하얀구름 바닷바람 반짝반짝 방울방울 눈꽃송이 코스모스 '+
     '학교 친구 교실 연필 공책 가방 의자 책상 운동 신발 시계 그림 노래 풍선 축구 선생님 운동장 도서관 지우개 색연필 크레용 줄넘기 놀이터 미끄럼틀 자전거 자동차 비행기 장난감 유치원 종이접기 보물찾기 숨바꼭질 받아쓰기 그림일기 운동화끈 색종이꽃 종이학 종이인형 축구공 농구공 야구모자 실내화 그림책 생일파티 손뼉치기').split(' ')
    const pools=[2,3,4].map(n=>words.filter(w=>w.length===n))
    const drops=[],keyboard=c==='키보드로 치기',input=make('input','tInput')
    let prefix,count,wait,misses,pending,composing
    put(hero,.1,.98)
    function refresh(){
     if(keyboard)return
     keys.replaceChildren()
     const target=drops[0]?.word
     if(!target)return
     const letters=[...target]
     for(let i=letters.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[letters[i],letters[j]]=[letters[j],letters[i]]
     }
     if(letters.join('')===target)letters.push(letters.shift())
     letters.forEach(letter=>{
      const b=pad(letter,()=>{
       if(b.disabled||!alive||!b.parentNode)return
       if(target[prefix.length]!==letter){api.oops();return}
       b.disabled=true;prefix+=letter
       if(prefix===target)clearWord(drops[0])
      })
     })
    }
    function clearWord(a){
     const hit=a.gold?drops.splice(0):drops.splice(drops.indexOf(a),1)
     for(const q of hit){q.el.remove();win(q.word.length*4,true)}
     if(a.gold)api.confetti()
     api.chime();api.pop(a.gold?'모두 팡!':'참 잘했어요!',.5,.3)
     prefix='';if(!drops.length)wait=0
     refresh()
    }
    if(keyboard){
     input.placeholder='여기에 낱말을 쳐요';input.lang='ko';input.autocomplete='off';input.spellcheck=false
     input.setAttribute('aria-label','낱말 입력')
     keys.append(input)
     function check(e){
      if(!alive||pending)return
      const a=drops.find(q=>q.word===input.value.trim())
      if(!a)return
      pending=composing||e.isComposing
      clearWord(a);input.value=''
     }
     input.addEventListener('compositionstart',()=>{composing=true})
     input.oninput=check
     input.addEventListener('compositionend',e=>{
      composing=false
      if(pending){input.value='';pending=false}
      else check(e)
     })
     const viewport=window.visualViewport
     if(viewport){
      const fit=()=>{root.style.bottom=Math.max(0,stage.getBoundingClientRect().bottom-viewport.offsetTop-viewport.height)+'px'}
      viewport.addEventListener('resize',fit,{signal:life.signal})
      viewport.addEventListener('scroll',fit,{signal:life.signal})
      fit()
     }
     input.focus({preventScroll:true})
    }
    reset=()=>{
     drops.splice(0).forEach(a=>a.el.remove())
     prefix=input.value='';count=wait=misses=0;pending=composing=false
    }
    step=dt=>{
     if((wait-=dt)<=0&&drops.length<3){
      const pool=pools[t<12?0:t<26?1:2]
      const choices=pool.filter(w=>!drops.some(a=>a.word===w))
      const word=choices[Math.floor(Math.random()*choices.length)],gold=++count%6===0
      const el=make('b','tWord'+(gold?' gold':''),word)
      field.append(el);drops.push({el,word,gold,y:0,x:[.5,.22,.78][count%3]})
      wait=3.1-t*.04
      if(drops.length===1)refresh()
     }
     for(const a of drops){
      a.y+=dt/(8-t*.089)
      a.el.classList.toggle('target',!keyboard&&a===drops[0])
      put(a.el,a.x,.12+.73*a.y)
     }
     if(drops[0]?.y>=1){
      drops.shift().el.remove();prefix='';refresh()
      if(++misses===3){miss();misses=0;api.oops()}
     }
     hint.textContent=(keyboard?'낱말을 쳐요':(prefix||'파란 테두리부터')+' → '+(drops[0]?.word||''))+' · 놓침 '+misses+'/3'
    }
   }
   function begin(){
    t=score=slow=joy=0;heat=practice?0:Math.min(.3,api.best/600);hero.classList.remove('tSlow');if(k!=='run')pet.set('idle')
    reset();step(0,0);if(practice)api.score('연습');else{api.points(0);api.pop('출발!',.5,.3,true);api.chime()}
   }
   begin()
   tick=ms=>{
    if(!alive)return
    const dt=ms/1000
    t+=dt
    if(practice&&t>=10){practice=false;begin()}
    if(t>=40){if(k==='run'&&!last_){t=39.95;step(0,level(t,heat))}finish();return}
    const limit=practice?10:40
    secs.textContent=(practice?'연습 ':'경기 ')+Math.ceil(limit-t)+'초'
    fill.style.transform='scaleX('+(1-t/limit)+')'
    if(joy>0&&(joy-=dt)<=0)pet.set('idle')
    if(slow>0&&(slow-=dt)<=0)hero.classList.remove('tSlow')
    step(dt*(slow>0?.35:1),level(t,heat))
   }
  }
 }
})
})()
