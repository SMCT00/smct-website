// 영상으로 찍은 동물을 화면에 보여 준다: 평소엔 쉬고, 말할 때 말하고, 돌보면 그 동작을 한 번 한다.
;(()=>{
// 홈페이지에 올릴 때 붙는 판 번호. 그림을 바꾸면 휴대폰에 남은 옛 그림 대신 새 그림을 받는다.
const V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
let list={},poses={},sleeping=false,sulking=false,acting='',until=0,seen=0
const boxes=new Set()
const load=f=>fetch('img/'+f+'/list.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
const ready=Promise.all([load('film'),load('pose'),globalThis.Grow?.ready]).then(([a,b])=>{list=a||{};poses=b||{};grown()})
// 자란 모습은 'dog_teen' 같은 이름으로 같은 표에 넣는다. 걷기만 옆모습 영상이고 나머지는 사진 한 장을 그 자리에서 움직인다.
const rides=s=>s.endsWith('_myth')
function grown(){
 for(const look of globalThis.Grow?.looks||[]){
  const m=Grow.meta(look),base=list[look.split('_')[0]];if(!base)continue
  const f=list[look]={};for(const n of Grow.acts){const g=Grow.size(look,n);f[n]=[g.ratio,g.time]}
  if(rides(look)){f.roam=[Grow.size(look,'ride').ratio,2000,.45];continue}
  if(base.roam)f.roam=[base.roam[0]*m.g*m.high,base.roam[1],base.roam[2]]
 }
}
const live=(s,name)=>(name!=='roam'||rides(s))&&globalThis.Grow?.ok&&!!Grow.meta(s)
// 동작 하나를 보여 줄 그림을 만든다: 자란 모습은 그 자리에서 그리고, 아기와 걷는 모습은 영상이다.
const source=(s,name)=>{const m=globalThis.Grow?.meta(s),k=s.split('_')[0];return m?name==='roam'&&!rides(s)?(m.roam?'img/grow/'+k+'_'+m.roam+'_roam.webp':'img/film/'+k+'_roam.webp'):'img/grow/'+s+'.webp':'img/film/'+s+'_'+name+'.webp'}
function shot(s,name,again){
 if(live(s,name))return Grow.canvas(s,name==='roam'?'ride':name)
 const img=document.createElement('img');img.alt='';img.draggable=false;setTimeout(()=>{img.src=source(s,name)+(again||tag)});return img
}
const still=s=>!list[s]?.idle&&!!poses[s]
const has=s=>!!list[s]?.idle||still(s)
// 동작 하나의 그림: 영상이 있으면 영상, 없으면 그려 둔 모습. 높이는 선 키를 1로 본 비율이다.
function picture(s,name){
 if(name!=='char'&&list[s]?.[name])return {src:source(s,name)+tag+(live(s,name)?'#'+name:''),node:()=>shot(s,name),ratio:list[s][name][0],time:list[s][name][1],speed:list[s][name][2]}
 if(poses[s]?.[name])return {src:'img/pose/'+s+'_'+name+'.webp',ratio:poses[s][name]}
 return null
}
// 집에서는 처음 찍은 진짜 영상만 쓴다(2027-01-01 대표님: 표정·행동이 바뀔 때 옛날 것이 좋다).
// 아기의 삐진 그림과 개인기는 사진 한 장을 움직인 것이라 다른 아이처럼 보여 집에서는 쓰지 않는다. 게임에서만 쓴다.
const real=(s,n)=>s.includes('_')||!/^(sulk|show\d*)$/.test(n)
const alias={doze:'sleep',snack:'eat',tickle:'love'}
function posed(b,name){
 if(b.name===name)return
 b.name=name
 const on=name!=='idle'&&name!=='talk',p=on&&picture(b.species,name)
 b.base.style.opacity=p?0:1;b.act.style.opacity=p?1:0
 if(p){b.act.style.height=p.ratio*b.tall+'%';if(b.act.getAttribute('src')!==p.src)b.act.src=p.src;b.act.className='film still '+name}
}
// 산책: 마당으로 나가 옆모습으로 걸어갔다가 돌아온다. 발이 미끄러져 보이지 않게 걷는 빠르기에 맞춰 풍경을 움직인다.
const OUT=10400
let place=''
function outing(b,img){
 const room=b.box.closest('#scene');if(!room)return
 if(place)room.style.setProperty('--spot','url('+new URL('img/place_'+place+'.webp',document.baseURI)+')');else room.style.removeProperty('--spot')
 room.dataset.spot=place
 const h=room.clientHeight,w=room.clientWidth,roam=list[b.species].roam,far=(roam[2]||.4)*.9*img.clientHeight/roam[0]*OUT/2000*.92
 const go=Math.max(0,Math.min(w*.17,far*.3,(w*1.06-img.clientWidth)/2)),pan=Math.min(Math.max(0,Math.max(w,h*1.5)*1.06-w),far-2*go)
 room.style.setProperty('--go',go+'px');room.style.setProperty('--pan',pan/2+'px');room.style.setProperty('--out',OUT+'ms');room.classList.remove('outing');void room.offsetWidth;room.classList.add('outing')
}
function put(b,name){
 const [tall,time]=name==='stroll'?[list[b.species].roam[0]*(b.species.startsWith('snake')?1:1.3),OUT]:list[b.species][name],img=shot(b.species,name==='stroll'?'roam':name,['idle','talk','sleep','sulk','stroll'].includes(name)?tag:(V?tag+'&':'?')+ ++seen)
 img.classList.add('film');img.style.height=tall*b.tall+'%'
 b.name=name
 img.onload=()=>{
  if(b.name!==name||!b.box.isConnected){img.remove();return}
  if(name==='stroll'){outing(b,img);img.classList.add('stroll')}
  const old=[...b.box.querySelectorAll('.film')].filter(i=>i!==img)
  img.style.opacity=1
  setTimeout(()=>old.forEach(i=>i.remove()),240)
  if(name===acting)until=performance.now()+time-(name==='stroll'?0:120)
 }
 img.onerror=()=>{img.remove();if(name===acting)acting='';if(b.species.includes('_')&&(b.fails=(b.fails||0)+1)<4)b.name=''}
 b.box.append(img);globalThis.Wear?.cover(img,b.box,b.species,name==='stroll'?'roam':name)
}
function tick(){
 if(acting&&performance.now()>until)acting=''
 for(const b of boxes){
  if(!b.box.isConnected){if(b.lived)boxes.delete(b);continue}
  b.lived=true
  if(b.base){posed(b,acting&&poses[b.species][acting]?acting:sleeping&&poses[b.species].sleep?'sleep':'idle');continue}
  const f=list[b.species],want=acting&&(f[acting]||acting==='stroll'&&f.roam)?acting:sleeping?(f.sleep?'sleep':'idle'):globalThis.Face?.active&&f.talk?'talk':sulking&&f.sulk&&real(b.species,'sulk')?'sulk':'idle'
  if(b.name!==want){if(b.name==='stroll')b.box.closest('#scene')?.classList.remove('outing');put(b,want)}
 }
}
setInterval(()=>{if(!document.hidden)tick()},120)
// 이름들 가운데 영상이 있는 첫 동작을 한 번 보여 준다(eat, eat2 …처럼 여러 개면 그때그때 고른다).
function play(species,names){
 // 자는 동안에는 쓰다듬어도 일어나지 않고 그대로 잔다.
 if(sleeping&&names[0]!=='doze')return true
 if(still(species)){
  const n=names.map(n=>alias[n]||n).find(n=>poses[species][n])
  if(!n)return false
  acting=n;until=performance.now()+4200;tick();return true
 }
 if(names[0]==='show'&&!real(species,'show'))names=Math.random()<.5?['love']:['ball','love']
 for(const n of names){
  if(n==='stroll'&&list[species]?.roam&&document.querySelector('#touch .art.live')){
   acting=n;until=performance.now()+OUT+3000
   for(const b of boxes)if(b.name===n)b.name=''
   tick();return true
  }
  const found=Object.keys(list[species]||{}).filter(k=>k.replace(/\d+$/,'')===n)
  if(!found.length)continue
  acting=found[Math.floor(Math.random()*found.length)];until=performance.now()+9000
  for(const b of boxes)if(b.name===acting)b.name=''
  tick();return true
 }
 return false
}
// 입체로 돌기: 옆으로 돌아서는 순간 그림을 바꾸고 다시 펼친다.
function turn(flip,next,swap){
 const side=s=>s.includes('-1')?-1:1,a=side(flip.style.transform),b=side(next),at=(s,r)=>({transform:'perspective(520px) scaleX('+s+') rotateY('+r+'deg)'})
 if(!flip.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){flip.style.transform=next;swap();return}
 clearTimeout(flip.turning);flip.animate([at(a,0),at(a,80)],{duration:170,easing:'ease-in',fill:'forwards'})
 flip.turning=setTimeout(()=>{for(const x of flip.getAnimations())x.cancel();flip.style.transform=next;swap();flip.animate([at(b,-80),{...at(b,9),offset:.75},at(b,0)],{duration:300,easing:'ease-out'})},165)
}
const acts={feed:['eat'],간식:['snack','eat'],play:['ball','love'],간지럼:['tickle','love'],산책:['stroll','walk'],개인기:['show','love'],wash:['wash','love'],clean:['love'],pet:['love']}
globalThis.Film={turn,ready,has,play,picture,real,length:(s,n)=>list[s]?.[n]?.[1],
 busy:()=>!!acting,sulky:()=>sulking&&!sleeping,
 sulk(on){sulking=!!on},
 care:(species,k,type)=>k==='sleep'||play(species,acts[type]||acts[k]||[]),
 // 산책 갈 곳을 정한다. 빈칸이면 우리 집 마당이다.
 go(p){place=p||''},
 // 심심할 때 스스로 개인기를 보여 준다.
 show:species=>!acting&&!sleeping&&!sulking&&!globalThis.Face?.active&&play(species,['show']),
 // 잠들 때 한 번만 하품하며 눕고, 그 뒤로는 숨만 쉰다. 이미 자고 있었으면 바로 자는 모습이다.
 sleep(on){
  const b=on&&!sleeping&&[...boxes].find(b=>b.name&&b.box.isConnected)
  sleeping=on
  if(b)play(b.species,['doze']);else if(!on&&acting==='doze')acting=''
 },
 make(species,tall=53){document.querySelector('#scene')?.classList.remove('outing');const box=document.createElement('div');box.className='art live'
  const b={box,species,tall,name:''}
  if(still(species)){
   b.base=document.createElement('div');b.base.className='film still base';b.base.style.height=tall+'%'
   const img=document.createElement('img');img.alt='';img.src='img/char_'+species+'.png'
   b.act=document.createElement('img');b.act.alt='';b.act.className='film still';b.act.style.opacity=0
   b.base.append(img);box.append(b.base,b.act);globalThis.Face?.attach(b.base,'char_'+species)
  }
  boxes.add(b);setTimeout(tick);setTimeout(()=>globalThis.Grow?.warm(species),900);return box}}
})()
