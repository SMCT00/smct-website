'use strict'
// 우리 가족 마음 발자국: 고른 색의 발자국이 번갈아 찍혀 하트가 된다. 색에는 뜻을 정해 두지 않는다.
globalThis.Heart=(()=>{
 const COLORS={yellow:['노랑','#ffd23e'],orange:['주황','#ff9838'],pink:['분홍','#ff8fb8'],red:['빨강','#ee4b4b'],purple:['보라','#9a6be0'],blue:['파랑','#3f74dd'],sky:['하늘','#74cdf2'],green:['초록','#3da35d'],white:['하양','#ffffff'],gray:['회색','#98979e']}
 const W=400,H=360,N=34
 // 하트 길을 같은 간격으로 걷는다. 위 가운데에서 시작해 한 바퀴.
 const at=t=>[W/2+10.4*16*Math.sin(t)**3,H/2-16-10.4*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))]
 const way=(()=>{
  const all=[];let sum=0,last=at(0)
  for(let i=0;i<=720;i++){const p=at(i/720*2*Math.PI);sum+=Math.hypot(p[0]-last[0],p[1]-last[1]);all.push([sum,p]);last=p}
  return f=>{const want=Math.max(0,Math.min(1,f))*sum;return all.find(a=>a[0]>=want)[1]}
 })()
 // 발자국 하나하나의 자리와 방향. 왼발과 오른발이 번갈아 길 양쪽에 놓인다.
 const spots=Array.from({length:N},(_,i)=>{
  // 위 오목한 곳과 아래 뾰족한 곳에서 겹치지 않게 조금 띄운다.
  const half=N/2,f=(i<half?0:.5)+.5*(.085+.83*(i%half)/(half-1)),[x,y]=way(f),a=way(f-.006),b=way(f+.006),turn=Math.atan2(b[1]-a[1],b[0]-a[0]),side=(i%2?1:-1)*6
  return {f,x:x-Math.sin(turn)*side,y:y+Math.cos(turn)*side,turn:turn*180/Math.PI+90}
 })
 const NS='http://www.w3.org/2000/svg',svg=(tag,o)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(o||{}))n.setAttribute(k,v);return n}
 const dot=(x,y,r,s=r)=>svg('ellipse',{cx:x,cy:y,rx:r,ry:s})
 // 새는 발가락 셋, 뱀은 물결, 고래는 물방울, 나머지는 발바닥 모양이다. 위쪽이 앞이다.
 const shape=s=>/^parrot/.test(s)?[svg('path',{d:'M0 9V-2M0 2L-8 -8M0 2V-11M0 2L8 -8',fill:'none','stroke-width':5,'stroke-linecap':'round',class:'line'})]
  :/^snake/.test(s)?[svg('path',{d:'M0 12Q-8 6 0 0T0 -12',fill:'none','stroke-width':6,'stroke-linecap':'round',class:'line'})]
  :/^whale/.test(s)?[svg('path',{d:'M0 -12C5 -4 9 0 9 5A9 9 0 0 1 -9 5C-9 0 -5 -4 0 -12Z'})]
  :[svg('path',{d:'M0 -1C5 -1 9 5 7 9C5 12 2 10 0 10S-5 12 -7 9C-9 5 -5 -1 0 -1Z'}),dot(-9,-1,2.700,3.600),dot(-3.700,-7,2.800,3.900),dot(3.700,-7,2.800,3.900),dot(9,-1,2.700,3.600)]
 // 한 사람뿐이면 한 발씩 비워 두어 누군가를 기다린다.
 const ownerOf=(i,picks)=>picks.length>1?picks[i%picks.length]:i%2?null:picks[0]
 function draw(picks,cls){
  const box=svg('svg',{viewBox:'0 0 '+W+' '+H,class:cls||'heartSteps'}),names=picks.map(p=>(p.name||'')+' '+(COLORS[p.color]?.[0]||'')).join(', ')
  box.setAttribute('role','img');box.setAttribute('aria-label',picks.length>1?names+' 발자국으로 만든 하트':picks.length?names+' 발자국이 걸어간 하트 반쪽':'비어 있는 하트 길')
  spots.forEach((s,i)=>{
   const p=ownerOf(i,picks),color=COLORS[p?.color]?.[1],spot=svg('g',{transform:'translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+s.turn.toFixed(0)+') scale(1.15)'}),g=svg('g',{class:color?'print':'print wait'})
   if(color){g.style.fill=color;g.style.color=color}
   g.append(...shape(color?p.species||'':''));spot.append(g);box.append(spot)
  })
  return box
 }
 const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let going=0
 // 동물이 하트 길을 한 바퀴 걷고, 지나간 자리에 발자국이 찍힌다.
 function walk(stage,picks,look,done){
  const mine=++going,box=draw(picks),prints=[...box.querySelectorAll('.print')]
  stage.querySelector('svg')?.remove();stage.querySelector('.walker')?.remove();stage.prepend(box)
  const pic=look&&globalThis.Film?.picture(look,'roam')
  if(!pic||reduced()||!picks.length){done?.();return}
  const who=document.createElement('span'),img=pic.node?pic.node():Object.assign(document.createElement('img'),{src:pic.src}),ms=9000,from=performance.now()
  who.className='walker';who.setAttribute('aria-hidden','true');img.alt='';who.append(img);globalThis.Wear?.cover(img,who,look,'roam');stage.append(who)
  prints.forEach(p=>p.classList.add('hide'))
  const step=now=>{
   if(mine!==going||!stage.isConnected)return
   const f=Math.min(1,(now-from)/ms),[x,y]=way(f),[nx]=way(Math.min(1,f+.01))
   who.style.left=x/W*100+'%';who.style.top=y/H*100+'%';if(Math.abs(nx-x)>.4)who.style.transform=nx<x?'scaleX(-1)':''
   prints.forEach((p,i)=>{if(f>=spots[i].f)p.classList.remove('hide')})
   if(f<1)requestAnimationFrame(step);else{who.classList.add('bye');setTimeout(()=>who.remove(),700);done?.()}
  }
  requestAnimationFrame(step)
 }
 const tail=w=>{const c=String(w).charCodeAt(String(w).length-1)-44032;return c>=0&&c<11172&&c%28>0}
 const nun=w=>w+(tail(w)?'은':'는')
 // 하트가 되면 하는 말
 function line(picks){
  if(picks.length<2)return picks.length?'발자국이 반쪽 찍혔어요. 한 사람 더 고르면 하트가 돼요.':''
  const say=picks.slice(0,3).map(p=>(p.me?'나는':nun(p.name))+' '+COLORS[p.color][0]).join(', ')+(picks.length>3?' …':'')
  return say+'! '+(picks.length===2?'둘이':({3:'셋이',4:'넷이'})[picks.length]||'모두')+' 만나니 예쁜 하트가 됐네!'
 }
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
 let box,tools,last='',timer,forWho=null,playing=false
 const sign=d=>JSON.stringify([d.round,...d.picks.map(p=>[p.name,p.color||''])])
 const pick=color=>tools.run(async()=>{
  const d=await tools.api('steps',{color,...(forWho?{for:forWho.id}:{})})
  forWho=null;tools.after?.();show(d,true)
 })
 function palette(d){
  const wrap=el('div',null,'colors')
  for(const [key,[name,color]] of Object.entries(COLORS)){
   const b=el('button',null),i=el('i');b.type='button';i.style.background=color;b.append(i,el('span',name))
   if(!forWho&&d.mine===key)b.setAttribute('aria-pressed','true')
   b.onclick=()=>pick(key);wrap.append(b)
  }
  return wrap
 }
 function show(d,fresh){
  const now=sign(d);last=now
  const stage=box.querySelector('.heartStage'),told=box.querySelector('.told'),under=box.querySelector('.under')
  under.replaceChildren()
  const open=!!d.mine,people=el('div',null,'who')
  for(const p of d.picks){const c=el('span'),i=el('i');if(p.color)i.style.background=COLORS[p.color][1];c.append(i,(p.me?'나':p.name)+(open?'':' 님이 골랐어요'));people.append(c)}
  const choose=()=>{
   const title=el('h2',forWho?forWho.name+' 님, 지금 마음에 어울리는 색은?':d.mine?'내 색 바꾸기':'지금 내 마음에 어울리는 색은?')
   return [title,palette(d)]
  }
  if(!open)under.append(people,...choose())
  else{
   const row=el('div',null,'row'),again=el('button','다시 보기'),change=el('button','내 색 바꾸기'),spot=el('div')
   again.type=change.type='button';again.onclick=()=>play(d);change.onclick=()=>{forWho=null;spot.replaceChildren(...choose())}
   row.append(again,change)
   const near=el('div',null,'near');if(d.near?.length)near.append(el('span','옆에 있는 식구도 고르기'))
   for(const n of d.near||[]){const b=el('button',n.name);b.type='button';b.onclick=()=>{forWho=n;spot.replaceChildren(...choose());spot.scrollIntoView({block:'nearest',behavior:'smooth'})};near.append(b)}
   if(d.pay){const paid=el('p',d.pay+' 크레딧을 받았어요!'+(d.full?' 모두 함께해서 가장 큰 선물이에요.':' 식구가 모두 모이면 30 크레딧이 돼요.'),'paid');people.after?.(paid);under.append(people,paid,row,near,spot)}else under.append(people,row,near,spot)
   if(d.round<d.rounds&&d.picks.length>1){const more=el('button','하트 한 번 더 만들기');more.type='button';more.onclick=()=>tools.run(async()=>{await tools.api('steps',{again:true});forWho=null;playing=false;going++;show(await tools.api('steps'))});row.append(more)}
  }
  if(globalThis.Town&&tools.talk){const ask=el('div',null,'row');ask.append(Town.calling('heart','하트 밟아 달라고 부탁하기'));under.append(ask);const hold=el('div');under.append(hold)
   const fill=t=>{const k=Town.talkBox(t,fill);hold.replaceChildren(el('h2','이야기 나누기'),k.wrap)};tools.run(async()=>fill(await tools.api('park')))}
  if(open&&fresh)play(d)
  else if(!playing){stage.querySelector('.walker')?.remove();stage.querySelector('svg')?.remove();stage.prepend(draw(open?d.picks:[]));told.textContent=open?line(d.picks):d.picks.length?'색을 고르면 식구의 발자국이 함께 보여요.':'식구가 색을 하나씩 고르면 발자국이 모여 하트가 돼요.'}
 }
 function play(d){
  const stage=box.querySelector('.heartStage'),told=box.querySelector('.told')
  playing=true;told.textContent='발자국을 따라가 볼까?'
  walk(stage,d.picks,tools.look(),()=>{playing=false;const text=line(d.picks);told.textContent=text;if(d.picks.length>1){stage.classList.remove('whole');void stage.offsetWidth;stage.classList.add('whole');tools.ding?.()}})
 }
 const load=first=>tools.run(async()=>{const d=await tools.api('steps');if(box.hidden||!d)return;if(first||sign(d)!==last&&!playing&&!box.querySelector('.under>div>.colors'))show(d,!!d.mine&&d.picks.length>1)})
 // 화면을 연다. 이미 열려 있으면 그대로 둔다.
 function open(where,t){
  tools=t
  if(timer&&box===where)return
  box=where;forWho=null;playing=false;last=''
  load(true);timer=setInterval(()=>{if(!document.hidden)load()},5000)
 }
 function close(){if(!timer)return;clearInterval(timer);timer=0;going++;playing=false;box?.querySelector('.walker')?.remove()}
 return {COLORS,draw,line,open,close,spots,ownerOf}
})()
