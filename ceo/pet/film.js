// 영상으로 찍은 동물을 화면에 보여 준다: 평소엔 쉬고, 말할 때 말하고, 돌보면 그 동작을 한 번 한다.
;(()=>{
let list={},poses={},sleeping=false,acting='',until=0,seen=0
const boxes=new Set()
const load=f=>fetch('img/'+f+'/list.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
const ready=Promise.all([load('film'),load('pose')]).then(([a,b])=>{list=a||{};poses=b||{}})
const still=s=>!list[s]?.idle&&!!poses[s]
const has=s=>!!list[s]?.idle||still(s)
// 동작 하나의 그림: 영상이 있으면 영상, 없으면 그려 둔 모습. 높이는 선 키를 1로 본 비율이다.
function picture(s,name){
 if(name!=='char'&&list[s]?.[name])return {src:'img/film/'+s+'_'+name+'.webp',ratio:list[s][name][0],time:list[s][name][1],speed:list[s][name][2]}
 if(poses[s]?.[name])return {src:'img/pose/'+s+'_'+name+'.webp',ratio:poses[s][name]}
 return null
}
const alias={doze:'sleep',snack:'eat',tickle:'love'}
function posed(b,name){
 if(b.name===name)return
 b.name=name
 const on=name!=='idle'&&name!=='talk',p=on&&picture(b.species,name)
 b.base.style.opacity=p?0:1;b.act.style.opacity=p?1:0
 if(p){b.act.style.height=p.ratio*b.tall+'%';if(b.act.getAttribute('src')!==p.src)b.act.src=p.src;b.act.className='film still '+name}
}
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
  if(b.base){posed(b,acting&&poses[b.species][acting]?acting:sleeping&&poses[b.species].sleep?'sleep':'idle');continue}
  const f=list[b.species],want=acting&&f[acting]?acting:sleeping?(f.sleep?'sleep':'idle'):globalThis.Face?.active&&f.talk?'talk':'idle'
  if(b.name!==want)put(b,want)
 }
}
setInterval(()=>{if(!document.hidden)tick()},120)
// 이름들 가운데 영상이 있는 첫 동작을 한 번 보여 준다(eat, eat2 …처럼 여러 개면 그때그때 고른다).
function play(species,names){
 if(still(species)){
  const n=names.map(n=>alias[n]||n).find(n=>poses[species][n])
  if(!n)return false
  acting=n;until=performance.now()+4200;tick();return true
 }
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
globalThis.Film={ready,has,play,picture,
 care:(species,k,type)=>play(species,acts[type]||acts[k]||[]),
 sleep(on){sleeping=on},
 make(species,tall=53){const box=document.createElement('div');box.className='art live'
  const b={box,species,tall,name:''}
  if(still(species)){
   b.base=document.createElement('div');b.base.className='film still base';b.base.style.height=tall+'%'
   const img=document.createElement('img');img.alt='';img.src='img/char_'+species+'.png'
   b.act=document.createElement('img');b.act.alt='';b.act.className='film still';b.act.style.opacity=0
   b.base.append(img);box.append(b.base,b.act);globalThis.Face?.attach(b.base,'char_'+species)
  }
  boxes.add(b);setTimeout(tick);return box}}
})()
