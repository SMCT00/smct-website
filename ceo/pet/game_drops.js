// 마법 방울: 떠다니는 방울을 눌러 수를 만들고 낱말을 완성한다. 숫자·우리말·영어를 같은 방법으로 논다.
;(()=>{
const TIME=90000,LEVELS=['쉬움','보통','어려움'],AGES=['초등 1~2학년','초등 3~4학년','초등 5~6학년'],SUBJECTS={num:'숫자 방울',ko:'우리말 방울',en:'영어 방울'}
const int=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),one=a=>a[int(0,a.length-1)]
const mix=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=int(0,i);[b[i],b[j]]=[b[j],b[i]]}return b}
// 수 만들기: 답이 되는 방울을 먼저 정하고 나머지를 섞어서, 못 푸는 문제는 나오지 않는다.
function numbers(level,step=0){
 const times=level>0&&step%2===1,n=times?2:level===0?2:step>5||level===2?3:2
 const parts=times?[int(2,9),level===1?int(2,9):int(11,19)]:Array.from({length:n},()=>level===0?int(1,step>5?9:5):level===1?int(2,15):int(8,30))
 const target=parts.reduce((a,b)=>times?a*b:a+b),bubbles=[...parts],most=level===0?9:level===1?15:30
 for(let i=0;i<200&&bubbles.length<Math.min(9,6+Math.floor(step/4));i++){const v=times?int(2,level===1?9:19):int(1,most);if(v!==target&&bubbles.filter(x=>x===v).length<2)bubbles.push(v)}
 return {kind:'num',times,target,parts,bubbles:mix(bubbles).map(String)}
}
// 지금까지 고른 수로 아직 갈 수 있는가: done 완성, go 더 고르기, over 넘침
function weigh(r,picked){
 if(!picked.length)return 'go'
 const v=picked.reduce((a,b)=>r.times?a*b:a+b)
 return v===r.target&&picked.length>1?'done':r.times?r.target%v||v>=r.target?'over':'go':v>=r.target?'over':'go'
}
const EXTRA={ko:'가나다라마바사아자차카타파하고노도로모보소오조호구누두루무부수우주기니디리미비시이지',en:'abcdefghiklmnoprstuwy'}
function letters(kind,[word,hint],step=0){
 const bubbles=[...word],room=Math.min(9,Math.max(6,bubbles.length+2)+Math.floor(step/6)),pool=mix([...EXTRA[kind]].filter(c=>!word.includes(c)))
 while(bubbles.length<room&&pool.length)bubbles.push(pool.pop())
 return {kind,word,hint,bubbles:mix(bubbles)}
}
const gain=(level,combo,clean)=>10+level*5+Math.min(10,combo*2)+(clean?5:0)
Games.add('drops',{name:'마법 방울',age:'6세부터 · 숫자·우리말·영어',icon:'whale',logic:{numbers,weigh,letters,gain},
 how:'떠다니는 방울을 눌러 수를 만들고 낱말을 완성해요. 이어서 맞히면 점수가 쑥쑥 올라요!',
 start(stage,api){
  const {make,button}=api,words=globalThis.BubbleWords
  let level=api.level>1?2:api.level===1?1:0
  const box=make('div','bPick'),row=make('div','row levels'),age=make('p')
  const mark=()=>{[...row.children].forEach((b,i)=>{b.classList.toggle('on',i===level);b.setAttribute('aria-pressed',i===level)});age.textContent=AGES[level]}
  LEVELS.forEach((name,i)=>row.append(button(name,()=>{level=i;api.tone(520+i*90,90);mark()})))
  box.append(make('h2',null,'무엇을 할까요?'),row,age)
  for(const [k,name] of Object.entries(SUBJECTS)){const b=button('',()=>{box.remove();play(k)},'dPick '+k);b.append(make('i',null,{num:'3+4',ko:'가나',en:'ABC'}[k]),make('strong',null,name));box.append(b)}
  mark();stage.append(box)
  function play(kind){
   const ask=make('div','bAsk'),title=make('b'),slots=make('div','slots'),bar=make('div','clock'),fill=make('i'),field=make('div','field'),jar=make('div','jar'),say=make('p','bSay'),pet=api.animal(api.me.species,'idle',Math.min(130,stage.clientHeight*.18))
   bar.append(fill);ask.append(title,slots);say.setAttribute('role','status')
   for(let i=0;i<5;i++)jar.append(make('i',null,'★'))
   const floor=make('div','floor');floor.append(pet,say,jar);stage.append(bar,ask,field,floor)
   let left=TIME,total=0,step=0,combo=0,misses=0,round,balls=[],picked=[],rest=false,over=false,fast=false
   const learned=[],again=[];let deck=kind==='num'?[]:mix(words[kind][level])
   const slow=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches?.25:1
   const next=()=>{
    if(over)return
    misses=0;picked=[];rest=false
    if(kind==='num')round=numbers(level,step)
    else{
     // 힌트를 보고 맞힌 낱말은 세 문제 뒤에 다시 나와서 익힌다.
     const back=again[0]?.at<=step?again.shift().w:null
     if(!deck.length)deck=mix(words[kind][level])
     round=letters(kind,back||deck.pop(),step)
    }
    title.textContent=kind==='num'?(round.times?'곱해서 ':'더해서 ')+round.target+' 만들기':round.hint
    drawSlots();spawn()
   }
   const drawSlots=()=>{
    if(kind==='num'){slots.replaceChildren(make('span','sum',picked.length?picked.map(b=>b.v).join(round.times?' × ':' + ')+(picked.length>1?' = '+picked.map(b=>+b.v).reduce((a,b)=>round.times?a*b:a+b):''):'방울을 골라요'));return}
    slots.replaceChildren(...[...round.word].map((c,i)=>make('span',i<picked.length?'full':i===picked.length?'now':'',i<picked.length?c:'')))
   }
   const size=(w,h,n)=>{const cols=w>h?Math.ceil(n/2):3;return Math.max(16,Math.min(46,w/cols/2-5,h/Math.ceil(n/cols)/2-5))}
   let wide=0,high=0
   const spawn=()=>{
    const w=field.clientWidth,h=field.clientHeight,n=round.bubbles.length,cols=w>h?Math.ceil(n/2):3,rows=Math.ceil(n/cols),r=size(w,h,n),speed=(.018+Math.min(12,step)*.0016)*slow
    balls=round.bubbles.map((v,i)=>{
     const node=make('button','ball c'+int(0,4),v),a=Math.random()*Math.PI*2;node.type='button';node.setAttribute('aria-label',v)
     node.style.width=node.style.height=r*2+'px';node.style.fontSize=r*(v.length>1?.8:.95)+'px'
     const b={v,node,r,x:(i%cols+.5)*w/cols,y:(Math.floor(i/cols)+.5)*h/rows,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed}
     node.onpointerdown=e=>{e.preventDefault();tap(b)};node.onclick=e=>{if(!e.detail)tap(b)}
     return b
    });wide=w;high=h;field.replaceChildren(...balls.map(b=>b.node));place()
   }
   const place=()=>{for(const b of balls)b.node.style.transform=`translate(${b.x-b.r}px,${b.y-b.r}px)`}
   // 방울끼리 겹치지 않게 살살 밀어낸다.
   const float=dt=>{
    const w=field.clientWidth,h=field.clientHeight
    // 휴대폰을 돌리면 방울 크기를 다시 맞춘다.
    if(w!==wide||h!==high){const r=size(w,h,balls.length);for(const b of balls){b.x*=w/(wide||w);b.y*=h/(high||h);b.r=r;b.node.style.width=b.node.style.height=r*2+'px';b.node.style.fontSize=r*(b.v.length>1?.8:.95)+'px'}wide=w;high=h}
    for(const b of balls){
     b.x+=b.dx*dt;b.y+=b.dy*dt
     if(b.x<b.r){b.x=b.r;b.dx=Math.abs(b.dx)}else if(b.x>w-b.r){b.x=w-b.r;b.dx=-Math.abs(b.dx)}
     if(b.y<b.r){b.y=b.r;b.dy=Math.abs(b.dy)}else if(b.y>h-b.r){b.y=h-b.r;b.dy=-Math.abs(b.dy)}
    }
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
     const a=balls[i],b=balls[j],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,near=a.r+b.r+4
     if(d>=near)continue
     const ux=x/d,uy=y/d,push=(near-d)/2,p=(a.dx-b.dx)*ux+(a.dy-b.dy)*uy
     a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push
     if(p>0){a.dx-=p*ux;a.dy-=p*uy;b.dx+=p*ux;b.dy+=p*uy}
    }
    place()
   }
   const tap=b=>{
    if(over||rest)return
    if(kind==='num'){
     if(picked.includes(b)){picked=picked.filter(p=>p!==b);b.node.classList.remove('on');api.tone(330,80);drawSlots();return}
     picked.push(b);b.node.classList.add('on');drawSlots()
     const now=weigh(round,picked.map(p=>+p.v))
     if(now==='done')return win()
     if(now==='go'){api.tone(440+picked.length*110,90);return}
     miss();rest=true;api.later(()=>{for(const p of picked)p.node.classList.remove('on');picked=[];rest=false;drawSlots()},550);return
    }
    if(b.gone)return
    if(b.v!==round.word[picked.length]){miss();b.node.classList.add('no');api.later(()=>b.node.classList.remove('no'),450);return}
    b.gone=true;b.node.classList.add('gone');b.node.disabled=true;picked.push(b);api.tone(440*2**([0,2,4,7,9,12,14][Math.min(6,picked.length-1)]/12),130,{type:'triangle'});drawSlots()
    for(const o of balls)o.node.classList.remove('hint')
    if(picked.length===round.word.length)win();else if(misses>1)hint()
   }
   const hint=()=>{const v=kind==='num'?null:round.word[picked.length];if(v!=null)balls.find(b=>!b.gone&&b.v===v)?.node.classList.add('hint')
    else say.textContent=round.parts[0]+(round.times?'에 무엇을 곱할까?':'에 얼마를 더할까?')}
   const miss=()=>{combo=0;misses++;api.oops();say.textContent=kind==='num'?(round.times?'그 수로는 안 돼!':'너무 커졌어!')+' 다시 해 보자.':'다른 방울이야!';if(misses>1)hint()}
   const win=()=>{
    rest=true;combo++;step++;const got=gain(level,combo-1,!misses);total+=got;api.points(total);api.chime(combo)
    if(kind==='num')say.textContent=picked.map(p=>p.v).join(round.times?' × ':' + ')+' = '+round.target
    else{const w=[round.word,round.hint];say.textContent=kind==='en'?round.word+' · '+round.hint:round.word+'!';if(misses>1)again.push({w,at:step+2});if(!learned.includes(round.word))learned.push(round.word);if(kind==='en')api.speak?.(round.word)}
    for(const b of balls)if(picked.includes(b))b.node.classList.add('gone')
    const lit=(step-1)%5;[...jar.children].forEach((s,i)=>s.classList.toggle('on',i<=lit))
    pet.set(step%5?'eat':'love')
    if(step%5===0){total+=20;api.points(total);api.pop('별 다섯 개! +20',.5,.4,true);api.confetti(.5,.4,26)}
    else{api.pop((combo>2?combo+'번 연속! ':'')+'+'+got,.5,.42,combo>4);if(combo>2)api.confetti(.5,.45,12)}
    api.later(()=>{pet.set('idle');next()},kind==='num'?800:1150)
   }
   api.score('0점');next()
   api.every(dt=>{
    if(over)return
    left-=dt;fill.style.width=Math.max(0,left/TIME*100)+'%';float(dt)
    if(left<15000&&!fast){fast=true;bar.classList.add('fast');api.speed(1.15)}
    if(left<=0){over=true;const show=mix(learned).slice(0,4);api.end({score:total,line:show.length?'오늘 맞힌 말: '+show.join(', '):step?step+'문제를 풀었어! 머리가 반짝반짝해!':'다음엔 같이 천천히 해 보자!'})}
   })
  }
 }})
})()
