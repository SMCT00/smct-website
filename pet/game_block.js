;(()=>{
const range=n=>Array.from({length:n},(_,i)=>i), axis=range(8)
const board=()=>Array(64).fill(0)
const size=(s,k)=>1+Math.max(...s.map(p=>p[k]))
const rotate=s=>s.map(([x,y])=>[size(s,1)-1-y,x])
const key=s=>s.map(([x,y])=>8*y+x).sort().join(',')
const shapes=[]
for(const pattern of ['1','11','111','11/1','11/11','1111','111/01','11/011','111/1','111/001','111/010/010','101/111','111/111']){
 let s=pattern.split('/').flatMap((r,y)=>range(r.length).filter(x=>r[x]==='1').map(x=>[x,y]))
 for(let i=0;i<4;i++,s=rotate(s))if(!shapes.some(t=>key(t)===key(s)))shapes.push(s)
}
const canPlace=(b,s,x,y)=>!!s?.length&&s.every(([u,v])=>x+u>=0&&x+u<8&&y+v>=0&&y+v<8&&b[(y+v)*8+x+u]===0)
function place(b,s,x,y,color=1){
 if(!canPlace(b,s,x,y))return null
 const copy=b.slice()
 for(const [u,v] of s)copy[(y+v)*8+x+u]=color
 return copy
}
const lines=[...axis.map(y=>axis.map(x=>8*y+x)),...axis.map(x=>axis.map(y=>8*y+x))]
function clearLines(b){
 const full=lines.filter(l=>l.every(i=>b[i])), gone=new Set(full.flat())
 return {board:b.map((v,i)=>gone.has(i)?0:v),count:full.length,gone}
}
const score=(tiles,n,chain=0)=>tiles+10*n*n+5*n*chain
const hasMove=(b,hand)=>hand.some(s=>s&&b.some((_,i)=>canPlace(b,s,i%8,i>>3)))
const pick=(a,r)=>a[Math.floor(r*a.length)]
function choose(b,round=1,r=[.1,.4,.8,.5]){
 const pool=shapes.filter(s=>s.length<=(round<=3?3:round<=7?4:6))
 const hand=range(3).map(i=>pick(pool,r[i]))
 if(!hasMove(b,hand))hand[0]=pick(pool.filter(s=>hasMove(b,[s])),r[3])||shapes[0]
 return hand.map(s=>s.map(p=>p.slice()))
}
// 시간 막대: 가득 차면 60초. 심고 거두면 다시 차고, 묶음이 늘수록 조금 빨리 준다.
const FULL=60
const drain=round=>1+Math.min(.6,(round-1)*.045)
const refill=(left,lines,stars)=>Math.min(FULL,left+2+8*lines+5*stars)
const skills={rabbit:'swap',monkey:'swap',whale:'row',parrot:'turn',turtle:'keep',lizard:'col',snake:'col',chameleon:'tiny'}
const labels={swap:'모양 바꾸기',row:'가로 물줄기',turn:'블록 돌리기',keep:'블록 맡기기',col:'세로줄 지우기',tiny:'한 칸 받기',dig:'한 칸 파기'}
Games.add('block',{name:'마당 블록',age:'초등학생부터',icon:'cat',
 how:'블록을 끌어 마당에 심어 봐요. 가로나 세로로 한 줄을 채우면 꽃을 거둬요. 여러 줄을 함께 또는 연달아 채우면 점수가 더 올라요. 별이 든 칸을 거두면 도움이 하나 늘어요. 위의 시간 막대가 다 줄면 끝나요. 블록을 심고 꽃을 거두면 시간이 다시 늘어요. 모두 15묶음이에요.',
 logic:{board,canPlace,place,clearLines,score,hasMove,choose,rotate,FULL,drain,refill},
 start(stage,api){
 const {make,signal,me}=api, skill=skills[me.species]||'dig', extra=['keep','tiny'].includes(skill)
 const root=make('div','garden'), top=make('div','gbHead'), pet=api.animal(me.species,'idle',50)
 const note=make('div','gbNote'), field=make('div','gbField'), tray=make('div','gbTray'), ghost=make('div','gbGhost')
 const clock=make('div','gbTime'),sand=make('i'),secs=make('b')
 const help=api.button('',assist,'gbHelp'), title=make('div','gbTitle')
 const cells=range(64).map(()=>make('div','gbCell')), slots=range(extra?4:3).map(()=>make('div','gbSlot'))
 clock.append(sand,secs);clock.setAttribute('role','timer');clock.setAttribute('aria-label','남은 시간')
 field.append(...cells);tray.append(...slots);top.append(pet,title,help);root.append(clock,top,field,note,tray,ghost);stage.append(root)
 note.setAttribute('aria-live','polite')
 let gifts=new Set(),b=board(),hand=[],colors=[],round=0,total=0,chain=0,left=2,mode=false,drag=null,joy=0,unit=0,time=FULL,going=false,said=0
 const randomHand=()=>choose(b,round,range(4).map(()=>Math.random()))
 // 첫 블록을 심을 때부터 시간이 간다.
 function tick(){
  const s=Math.ceil(time)
  sand.style.transform='scaleX('+time/FULL+')'
  if(s===said)return
  secs.textContent=s+'초';clock.classList.toggle('gbLate',s<=10)
  if(going&&s<=10&&s<said&&s>0)api.tone(s<=3?880:660,70,{gain:.09})
  said=s
 }
 function finish(line){cancel();api.end({score:total,unit:'점',line})}
 function deal(){
  round++
  hand.splice(0,3,...randomHand())
  colors.splice(0,3,...range(3).map((_,i)=>1+(round*2+i)%5))
  // 두 묶음에 한 번쯤 별이 숨어 온다.
  if(round>1&&Math.random()<.55){const s=pick(hand.slice(0,3),Math.random());s.gift=Math.floor(Math.random()*s.length)}
  api.speed(1+Math.min(.16,round*.011))
 }
 function layout(){
  cancel()
  const w=stage.clientWidth,h=stage.clientHeight,wide=w>h*1.25&&h<520
  const side=Math.max(80,Math.min(600,wide?Math.min(h-54,w-242):Math.min(w-24,h-206)))
  unit=side/8;drawn.length=0
  root.classList.toggle('gbWide',wide)
  root.style.setProperty('--side',side+'px')
  pet.set(pet.act,Math.min(76,wide?52:Math.max(46,(h-side-142)*.75)))
 }
 const drawn=[]
 function shape(node,s,c,u){
  node.replaceChildren()
  node.style.width=size(s,0)*u+'px';node.style.height=size(s,1)*u+'px'
  for(const [k,[x,y]] of s.entries()){
   const tile=make('span','gbCell grow'+c+(s.gift===k?' gbGift':''))
   Object.assign(tile.style,{left:x*u+'px',top:y*u+'px',width:u+'px',height:u+'px'})
   node.append(tile)
  }
 }
 function show(msg){
  if(!hand.slice(0,3).some(Boolean)&&round<15)deal()
  api.points(total)
  title.textContent=me.name+'의 마당'
  help.textContent=mode?'도움 취소':labels[skill]+' '+left+'번'
  help.disabled=!left||(skill==='tiny'&&!!hand[3])
  help.setAttribute('aria-pressed',String(mode))
  // 바뀐 칸과 바뀐 블록만 다시 그린다. 모두 다시 그리면 휴대폰이 한 박자 늦는다.
  cells.forEach((n,i)=>{const c='gbCell grow'+b[i]+(gifts.has(i)?' gbGift':'');if(n.className!==c)n.className=c})
  slots.forEach((n,i)=>{
   if(drawn[i]===(hand[i]||0)&&n.firstChild)return
   drawn[i]=hand[i]||0
   n.replaceChildren();n.classList.toggle('gbSpare',i===3)
   if(hand[i]){
    const piece=make('div','gbPiece')
    shape(piece,hand[i],colors[i],Math.min(27,(n.clientWidth-10)/size(hand[i],0),(n.clientHeight-10)/size(hand[i],1)))
    n.append(piece)
   }else if(i===3)n.textContent=skill==='keep'?'보관':'한 칸'
  })
  const stuck=!hasMove(b,hand)
  if(!hand.some(Boolean)||(stuck&&!left)){
   // 끝까지 다 심으면 남은 시간도 점수가 된다.
   const all=!hand.slice(0,3).some(Boolean),extra=all?Math.ceil(time)*2:0;total+=extra;api.points(total)
   finish(all?'열다섯 묶음을 다 심었어요! 남은 시간 점수 +'+extra:'함께 가꾼 마당이 참 예뻐요!')
   return
  }
  note.textContent=mode?msg:stuck?'놓을 곳이 없어요. 도움을 써 봐요':msg||'아래 블록을 끌어다 심어요'
  title.append(make('div','gbRound',round+'번째 묶음'))
 }
 function cheer(){
  pet.set('love');joy=pet.time;api.cry(me.species)
 }
 function used(msg){
  left--;mode=false;cheer();show(msg)
 }
 function assist(){
  if(drag||api.over||signal.aborted)return
  api.tone(550,90)
  if(mode){mode=false;show();return}
  if(skill==='tiny'){hand[3]=[[0,0]];colors[3]=4;used('한 칸 블록을 받았어요');return}
  mode=true
  show(({row:'지울 가로줄을 골라요',col:'지울 세로줄을 골라요',dig:'파낼 칸을 골라요'})[skill]||'도움을 받을 블록을 골라요')
 }
 function change(i){
  const gift=hand[i].gift
  if(skill==='turn'){hand[i]=rotate(hand[i]);hand[i].gift=gift}
  if(skill==='swap'){
   const options=shapes.filter(s=>key(s)!==key(hand[i])&&hasMove(b,[s]))
   hand[i]=(pick(options,Math.random())||shapes[0]).map(p=>p.slice());if(gift!=null)hand[i].gift=0
  }
  if(skill==='keep'){
   if(i===3&&hand.slice(0,3).some(Boolean))return show('아래에서 맡길 블록을 골라요')
   if(i===3){hand[0]=hand[3];colors[0]=colors[3];hand[3]=null;i=0}
   ;[hand[3],hand[i]]=[hand[i],hand[3]||randomHand()[0]]
   ;[colors[3],colors[i]]=[colors[i],colors[3]||5]
   if(!hasMove(b,hand))hand[i]=[[0,0]]
  }
  used(skill==='keep'?'보관한 블록도 끌어 쓸 수 있어요':'새 모양으로 심어 봐요')
 }
 function cancel(){
  if(drag){
   slots[drag.i]?.classList.remove('gbHeld')
   ghost.replaceChildren();paint(drag,[],'');drag=null
  }
 }
 // 앞에서 칠한 칸만 지우고 새 칸만 칠한다.
 function paint(d,on,cls){
  for(const i of d.marks||[])cells[i].classList.remove(d.cls)
  for(const i of on)cells[i].classList.add(cls)
  d.marks=on;d.cls=cls
 }
 // 손가락이 조금 어긋나도 가장 가까운 빈자리에 맞춰 준다.
 function snap(s,u,v){
  const near=[]
  for(const x of [Math.floor(u),Math.ceil(u)])for(const y of [Math.floor(v),Math.ceil(v)])near.push([Math.hypot(x-u,y-v),x,y])
  near.sort((a,c)=>a[0]-c[0])
  const ok=near.find(([far,x,y])=>far<.95&&canPlace(b,s,x,y))||near[0]
  return [ok[1],ok[2]]
 }
 function move(e){
  const d=drag
  if(!d||d.id!==e.pointerId)return
  const x=(e.clientX-d.box.left)/unit,y=(e.clientY-d.box.top)/unit
  if(mode){
   const a=Math.floor(x),v=Math.floor(y)
   d.targets=x<0||x>=8||y<0||y>=8?[]:skill==='row'?lines[v]:skill==='col'?lines[8+a]:[8*v+a]
   if(String(d.targets)!==String(d.marks||[]))paint(d,d.targets,skill==='row'?'gbWater':'gbYes')
   return
  }
  const s=hand[d.i],u=x-size(s,0)/2
  const lift=Math.min(60,unit*1.6)/unit
  const offset=d.wide?Math.min(1,Math.max(0,(8-y)/2)):1
  const v=y-lift*offset-size(s,1)/2
  ghost.style.transform='translate3d('+(d.left+u*unit)+'px,'+(d.top+v*unit)+'px,0)'
  const [nx,ny]=snap(s,u,v)
  if(nx===d.x&&ny===d.y)return
  d.x=nx;d.y=ny
  const on=[]
  for(const [p,q] of s){const a=nx+p,c=ny+q;if(a>=0&&a<8&&c>=0&&c<8)on.push(c*8+a)}
  paint(d,on,canPlace(b,s,nx,ny)?'gbYes':'gbNo')
 }
 function down(e){
  if(api.over||drag||e.button!==0||!e.isPrimary)return
  const i=slots.findIndex(n=>n.contains(e.target))
  if(mode&&['row','col','dig'].includes(skill)){
   if(!field.contains(e.target))return
  }else{
   if(!hand[i])return
   if(mode){api.tone(610);change(i);return}
   shape(ghost,hand[i],colors[i],unit);slots[i].classList.add('gbHeld')
  }
  drag={i,id:e.pointerId,box:field.getBoundingClientRect(),left:field.offsetLeft,top:field.offsetTop,wide:root.classList.contains('gbWide')};root.setPointerCapture(e.pointerId);api.tone(390,70);move(e)
 }
 function up(e){
  if(!drag||drag.id!==e.pointerId)return
  move(e)
  const {i,x,y,targets}=drag
  cancel()
  if(mode){
   if(!targets.some(j=>b[j]))return show('심어 둔 곳을 골라 봐요')
   targets.forEach(j=>{b[j]=0;gifts.delete(j)});used('자리가 생겼어요!');return
  }
  const planted=place(b,hand[i],x,y,colors[i])
  if(!planted){api.oops();return show('괜찮아요. 빈자리에 놓아 봐요')}
  const piece=hand[i];if(piece.gift!=null)gifts.add((y+piece[piece.gift][1])*8+x+piece[piece.gift][0])
  const result=clearLines(planted),n=result.count
  const got=score(piece.length,n,chain),stars=[...result.gone].filter(j=>gifts.delete(j)).length
  going=true;time=refill(time,n,stars);tick()
  total+=got+stars*30;chain=n?chain+1:0;left=Math.min(5,left+stars)
  b=result.board;hand[i]=null
  if(n){
   burst(result.gone,planted);api.chime(chain+n-2);cheer()
   const spot=[...result.gone],mx=spot.reduce((a,j)=>a+j%8,0)/spot.length,my=spot.reduce((a,j)=>a+(j>>3),0)/spot.length
   const at=[(field.offsetLeft+(mx+.5)*unit)/stage.clientWidth,(field.offsetTop+(my+.5)*unit)/stage.clientHeight]
   api.pop((n>1?n+'줄 한꺼번에! ':chain>1?chain+'번 연속! ':'')+'+'+(got+stars*30),...at,n>1||chain>1)
   if(n>1||chain>1||stars)api.confetti(...at,12+n*6)
   if(!b.some(Boolean)){total+=100;api.later(()=>{api.pop('마당을 싹 비웠어요! +100',.5,.4,true);api.confetti(.5,.4,34);api.chime(8)},500)}
  }else api.thud()
  show(stars?'별을 거뒀어요! 도움이 '+left+'번 남았어요':n?(chain>1?chain+'번 연속! ':'')+n+'줄을 거뒀어요!':'잘 심었어요!')
 }
 // 거둔 꽃이 차례로 톡톡 터진다. 위에 덮은 그림만 움직여 다음 블록을 바로 끌 수 있다.
 function burst(gone,before){
  if(!root.animate)return
  const over=make('div','gbBurst');over.setAttribute('aria-hidden','true')
  over.style.cssText='left:'+field.offsetLeft+'px;top:'+field.offsetTop+'px'
  ;[...gone].sort((a,c)=>a%8+(a>>3)-c%8-(c>>3)).forEach((j,k)=>{
   const tile=make('span','gbCell grow'+before[j]);Object.assign(tile.style,{left:j%8*unit+'px',top:(j>>3)*unit+'px',width:unit+'px',height:unit+'px'});over.append(tile)
   tile.animate([{transform:'scale(1)'},{transform:'scale(1.22)',opacity:1,offset:.35},{transform:'scale(.1) rotate(50deg)',opacity:0}],{duration:300,delay:k*18,fill:'both',easing:'ease-in'})
  })
  root.append(over);api.later(()=>over.remove(),320+gone.size*18)
 }
 for(const [event,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel}))
  root.addEventListener(event,e=>{if(fn!==cancel||drag?.id===e.pointerId)fn(e)},{signal})
 const observer=new ResizeObserver(()=>{if(!api.over&&!signal.aborted){layout();show(note.textContent)}})
 signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
 api.onpause=hidden=>{if(hidden)cancel()}
 api.every(dt=>{
  if(api.over)return
  if(joy>0&&(joy-=dt)<=0)pet.set('idle')
  if(!going)return
  time=Math.max(0,time-dt/1000*drain(round));tick()
  if(!time)finish('시간이 다 됐어요! 참 잘 가꿨어요')
 })
 tick()
 layout();observer.observe(stage);show()
 }
})
})()

