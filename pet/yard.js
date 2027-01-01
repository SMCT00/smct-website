// 마당: 같이 사는 아이들을 한자리에서 지켜본다. 저마다 걷고, 먹고, 놀고, 씻고, 잔다.
;(()=>{
const size={dog:1,cat:.82,turtle:.7,monkey:.84,rabbit:.72,parrot:.62,lizard:.72,chameleon:.76,snake:.7,whale:1.35}
const speed={dog:60,cat:52,turtle:14,monkey:56,rabbit:66,parrot:44,lizard:34,chameleon:12,snake:24,whale:26}
const gait={turtle:'crawl',lizard:'crawl',chameleon:'crawl',snake:'slide',whale:'swim',rabbit:'bounce',parrot:'bounce'}
const words={eat:['냠냠!','맛있다!'],ball:['같이 놀자!','잡았다!'],wash:['보글보글~','시원해!'],love:['헤헤, 좋아!'],sleep:['새근새근…'],show1:['짠!','나 좀 봐!'],show2:['잘하지?','짜잔!'],show3:['헤헤, 웃기지?','한 번 더?'],walk:['어디 가 볼까?','따라와!'],sulk:['흥!','놀아 줘!','안 삐졌거든?']}
const kids=new Map()
let box,pick,timer
const one=a=>a[Math.floor(Math.random()*a.length)]
function face(k,name){
 const p=Film.picture(k.species,name)||Film.picture(k.species,'idle')||{src:'img/char_'+k.kind+'.png',ratio:1}
 const key=p.src+(globalThis.Wear?.key(k.species)||'')
 if(k.src===key)return
 k.src=key
 const img=p.node?p.node():document.createElement('img');img.alt='';img.draggable=false;img.style.height=p.ratio*100+'%'
 img.onload=()=>{if(k.src===key){k.body.replaceChildren(img);globalThis.Wear?.cover(img,k.body,k.species,Film.picture(k.species,name)?name:'idle')}}
 img.onerror=()=>{if(name!=='idle'){k.src='';face(k,'idle')}}
 if(!p.node)img.src=p.src
}
function say(k,text){
 k.bubble.textContent=text;k.bubble.hidden=false
 clearTimeout(k.hush);k.hush=setTimeout(()=>{k.bubble.hidden=true},2600)
}
function act(k,name,ms){
 k.node.style.transition='';k.body.className='body '+name
 face(k,name);k.until=performance.now()+(ms||Film.picture(k.species,name)?.time||4500)
 k.doing=name
 if(k.high){k.node.style.transition='bottom 1.4s ease-in-out';stand(k)}
 if(Math.random()<.6)say(k,one(words[name]))
}
function rest(k){
 const was=k.doing;k.doing='';if(k.high){k.node.style.transition='bottom 1.4s ease-in-out';stand(k)}k.body.className='body idle';if(was==='walk')Film.turn(k.flip,k.flip.style.transform,()=>{if(!k.doing)face(k,'idle')});else face(k,'idle');k.until=performance.now()+1500+Math.random()*4500
}
// 깊이: 0은 바로 앞, 1은 집 앞. 멀수록 위로 올라가고 작아진다.
const near=k=>1-k.z*.55,tall=k=>k.size*near(k)
function stand(k){
 // 하늘을 나는 아이도 잘 때는 풀밭에 내려온다.
 const high=k.high&&k.doing!=='sleep'
 k.node.classList.toggle('air',high)
 k.node.style.bottom=(high?60-k.z*8:4+k.z*36)+'%'
 k.node.style.zIndex=high?120:100-Math.round(k.z*90)
 k.node.style.setProperty('--tall',tall(k))
}
function walk(k){
 const w=box.clientWidth,to=12+Math.random()*76,was=k.z
 k.z=Math.max(0,Math.min(1,k.z+(Math.random()-.5)*.6))
 const far=Math.hypot((to-k.x)/100*w,(k.z-was)*box.clientHeight*.7)
 const film=Film.picture(k.species,'roam'),ms=Math.max(900,far/(film?film.speed*.9*k.node.clientHeight:speed[k.kind]||40)*1000)
 k.doing='walk'
 k.body.className='body '+(film?'':gait[k.kind]||'trot')
 Film.turn(k.flip,to<k.x?'scaleX(-1)':'',()=>{if(k.doing==='walk')face(k,film?'roam':'char')})
 k.node.style.transition=['left','bottom','height'].map(n=>n+' '+ms+'ms '+(film?'linear':'ease-in-out')).join(',')
 stand(k);k.node.style.left=to+'%';k.x=to;k.until=performance.now()+ms
 if(Math.random()<.15)say(k,one(words.walk))
}
function tick(){
 if(!box?.isConnected||document.hidden)return
 const t=performance.now()
 for(const k of kids.values()){
  if(k.asleep){if(k.doing!=='sleep')act(k,'sleep');continue}
  if(t<=k.until)continue
  if(k.doing){rest(k);continue}
  if(k.sulking&&Film.real(k.species,'sulk')&&Film.picture(k.species,'sulk')&&Math.random()<.6){act(k,'sulk');continue}
  const r=Math.random(),can=['eat','ball','wash','love','sleep','show1','show2','show3'].filter(n=>Film.real(k.species,n)&&Film.picture(k.species,n))
  if(r<.5||!can.length)walk(k)
  else{const n=one(can);act(k,n,n==='sleep'?45000:0)}
 }
}
function show(where,members,onpick){
 box=where;pick=onpick
 const ids=new Set(members.map(m=>m.id))
 for(const [id,k] of kids)if(!ids.has(id)||k.node.parentNode!==box){k.node.remove();kids.delete(id)}
 members.forEach((m,i)=>{
  let k=kids.get(m.id)
  if(!k){
   const el=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n}
   k={species:Grow.look(m.species,m.stage),kind:m.species,x:16+Math.random()*68,until:performance.now()+Math.random()*2500,doing:''}
   k.node=el('button','kid');k.flip=el('span','flip');k.body=el('span','body idle');k.bubble=el('span','word');k.label=el('span','name');k.bubble.hidden=true
   k.flip.append(k.body);k.node.append(k.bubble,k.flip,k.label);k.node.style.left=k.x+'%'
   k.node.onclick=()=>{if(!['love','sleep'].includes(k.doing)&&Film.picture(k.species,'love')){act(k,'love')}pick(m.id)}
   kids.set(m.id,k);box.append(k.node);face(k,'idle')
  }
  // 겹치지 않게 저마다 다른 줄에서 논다. 뒤쪽 줄일수록 작아 보인다.
  // 그 사이 자랐으면 새 모습으로 바꾼다.
  const look=Grow.look(m.species,m.stage);if(k.species!==look){k.species=look;rest(k)}
  const row=members.length>1?i/(members.length-1):.3,high=m.species==='whale'
  k.high=high;k.size=(size[k.kind]||.8)*(m.stage==='baby'?.86:1)
  if(k.z==null){k.z=row;stand(k)}
  if(k.asleep&&!m.asleep)k.until=0
  k.asleep=!!m.asleep;k.sulking=!!m.sulking
  k.label.textContent=m.name;k.node.setAttribute('aria-label',m.name)
 })
 timer??=setInterval(tick,250)
}
// 다 같이 같은 일을 한다.
function all(name){
 let n=0
 for(const k of kids.values())if(Film.picture(k.species,name)){n++;setTimeout(()=>act(k,name,name==='sleep'?60000:0),Math.random()*700)}
 return n
}
// 손가락이나 마우스를 따라 배경이 살짝 움직여 깊이가 느껴진다.
let moving
document.addEventListener('pointermove',e=>{
 if(moving)return
 moving=requestAnimationFrame(()=>{moving=0;const s=document.documentElement.style;s.setProperty('--px',(.5-e.clientX/innerWidth).toFixed(3));s.setProperty('--py',(.5-e.clientY/innerHeight).toFixed(3))})
},{passive:true})
globalThis.Yard={show,all}
})()
