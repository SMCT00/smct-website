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
// 악보 가게에서 사는 노래(모두 오래되어 누구나 쓸 수 있는 가락). [음높이, 박]을 줄여 적는다: 음높이/박, 박이 1이면 생략.
const notes=s=>s.trim().split(/\s+/).map(q=>{const [k,l=1]=q.split('/');return [+k,+l]})
const more=[
 ['생일 축하 노래','s_birthday','67/.75 67/.25 69 67 72 71/2 67/.75 67/.25 69 67 74 72/2 67/.75 67/.25 79 76 72 71 69 77/.75 77/.25 76 72 74 72/3',1],
 ['나비야','s_butter','67 64 64/2 65 62 62/2 60 62 64 65 67 67 67/2 67 64 64 64 65 62 62/2 60 64 67 67 64 64 64/2 62 62 62 62 62 64 65/2 64 64 64 64 64 65 67/2 67 64 64/2 65 62 62/2 60 64 67 67 60 60 60/2',1],
 ['자크 형제의 종소리','s_jacques','60 62 64 60 60 62 64 60 64 65 67/2 64 65 67/2 67/.5 69/.5 67/.5 65/.5 64 60 67/.5 69/.5 67/.5 65/.5 64 60 60 55 60/2 60 55 60/2',1],
 ['노를 저어라','s_row','60/1.5 60/1.5 60 62/.5 64/1.5 64 62/.5 64 65/.5 67/3 72/.5 72/.5 72/.5 67/.5 67/.5 67/.5 64/.5 64/.5 64/.5 60/.5 60/.5 60/.5 67 65/.5 64 62/.5 60/3',1.2],
 ['양키 두들','s_yankee','60 60 62 64 60 64 62 55 60 60 62 64 60/2 59/2 60 60 62 64 65 64 62 60 59 55 57 59 60/2 60/2',.8],
 ['성자들의 행진','s_saints','60 64 65 67/5 60 64 65 67/5 60 64 65 67/2 64/2 60/2 64/2 62/5 64 64 62 60/3 60 64/2 67/2 67 65/5 64 65 67/2 64/2 60/2 62/2 60/4',.75],
 ['클레멘타인','s_clementine','60/.75 60/.25 60 55 64/.75 64/.25 64 60 60/.75 64/.25 67 67 65/.75 64/.25 62/2 62/.75 64/.25 65 65 64/.75 62/.25 64 60 60/.75 64/.25 62 55 59/.75 62/.25 60/2',1],
 ['오 수재너','s_susanna','60/.5 62/.5 64 67 67/1.5 69/.5 67 64 60/1.5 62/.5 64 64 62 60 62/3 60/.5 62/.5 64 67 67/1.5 69/.5 67 64 60/1.5 62/.5 64 64 62 62 60/4 65/2 65/2 69 69/2 69 67 67 64 60 62/3 60/.5 62/.5 64 67 67/1.5 69/.5 67 64 60/1.5 62/.5 64 64 62 62 60/3',.9],
 ['작별','s_oldlang','55 60/1.5 60/.5 60 64 62/1.5 60/.5 62 64 60/1.5 60/.5 64 67 69/3 69 67/1.5 64/.5 64 60 62/1.5 60/.5 62 64 60/1.5 57/.5 57 55 60/3',1.1],
 ['고요한 밤','s_silent','67/1.5 69/.5 67 64/3 67/1.5 69/.5 67 64/3 74/2 74 71/3 72/2 72 67/3 69/2 69 72/1.5 71/.5 69 67/1.5 69/.5 67 64/3 69/2 69 72/1.5 71/.5 69 67/1.5 69/.5 67 64/3 74/2 74 77/1.5 74/.5 71 72/3 76/3 72/1.5 67/.5 64 67/1.5 65/.5 62 60/3',1],
 ['즐거운 나의 집','s_home','60/.5 62/.5 64/1.5 65/.5 65 67 67/2 64 67 65/1.5 64/.5 65 62 64/3 60/.5 62/.5 64/1.5 65/.5 65 67 67/2 64 67 65/1.5 64/.5 65 62 60/3 67 72/1.5 71/.5 69 67 67/2 64 67 65/1.5 64/.5 65 62 64/3 67 72/1.5 71/.5 69 67 67/2 64 67 65/1.5 64/.5 65 62 60/4',1],
 ['브람스 자장가','s_cradle','64/.5 64/.5 67/2 64/.5 64/.5 67/2 64/.5 67/.5 72 71/1.5 69/.5 69 67 62/.5 64/.5 65 62 62/.5 64/.5 65/2 62/.5 65/.5 71/.5 69/.5 67 71 72/2 60/.5 60/.5 72/2 69/.5 65/.5 67/2 64/.5 60/.5 65 67 69 67/2 60/.5 60/.5 72/2 69/.5 65/.5 67/2 64/.5 60/.5 65 64 62 60/2',1.15],
 ['그린슬리브즈','s_green','69 72/2 74 76/1.5 77/.5 76 74/2 71 67/1.5 69/.5 71 72/2 69 69/1.5 68/.5 69 71/2 68 64/2 69 72/2 74 76/1.5 77/.5 76 74/2 71 67/1.5 69/.5 71 72/1.5 71/.5 69 68/1.5 66/.5 68 69/3',.95],
 ['미뉴에트 사장조','s_minuet','74 67/.5 69/.5 71/.5 72/.5 74 67 67 76 72/.5 74/.5 76/.5 78/.5 79 67 67 72 74/.5 72/.5 71/.5 69/.5 71 72/.5 71/.5 69/.5 67/.5 66 67/.5 69/.5 71/.5 67/.5 69/3 74 67/.5 69/.5 71/.5 72/.5 74 67 67 76 72/.5 74/.5 76/.5 78/.5 79 67 67 72 74/.5 72/.5 71/.5 69/.5 71 72/.5 71/.5 69/.5 67/.5 69 71/.5 69/.5 67/.5 66/.5 67/3',1.05],
 ['비발디 봄','s_spring','60 64 64 64 62/.5 60/.5 67/3 67/.5 65/.5 64 64 64 62/.5 60/.5 67/3 67/.5 65/.5 64 65/.5 67/.5 65 64 62/3',.9],
 ['신세계 교향곡 라르고','s_largo','64/1.5 67/.5 67/2 64/1.5 62/.5 60/2 62 64 67 64 62/4 64/1.5 67/.5 67/2 64/1.5 62/.5 60/2 62 64 62 60 60/4 69/1.5 72/.5 72/2 71 67 69/2 69 72 71 67 69/4 64/1.5 67/.5 67/2 64/1.5 62/.5 60/2 62 64 62 60 60/4',1.15],
 ['백조의 호수','s_swan','76/4 69 71 72 74 76/3 72 76/3 72 76/3 69 72 69 65 72 69/4 76/4 69 71 72 74 76/3 72 76/3 72 76/3 69 72 69 65 72 69/4',.9]
].map(([name,id,tune,pace])=>[name,notes(tune),id,pace])
songs.push(...more)
const names=['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시']
const black=n=>names[n%12].length>1
const ready=(ms,count)=>ms>60000||count>30
const score=(sum,total)=>total?Math.min(200,Math.round(200*sum/total)):0
const hit=(key,note,time,window)=>key===note?.key&&Math.abs(time-note.at)<=window?1-.65*Math.abs(time-note.at)/window:0
// 누른 건반과 같은 음 가운데 지금 칠 수 있는 첫 음표
function find(notes,from,key,time,window){for(let i=from;i<notes.length&&notes[i].at-time<=window;i++)if(!notes[i].done&&notes[i].key===key&&time-notes[i].at<=window)return i;return -1}
// 노래는 1절만 친다.
function sheet(index,level){
 const [,tune,own,slow=1]=songs[index]
 const pace=[790,620,455][level]*(own?slow:index===6?.62:index>=5?1.32:1)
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
Games.add('piano',{name:'숲속 피아노',age:'초등학생부터',icon:'cat',song:false,logic:{songs,sheet,hit,find,ready,score,black},
 how:'빛나는 음표가 줄에 닿을 때 톡 눌러요. 놓치면 그냥 지나가요. 내 마음대로 치고 다시 들어 볼 수도 있어요!',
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
  songs.forEach(([name,,id],i)=>{if(!id||api.own?.(id))list.append(button(name,()=>play(i)))})
  const rest=songs.filter(([,,id])=>id&&!api.own?.(id)).length;if(rest)list.append(button('악보 가게 · '+rest+'곡 더',()=>api.shop?.('song'),'pShop'))
  mark();home();stage.append(box)
  function play(index){
   box.remove()
   const free=index<0,notes=free?[]:sheet(index,level),window=[400,260,165][level]
   const root=make('div','pPlay'+(free?' pFree':'')),head=make('div','pHead'),say=make('b'),tools=make('div','pRow')
   const board=make('div','pBoard'),sky=make('div','pSky'),keys=new Map(),held=new Map(),fall=new Map(),sound=instrument(api)
   let tone=0,ms=0,time=0,pos=0,lost=0,sum=0,count=0,combo=0,joy=0,record=false,tape=[],replay=-1,cursor=0,target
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
    const at=find(notes,pos,n,time,window)
    if(at<0){combo=0;return}
    const got=hit(n,notes[at],time,window);notes[at].done=true;sum+=got;while(notes[pos]?.done)pos++;dance(++combo);api.points(score(sum,notes.length))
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
    for(const [i,node] of fall)if(notes[i].done){node.remove();fall.delete(i)}
    const next=notes[pos],lit=next&&next.at-time<=window?keys.get(next.key).b:null
    if(lit!==target){target?.classList.remove('pAim');lit?.classList.add('pAim');target=lit}
    for(let i=pos;i<notes.length&&notes[i].at-time<=lead;i++){
     const {key,at,done}=notes[i];if(done)continue
     if(!fall.has(i)){
      const {x,color}=keys.get(key),node=make('i','pDrop'+(black(key)?' pDark':''));node.append(make('b',null,names[key%12]))
      node.style.cssText='left:'+x+'%;--w:'+wide+'%;--ink:'+color+';height:max(32px,'+(notes[i].len/lead*100-2)+'%)';fall.set(i,node);sky.append(node)
     }
     const node=fall.get(i);node.style.bottom=(at-time)/lead*100+'%';node.classList.toggle('pNext',i===pos)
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
    // 노래는 기다려 주지 않는다. 놓친 음표는 줄 아래로 내려가 사라진다.
    ms+=dt;time+=dt
    while(notes[pos]&&(notes[pos].done||time>notes[pos].at+window)){
     if(!notes[pos].done){lost++;combo=0;say.textContent='놓쳤어요! 다음 음을 쳐 봐요';const node=fall.get(pos);fall.delete(pos);if(node){node.classList.remove('pNext');node.classList.add('pMiss');api.later(()=>node.remove(),420)}}
     pos++
    }
    draw()
    if(time>=notes.at(-1).at+1600||ms>=300000)end()
   })
  }
 }
})
})()
