// 산책: 같이 노는 아이가 휴대폰·태블릿 화면을 돌아다닌다. 집에서는 잠시 뒤 걸어 나갔다가, 누르거나 말을 걸면 앞으로 온다.
// 화면을 누르는 데 걸리지 않게 이 그림은 손가락을 받지 않고, 누른 자리만 보고 반응한다.
;(()=>{
const kind=()=>pet.split('_')[0]
const wide={dog:1,cat:.95,rabbit:.9,monkey:1,parrot:.95,whale:1.35,turtle:.9,lizard:1,chameleon:.95,snake:1.1}
const fly=s=>/^(parrot|whale)/.test(s)
let shown='',layer,flip,pic,word,pet='',page='',busy=true,out=false,x=0,y=0,until=0,last=performance.now(),turns=0,hush
const stage=()=>document.querySelector('#scene').getBoundingClientRect()
const width=()=>Math.min(180,Math.max(104,innerWidth*.27))*(wide[kind()]||1)
const talking=()=>globalThis.Face?.active||globalThis.Film?.busy?.()||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||document.querySelector('dialog[open]')
function face(name){
 const p=Film.picture(pet,name)||Film.picture(pet,'idle');if(!p)return
 const key=p.src+(globalThis.Wear?.key(pet)||'')
 if(shown!==key){
  shown=key;const old=pic;pic=p.node();pic.alt='';flip.append(pic)
  // 새 그림이 뜰 때까지 앞 그림을 둔다.
  const now=pic;now.style.visibility='hidden';now.onload=()=>{now.style.visibility='';for(const n of [...flip.children])if(n!==now&&n!==pic&&!n.classList.contains('wears'))n.remove()};globalThis.Wear?.cover(pic,flip,pet,Film.picture(pet,name)?name:'idle')
 }
 pic.style.height=width()/.9*p.ratio+'px'
}
function place(ms=0){
 layer.style.transition=ms?'transform '+ms+'ms linear,opacity .35s':'opacity .35s'
 // 방 안에서는 앞으로 올수록 커진다.
 const r=page==='home'&&stage(),deep=r&&!fly(pet)?Math.max(.85,Math.min(1.5,.85+(y-r.top-r.height*.7)/(r.height*.3)*.65)):1
 layer.style.transform='translate('+x+'px,'+y+'px) scale('+deep.toFixed(3)+')'
}
function say(text){word.textContent=text;word.hidden=false;clearTimeout(hush);hush=setTimeout(()=>{word.hidden=true},2400)}
// 아이가 서는 자리: 집에서는 방 안, 다른 화면에서는 맨 아래.
function spot(){
 const w=width(),side=w*.55
 if(page==='home'){
  const r=stage(),air=fly(pet)
  return [side+Math.random()*Math.max(1,innerWidth-2*side)*(r.width/innerWidth)+r.left*(r.width<innerWidth?1:0),Math.min(innerHeight-8,r.top+r.height*(air?.62+Math.random()*.3:.73+Math.random()*.24))]
 }
 return [side+Math.random()*Math.max(1,innerWidth-2*side),innerHeight-(fly(pet)?30+Math.random()*90:10)]
}
function go([a,b]){
 const speed=Film.picture(pet,'roam')?.speed||.5,far=Math.hypot(a-x,b-y),ms=Math.max(700,far/(speed*width())*1000)
 Film.turn(flip,a<x?'scaleX(-1)':'',()=>face('roam'));x=a;y=b;place(ms);until=performance.now()+ms
 layer.dataset.doing='walk'
}
function stand(ms){Film.turn(flip,'',()=>face('idle'));layer.dataset.doing='';until=performance.now()+(ms||1200+Math.random()*2600)}
function leave(){
 out=true;turns=0
 if(page==='home'){const r=stage();x=r.left+r.width/2;y=Math.min(innerHeight-8,r.top+r.height*.9)}
 else{x=-width();y=innerHeight-10}
 place();layer.getBoundingClientRect();document.body.classList.add('roaming');go(spot())
}
function back(){
 if(!out)return
 out=false;last=performance.now();document.body.classList.remove('roaming');word.hidden=true
}
function tick(){
 if(!layer||document.hidden)return
 const t=performance.now()
 if(busy||Film.sulky?.()||!Film.picture(pet,'roam')){back();return}
 if(talking()){last=t;if(page==='home')back();return}
 if(!out){if(t-last>(page==='home'?4000:1200))leave();return}
 if(t<until)return
 if(layer.dataset.doing==='walk'){
  if(++turns>=8&&page==='home'){back();return}
  stand();if(Math.random()<.3)say(['뭐 해?','나 좀 봐!','같이 놀자!','여기 좋다!'][Math.floor(Math.random()*4)]);return
 }
 go(spot())
}
document.addEventListener('click',e=>{
 last=performance.now()
 if(!out||!layer)return
 const r=pic.getBoundingClientRect(),hit=e.clientX>r.left-12&&e.clientX<r.right+12&&e.clientY>r.top-12&&e.clientY<r.bottom+12
 const room=e.target.closest?.('#touch')
 // 단추나 글 쓰는 칸을 누른 것이면 그대로 둔다.
 if(!room&&e.target.closest?.('button,a,input,select,textarea,label,summary,dialog'))return
 if(hit){
  if(page==='home'){back();return}
  e.preventDefault();face('love');layer.dataset.doing='love';until=performance.now()+2600;place();say('헤헤, 좋아!');return
 }
 // 방 안 빈 곳을 누르면 그리로 달려온다.
 if(room){
  e.preventDefault();e.stopPropagation()
  const now=layer.getBoundingClientRect();x=now.left;y=now.top;place();layer.getBoundingClientRect()
  turns=0;go([Math.max(width()*.5,Math.min(innerWidth-width()*.5,e.clientX)),Math.max(stage().top+stage().height*(fly(pet)?.3:.6),e.clientY)])
 }
},true)
globalThis.Roam={set(next){
 if(!layer){
  const el=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n}
  layer=el('div','rover');flip=el('span','flip');pic=el('img','');word=el('span','word');pic.alt='';word.hidden=true
  layer.setAttribute('aria-hidden','true');flip.append(pic);layer.append(word,flip);document.body.append(layer);setInterval(tick,250)
 }
 if(next.species!==pet||next.page!==page){back();pet=next.species;page=next.page}
 busy=next.busy
 if(busy)back()
}}
})()
