// 마을: 큰 지도에서 가고 싶은 곳을 누르면 내 동물이 걸어간다. 아이템샵·공원·동물병원이 여기 있다.
;(()=>{
const I=globalThis.Items,V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
const el=(t,text,cls)=>{const n=document.createElement(t);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const pic=(src,cls,alt='',late)=>{const i=el('img',null,cls);i.alt=alt;if(late)i.loading='lazy';i.src=src+tag;return i}
const num=n=>(n||0).toLocaleString('ko-KR')
let t,timer,last=''
const R=()=>globalThis.Rooms
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await t.run(fn)}finally{b.disabled=false}};return b}
const look=()=>t.look(t.pet())
// 지도 위 자리(그림의 비율)와 여는 곳
const spots={home:['우리 집',.165,.79,'#home'],school:['학교',.143,.27,'#memory'],park:['공원',.5,.6,'#park'],clinic:['동물병원',.83,.29,'#clinic'],shop:['아이템샵',.828,.515,'#shop'],play:['놀이공원',.8,.795,'#games'],gas:['주유소 · 운전',.39,.84,'drive'],station:['기차역',.553,.135,'']}
let at='home'
function map(box){
 const night=t.night(),key='map'+night+look()+Wear.key(look())
 if(box.dataset.key===key)return
 box.dataset.key=key
 const wide=el('div',null,'mapWide'),p=Film.picture(look(),'roam'),who=el('span',null,'townPet'),flip=el('span',null,'flip')
 wide.append(pic('img/map_'+(night?'night':'day')+'.webp','mapPic','우리 마을 지도'))
 if(p){const i=p.node?p.node():pic(p.src);i.alt='';flip.append(i);Wear.cover(i,flip,look(),'roam');who.append(flip)}
 const stand=k=>{who.style.left=spots[k][1]*100+'%';who.style.top=spots[k][2]*100+11+'%'};stand(at)
 for(const [k,[name,x,y,go]] of Object.entries(spots)){
  const b=btn(name,()=>{
   if(!go)return t.notice('다른 마을로 가는 기차는 아직 준비하고 있어요.')
   flip.style.transform=x<spots[at][1]?'scaleX(-1)':'';const far=Math.hypot(x-spots[at][1],y-spots[at][2]);at=k;stand(k)
   setTimeout(()=>{if(box.isConnected&&!box.closest('main').hidden){if(go==='drive')globalThis.Games?.open('drive');else location.hash=go}},far<.02?0:t.calm()?0:1150)
  },'pin '+k)
  b.style.left=x*100+'%';b.style.top=y*100+'%';wide.append(b)
 }
 wide.append(who);box.replaceChildren(wide)
 requestAnimationFrame(()=>{box.scrollLeft=wide.clientWidth*spots[at][1]-box.clientWidth/2})
}
// 아이템샵
let tab='hat',trying=null,only=''
const say={food:'오늘 막 만든 간식이에요. 냄새 좋죠?',hat:'써 보는 건 공짜예요!',neck:'목에 걸면 반짝반짝해요.',back:'날개를 달면 인기 최고예요.',bed:'우리 방에 먼저 놓아 봐요!',deco:'방에 놓으면 분위기가 달라져요.',home:'우리 집 부엌과 욕실을 채워 봐요!',toy:'같이 놀 장난감이에요!',gear:'차에 달면 더 잘 달려요.',theme:'집을 통째로 바꿔 드려요!',car:'진짜 차 값 10만 원이 1 크레딧이에요. 앉아 보세요!',song:'먼저 들어 보고 골라요.',help:'바쁠 땐 제가 밥을 챙겨 드릴게요.',adopt:'가족을 기다리는 친구들이에요.'}
function shop(box){
 const s=t.data(),c=s.credit||{},own=s.items||{},bag=s.bag||{},p=t.pet(),worn=s.wear?.[p.id]||{},room0=s.room||{}
 const sig=JSON.stringify([c,own,bag,worn,room0,s.car,s.gear,p.fed,tab,tab==='food'&&I.crave(t.now(),Date.now(),s.craved)?.id,trying,only,p.id,look(),(s.family||[]).length]);if(box.dataset.key===sig)return
 const keep=box.dataset.key&&box.querySelector('.goods')?.dataset.tab===tab&&(box.querySelector('.tabs')?.scrollLeft??false);box.dataset.key=sig
 const it=trying&&I.of(trying),dress=it&&I.wears.includes(it.slot),ride=it?.kind==='car',place=it&&!dress&&!ride,strip=box.querySelector('.tryStrip')?.scrollLeft||0
 const face=el('div',null,'face shopFace'+(dress?' fitting':place?' placing':ride?' riding':'')),stage=el('div',null,'spotPet')
 const wear=dress?{...worn,[it.slot]:trying}:worn
 if(place)room(face,['home','toy','gear'].includes(it.kind)?{theme:room0.theme,show:trying}:{...room0,[it.slot]:trying})
 Wear.with(wear,()=>{const q=Film.picture(look(),'idle');if(q){const i=q.node?q.node():pic(q.src);i.alt='';stage.append(i);Wear.cover(i,stage,look(),'idle')}})
 if(ride)seat(face,it,stage)
 if(dress)move(stage,wear)
 const wal=el('div',null,'purse');wal.append(el('i',null,'coin'),el('b',num(c.n)),el('span','크레딧'))
 face.append(el('p',dress?it.name+', 어때요?':ride?it.name+', 타 보니 어때요?':place?it.kind==='gear'?it.name+', '+(it.zip?'더 힘차게 달려요!':it.grip>1.2?'미끄러지지 않아요!':'기름을 아껴 줘요!'):it.kind==='theme'?it.name+', 이런 집이 돼요!':it.name+', 우리 방에 놓으면 이래요!':say[tab],'bubble clerk'),...ride?[]:[stage],wal)
 if(it){const bar=el('div',null,'tryBar'),not=()=>{trying=null;shop(box)},rest=Object.values(I.all).filter(i=>i.kind===it.kind&&!own[i.id]),step=n=>()=>{trying=rest[(rest.indexOf(it)+n+rest.length)%rest.length].id;shop(box)}
  const turn=(mark,name,n)=>{const b=btn(mark,step(n),'turn');b.setAttribute('aria-label',name);return b}
  bar.append(...rest.length>1?[turn('‹','앞 물건 보기',-1)]:[],btn('그만 보기',not),btn('사기 · '+it.price,()=>ask(it),'primary'),...rest.length>1?[turn('›','다음 물건 보기',1)]:[]);face.append(thumbs(rest,it),bar);document.body.classList.add('tryingOn')}else document.body.classList.remove('tryingOn')
 const ask=it=>t.ask(it.name+' 살까요?',it.price+' 크레딧이에요. 지금 '+num(c.n)+' 크레딧이 있어요.','사기',buy({op:'buy',id:it.id},it.kind==='theme'?'집을 새로 꾸몄어요! 집에 가서 보세요.':I.wears.includes(it.slot)?'샀어요! 바로 입혔어요.':it.kind==='car'?'샀어요! 마을 드라이브에서 이 차를 몰아요.':it.kind==='song'?'샀어요! 숲속 피아노에서 칠 수 있어요.':'샀어요! 집에 놓아두었어요.'))
 const tabs=el('div',null,'tabs');for(const [k,name] of [...Object.entries(I.kinds),['adopt','친구 입양']]){const b=btn(name,()=>{tab=k;trying=null;only='';shop(box)});b.setAttribute('aria-pressed',String(k===tab));tabs.append(b)}
 const list=el('div',null,'goods');list.dataset.tab=tab
 const buy=(body,done)=>async()=>{await t.save('shop',body);trying=null;done&&t.notice(done);shop(box)}
 if(tab==='adopt'){
  const have=[p,...(s.family||[])].filter(x=>!x.passed).map(x=>x.species),left=Object.entries(t.species).filter(([k])=>!have.includes(k))
  for(const [k,name] of left){const card=el('article');card.append(pic('img/char_'+k+'.png'),el('strong',name),el('span','입양비 '+I.ADOPT,'price'),btn('입양하기',()=>t.ask(name+' 입양할까요?','입양비 '+I.ADOPT+' 크레딧을 내고 오늘부터 한 식구가 돼요.','입양하기',async()=>{await t.save('bring',{species:[k]});t.notice('새 식구가 왔어요! 아이들 화면에서 만나요.');shop(box)}),'primary'));list.append(card)}
  if(!left.length)list.append(el('p','모든 친구가 이미 우리 식구예요.'))
 }else{
 const all=Object.values(I.all).filter(i=>i.kind===tab),mine=i=>tab==='food'?bag[i.id]:own[i.id],can=i=>!mine(i)&&i.price<=(c.n||0)
 const pick={'':['모두',all],can:['살 수 있는 것',all.filter(can)],mine:['가진 것',all.filter(mine)]}
 if(all.length>6){const f=el('div',null,'picks');for(const [k,[name,l]] of Object.entries(pick)){const b=btn(name+' '+l.length,()=>{only=k;shop(box)});b.setAttribute('aria-pressed',String(k===only));f.append(b)}list.append(f)}
 const wish=tab==='food'&&I.crave(t.now(),Date.now(),s.craved),shown=[...(pick[only]||pick[''])[1]].sort((a,b)=>(b.id===wish?.id)-(a.id===wish?.id));if(!shown.length)list.append(el('p',only==='mine'?'아직 없어요. 마음에 드는 걸 골라 봐요.':'게임으로 크레딧을 모으면 살 수 있어요.'))
 for(const it of shown){
  const card=el('article',null,it.id===trying?'trying':''),has=own[it.id],on=worn[it.slot]===it.id||room0[it.slot]===it.id||s.car===it.id||s.gear?.[it.slot]===it.id,n=bag[it.id]||0,isWear=I.wears.includes(it.slot)
  card.append(pic(it.kind==='help'?'img/spot_clerk.webp':it.kind==='theme'?'img/room_'+it.id+'.webp':I.img(it.id),it.kind==='theme'||it.kind==='help'||it.kind==='car'?'wideGood':'','',true),el('strong',it.name))
  if(wish&&wish.id===it.id){card.classList.add('wished');card.append(el('span','지금 먹고 싶대요!','wishTag'))}
  card.append(el('span',it.kind==='food'&&n?it.price+' 크레딧 · 가방에 '+n+'개':has?on?isWear?'입고 있어요':it.kind==='car'?'지금 타는 차예요':it.kind==='gear'?'차에 달려 있어요':'놓아두었어요':'가지고 있어요':num(it.price)+' 크레딧','price'+(has?' has':'')))
  const row=el('div',null,'row')
  if(it.kind==='food'){row.append(btn('사기',buy({op:'buy',id:it.id}),n?'':'primary'));if(n)row.append(btn('먹이기',async()=>{const want=t.wants(it);await t.save('shop',{op:'feed',id:it.id});t.ate(it,want)},'primary'))}
  else if(it.kind==='help')row.append(btn('맡기기',()=>t.ask(it.name,'점원이 '+(it.days===1?'하루':'사흘')+' 동안 우리 집 아이들 밥을 챙겨 줘요. '+it.price+' 크레딧이에요. 놀아 주고 씻기는 일은 직접 해 주세요.','맡기기',buy({op:'buy',id:it.id},'점원이 밥을 챙겨 줄 거예요.')),'primary'))
  else if(it.kind==='song'){row.append(btn('들어 보기',()=>globalThis.Games?.hum(Games.list.get('piano').logic.songs.find(q=>q[2]===it.id)[1])));if(has)row.append(btn('피아노 치기',()=>globalThis.Games?.open('piano'),'primary'));else row.append(btn('사기',()=>ask(it),'primary'))}
  else if(has&&it.kind==='car')row.append(btn(on?'빨간 차로':'이 차 타기',buy({op:'use',id:it.id,on:!on}),on?'':'primary'))
  else if(has&&it.kind==='gear')row.append(btn(on?'떼기':'차에 달기',buy({op:'use',id:it.id,on:!on}),on?'':'primary'))
  else if(has)row.append(btn(isWear?on?'벗기':'입히기':on?'치우기':'놓기',buy({op:'use',id:it.id,on:!on}),on?'':'primary'))
  else row.append(btn(isWear?'입어 보기':it.kind==='theme'?'살아 보기':it.kind==='car'?'타 보기':it.kind==='gear'?'자세히 보기':'놓아 보기',()=>{trying=it.id;shop(box)}),btn('사기',()=>ask(it),'primary'))
  card.append(row);list.append(card)
 }}
 const got=c.day===t.today()?c.got:0,most=c.max||200,foot=el('p','오늘 게임으로 모은 크레딧 '+got+' / '+most+'. 크레딧은 돈으로 사지 않아요.','quiet')
 if(p.fed>Date.now()&&tab==='help')list.prepend(el('p',t.clock(p.fed)+'까지 점원이 밥을 챙겨 주고 있어요.','fedNow'))
 {const more=el('div',null,'row');more.append(btn('🃏 카드를 크레딧으로 바꾸기',()=>R().album()),btn('🏠 방 둘러보고 꾸미기',()=>R().room()),walkBack());box.replaceChildren(face,tabs,list,foot,more)};{const now=face.querySelector('.tryStrip');if(now){now.scrollLeft=strip;const on=now.querySelector('.on');if(on&&(on.offsetLeft<strip||on.offsetLeft+on.offsetWidth>strip+now.clientWidth))now.scrollLeft=on.offsetLeft-now.clientWidth/2+on.offsetWidth/2}}if(keep!==false&&keep!=null)tabs.scrollLeft=keep;else tabs.querySelector('[aria-pressed=true]')?.scrollIntoView?.({inline:'center',block:'nearest'})
}
// 아래에 늘어놓은 같은 종류: 누르면 바로 갈아입는다.
function thumbs(list,it){const d=el('div',null,'tryStrip');for(const i of list){const b=btn('',()=>{trying=i.id;shop(document.querySelector('#shop .townBox'))},i.id===it.id?'on':'');b.setAttribute('aria-label',i.name);b.append(pic(i.kind==='theme'?'img/room_'+i.id+'.webp':I.img(i.id),'','',true));d.append(b)}return d}
// 입고 움직여 본다: 잠깐 서 있다가 좋아하는 몸짓을 한 번 한다.
let showing
function move(stage,wear){
 clearTimeout(showing);if(t.calm())return
 const act=(name,next)=>{if(!stage.isConnected)return;const q=Film.picture(look(),name);if(!q)return;Wear.with(wear,()=>{const i=q.node?q.node():pic(q.src),old=[...stage.children];i.alt='';i.style.visibility='hidden';stage.append(i);Wear.cover(i,stage,look(),name);const go=()=>{for(const o of old)if(!o.classList.contains('wears'))o.remove();i.style.visibility=''};if(q.node)go();else i.onload=go});if(next)showing=setTimeout(next,(q.time||3000)+200)}
 showing=setTimeout(()=>act('love',()=>act('idle')),1500)
}
// 차에 앉히기: 좌석 뒤 차체가 동물 아래를 가린다.
function seat(face,c,stage){
 const box_=el('div',null,'rideCar');box_.style.setProperty('--r',c.r);const cut=pic(I.img(c.id),'rideBack');cut.style.clipPath='inset('+c.seat*100+'% 0 0 0)'
 stage.style.bottom=(1-c.seat)*100-25+'%';box_.append(pic(I.img(c.id)),stage,cut);face.append(box_)
}
function walkBack(){const a=el('a','마을로','call');a.href='#town';return a}
// 공원: 초대한 식구와 친구만 만난다.
const cups={coffee:'#7b4a2b',cocoa:'#5a3324',juice:'#ffa52e'},snack={cookie:'cookie',lunch:'lunch',cake:'cake'}
const treat=k=>{if(snack[k])return pic('img/item_'+snack[k]+'.webp','treat');const c=el('i',null,'cup');c.style.setProperty('--c',cups[k]||'#7b4a2b');return c}
// 공원과 하트 화면이 같이 쓰는 이야기 칸
function talkBox(d,after){
 const box=el('div',null,'talkbox parkTalk')
 box.append(...(d.talk.length?d.talk.map(m=>{const p=el('p',m.treat?'':m.text,(m.me?'mine':'')+(m.treat?' gift':''));p.prepend(el('small',m.me?'나':m.name+(m.pet?' · '+m.pet:'')));if(m.treat)p.append(treat(m.treat),el('span',' '+d.menu[m.treat][0]+' 한턱!'));return p}):[el('p','아직 나눈 이야기가 없어요. 먼저 인사해 볼까요?','none')]))
 const f=el('form'),i=el('input'),b=el('button','보내기','primary');i.maxLength=200;i.required=true;i.placeholder='하고 싶은 말';i.setAttribute('aria-label','하고 싶은 말')
 f.append(i,b);f.onsubmit=e=>{e.preventDefault();const text=i.value.trim();if(!text||b.disabled)return;b.disabled=true;t.run(async()=>{try{const r=await t.api('park',{op:'say',text});i.value='';after(r)}finally{b.disabled=false}})}
 const wrap=el('div',null,'parkSay');wrap.append(box,f);setTimeout(()=>{box.scrollTop=box.scrollHeight});return {wrap,input:i}
}
const calling=(to,label)=>btn(label,async()=>{const r=await t.api('park',{op:'call',to});t.notice(r.sent?'식구들 휴대폰으로 불렀어요.':'알림을 켠 식구가 아직 없어요. 직접 불러 주세요.')})
let typed=''
function park(box,d){
 const sig=JSON.stringify([d.players,d.talk.map(m=>m.id)]);if(box.dataset.key===sig)return
 typed=box.querySelector('input')?.value||'';const focus=document.activeElement===box.querySelector('input');box.dataset.key=sig
 const face=el('div',null,'face parkFace'),n=d.players.length
 d.players.forEach((p,i)=>{
  const seat=el('span',null,'guest'),lookP=Grow.look(p.species,p.stage),back=n>3&&i%2
  seat.style.left=(n===1?50:n===2?30+40*i:14+72*i/(n-1))+'%';seat.style.bottom=(back?27:9)+'%';seat.style.zIndex=back?1:2;seat.style.setProperty('--h',(back?.8:1)*(n>5?.75:1))
  Wear.with(p.wear||{},()=>{const q=Film.picture(lookP,'idle')||{src:'img/char_'+p.species+'.png'},im=q.node?q.node():pic(q.src),hold=el('span',null,'pet');im.alt='';hold.append(im);Wear.cover(im,hold,lookP,'idle');seat.append(hold)})
  if(p.cup)seat.append(treat(p.cup));seat.append(el('b',p.pet+(p.me?' (나)':' · '+p.name)));face.append(seat)
 })
 const menu=el('div',null,'menu');for(const [k,[name,price]] of Object.entries(d.menu)){const b=btn('',async()=>{const r=await t.save('park',{op:'menu',item:k});park(box,r)});b.append(treat(k),el('span',name),el('small',num(price)+' 크레딧'));menu.append(b)}
 const talk=talkBox(d,r=>park(box,r)),row=el('div',null,'row');row.append(calling('park','식구 부르기'),...R()?.strolled()?[]:[btn('🌿 오늘의 산책 · 카드 줍기',()=>R().stroll(),'primary')],walkBack())
 box.replaceChildren(face,el('p',n>1?'모두 '+n+'명이 공원에 있어요.':'지금은 혼자예요. 식구를 불러 볼까요?','told'),talk.wrap,el('h2','모두에게 한턱내기'),menu,row,el('p','초대한 식구와 친구만 들어올 수 있어요. 이야기는 사흘 뒤 지워지고, 공원에 오는 사람은 모두 볼 수 있어요.','quiet'))
 talk.input.value=typed;if(focus)talk.input.focus()
}
// 동물병원
function clinic(box){
 const p=t.now(),s=t.data(),sig=JSON.stringify([...['food','energy','hygiene','fun','love'].map(k=>Math.round(p[k])),p.rest,p.id,s.vitamin,s.credit?.n,look(),R()?.due()]);if(box.dataset.key===sig)return
 box.dataset.key=sig
 const ill=R()?.due()||{},face=el('div',null,'face clinicFace'),stage=el('div',null,'spotPet'),names={food:['먹이','밥을 챙겨 주세요.'],energy:['체력','푹 재워 주세요.'],hygiene:['청결','씻겨 주세요.'],fun:['재미','같이 놀아 주세요.'],love:['사랑','쓰다듬어 주세요.']}
 const q=Film.picture(look(),p.rest?'sleep':'idle');if(q){const i=q.node?q.node():pic(q.src);i.alt='';stage.append(i);Wear.cover(i,stage,look(),'idle')}
 const low=Object.keys(names).sort((a,b)=>p[a]-p[b]),bad=low.filter(k=>p[k]<45)
 face.append(el('p',ill.ill&&!p.rest?p.name+', '+globalThis.Life.ILL[ill.ill]+'. 진찰받고 나아요.':p.rest?p.name+', 오래 배가 고파서 기운이 빠졌어요. '+t.clock(p.rest)+'에 집에 가요.':bad.length?names[bad[0]][0]+' 점수가 낮아요. '+names[bad[0]][1]:'아주 건강해요! 이대로만 지내요.','bubble clerk'),stage)
 const bars=el('div',null,'check');for(const [k,[name]] of Object.entries(names)){const l=el('label',name),m=el('meter');m.max=100;m.low=45;m.high=70;m.optimum=100;m.value=p[k];l.append(m,el('b',p[k]>=70?'좋아요':p[k]>=45?'보통':'살펴봐요'));bars.append(l)}
 const row=el('div',null,'row'),did=s.vitamin===t.today(),give=(op,line)=>async()=>{await t.save('clinic',{op});t.notice(line);clinic(box)}
 if(p.rest)row.append(btn('따뜻한 죽 먹이기 · 15',give('porridge','한 시간 빨리 나아요.'),'primary'));else{const b=btn(did?'오늘 영양제는 먹었어요':'영양제 먹이기 · 20',give('vitamin','기운이 번쩍! 다섯 가지가 모두 올랐어요.'),'primary');b.disabled=did;row.append(b)}
 if(ill.ill)row.prepend(btn('🩺 진찰받기',R().exam,'primary'));else if(ill.check)row.prepend(btn('🩺 이달의 건강 검진',R().checkup,'primary'))
 row.append(walkBack());box.replaceChildren(face,el('h2',p.name+'의 건강 검사'),bars,row,el('p','지금 '+num(s.credit?.n)+' 크레딧이 있어요.','quiet'))
}
function stop(){if(last==='park')t.api('park',{op:'leave'}).catch(()=>{});clearInterval(timer);timer=0;last='';trying=null;clearTimeout(showing);document.body.classList.remove('tryingOn')}
// 방에 놓은 것과 집 고치기
function room(scene,r={}){
 const sig=JSON.stringify(r);if(scene.dataset.room===sig)return
 scene.dataset.room=sig;scene.querySelector('.fur')?.remove()
 if(r.theme)scene.style.setProperty('--room','url('+new URL('img/room_'+r.theme+'.webp',document.baseURI)+tag+')');else scene.style.removeProperty('--room')
 const box=el('div',null,'fur');box.setAttribute('aria-hidden','true')
 // 침대를 사기 전에는 지푸라기 잠자리에서 잔다.
 if(!r.bed&&!r.show)box.append(pic('img/item_straw_bed.webp','f-bed i-straw'))
 for(const slot of ['hang','wall','rug','left','right','bed','show'])if(r[slot]&&I.of(r[slot]))box.append(pic(I.img(r[slot]),'f-'+slot+' i-'+r[slot]))
 if(box.children.length)scene.prepend(box)
}
globalThis.Town={room,talkBox,calling,connect(x){t=x},
 open(id){
  const box=document.querySelector('#'+id+' .townBox')
  if(last!==id){if(last)stop();last=id;delete box.dataset.key
   if(id==='park'){t.run(async()=>park(box,await t.api('park',{op:'enter'})));timer=setInterval(()=>{if(!document.hidden&&last==='park')t.run(async()=>{const d=await t.api('park');if(last!=='park')return;park(box,d.in?d:await t.api('park',{op:'enter'}))})},4000)}}
  if(id==='town'){map(box);const m=document.querySelector('#townMore');if(m)R()?.town(m)};if(id==='shop')shop(box);if(id==='clinic')clinic(box)
 },
 close(){if(last)stop()},
 tab(k){tab=k;trying=null;only=''},get trying(){return !!trying}}
})()
