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
const skills={rabbit:'swap',monkey:'swap',whale:'row',parrot:'turn',turtle:'keep',lizard:'col',snake:'col',chameleon:'tiny'}
const labels={swap:'모양 바꾸기',row:'가로 물줄기',turn:'블록 돌리기',keep:'블록 맡기기',col:'세로줄 지우기',tiny:'한 칸 받기',dig:'한 칸 파기'}
Games.add('block',{name:'마당 블록',age:'10~12세',icon:'cat',
 how:'블록을 끌어 마당에 심어 봐요. 가로나 세로로 한 줄을 채우면 꽃을 거둬요. 여러 줄을 함께 또는 연달아 채우면 점수가 더 올라요. 모두 15묶음이에요.',
 logic:{board,canPlace,place,clearLines,score,hasMove,choose,rotate},
 start(stage,api){
 const {make,signal,me}=api, skill=skills[me.species]||'dig', extra=['keep','tiny'].includes(skill)
 const root=make('div','garden'), top=make('div','gbHead'), pet=api.animal(me.species,'idle',50)
 const note=make('div','gbNote'), field=make('div','gbField'), tray=make('div','gbTray'), ghost=make('div','gbGhost')
 const help=api.button('',assist,'gbHelp'), title=make('div','gbTitle')
 const cells=range(64).map(()=>make('div','gbCell')), slots=range(extra?4:3).map(()=>make('div','gbSlot'))
 field.append(...cells);tray.append(...slots);top.append(pet,title,help);root.append(top,field,note,tray,ghost);stage.append(root)
 note.setAttribute('aria-live','polite')
 let b=board(),hand=[],colors=[],round=0,total=0,chain=0,left=2,mode=false,drag=null,joy=0,unit=0
 const randomHand=()=>choose(b,round,range(4).map(()=>Math.random()))
 function deal(){
  round++
  hand.splice(0,3,...randomHand())
  colors.splice(0,3,...range(3).map((_,i)=>1+(round*2+i)%5))
 }
 function layout(){
  cancel()
  const w=stage.clientWidth,h=stage.clientHeight,wide=w>h*1.25&&h<520
  const side=Math.max(80,Math.min(600,wide?Math.min(h-24,w-242):Math.min(w-24,h-176)))
  unit=side/8
  root.classList.toggle('gbWide',wide)
  root.style.setProperty('--side',side+'px')
  pet.set(pet.act,Math.min(76,wide?52:Math.max(46,(h-side-112)*.75)))
 }
 function shape(node,s,c,u){
  node.replaceChildren()
  node.style.width=size(s,0)*u+'px';node.style.height=size(s,1)*u+'px'
  for(const [x,y] of s){
   const tile=make('span','gbCell grow'+c)
   Object.assign(tile.style,{left:x*u+'px',top:y*u+'px',width:u+'px',height:u+'px'})
   node.append(tile)
  }
 }
 function show(msg){
  if(!hand.slice(0,3).some(Boolean)&&round<15)deal()
  api.score(total+'점')
  title.textContent=me.name+'의 마당'
  help.textContent=mode?'도움 취소':labels[skill]+' '+left+'번'
  help.disabled=!left||(skill==='tiny'&&!!hand[3])
  help.setAttribute('aria-pressed',String(mode))
  cells.forEach((n,i)=>n.className='gbCell grow'+b[i])
  slots.forEach((n,i)=>{
   n.replaceChildren();n.classList.toggle('gbSpare',i===3)
   if(hand[i]){
    const piece=make('div','gbPiece')
    shape(piece,hand[i],colors[i],Math.min(20,(n.clientWidth-6)/size(hand[i],0),(n.clientHeight-6)/size(hand[i],1)))
    n.append(piece)
   }else if(i===3)n.textContent=skill==='keep'?'보관':'한 칸'
  })
  const stuck=!hasMove(b,hand)
  if(!hand.some(Boolean)||(stuck&&!left)){
   api.end({score:total,unit:'점',line:'함께 가꾼 마당이 참 예뻐요!'})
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
  if(skill==='turn')hand[i]=rotate(hand[i])
  if(skill==='swap'){
   const options=shapes.filter(s=>key(s)!==key(hand[i])&&hasMove(b,[s]))
   hand[i]=pick(options,Math.random())||shapes[0]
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
   ghost.replaceChildren();drag=null
   cells.forEach(n=>n.classList.remove('gbYes','gbNo','gbWater'))
  }
 }
 function move(e){
  const d=drag
  if(!d||d.id!==e.pointerId)return
  const box=field.getBoundingClientRect(),x=(e.clientX-box.left)/unit,y=(e.clientY-box.top)/unit
  cells.forEach(n=>n.classList.remove('gbYes','gbNo','gbWater'))
  if(mode){
   const a=Math.floor(x),v=Math.floor(y)
   d.targets=x<0||x>=8||y<0||y>=8?[]:skill==='row'?lines[v]:skill==='col'?lines[8+a]:[8*v+a]
   d.targets.forEach(i=>cells[i].classList.add(skill==='row'?'gbWater':'gbYes'))
   return
  }
  const s=hand[d.i],u=x-size(s,0)/2
  const lift=Math.min(60,unit*1.6)/unit
  const offset=root.classList.contains('gbWide')?Math.min(1,Math.max(0,(8-y)/2)):1
  const v=y-lift*offset-size(s,1)/2
  d.x=Math.round(u);d.y=Math.round(v)
  const valid=canPlace(b,s,d.x,d.y)
  ghost.style.transform='translate('+(field.offsetLeft+u*unit)+'px,'+(field.offsetTop+v*unit)+'px)'
  for(const [p,q] of s){
   const a=d.x+p,c=d.y+q
   if(a>=0&&a<8&&c>=0&&c<8)cells[c*8+a].classList.add(valid?'gbYes':'gbNo')
  }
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
  drag={i,id:e.pointerId};root.setPointerCapture(e.pointerId);api.tone(390,70);move(e)
 }
 function up(e){
  if(!drag||drag.id!==e.pointerId)return
  move(e)
  const {i,x,y,targets}=drag
  cancel()
  if(mode){
   if(!targets.some(j=>b[j]))return show('심어 둔 곳을 골라 봐요')
   targets.forEach(j=>b[j]=0);used('자리가 생겼어요!');return
  }
  const planted=place(b,hand[i],x,y,colors[i])
  if(!planted)return show('괜찮아요. 빈자리에 놓아 봐요')
  const result=clearLines(planted),n=result.count
  total+=score(hand[i].length,n,chain);chain=n?chain+1:0
  b=result.board;hand[i]=null;api.tone(n?780:490,130)
  if(n)cheer()
  show(n?(chain>1?chain+'번 연속! ':'')+n+'줄을 거뒀어요!':'잘 심었어요!')
 }
 for(const [event,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel}))
  root.addEventListener(event,e=>{if(fn!==cancel||drag?.id===e.pointerId)fn(e)},{signal})
 const observer=new ResizeObserver(()=>{if(!api.over&&!signal.aborted){layout();show(note.textContent)}})
 signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
 api.onpause=hidden=>{if(hidden)cancel()}
 api.every(dt=>{if(!api.over&&joy>0&&(joy-=dt)<=0)pet.set('idle')})
 layout();observer.observe(stage);show()
 }
})
})()

