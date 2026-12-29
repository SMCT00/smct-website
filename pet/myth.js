// 환상의 동물: 어른이 되면 떠오르는 상상 구름과, 스무 살부터 원할 때 변하는 장면.
// 기한도 불이익도 없다. 조르거나 돈을 쓰게 하는 말은 넣지 않는다.
;(()=>{
const E=globalThis.Engine,NS='http://www.w3.org/2000/svg'
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const button=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// 받침에 맞춰 '이/가', '으로/로'를 붙인다.
const last=w=>(w.charCodeAt(w.length-1)-44032)%28,iga=w=>w+(last(w)>0?'이':'가'),ro=w=>w+([0,8].includes(last(w))?'로':'으로')
// 구름 속 모습은 처음에는 그림자뿐이고, 스무 살이 가까울수록 또렷해진다.
const veil=k=>{k=Math.min(1,Math.max(0,k));return 'brightness('+k.toFixed(2)+') blur('+((1-k)*4).toFixed(1)+'px)'}
// 상상 구름: 머리 위로 작은 동그라미가 올라가고 큰 구름이 뜬다. 잠깐 떴다가 스스로 사라진다.
function cloud(scene,species,k,ms=9000){
 scene.querySelector('.dream')?.remove()
 const box=el('div',null,'dream'),svg=document.createElementNS(NS,'svg'),img=el('img');box.setAttribute('aria-hidden','true')
 svg.setAttribute('viewBox','0 0 200 170')
 for(const [x,y,r] of [[60,82,40],[100,60,46],[142,80,41],[78,112,36],[122,114,37],[36,98,24],[166,100,25],[42,146,9],[28,161,5]]){const c=document.createElementNS(NS,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',r);svg.append(c)}
 img.alt='';img.style.filter=veil(k);img.style.opacity=(.45+.55*k).toFixed(2);img.onerror=()=>{box.remove();scene.classList.remove('dreaming')};img.src='img/grow/'+species+'_myth.webp'
 box.append(svg,img);scene.append(box);scene.classList.add('dreaming')
 setTimeout(()=>{box.remove();if(!scene.querySelector('.dream'))scene.classList.remove('dreaming')},ms);return box
}
let box,run=[]
const later=(fn,ms)=>run.push(setTimeout(fn,ms))
function tidy(){for(const t of run)clearTimeout(t);run=[];box?.replaceChildren()}
function shut(){box.close();tidy()}
const PATH=[['baby','아기였던 날'],['teen','쑥쑥 자라던 날'],['adult','어른이 된 날'],['myth','']]
// 변하는 장면: 아기 때부터의 모습이 차례로 지나가고, 빛이 지나간 뒤 새 모습이 된다.
function scene(pet,done){
 tidy()
 const m=E.MYTH[pet.species],frame=el('div',null,'mythFrame'),word=el('p','','mythWord'),row=el('div',null,'row'),light=el('div',null,'mythLight')
 word.setAttribute('aria-live','polite')
 const pics=PATH.map(([s])=>{const i=el('img');i.alt='';i.src='img/'+pet.species+'_'+s+'.webp';return i})
 frame.append(...pics,light,word);box.append(frame,row);row.append(button('건너뛰기',()=>end()))
 let over=false
 function end(){
  if(over)return
  over=true;for(const t of run)clearTimeout(t);run=[]
  pics.forEach((p,i)=>p.classList.toggle('on',i===3));light.classList.remove('go');pics[3].alt=m.name
  word.textContent='나 '+iga(m.name)+' 됐어! 나는 여전히 '+pet.name+(last(pet.name)>0?'이':'')+'야.'
  try{globalThis.mime?.(word.textContent)}catch{}
  if(!calm())for(let i=0;i<16;i++){const s=el('i',null,'spark');s.style.left=8+Math.random()*84+'%';s.style.top=12+Math.random()*70+'%';s.style.animationDelay=Math.random()*1.6+'s';frame.append(s)}
  const b=button('같이 놀자',shut,'primary');row.replaceChildren(b);b.focus();done?.()
 }
 const start=()=>{
  if(over||!box.open)return
  const step=calm()?900:1900
  PATH.forEach(([,text],i)=>later(()=>{
   if(i===3)return end()
   pics.forEach((p,j)=>p.classList.toggle('on',i===j));word.textContent=text
   if(i===2&&!calm())later(()=>light.classList.add('go'),step-900)
  },i*step))
 }
 // 그림이 다 온 다음에 시작한다. 너무 늦으면 온 것만으로 시작한다.
 Promise.race([Promise.all(pics.map(p=>p.decode?.().catch(()=>{}))),new Promise(r=>later(r,6000))]).then(start)
}
// 연다. choose(to)는 고른 것을 서버에 적는 일이고, 잘 적힌 뒤에만 장면을 보여 준다. look이면 적지 않고 장면만 본다.
function open(pet,{choose,look,done}={}){
 if(!pet||typeof document==='undefined')return false
 if(!box){box=el('dialog');box.id='myth';box.setAttribute('aria-label','환상의 동물');document.body.append(box);box.addEventListener('close',()=>{if(!box.open)tidy()})}
 if(box.open)return true
 tidy();box.showModal()
 if(look){scene(pet,done);return true}
 const m=E.MYTH[pet.species],frame=el('div',null,'mythFrame'),img=el('img',null,'on'),row=el('div',null,'row'),note=el('p',m.tale+' 이름과 추억은 그대로고, 언제든 다시 바꿀 수 있어요.')
 note.setAttribute('role','status');img.alt=m.name;img.src='img/'+pet.species+'_myth.webp';frame.append(img)
 const pick=async to=>{
  for(const n of row.children)n.disabled=true
  try{await choose(to);to==='on'?scene(pet,done):shut()}catch(e){for(const n of row.children)n.disabled=false;note.textContent=e.userMessage||'지금은 연결이 안 돼요. 잠시 뒤 다시 눌러 주세요.'}
 }
 row.append(button(iga(m.name)+' 될래',()=>pick('on'),'primary'),button('지금 모습 그대로',()=>pick('keep')),button('나중에 고르기',shut))
 box.append(el('h2',pet.name+'의 꿈 · '+m.name),frame,note,row)
 return true
}
globalThis.Myth={open,cloud,veil,iga,ro,get isOpen(){return !!box?.open}}
if(typeof module!=='undefined')module.exports=globalThis.Myth
})()
