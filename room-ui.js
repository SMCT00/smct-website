const $=s=>document.querySelector(s),admin=location.pathname.startsWith('/ceo/')
const names={sangmu:'박상무',daeri:'박대리',bujang:'박부장'}
const form=$('form'),feed=$('#feed'),errorBox=$('#error'),more=$('#more')
function add(parent,tag,text){
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 parent.append(el)
 return el
}
function action(p,title,fn){
 const btn=add(p,'button',title)
 btn.onclick=async()=>{btn.disabled=true;try{await fn()}catch(e){fail(e)}finally{btn.disabled=false}}
}
function fail(e){errorBox.textContent=e.message||'연결 실패 · 다시 시도해 주세요'}
async function api(op,b={}){
 const r=await fetch('/api/room/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 if(r.status===401){feed.replaceChildren();location.reload()}
 if(!r.ok)throw Error(({429:'분당 10건까지 가능합니다',400:'내용과 파일 형식을 확인해 주세요',413:'파일 크기를 확인해 주세요'})[r.status]||'요청 실패 · 다시 시도해 주세요')
 return r.json()
}
function markdown(p,text){
 let table
 for(const line of String(text).split('\n')){
  if(/^\|.*\|$/.test(line)){
   if(!table)table=add(p,'table')
   if(/^[-| :]+$/.test(line))continue
   const tr=add(table,'tr')
   for(const cell of line.slice(1,-1).split('|'))add(tr,'td',cell.trim())
  }else{
   table=null
   const row=add(p,'div')
   line.replace(/^[-*] /,'• ').split('**').forEach((s,i)=>add(row,i%2?'b':'span',s))
   if(!line)add(row,'br')
  }
 }
}
let selected,last,version=0,previous='',expanded=false
function draw(m){
 const card=add(feed,'article')
 const who=Array.isArray(m.ai)?m.ai.map(a=>names[a]||a).join(' · '):m.ai
 add(card,'small',[m.by||'질문',who,new Date(m.at).toLocaleString('ko-KR')].filter(Boolean).join('　'))
 markdown(add(card,'section'),m.text)
 for(const f of m.files){
  const photo=/\.(png|jpe?g|webp)$/i.exec(f.name)
  const box=add(card,'div')
  action(box,(photo?'사진 미리보기 · ':'내려받기 · ')+f.name,async()=>{
   const img=box.querySelector('img')
   if(img){img.remove();return}
   const {data}=await api(admin?'ceo/file':'file',{...(admin?{no:selected}:{}),id:m.id,k:f.k})
   const type=photo?'image/'+photo[1].toLowerCase().replace(/^jpg$/,'jpeg'):'application/octet-stream'
   const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type}))
   if(photo){const image=add(box,'img');image.alt=f.name;image.src=url}
   else{const a=document.createElement('a');a.href=url;a.download=f.name;a.click()}
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  })
 }
 if(m.answer)markdown(add(card,'aside'),m.answer)
 else if(m.state)add(card,'aside',({failed:'응답 실패',hold:'확인 필요'})[m.state]||'답 기다리는 중…')
 if(!admin&&m.state==='failed')action(card,'다시 보내기',async()=>{await api('retry',{id:m.id});await refresh()})
}
async function refresh(older=false){
 if(document.hidden||admin&&!selected)return
 const ticket=++version
 const d=await api(admin?'ceo/read':'read',{no:selected,...(older?{at:last.at,seq:last.seq}:{})})
 if(ticket!==version)return
 $('#credit').textContent=[d.alive&&('PC '+(Date.now()-d.alive<90000?'연결됨':'응답 지연')),...Object.entries(d.credit||{}).map(([a,c])=>names[a]+' '+c.state+' '+c.note)].filter(Boolean).join(' · ')
 const sig=JSON.stringify(d.msgs)
 if(!older&&previous===sig)return
 if(!older){previous=sig;feed.replaceChildren();if(!d.msgs.length)add(feed,'p','아직 대화가 없습니다.')}
 d.msgs.forEach(draw)
 last=d.msgs.at(-1);more.hidden=d.msgs.length<50
}
more.onclick=()=>refresh(true).catch(fail)
async function rooms(){
 const {members}=await api('ceo/list')
 const nav=$('nav');nav.replaceChildren()
 for(const m of members){
  const row=add(nav,'div')
  action(row,m.name+' · '+(m.enabled?'열림':'잠김'),async()=>{
   selected=m.no;previous='';feed.replaceChildren();more.hidden=true;$('h1').textContent=m.name+' 직원방';await refresh()
  })
  action(row,m.enabled?'잠그기':'열기',async()=>{await api('ceo/lock',{no:m.no,enabled:!m.enabled});await rooms()})
 }
}
if(admin){$('h1').textContent='직원방 관리';rooms().catch(fail)}
else{
 form.hidden=false
 const picker=$('input[type=file]')
 $('#pick').onclick=()=>picker.click()
 picker.onchange=()=>{$('#chosen').textContent=[...picker.files].map(f=>f.name).join(' · ')}
 for(const [a,name] of Object.entries(names)){
  const label=add($('#to'),'label'),i=add(label,'input')
  i.type='checkbox';i.value=a;i.defaultChecked=a==='sangmu';label.append(name)
 }
 let id,keys=[]
 form.oninput=()=>{id=null;keys=[]}
 form.onsubmit=async e=>{
  e.preventDefault();errorBox.textContent=''
  const files=[...$('input[type=file]').files],ai=[...form.querySelectorAll(':checked')].map(i=>i.value)
  const text=$('textarea').value.trim()
  if(!ai.length||!text||files.length>5||files.some(f=>!f.size||f.size>10485760))return fail(Error('직원·질문·첨부 수와 크기를 확인해 주세요'))
  $('#send').textContent='보내는 중…'
  id??=crypto.randomUUID()
  for(const el of form.elements)el.disabled=true
  try{
   for(const f of files.slice(keys.length)){
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f)})
    keys.push((await api('upload',{name:f.name,data})).k)
   }
   await api('send',{id,text,ai,files:keys})
   form.reset();$('#chosen').textContent="";id=null;keys=[];$('#send').textContent='보내기';await refresh()
  }catch(e){fail(e);$('#send').textContent='다시 보내기'}
  finally{for(const el of form.elements)el.disabled=false}
 }
}
let timer
function poll(){clearInterval(timer);if(!document.hidden){const tick=()=>refresh().catch(fail);tick();timer=setInterval(tick,5000)}}
document.addEventListener('visibilitychange',poll);poll()
