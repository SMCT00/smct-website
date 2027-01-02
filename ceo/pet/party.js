'use strict'
// 어른 확인 화면. 놀이는 이 파일에 없고, 확인이 끝나면 서버에서 받아 온다.
;(()=>{
const at=location.pathname,guest=at.startsWith('/pet/'),API=guest?'/api/pet/kin/':/^\/(ceo\/pet|mypet)\//.test(at)?'/api/pet/':'/api/'
const main=document.querySelector('main')
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
document.querySelector('#home').onclick=()=>location.assign('./#games')
async function call(b){
 const r=await fetch(API+'party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout?.(20000)}),v=await r.json().catch(()=>({}))
 if(!r.ok)throw {status:r.status,text:v.error||'열지 못했어요. 잠시 뒤 다시 해 주세요.'}
 return v
}
const words=e=>e.text||'인터넷을 확인하고 다시 해 주세요.'
function board(title,...kids){const s=el('section');s.append(el('h1',title),...kids);main.replaceChildren(s);return s}
function play(){
 const s=document.createElement('script');s.src=API+'partyGame?'+Date.now()
 s.onload=()=>{document.querySelector('#sound').hidden=false}
 s.onerror=()=>start()
 main.replaceChildren();document.body.append(s)
}
const field=(label,name)=>{const l=el('label',label),i=el('input','','pin');Object.assign(i,{type:'password',inputMode:'numeric',maxLength:4,autocomplete:'off',name,required:true,pattern:'[0-9]{4}'});i.setAttribute('aria-label',label);i.oninput=()=>{i.value=i.value.replace(/\D/g,'')};l.append(i);return [l,i]}
function form(nodes,yes,send){
 const f=el('form'),msg=el('p','','told'),b=el('button',yes,'gold');msg.setAttribute('role','status')
 f.append(...nodes,msg,b)
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;msg.textContent='';try{await send()}catch(x){msg.textContent=words(x);for(const i of f.querySelectorAll('.pin'))i.value='';f.querySelector('.pin').focus()}b.disabled=false}
 return f
}
function first(again){
 const [a,pin]=field('새 비밀번호 숫자 네 자리','a'),[c,same]=field('한 번 더','b'),l=el('label','','tick'),i=el('input');i.type='checkbox';i.required=true;l.append(i,el('span','나는 만 19세 이상이에요.'))
 board(again?'새 비밀번호 정하기':'어른만 여는 방이에요',el('p','아이들이 열지 못하게 나만 아는 번호를 정해 주세요. 열 때마다 물어봐요.'),form([a,c,l],'정하고 열기',async()=>{
  if(pin.value!==same.value)throw {text:'두 번호가 서로 달라요.'}
  await call({op:'set',pin:pin.value,agree:i.checked});play()
 }))
 pin.focus()
}
function enter(v){
 const [a,pin]=field('비밀번호 숫자 네 자리','a')
 const s=board('어른만 여는 방이에요',form([a],'열기',async()=>{await call({op:'open',pin:pin.value});play()}))
 if(v.wait)s.querySelector('.told').textContent='여러 번 틀려서 '+v.wait+'분 뒤에 다시 할 수 있어요.'
 const lost=el('button',v.reset===undefined?'비밀번호를 잊었어요':v.reset?'새 번호는 '+v.reset+'시간 뒤에 정할 수 있어요':'새 비밀번호 정하기')
 lost.disabled=v.reset>0
 lost.onclick=async()=>{
  if(v.reset===0)return first(true)
  if(lost.dataset.sure!=='1'){lost.dataset.sure='1';lost.textContent='하루 뒤에 새로 정할까요? 한 번 더 누르기';return}
  try{enter(await call({op:'forgot'}))}catch(x){s.querySelector('.told').textContent=words(x)}
 }
 s.append(lost);pin.focus()
}
async function start(){
 try{const v=await call({op:'look'});v.set?enter(v):first()}
 catch(e){board(e.status===401||e.status===403?'어른만 열 수 있어요':'열지 못했어요',el('p',e.status===403||e.status===401?'천지창조 앱에서 어른으로 초대받은 사람만 들어올 수 있어요.':words(e)))}
}
start()
})()
