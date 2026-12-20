// 영상으로 찍은 동물을 화면에 보여 준다: 평소엔 쉬고, 말할 때 말하고, 돌보면 그 동작을 한 번 한다.
;(()=>{
let list={},sleeping=false,acting='',until=0,seen=0
const boxes=new Set()
const ready=fetch('img/film/list.json').then(r=>r.ok?r.json():{}).then(x=>{list=x}).catch(()=>{})
const has=s=>!!list[s]?.idle
function put(b,name){
 const [tall,time]=list[b.species][name],img=document.createElement('img')
 img.alt='';img.className='film';img.style.height=tall*b.tall+'%'
 b.name=name
 img.onload=()=>{
  if(b.name!==name||!b.box.isConnected){img.remove();return}
  const old=[...b.box.querySelectorAll('.film')].filter(i=>i!==img)
  img.style.opacity=1
  setTimeout(()=>old.forEach(i=>i.remove()),240)
  if(name===acting)until=performance.now()+time-120
 }
 img.onerror=()=>{img.remove();if(name===acting)acting=''}
 // 한 번짜리 동작은 주소를 달리해야 처음부터 다시 보인다.
 img.src='img/film/'+b.species+'_'+name+'.webp'+(['idle','talk','sleep'].includes(name)?'':'?'+ ++seen)
 b.box.append(img)
}
function tick(){
 if(acting&&performance.now()>until)acting=''
 for(const b of boxes){
  if(!b.box.isConnected){if(b.lived)boxes.delete(b);continue}
  b.lived=true
  const f=list[b.species],want=acting&&f[acting]?acting:sleeping?(f.sleep?'sleep':'idle'):globalThis.Face?.active&&f.talk?'talk':'idle'
  if(b.name!==want)put(b,want)
 }
}
setInterval(()=>{if(!document.hidden)tick()},120)
// 이름들 가운데 영상이 있는 첫 동작을 한 번 보여 준다(eat, eat2 …처럼 여러 개면 그때그때 고른다).
function play(species,names){
 for(const n of names){
  const found=Object.keys(list[species]||{}).filter(k=>k.replace(/\d+$/,'')===n)
  if(!found.length)continue
  acting=found[Math.floor(Math.random()*found.length)];until=performance.now()+9000
  for(const b of boxes)if(b.name===acting)b.name=''
  tick();return true
 }
 return false
}
const acts={feed:['eat'],간식:['snack','eat'],play:['ball','love'],간지럼:['tickle','love'],산책:['walk','ball','love'],wash:['wash','love'],clean:['love'],pet:['love'],sleep:['doze']}
globalThis.Film={ready,has,play,
 care:(species,k,type)=>play(species,acts[type]||acts[k]||[]),
 sleep(on){sleeping=on},
 make(species,tall=53){const box=document.createElement('div');box.className='art live';boxes.add({box,species,tall,name:''});setTimeout(tick);return box}}
})()
