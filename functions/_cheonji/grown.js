// 어른 모임 놀이: 화면 파일에 두지 않고, 어른 확인을 지난 기기에만 서버가 내려준다(party.js).
export default String.raw`'use strict';
const main=document.querySelector('main'), quit=document.querySelector('#quit'), sound=document.querySelector('#sound');
const range=n=>Array.from({length:n},(_,i)=>i),rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)];
function shuffle(a){
 a=a.slice();
 for(let i=a.length-1;i;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
let box,players=[],penalty='',game=-1,version=0,stream,muted=false,ac,frame,paused=0,hiddenAt=document.hidden?performance.now():null;
const now=()=> (hiddenAt??performance.now())-paused;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=performance.now();ac?.suspend()}
 else if(hiddenAt!==null){paused+=performance.now()-hiddenAt;hiddenAt=null;ac?.resume()}
});
function tone(f=550){
 if(muted||document.hidden)return;
 try{
 ac??=new (window.AudioContext||window.webkitAudioContext)();
 ac.resume();
 let o=ac.createOscillator(),g=ac.createGain();
 o.frequency.value=f;g.gain.value=.075;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.11);
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.12)
 }catch{}
}
sound.onclick=()=>{muted=!muted;sound.textContent=muted?'소리 켜기':'소리 끄기';tone()};
function loop(fn){
 const start=now(),v=version;
 function tick(){
  if(v!==version)return;
  if(document.hidden||fn(now()-start)!==false)if(v===version)frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
function after(ms,fn){loop(t=>{if(t>=ms){fn();return false}})}
function stopCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null}
window.addEventListener('pagehide',stopCamera);
function el(tag,text='',parent=box,cls=''){
 const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e
}
const group=(cls='grid')=>el('div','',box,cls),say=t=>el('p',t),big=t=>el('div',t,box,'big');
function btn(t,fn,parent=box,cls=''){
 let b=el('button',t,parent,cls);b.onclick=()=>{tone();fn(b)};return b
}
const go=(t,fn)=>btn(t,fn,box,'gold');
const sheet=new Image();
function art(i,parent=box){
 const s=el('span',['🛢️','🏴‍☠️','🗡️','🥤','🔴','👑','💣','🍺','🥛'][i],parent,'art');
 s.dataset.item=i;s.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*50)+'%';
 if(sheet.naturalWidth)paint(s);
 else if(i===3||i===2)s.style.transform='rotate(180deg)';
 return s
}
function paint(s){s.textContent='';s.style.transform='';s.style.backgroundImage='url(img/party_items.webp)'}
sheet.onload=()=>document.querySelectorAll('.art').forEach(paint);
sheet.src='img/party_items.webp';
function page(title){
 version++;cancelAnimationFrame(frame);stopCamera();main.replaceChildren();quit.hidden=game<0;
 box=el('section','',main);if(title)el('h1',title);main.scrollTop=0
}
function select(items,label){
 const s=el('select');s.setAttribute('aria-label',label);items.forEach(x=>el('option',x,s));return s
}
let count=4,confirmed=false,choice=0,custom='',names=range(10).map(i=>i+1+'번');
function setup(){
 game=-1;page();
 const hero=el('div','',main,'hero');main.prepend(hero);art(5,hero);el('h1','한밤의 식탁',hero);
 const age=btn(confirmed?'✓ 모두 만 19세 이상이에요':'여기 있는 사람 모두 만 19세 이상이에요',b=>{
 confirmed=!confirmed;b.textContent=confirmed?'✓ 모두 만 19세 이상이에요':'여기 있는 사람 모두 만 19세 이상이에요';b.classList.toggle('selected',confirmed);start.disabled=!confirmed
 },box,confirmed?'selected':'');
 let row=group('row');
 const minus=btn('−',()=>change(-1),row),label=el('strong','',row),plus=btn('+',()=>change(1),row);
 label.style.flex=4;
 const fields=group('grid names');
 function change(d){
  count+=d;minus.disabled=count===2;plus.disabled=count===10;label.textContent='함께할 사람 '+count+'명';
  fields.replaceChildren();
  range(count).forEach(i=>{
   let input=el('input','',fields);input.placeholder=i+1+'번';input.value=names[i];input.maxLength=10;input.autocomplete='off';input.setAttribute('aria-label',input.placeholder+' 이름');
   input.onfocus=()=>input.select();input.oninput=()=>names[i]=input.value
  })
 }
 change(0);
 el('h2','벌칙 고르기');
 let s=select(['고르지 않음','술 한 모금','물 한 잔','노래 한 소절','팔굽혀펴기 5번','직접 정하기'],'벌칙');
 s.selectedIndex=choice;
 let input=el('input');input.placeholder='예) 좋아하는 영화 소개하기';input.maxLength=36;input.value=custom;input.oninput=()=>custom=input.value;
 s.onchange=()=>{choice=s.selectedIndex;input.hidden=choice!==5};s.onchange();
 el('small','모두가 편한 것만 골라요. 선정적이거나 몸에 닿는 행동, 놀리기, 과음·속도 경쟁은 빼 주세요.');
 const msg=say('');
 const start=go('놀이 고르기  →',()=>{
  const list=range(count).map(i=>names[i].trim()||i+1+'번');
  if(new Set(list).size<count){msg.textContent='서로 다른 이름을 써 주세요.';return}
  if(choice===5&&!custom.trim()){input.focus();return}
  players=list.map((name,i)=>({name,i,n:players.find(p=>p.name===name)?.n||0}));
  penalty=choice===5?custom.trim():choice?s.value:'';
  menu()
 });start.disabled=!confirmed
}
const titles='왕게임|구멍 맞추기|해적통|야바위|폭탄 돌리기|눈치 게임|손가락 룰렛|이미지 게임|초성 퀴즈|딱 10초'.split('|');
function menu(){
 game=-1;page('오늘은 뭐 할까요?');say(count+'명  ·  벌칙 '+(penalty||'고르지 않음'));
 const g=group('grid tiles');
 titles.forEach((t,i)=>{
  const b=btn('',()=>play(i),g),icon=[5,'🧍',0,3,6,'👀','🎡','✨','💬','⏱️'][i];
  if(typeof icon==='number')art(icon,b);else el('span',icon,b,'art');
  b.append(t)
 });btn('이름 · 벌칙 바꾸기',setup)
}
quit.onclick=menu;
function play(i){game=i;[king,wall,pirate,cups,bomb,sense,roulette,imageGame,quiz,ten][i]()}
function round(){page(titles[game])}
function finish(title,losers=[],detail=''){
 page(title);if(detail)say(detail);
 const queue=losers.slice();
 function next(){
  if(!queue.length||!penalty){
   if(!penalty&&losers.length)say('벌칙 없이 마쳐요.');
   go('한 판 더',()=>play(game));btn('다른 놀이',menu);return
  }
  let p=queue.shift(),wrap=group('reward');
  el('h2',p.name+' · '+penalty,wrap);
  function done(t){wrap.remove();say(p.name+' · '+t);next()}
  btn('이번엔 쉬기',()=>done('쉬었어요'),wrap,'gold');
  btn('했어요',()=>{p.n++;done(p.n%3===0?'물 한 잔 쉬어 가요':'참여했어요')},wrap)
 }
 next()
}
function caught(ps,detail=''){finish(ps.map(p=>p.name).join(' · ')+' 걸렸어요',ps,detail)}
function people(fn,list=players){
 const g=group('grid people');return list.map(p=>btn(p.name,b=>fn(p,b),g))
}
const commands='서로 칭찬 하나씩|둘이 같은 포즈로 사진 찍는 시늉|각자 좋아하는 계절 말하기|동시에 동물 흉내 내기|서로에게 여행지 추천하기|함께 손으로 별 그리기|각자 영화 한 편 추천하기|같은 색 물건 찾아 보여 주기|각자 오늘 좋았던 일 말하기|함께 세 번 박수 치기|서로에게 응원 한마디|한 글자씩 번갈아 과일 이름 완성하기|각자 꿈꾸는 휴일 소개하기|동시에 좋아하는 음식 외치기|서로에게 책 한 권 추천하기|두 사람이 한 문장씩 이야기 잇기|같이 로봇처럼 인사하기|각자 좋아하는 향 소개하기|한 사람씩 날씨 예보하기|함께 새 모임 이름 짓기|각자 손으로 하트 만들기|서로의 취미 맞혀 보기'.split('|');
function king(){
 const cards=shuffle(range(count)),k=cards.indexOf(0);
 function deal(i){
  if(i===count)return choose();
  round();art(5);say((i+1)+' / '+count);big(players[i].name);say('혼자 볼 수 있게 화면을 가려 주세요.');
  go('내 쪽지 보기',()=>{
   round();el('div',cards[i]?'쪽지 '+cards[i]+'번':'👑 당신이 왕이에요',box,'ticket');
   go(i===count-1?'가리고 왕 공개':'가리고 넘기기',()=>deal(i+1))
  })
 }
 function choose(){
  round();art(5);el('h2',players[k].name+' 님이 왕이에요');
  say(count===2?'둘일 때는 왕도 함께해요.':'서로 다른 쪽지 두 장을 골라요.');
  let ids=range(count-1).map(i=>i+1);if(count===2)ids.push(0);
  let chosen=count===2?ids.slice():[],g=group();
  ids.forEach(id=>{
   const b=btn(id?id+'번':'왕',()=>{
    if(chosen.includes(id))chosen=chosen.filter(n=>n!==id);
    else if(chosen.length<2)chosen.push(id);
    b.classList.toggle('selected',chosen.includes(id));open.disabled=chosen.length!==2
   },g,count===2?'selected':'');b.disabled=count===2
  });
  const deck=shuffle(commands);let j=0,card=el('div',deck[j],box,'ticket');
  btn('다른 명령 카드',()=>card.textContent=deck[++j%deck.length]);
  const open=go('다 같이 공개',()=>{
   const pair=chosen.map(id=>players[cards.indexOf(id)]);
   round();say(chosen.map((id,i)=>(id?id+'번':'왕')+' · '+pair[i].name).join('\n'));el('div',card.textContent,box,'ticket');
   go('함께 했어요',()=>finish('멋진 한 팀!'));btn('이번엔 쉬기',()=>finish('편하게 쉬어요'))
  });open.disabled=chosen.length!==2
 }
 deal(0)
}
function wall(){
 round();say('도전할 사람을 골라요. 전신이 보이게 세워 주세요. 사진은 저장하거나 보내지 않아요.');
 people(async p=>{
  round();say('카메라를 준비하고 있어요.');
  const v=version,video=document.createElement('video');
  video.playsInline=true;video.muted=true;
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
   if(v!==version){media.getTracks().forEach(t=>t.stop());return}
   stream=media;video.srcObject=media;await video.play();
   if(v!==version)return;
   box.lastChild.remove();stage(video)
  }catch{
   if(v!==version)return;
   round();say('카메라를 열 수 없어요. 권한을 확인하거나 직접 보고 투표해요.');
   btn('다시 시도',wall);btn('그림만 보고 하기',()=>{round();stage(null)})
  }
  function stage(cam){
   const poses=[[25,25,35],[88,88,58],[25,88,40],[88,25,40],[145,25,62],[25,145,62],[145,145,25],[88,145,55]];
   let pose=rand(8),start=null;
   const info=say(p.name+' · 자세를 맞춰요'),c=el('canvas','',box,'photo'),x=c.getContext('2d');
   c.width=480;c.height=720;
   const mask=document.createElement('canvas');mask.width=480;mask.height=720;
   let m=mask.getContext('2d');
   let change=btn('다른 자세',()=>pose=(pose+1)%8);
   let begin=go('벽 출발 · 7초',()=>{start=now();begin.remove();change.remove()});
   function draw(){
    let t=start===null?0:Math.min(1,(now()-start)/7000);
    if(cam&&cam.readyState>=2){
     let w=cam.videoWidth,h=cam.videoHeight,r=Math.max(480/w,720/h);
     x.save();x.translate(240,360);x.scale(-r,r);x.drawImage(cam,-w/2,-h/2);x.restore()
    }else{x.fillStyle='#32201c';x.fillRect(0,0,480,720)}
    m.clearRect(0,0,480,720);m.save();m.translate(240,360);
    const scale=.48+.52*t*t;m.scale(scale,scale);
    m.fillStyle='#ae5925bf';m.fillRect(-240,-360,480,720);
    m.strokeStyle='#ffce78';m.lineWidth=6;m.strokeRect(-237,-357,474,714);
    for(let y=-300;y<360;y+=60){m.fillStyle='#52231366';m.fillRect(-240,y,480,4)}
    m.scale(2,2);m.lineCap='round';
    const [l,r,d]=poses[pose];
    function body(extra){
     function line(a,b,c,d,w){
      m.lineWidth=w+extra;m.beginPath();m.moveTo(a,b);m.lineTo(c,d);m.stroke()
     }
     line(0,-108,0,-105,50);line(0,-65,0,30,64);
     line(-18,-64,-95,l-150,32);line(18,-64,95,r-150,32);
     for(let side of [-1,1])line(14*side,26,d*side,143,38)
    }
    m.strokeStyle='#ffe098';body(6);m.globalCompositeOperation='destination-out';body(0);m.restore();
    x.drawImage(mask,0,0);
    if(start!==null)info.textContent=p.name+' · '+Math.ceil(7*(1-t))+'초';
    if(t===1){
     stopCamera();video.srcObject=null;tone();let yes=0,n=0;
     let g=group();
     function vote(pass){
      yes+=Number(pass);n++;
      if(n===count){
       let ok=yes>=count/2;
       c.width=0;finish(ok?'통과!':'부딪힘',ok?[]:[p],p.name+' · 통과 '+yes+'표 · 부딪힘 '+(n-yes)+'표');return
      }
      info.textContent=players[n].name+' 님의 투표'
     }
     info.textContent=players[0].name+' 님의 투표';
     btn('통과',()=>vote(true),g);btn('부딪힘',()=>vote(false),g);say('같은 표면 통과예요.');return false
    }
   }
   loop(draw)
  }
 })
}
function pirate(){
 round();let target=rand(18),turn=0,locked=false;
 const top=art(0),label=say(players[0].name+' · 칼을 꽂아요'),g=group('grid barrel');
 range(18).forEach(i=>btn(String(i+1),b=>{
  if(locked)return;
  b.disabled=true;b.textContent='';art(2,b);
  if(i===target){
   locked=true;top.remove();const doll=art(1);box.children[1].before(doll);doll.classList.add('jump');tone(160);
   label.textContent='펑! '+players[turn].name;after(1350,()=>caught([players[turn]]))
  }else{turn=(turn+1)%count;label.textContent=players[turn].name+' · 칼을 꽂아요'}
 },g))
}
function cups(){
 round();say('빨간 공을 따라가세요. 세 판 중 두 번 맞히면 성공! 도전자를 골라요.');
 people(p=>hand(p,1,0));
 function hand(p,n,score){
  round();say(p.name+' · '+n+' / 3 · 정답 '+score+'번');
  const label=say('공이 여기 있어요'),g=group('board'),ball=rand(3),pos=[0,1,2];
  let ready=false;
  const cups=pos.map(i=>{
   const b=btn('',()=>{
    if(!ready)return;ready=false;
    let right=i===ball;score+=Number(right);label.textContent=right?'정답!':'아쉬워요';show();
    go(n===3?'결과 보기':'다음 판',()=>n<3?hand(p,n+1,score):finish(score>=2?'성공!':'다음 기회에',score>=2?[]:[p],p.name+' · 3판 중 '+score+'번 정답'))
   },g,'cup');art(3,b);b.disabled=true;b.style.left=i*100/3+'%';b.setAttribute('aria-label','컵 '+(i+1));return b
  });
  function show(){cups[ball].firstChild.style.translate='0 -30px';return art(4,cups[ball])}
  const dot=show();
  go('섞기 시작',b=>{
   b.remove();dot.remove();cups[ball].firstChild.style.translate='';label.textContent='잘 따라가요!';
   let swaps=0;
   function swap(){
    let a=rand(3),b=(a+1+rand(2))%3;
    loop(ms=>{
     const t=Math.min(1,ms/[0,910,670,470][n]),u=(1-Math.cos(Math.PI*t))/2;
     for(const i of [a,b]){
      let j=i===a?b:a;
      cups[i].style.left=(pos[i]*(1-u)+pos[j]*u)*100/3+'%';
      cups[i].style.top=54+(i===a?1:-1)*51*Math.sin(t*Math.PI)+'px'
     }
     if(t===1){
      [pos[a],pos[b]]=[pos[b],pos[a]];
      if(++swaps<7)swap();
      else{ready=true;label.textContent='공이 든 컵을 누르세요';cups.forEach((c,i)=>{c.disabled=false;c.setAttribute('aria-label','왼쪽부터 '+(pos[i]+1)+'번째 컵')})}
      return false
     }
    })
   }
   after(450,swap)
  })
 }
}
function bomb(){
 round();art(6);say('주제에 맞는 낱말을 말하고 다음 사람에게 넘겨요.');big(pick('과일 나라 동물 영화 꽃 도시 운동 음식 직업 색깔 악기'.split(' ')));
 let i=rand(count),who=el('h2',players[i].name);
 go('시작',b=>{
  b.remove();let total=15000+rand(30001),tick=0,start=now();
  go('말했어요 · 넘기기',()=>{if(now()-start<total){i=(i+1)%count;who.textContent=players[i].name}});
  loop(t=>{
   if(t>=total){tone(95);caught([players[i]],'펑! 폭탄이 터졌어요.');return false}
   if(t>=tick){tone(850);tick=t+120+830*(1-t/total);box.querySelector('.art').style.scale=tick%2>1?'1.15':'1'}
  })
 })
}
const color=i=>'hsl('+i*137.5+' 68% 73%)';
function sense(){
 round();say('숫자를 외치며 자기 이름을 한 번 눌러요. 0.35초 안에 누르면 함께, 안 겹치면 마지막 사람이 걸려요.');
 let n=0,last=-Infinity,hit=[],done=false;
 const label=big('1');
 function check(){
  if(hit.length>1||n===count){done=true;caught(hit);return true}
 }
 people((p,b)=>{
  const t=now();if(done||b.disabled)return;
  if(t-last>350&&check())return;
  hit=t-last<=350?[...hit,p]:[p];last=t;b.disabled=true;b.textContent=++n+' · '+p.name;
  label.textContent=n===count?'끝':n+1
 }).forEach((b,i)=>{
  b.style.cssText='background:'+color(i)+';color:#28170e;touch-action:none';
  b.onpointerdown=e=>{e.preventDefault();b.click()};
  b.addEventListener('click',e=>{if(e.detail)e.stopImmediatePropagation()},true)
 });
 loop(()=>{if(now()-last>350&&check())return false})
}
function roulette(){
 round();say('한 사람씩 손가락 하나를 대고 모두 모이면 3초 동안 그대로 있어요.');
 const label=el('h2','0 / '+count),pad=group('pad'),touches=new Map();
 let start=null,chosen=false;
 function update(){
  start=touches.size===count?now():null;label.textContent=touches.size+' / '+count
 }
 function move(e){
  const dot=touches.get(e.pointerId);if(!dot||chosen)return;
  let rect=pad.getBoundingClientRect();dot.style.left=e.clientX-rect.left+'px';dot.style.top=e.clientY-rect.top+'px'
 }
 pad.onpointerdown=e=>{
  if(chosen||touches.size>=count)return;
  e.preventDefault();pad.setPointerCapture(e.pointerId);
  let d=el('div','',pad,'dot');d.style.background=color(touches.size);touches.set(e.pointerId,d);move(e);update()
 };
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(!chosen&&touches.has(e.pointerId)){touches.get(e.pointerId).remove();touches.delete(e.pointerId);update()}
 };
 loop(()=>{
  if(start===null)return;
  let left=3000-now()+start;label.textContent=Math.ceil(left/1000)+'초';
  if(left<=0){
   chosen=true;tone();const winner=pick([...touches.values()]);
   touches.forEach(d=>d.style.opacity=d===winner?1:.15);winner.style.boxShadow='0 0 0 12px gold';winner.textContent='⭐';
   label.textContent='별이 뜬 손가락! 이름을 눌러요';fallback.remove();people(p=>caught([p]));return false
  }
 });
 const fallback=btn('이름 돌림판으로 하기',wheel);
 if(!navigator.maxTouchPoints)wheel()
 function wheel(){
  round();say('위쪽 ▼ 표시가 가리키는 이름이 뽑혀요.');el('strong','▼');
  const c=el('canvas');c.width=c.height=680;c.style.width='min(100%,340px)';
  const x=c.getContext('2d'),step=Math.PI*2/count;
  function draw(angle){
   x.save();x.translate(340,340);x.rotate(angle-Math.PI/2);
   players.forEach((p,i)=>{
    x.fillStyle=color(i);x.beginPath();x.moveTo(0,0);x.arc(0,0,334,-step/2,step/2);x.fill();
    x.fillStyle='#26150e';x.font='bold 42px sans-serif';x.textAlign='center';x.fillText(p.name,200,14,242);x.rotate(step)
   });x.restore()
  }
  draw(0);go('돌리기',b=>{
   b.remove();let i=rand(count);
   loop(t=>{let u=Math.min(1,t/3600);draw((12*Math.PI-step*i)*(1-(1-u)**3));
    if(u===1){tone();after(850,()=>caught([players[i]]));return false}
   })
  })
 }
}
const questions='여행 계획을 잘 짤|길을 잘 찾을|사진을 잘 찍을|식물을 잘 키울|요리를 잘할|노래를 잘할|춤을 잘 출|선물을 잘 고를|동물을 잘 돌볼|맛집을 잘 찾을|그림을 잘 그릴|별자리를 많이 알|외국어를 빨리 배울|캠핑을 잘할|퀴즈를 잘 풀|책을 많이 읽을|운동을 꾸준히 할|친구 생일을 잘 기억할|악기를 잘 다룰|시를 잘 쓸|바다를 좋아할|아침에 일찍 일어날|커피를 잘 내릴|정원을 예쁘게 꾸밀|빵을 잘 구울|퍼즐을 잘 맞힐|응원을 잘할|새로운 취미가 많을|영화를 많이 볼|다른 사람 이야기를 잘 들어 줄|꽃 이름을 많이 알|여행 가방을 잘 쌀'.split('|');
function imageGame(){
 round();say('셋에 한 사람을 가리켜요. 동점이면 그중에서 다시 투표해요.');
 el('div','이 중에 가장 '+pick(questions)+' 것 같은 사람?',box,'ticket');
 btn('다른 질문',imageGame);
 go('다 같이 시작',b=>{
  b.previousElementSibling.remove();b.remove();let label=big('하나'),n=0;
  loop(t=>{
   if(t>=(n+1)*950){tone();label.textContent=['둘','셋!','가장 많이 뽑힌 사람은?'][n++];
    if(n===3){people(p=>caught([p]));return false}
   }
  })
 })
}
function quiz(){
 const deck=shuffle(['ㅅㄱ 과일 사과','ㄱㅈ 채소 감자','ㅂㄱ 동물 불곰','ㄱㅂ 물건 가방','ㅅㅈ 동물 사자','ㅍㄷ 과일 포도','ㅂㅅ 도시 부산','ㅇㅈ 과일 유자','ㅎㅁ 동물 하마','ㄱㅊ 음식 김치','ㅅㅌ 물건 식탁','ㅊㄱ 운동 축구','ㄷㅂ 음식 두부','ㅁㅈ 물건 모자']);
 let left=players.slice(),order=[],i=0;
 function ask(){
  round();say('먼저 두 글자 정답을 말한 사람을 눌러요. 남은 사람끼리 다음 문제를 풀어요.');
  const [q,topic,answer]=deck[i++%deck.length].split(' ');
  el('h2',topic);big(q);
  people(p=>{
   order.push(p.name);left=left.filter(v=>v!==p);
   if(left.length===1)caught(left,'정답 순서 · '+order.join(' → '));else ask()
  },left);
  btn('정답 예시 보기',b=>b.textContent=answer);btn('문제 바꾸기',ask)
 }
 ask()
}
function ten(){
 const scores=[];
 function turn(){
  round();let p=players[scores.length];say(p.name+' · 눈을 감고 같은 자리를 다시 눌러요.');
  const label=big('10.00초');
  let start;
  const b=go('시작',()=>{
   if(start===undefined){start=now();b.textContent='멈추기';label.textContent='•••';return}
   let value=Math.round((now()-start)/10);
   scores.push({p,value,diff:Math.abs(value-1000)});
   label.textContent=(value/100).toFixed(2)+'초';b.remove();
   if(scores.length<count)go('다음 사람',turn);
   else go('결과 보기',()=>{
    let max=Math.max(...scores.map(s=>s.diff));
    caught(scores.filter(s=>s.diff===max).map(s=>s.p),scores.map(s=>s.p.name+' · '+(s.value/100).toFixed(2)+'초').join('\n'))
   })
  });b.style.minHeight='120px'
 }
 turn()
}
setup();
`
