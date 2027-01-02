// 숲속 피아노: 음표가 내려오면 함께 쳐요.
;(()=>{
// 가운데 도는 60. 한 칸은 [음높이, 박].
const star=[[60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],[65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2]]
const high=[[67,1],[67,1],[65,1],[65,1],[64,1],[64,1],[62,2]]
const joy=[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1]]
const lamb=[[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,2]]
const bells=[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5]]
const bridge=[[67,1.5],[69,.5],[67,1],[65,1],[64,1],[65,1],[67,2]]
const elise=[[76,.5],[75,.5],[76,.5],[75,.5],[76,.5],[71,.5],[74,.5],[72,.5],[69,1.5],[60,.5],[64,.5],[69,.5]]
// 작은 별·환희·징글벨은 마을 노래책 가락.
const songs=[
 ['작은 별',[...star,...high,...high,...star]],
 ['환희의 노래',[...joy,[64,1.5],[62,.5],[62,2],...joy,[62,1.5],[60,.5],[60,2]]],
 // 로웰 메이슨, 1830
 ['메리의 작은 양',[...lamb,[62,1],[62,1],[62,2],[64,1],[67,1],[67,2],...lamb.slice(0,6),[64,1],[64,1],[62,1],[62,1],[64,1],[62,1],[60,4]]],
 ['징글벨',[...bells,[64,1],[62,1],[62,1],[64,1],[62,2],[67,2],...bells,[67,1],[67,1],[65,1],[62,1],[60,4]]],
 // 런던 다리, 전래 동요
 ['런던 다리',[...bridge,[62,1],[64,1],[65,2],[64,1],[65,1],[67,2],...bridge,[62,2],[67,2],[64,1],[60,3]]],
 // 놀 초판(1867), 오른손 첫 가락
 ['루트비히의 엘리제를 위하여',[...elise,[71,1.5],[64,.5],[68,.5],[71,.5],[72,1.5],[64,.5],...elise,[71,1.5],[64,.5],[72,.5],[71,.5],[69,3]]],
 // 베클만 판(1919), 첫 바이올린
 ['파헬벨 캐논',[[78,2],[76,2],[74,2],[73,2],[71,2],[69,2],[71,2],[73,2],[74,2],[73,2],[71,2],[69,2],[67,2],[66,2],[67,2],[64,2]]],
 // 페트리의 아일랜드 가락집(1855), 런던데리의 노래
 ['아 목동아',[[64,.5],[65,.5],[67,.5],[69,1.5],[67,.5],[69,.5],[74,.5],[72,.5],[69,.5],[67,.5],[65,.5],[62,1.5],[65,.5],[69,.5],[70,.5],[72,1.5],[74,.5],[72,.5],[69,.5],[65,.5],[69,.5],[67,2.5]]]
]
const names=['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시']
const black=n=>names[n%12].length>1
const ready=(ms,count)=>ms>60000||count>30
const score=(sum,total)=>total?Math.min(200,Math.round(200*sum/total)):0
const hit=(key,note,time,window)=>key===note?.key&&Math.abs(time-note.at)<=window?1-.65*Math.abs(time-note.at)/window:0
const advance=(time,dt,next,easy)=>easy&&next?Math.min(next.at,time+dt):time+dt
// 노래는 1절만 친다.
function sheet(index,level){
 const tune=songs[index][1]
 const pace=[790,620,455][level]*(index===6?.62:index>=5?1.32:1)
 const notes=[]
 let at=1800
 for(const [key,len] of tune){notes.push({key,at,len:len*pace});at+=len*pace}
 return notes
}
// 배음마다 조금씩 다르게 잦아든다.
const sounds=[
 [[1,1,2.3],[2.002,.42,1.4],[3.008,.23,.88],[4.02,.13,.49],[6.05,.09,.16]],
 [[1,.8,2.6],[2,.34,1.6],[3.01,.2,.9],[5.4,.14,.32]],
 [[1,1,.56],[3.99,.42,.21],[9.2,.13,.09]],
 [[1,.7,1.3],[1.006,.5,1.4],[2,.24,.7],[3,.08,.48]]
]
function instrument(api){
 const c=api.audio
 if(!c)return ()=>{}
 const out=c.createGain(),echo=c.createDelay(),wet=c.createGain(),mix=c.createDynamicsCompressor()
 echo.delayTime.value=.095;wet.gain.value=.13;mix.threshold.value=-18;mix.ratio.value=10
 out.connect(mix);out.connect(echo);echo.connect(wet);wet.connect(mix);mix.connect(c.destination)
 const quiet=()=>{out.disconnect();mix.disconnect()}
 api.signal.addEventListener('abort',quiet,{once:true})
 return (key,kind)=>{
  if(!document.querySelector('#sound')?.checked||document.hidden||api.over)return
  if(c.state==='suspended')c.resume().catch(()=>{})
  const t=c.currentTime,f=440*2**((key-69)/12)
  for(const [ratio,volume,len] of sounds[kind]){
   const o=c.createOscillator(),g=c.createGain()
   o.frequency.value=f*ratio
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.084*volume,t+(kind===3?.027:.005))
   g.gain.exponentialRampToValueAtTime(.00005,t+len)
   o.connect(g);g.connect(out);o.start(t);o.stop(t+len)
  }
 }
}
Games.add('piano',{name:'숲속 피아노',age:'초등학생부터',icon:'cat',song:false,logic:{songs,sheet,hit,advance,ready,score,black},
 how:'빛나는 음표가 건반에 닿으면 톡 눌러요. 내 마음대로 치고 다시 들어 볼 수도 있어요!',
 start(stage,api){
  const {make,button}=api,box=make('div','pPick'),row=make('div','pRow'),list=make('div','pList')
  const pet=api.animal(api.me.species,'idle',Math.min(125,stage.clientHeight*.25))
  let level=0
  function home(){
   box.replaceChildren(pet,make('h2',null,'어떻게 칠까요?'),button('따라 치기',pick,'pGold'),button('마음대로 치기',()=>play(-1)))
  }
  function mark(){
   ;[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',level===i))
  }
  function pick(){
   box.replaceChildren(make('h2',null,'노래를 골라요'),row,list,button('뒤로',home))
  }
  ;['쉬움','보통','빠르게'].forEach((s,i)=>row.append(button(s,()=>{level=i;mark()})))
  songs.forEach(([name],i)=>list.append(button(name,()=>play(i))))
  mark();home();stage.append(box)
  function play(index){
   box.remove()
   const free=index<0,notes=free?[]:sheet(index,level),window=[310,225,155][level]
   const root=make('div','pPlay'+(free?' pFree':'')),head=make('div','pHead'),say=make('b'),tools=make('div','pRow')
   const board=make('div','pBoard'),sky=make('div','pSky'),keys=new Map(),held=new Map(),fall=new Map(),sound=instrument(api)
   let tone=0,ms=0,time=0,pos=0,sum=0,count=0,combo=0,joy=0,record=false,tape=[],replay=-1,cursor=0,wait=0,target
   // 건반이 넓게 보이도록 휴대폰에서는 옆으로 눕힌 화면으로 친다.
   const arena=document.querySelector('#arena'),turn=()=>{
    const w=innerWidth,h=innerHeight,lie=!api.over&&h>w&&w<=680
    arena.classList.toggle('lie',lie);root.classList.toggle('pSide',lie||h<=480&&w>h)
   }
   turn();addEventListener('resize',turn,{signal:api.signal});api.signal.addEventListener('abort',()=>arena.classList.remove('lie'),{once:true})
   if(arena.classList.contains('lie'))api.later(()=>{if(!api.over)api.pop('휴대폰을 옆으로 눕혀요!',.5,.4,true)},150)
   const help=button('도레미',()=>{help.setAttribute('aria-pressed',!root.classList.toggle('pPlain'))})
   help.setAttribute('aria-pressed',true)
   pet.set('idle',root.classList.contains('pSide')?38:Math.min(85,stage.clientHeight*.15));head.append(pet,say,help);root.append(head);stage.append(root)

   const end=()=>{
    root.remove();tape=[];arena.classList.remove('lie')
    api.end({score:free?Math.min(200,count*4):score(sum,notes.length),line:free?'우리만의 멋진 노래가 됐어!':'함께 쳐서 참 즐거웠어!'})
   }
   const done=button('끝내기',end,'pGold'),rec=button('녹음',()=>{
    record=!record
    if(record){tape=[];replay=-1}
    update()
   }),listen=button('다시 듣기',()=>{
    replay=replay<0?tape[0].at:-1;cursor=0;update()
   })
   function update(){
    rec.textContent=record?'녹음 끝':'녹음';rec.setAttribute('aria-pressed',record)
    listen.disabled=record||!tape.length;listen.textContent=replay<0?'다시 듣기':'멈추기'
    done.disabled=!ready(ms,count)
    done.title=done.disabled?'31음이나 60초 넘게 치면 끝낼 수 있어요':''
    say.textContent=(record?'녹음 중 · ':replay>=0?'듣는 중 · ':'')+count+'음 · '+Math.floor(ms/1000)+'초'
   }
   if(free){
    ;['피아노','오르골','실로폰','말랑 신스'].forEach((s,i)=>{
     const b=button(s,()=>{tone=i;[...tools.children].forEach(o=>o.setAttribute('aria-pressed',o===b))})
     b.setAttribute('aria-pressed',!i);tools.append(b)
    })
    const foot=make('div','pRow pFoot');foot.append(rec,listen,done);root.append(tools,board,foot);update()
   }else{
    say.textContent=index===5?'엘리제를 위하여':songs[index][0];root.append(sky,board)
   }
   function dance(n){
    if(n%3===0){pet.set(['love','show1','show2'][(n/3-1)%3]);joy=950}
   }
   function press(n){
    if(api.over)return
    sound(n,tone)
    if(free){
     if(record)tape.push({at:ms,n,tone})
     count++;dance(count);update();api.points(Math.min(200,count*4));return
    }
    const got=hit(n,notes[pos],time,window)
    if(!got){combo=0;return}
    sum+=got;pos++;wait=0;dance(++combo);api.points(score(sum,notes.length))
    say.textContent=combo>1?combo+'번 이어서!':got>.8?'딱 맞았어!':'좋아!'
   }
   function keyboard(first,last){
    const bank=make('div','pBank'),white=[]
    for(let n=first;n<=last;n++)if(!black(n))white.push(n)
    board.append(bank)
    let i=0
    for(let n=first;n<=last;n++){
     const dark=black(n),x=100*(dark?i:i+.5)/white.length,w=100/white.length
     const b=make('span','pKey'+(dark?' pBlack':'')),name=names[n%12],color=['#ff827f','#ffb556','#ffe16a','#80dc92','#58d9ec','#8cb1ff','#d5a2ff']['도레미파솔라시'.indexOf(name[0])]
     b.style.cssText='left:'+x+'%;width:'+w*(dark?.62:1)+'%;--ink:'+color
     b.append(make('i',null,name));b.setAttribute('role','button');b.setAttribute('aria-label',name+Math.floor(n/12-1));b.tabIndex=0
     b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b);b.classList.add('pDown');press(n)
     }
     b.onlostpointercapture=e=>{held.delete(e.pointerId);if(![...held.values()].includes(b))b.classList.remove('pDown')}
     b.onclick=e=>{if(!e.detail){press(n);flash(n)}}
     b.onkeydown=e=>{if(!e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();b.click()}}
     keys.set(n,{b,x,color});bank.append(b);if(!dark)i++
    }
   }
   function flash(n){
    const {b}=keys.get(n);b.classList.add('pFlash');api.later(()=>b.classList.remove('pFlash'),180)
   }
   if(free){keyboard(60,71);keyboard(72,83)}
   else{
    let low=Math.min(...notes.map(p=>p.key)),high=Math.max(...notes.map(p=>p.key))
    if(black(low))low--;if(black(high))high++
    // 짧은 노래도 흰건반 열 개는 놓는다.
    const white=()=>{let n=0;for(let i=low;i<=high;i++)if(!black(i))n++;return n}
    while(white()<10){high++;if(black(high))high++}
    keyboard(low,high)
   }
   // 오래 보이도록 천천히 내려온다. 막대 길이는 누르는 길이이고, 막대 아래 끝이 줄에 닿을 때 누른다.
   const lead=[2700,2100,1550][level]
   // 건반마다 위로 이어진 길을 그려 어느 건반인지 바로 보이게 한다.
   const wide=free?0:100/[...keys.keys()].filter(n=>!black(n)).length
   if(!free)for(const [n,{x,color}] of keys)if(!black(n)){const lane=make('i','pLane');lane.style.cssText='left:'+x+'%;width:'+wide+'%;--ink:'+color;sky.append(lane)}
   function draw(){
    for(const [i,node] of fall)if(i<pos){node.remove();fall.delete(i)}
    const next=notes[pos],lit=next&&next.at-time<=window?keys.get(next.key).b:null
    if(lit!==target){target?.classList.remove('pAim');lit?.classList.add('pAim');target=lit}
    for(let i=pos;i<notes.length&&notes[i].at-time<=lead;i++){
     const {key,at}=notes[i]
     if(!fall.has(i)){
      const {x,color}=keys.get(key),node=make('i','pDrop'+(black(key)?' pDark':''));node.append(make('b',null,names[key%12]))
      node.style.cssText='left:'+x+'%;--w:'+wide+'%;--ink:'+color+';height:max(32px,'+(notes[i].len/lead*100-2)+'%)';fall.set(i,node);sky.append(node)
     }
     const node=fall.get(i);node.style.bottom=Math.max(0,(at-time)/lead)*100+'%';node.classList.toggle('pNext',i===pos)
    }
   }
   api.every(dt=>{
    if(api.over)return
    if(joy>0&&(joy-=dt)<=0)pet.set('idle')
    if(free){
     if(count){const old=ms;ms+=dt;if(Math.floor(ms/1000)!==Math.floor(old/1000)||old<=60000&&ms>60000)update()}
     if(replay>=0){
      replay+=dt
      while(cursor<tape.length&&tape[cursor].at<=replay){
       const {n,tone}=tape[cursor++];sound(n,tone);flash(n)
      }
      if(cursor===tape.length){replay=-1;update()}
     }
     return
    }
    ms+=dt;time=advance(time,dt,notes[pos],!level)
    if(!level&&time===notes[pos]?.at){
     wait+=dt
     if(wait>400)say.textContent=names[notes[pos].key%12]+'를 눌러 봐요'
    }
    while(level&&notes[pos]&&time>notes[pos].at+window){pos++;combo=0;say.textContent='다음 음을 쳐 봐요'}
    draw()
    if(time>=notes.at(-1).at+1600||ms>=300000)end()
   })
  }
 }
})
})()
