// 들여다보기: 밀어서 멀리서 → 가까이 → 얼굴 → 마음속으로 조금씩 다가간다.
// 마음속에는 키우는 대로 생긴 별명, 같이 한 일, 자라는 길이 있다. 안 한 일을 탓하는 말은 없다.
;(()=>{
const E=globalThis.Engine
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
// 사진마다 얼굴이 있는 자리(가로, 세로)와 얼굴 너비. 사진의 너비와 높이를 1로 본 값이고, 사진을 보고 잰 것이다.
const FACE={
 dog:{baby:[.50,.53,.28],teen:[.49,.43,.26],adult:[.49,.42,.27],old:[.49,.42,.27],myth:[0.39,0.37,0.16]},
 cat:{baby:[.50,.52,.26],teen:[.50,.44,.22],adult:[.50,.49,.22],old:[.50,.49,.22],myth:[0.45,0.40,0.18]},
 rabbit:{baby:[.50,.61,.30],teen:[.51,.57,.28],adult:[.51,.56,.28],old:[.51,.52,.36],myth:[0.50,0.43,0.34]},
 parrot:{baby:[.49,.56,.22],teen:[.49,.47,.18],adult:[.49,.49,.17],old:[.48,.50,.17],myth:[0.37,0.49,0.18]},
 whale:{baby:[.43,.56,.33],teen:[.41,.56,.33],adult:[.41,.51,.40],old:[.41,.57,.33],myth:[0.42,0.61,0.40]},
 turtle:{baby:[.59,.68,.14],teen:[.57,.68,.14],adult:[.58,.67,.15],old:[.62,.57,.20],myth:[0.63,0.63,0.22]},
 lizard:{baby:[.49,.59,.17],teen:[.49,.56,.18],adult:[.49,.57,.20],old:[.49,.58,.19],myth:[0.47,0.47,0.30]},
 chameleon:{baby:[.35,.55,.20],teen:[.30,.53,.22],adult:[.29,.51,.24],old:[.29,.54,.24],myth:[0.30,0.62,0.30]},
 snake:{baby:[.49,.58,.14],teen:[.49,.56,.14],adult:[.49,.47,.15],old:[.49,.58,.15],myth:[0.47,0.49,0.20]},
 monkey:{baby:[.48,.56,.26],teen:[.48,.42,.20],adult:[.48,.48,.20],old:[.49,.47,.21],myth:[0.39,0.39,0.13]}}
const face=(species,stage)=>FACE[species]?.[stage]||FACE[species]?.baby||[.5,.5,.26]
// 얼굴을 가까이서 볼 때 들려주는 이야기. 사실만 적는다.
const FACT={
 dog:'강아지 코 무늬는 사람 지문처럼 저마다 달라.',
 cat:'고양이 수염은 좁은 틈을 지나갈 수 있는지 알려 줘.',
 rabbit:'토끼는 눈이 옆에 달려서 뒤쪽까지 거의 다 보여.',
 parrot:'앵무새는 부리를 손처럼 써서 나무를 타.',
 whale:'고래는 머리 위에 있는 숨구멍으로 숨을 쉬어.',
 turtle:'거북이 등딱지는 등뼈랑 이어져 있어서 벗을 수 없어.',
 lizard:'혀를 날름거려서 냄새를 맡는 도마뱀이 많아.',
 chameleon:'카멜레온은 두 눈을 따로따로 움직일 수 있어.',
 snake:'뱀은 눈꺼풀이 없어서 눈을 뜬 채로 자.',
 monkey:'원숭이도 사람처럼 손가락에 지문이 있어.'}
const STEP=['멀리서','가까이','얼굴','마음속'],STAGE={baby:'아기',teen:'청소년',adult:'어른',old:'노년',myth:'환상의 동물'}
// 같이 한 일의 이름과, 그 일로 별명이 생겼을 때 하는 말
const KIND={
 eat:['밥·간식','맛있는 걸 많이 먹었더니 먹보가 됐어!'],
 play:['놀이','같이 많이 놀았더니 장난꾸러기가 됐어!'],
 walk:['산책','산책을 많이 다녔더니 산책 대장이 됐어!'],
 clean:['씻기·치우기','자주 씻고 치웠더니 깔끔이가 됐어!'],
 pet:['쓰다듬기','많이 쓰다듬어 줘서 애교쟁이가 됐어!'],
 talk:['이야기','이야기를 많이 나눴더니 수다쟁이가 됐어!'],
 learn:['공부','같이 공부했더니 척척박사가 됐어!'],
 game:['게임','게임을 많이 했더니 게임 대장이 됐어!']}
// 얼마나 가까이 왔는지(v: 0 멀리서 … 3 마음속)에 따라 세 겹의 그림을 어떻게 놓을지 정한다.
// near.x, near.y는 틀 너비·높이를 1로 본 자리이고, 어느 때에도 사진이 틀을 다 덮는다.
function camera(v,[fx,fy,fw],asleep){
 v=clamp(v,0,3)
 const a=clamp(v,0,1),k=sm(v-1),c=clamp(v-2,0,1)
 // 얼굴이 틀 너비의 절반 남짓이 되게 키운다. 자는 동안에는 깨우지 않게 몸을 조금만 당겨 본다.
 const big=asleep?1.5:clamp(.56/fw,2,3.4),s=Math.exp(Math.log(big)*k)*(1+.35*sm(c))
 const cx=asleep?.5:fx,cy=asleep?.62:fy,px=cx+(.5-cx)*k,py=cy+((asleep?.56:.55)-cy)*k
 // 겹쳐 놓은 세 그림은, 위의 것이 다 나타날 때까지 아래 것을 그대로 둔다(걸음 사이에 화면이 어두워지지 않게).
 const nearIn=sm((a-.4)/.5),heartIn=sm((c-.3)/.6)
 return {far:{o:nearIn<1?1:0,s:1+1.5*a*a},near:{o:heartIn<1?nearIn:0,s,x:clamp(px-cx*s,1-s,0),y:clamp(py-cy*s,1-s,0)},heart:{o:heartIn}}
}
// 자라는 길: 지금 모습과, 다음 모습까지 남은 날. 이별을 준비할 때(노년)는 남은 날을 세지 않는다.
function path(p,t){
 const now=E.stageOf(p,t),list=['baby','teen','adult'],way=E.myth(p,t)
 if(now!=='old'&&p.myth!=='keep')list.push('myth')
 let left=null,next=null
 if(now!=='old'&&now!=='adult')for(let d=1;d<=400;d++){const s=E.stageOf(p,t+d*E.D);if(s!==now){left=d;next=s;break}}
 // 어른 다음은 스무 살에 고르는 환상의 동물이다. 저절로 변하지 않는다.
 if(now==='adult'&&['dream','ready'].includes(way.state)){next='myth';left=way.left}
 return {now,list:now==='old'?[...list,'old']:list,next,left}
}
// 지금 기분 한 줄
function feel(q){
 if(q.rest)return '병원에서 푹 쉬는 중이야.'
 if(q.sitting)return '돌보미 선생님이랑 잘 지내고 있어.'
 if(q.sleeping)return '쿨쿨, 꿈나라에 있어.'
 const m=E.mood(q)
 if(m)return {feed:'배가 조금 고파.',play:'같이 놀고 싶어.',pet:'쓰다듬어 주면 좋겠어.',wash:'씻고 싶어.'}[m]
 const avg=(q.food+q.energy+q.hygiene+q.fun+q.love)/5
 return avg>=75?'기분 최고야!':avg>=50?'기분 좋아.':'그럭저럭 괜찮아.'
}
// 다가갈 때마다 하는 말
// 자거나 병원에서 쉬는 동안에는 동물이 말하지 않고, 곁에서 알려 주는 말로 적는다.
const iga=w=>w+((w.charCodeAt(w.length-1)-44032)%28>0?'이가':'가')
function lines(q,asleep,t){
 if(q.rest)return ['병원에서 하루 푹 쉬는 중이에요.','쉿, 푹 쉬고 있어요.','살금살금… 쉬는 모습이에요.','마음속에는 같이 한 일이 그대로 있어요.']
 if(asleep)return ['마당이 조용해요. '+iga(q.name)+' 자고 있어요.','쉿, 새근새근 자고 있어요.','살금살금… 자는 모습이에요.','꿈속에서도 같이 한 일을 떠올리고 있어요.']
 const age=Math.floor(E.ageOf(q,t))
 return [q.sitting?'돌보미 선생님이랑 잘 지내고 있어! 저기 조그만 게 나야.':'저기 조그만 게 나야! 우리 집 마당이 한눈에 보이지?','짠, 가까이 왔다! '+(age<1?'나 아직 아기야.':'나 '+age+'살이야.'),FACT[q.species]||'가까이서 보니까 어때?','여기는 내 마음속이야. 너랑 한 일이 차곡차곡 들어 있어.']
}
// ── 여기부터 화면 ──
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
let box,st=null
function build(){
 box=el('dialog');box.id='peek';box.setAttribute('aria-label','들여다보기')
 const top=el('div',null,'peekTop'),shut=el('button','닫기','primary');shut.type='button';shut.onclick=()=>{box.close();tidy()}
 top.append(el('b','들여다보기'),shut)
 const frame=el('div',null,'peekFrame'),far=el('div',null,'peekFar'),near=el('div',null,'peekNear'),pic=el('div',null,'peekPic'),heart=el('div',null,'peekHeart'),say=el('p',null,'bubble peekSay')
 say.setAttribute('aria-live','polite');heart.tabIndex=-1;near.append(pic);frame.append(far,near,heart,say)
 const bar=el('div',null,'peekBar'),range=el('input'),steps=el('div',null,'peekSteps')
 range.type='range';range.min=0;range.max=3;range.step=.01;range.setAttribute('aria-label','얼마나 가까이 볼까요')
 // 사람이 손을 대면, 처음에 저절로 다가가려던 것은 그만둔다.
 const mine=()=>clearTimeout(st?.intro)
 STEP.forEach((name,i)=>{const b=el('button',name);b.type='button';b.onclick=()=>{mine();glide(i)};steps.append(b)})
 bar.append(range,steps);box.append(top,frame,bar);document.body.append(box)
 range.oninput=()=>{mine();stop();set(Number(range.value))}
 range.onchange=()=>glide(Math.round(Number(range.value)),220)
 // 화살표는 한 걸음씩 다가간다.
 range.onkeydown=e=>{
  const go={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key],n=Math.round(st.v)
  mine()
  if(go){e.preventDefault();glide(clamp(n+go,0,3))}else if(e.key==='Home'){e.preventDefault();glide(0)}else if(e.key==='End'){e.preventDefault();glide(3)}
 }
 // 마우스 바퀴와 두 손가락으로도 다가간다. 손을 떼면 가까운 걸음에 멈춘다.
 let rest
 const settle=()=>{clearTimeout(rest);rest=setTimeout(()=>glide(Math.round(st.v),220),260)}
 frame.addEventListener('wheel',e=>{if(st.v>=2.6&&heart.scrollHeight>heart.clientHeight)return;e.preventDefault();mine();stop();set(st.v-e.deltaY*.0022);settle()},{passive:false})
 const touch=new Map();let from=0,wide=0
 const span=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1}
 frame.addEventListener('pointerdown',e=>{touch.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touch.size===2){mine();from=st.v;wide=span();stop()}})
 frame.addEventListener('pointermove',e=>{if(!touch.has(e.pointerId))return;touch.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touch.size===2)set(from+Math.log2(span()/wide)*1.3)})
 for(const n of ['pointerup','pointercancel','pointerleave'])frame.addEventListener(n,e=>{if(touch.delete(e.pointerId)&&touch.size===1)settle()})
 // 닫히면 움직이던 그림을 치운다. 닫힘 알림은 화면이 그려질 때 늦게 오기도 해서, 그사이 다시 열렸으면 건드리지 않는다.
 const tidy=()=>{
  if(box.open||!st)return
  stop();clearTimeout(rest);clearTimeout(st.intro);touch.clear();far.replaceChildren();pic.replaceChildren();heart.replaceChildren()
  const back=st.back;st=null;back?.focus?.()
 }
 box.addEventListener('close',tidy)
 return {far,near,pic,heart,say,range,steps,frame}
}
let ui,raf=0
const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0}
const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// 그 걸음까지 부드럽게 다가간다.
function glide(to,ms=480){
 stop()
 if(!st)return
 const a=st.v,t0=performance.now()
 if(calm()||Math.abs(to-a)<.004){set(to);return}
 const step=now=>{const k=clamp((now-t0)/ms,0,1);set(a+(to-a)*sm(k));raf=k<1&&st?requestAnimationFrame(step):0}
 raf=requestAnimationFrame(step)
}
function set(v){
 if(!st)return
 v=clamp(v,0,3);st.v=v
 const c=camera(v,st.face,st.asleep),n=Math.round(v)
 ui.range.value=v
 ui.far.style.opacity=c.far.o;ui.far.style.transform='scale('+c.far.s.toFixed(4)+')';ui.far.style.visibility=c.far.o<.01?'hidden':''
 ui.near.style.opacity=c.near.o;ui.near.style.visibility=c.near.o<.01?'hidden':''
 ui.pic.style.transform='translate('+(c.near.x*100).toFixed(3)+'%,'+(c.near.y*100).toFixed(3)+'%) scale('+c.near.s.toFixed(4)+')'
 ui.heart.style.opacity=c.heart.o;ui.heart.style.visibility=c.heart.o<.01?'hidden':'';ui.heart.style.pointerEvents=c.heart.o>.9?'auto':'none'
 ui.heart.classList.toggle('on',c.heart.o>.3)
 if(n===st.n)return
 st.n=n
 ui.range.setAttribute('aria-valuetext',STEP[n])
 ;[...ui.steps.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
 ui.say.hidden=n===3;ui.say.textContent=st.lines[n]
 // 말풍선 글자에 맞춰 입을 움직인다(소리는 내지 않는다).
 if(!st.asleep&&n<3)try{globalThis.mime?.(st.lines[n])}catch{}
}
// 마음속: 콩닥콩닥 뛰는 마음, 지금 기분, 별명, 같이 한 일, 자라는 길
function heartRoom(q,data,t){
 const tally=data.tally||{},nick=E.nicks(tally),avg=(q.food+q.energy+q.hygiene+q.fun+q.love)/5
 const beat=el('div',null,'beat');beat.setAttribute('aria-hidden','true')
 // 마음 그림은 글자로 끼워 넣지 않고 하나씩 만들어 붙인다.
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),shape=document.createElementNS(NS,'path')
 svg.setAttribute('viewBox','0 0 32 30');shape.setAttribute('fill','#e8433f')
 shape.setAttribute('d','M16 29C6 21 1 15.5 1 9.5 1 4.8 4.6 1 9 1c2.9 0 5.5 1.6 7 4 1.5-2.4 4.1-4 7-4 4.4 0 8 3.8 8 8.5C31 15.5 26 21 16 29z')
 svg.append(shape);beat.append(svg)
 ui.heart.style.setProperty('--beat',q.sleeping||q.rest?'1.8s':avg>=75?'.8s':'1.1s')
 const out=[beat,el('p',st.lines[3],'peekWord'),el('p','지금 기분 · '+feel(q),'peekFeel')]
 // 별명
 out.push(el('h3','별명'))
 if(nick.length){
  const row=el('div',null,'chips')
  for(const x of nick.slice(0,3)){const c=el('span',x.name+' '+'★'.repeat(x.star),'nick');c.setAttribute('aria-label',x.name+', 별 '+x.star+'개');row.append(c)}
  out.push(row,el('p',KIND[nick[0].key][1],'peekNote'))
 }else out.push(el('p','아직 별명이 없어요. 같이 놀다 보면 별명이 생겨요.','peekNote'))
 // 같이 한 일
 out.push(el('h3','같이 한 일'))
 const done=Object.keys(KIND).map(k=>[k,Math.floor(Number(tally[k])||0)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
 if(done.length){const row=el('div',null,'chips');for(const [k,n] of done)row.append(el('span',KIND[k][0]+' '+n+'번'));out.push(row)}
 else out.push(el('p','이제부터 같이 한 일이 여기에 모여요.','peekNote'))
 if(data.days>0)out.push(el('p','함께 논 날 '+data.days+'일','peekNote'))
 // 자라는 길
 const way=path(q,t),row=el('div',null,'way'),at=way.list.indexOf(way.now)
 out.push(el('h3','자라는 길'))
 way.list.forEach((s,i)=>{
  const f=el('figure',null,i===at?'now':i>at?'later':''),img=el('img');img.alt='';img.loading='lazy'
  // 아직 오지 않은 모습은 그림자로만 보여 준다.
  if(i>at){img.src='img/grow/'+q.species+'_'+s+'.webp'}else{img.src='img/'+q.species+'_'+s+'.webp';const [x,y]=face(q.species,s);img.style.transformOrigin=(x*100)+'% '+Math.min(100,y*100+9)+'%';img.style.transform='scale(1.9)'}
  const pic=el('div',null,'wayPic');pic.append(img);f.append(pic,el('figcaption',STAGE[s]+(i===at?' · 지금':'')));row.append(f)
 })
 out.push(row,el('p',way.now==='old'?'함께한 날들을 돌아보는 중이에요.':way.now==='myth'?'꿈꾸던 '+E.MYTH[q.species].name+' 모습이에요.':way.next==='myth'?(way.left?'지금은 어른이에요. 스무 살까지 '+way.left+'일쯤 남았어요.':'이제 꿈꾸던 모습으로 변할 수 있어요.'):way.next?'지금은 '+STAGE[way.now]+'예요. '+STAGE[way.next]+' 모습까지 '+way.left+'일쯤 남았어요.':'다 자란 어른이에요.','peekNote'))
 ui.heart.replaceChildren(...out);ui.heart.scrollTop=0
}
// 연다. pet은 지금 키우는 동물, data는 {tally: 같이 한 일, days: 함께 논 날, back: 닫으면 돌아갈 단추}
function open(pet,data={}){
 if(!pet||pet.passed||typeof document==='undefined')return false
 ui||=build()
 if(box.open)return true
 const t=Date.now(),q=E.tick(pet,t),stage=E.stageOf(q,t),asleep=!!(q.sleeping||q.rest),look=globalThis.Grow?.look(q.species,stage)||q.species,live=!!globalThis.Film?.has(look)
 st={v:-1,n:-1,face:face(q.species,stage),asleep,lines:lines(q,asleep,t),back:data.back}
 // 움직이는 그림을 새로 만들면 집 화면의 산책 풍경이 풀리므로, 산책 중이었으면 끝에 되돌려 놓는다.
 const scene=document.querySelector('#scene'),outing=!!scene?.classList.contains('outing')
 // 멀리서: 마당에 조그맣게 서 있다(움직이는 그림이 있으면 그대로 쓴다).
 const small=live?Film.make(look,21):el('img');if(!live){small.src='img/char_'+q.species+'.png';small.alt='';small.className='peekTiny'}
 ui.far.replaceChildren(small)
 // 가까이·얼굴: 깨어 있으면 사진 한 장을 당겨 보고, 자는 동안에는 자는 모습을 그대로 본다.
 ui.pic.classList.toggle('room',asleep&&live)
 if(asleep&&live)ui.pic.replaceChildren(Film.make(look,50))
 else{
  const art=el('div',null,'art'),img=el('img');img.alt=E.species[q.species]+' '+q.name;art.append(img)
  globalThis.Face?.attach(art,q.species+'_'+stage);img.src='img/'+q.species+'_'+stage+'.webp';ui.pic.replaceChildren(art)
 }
 // 마당이 밤 풍경일 때는 가까이 본 사진도 어둑하게 맞춘다.
 ui.near.classList.toggle('night',asleep||E.part(t,q)==='night')
 if(outing)scene.classList.add('outing')
 heartRoom(q,data,t)
 box.showModal();set(0);ui.range.focus()
 // 처음에는 멀리서 가까이로 한 번 다가가며 어떻게 쓰는지 보여 준다.
 st.intro=setTimeout(()=>{if(st&&st.v===0)glide(1,1100)},calm()?0:650)
 return true
}
globalThis.Peek={open,camera,face,path,feel,lines,FACE,FACT,STEP,KIND,get isOpen(){return !!box?.open}}
if(typeof module!=='undefined')module.exports=globalThis.Peek
})()
