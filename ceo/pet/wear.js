// 입은 것: 모자·목걸이·망토를 동물에게 입힌다. 아기는 영상에서 미리 찾아 둔 머리 자리(img/film/heads.json)를 따라가고,
// 자란 동물은 그림을 그릴 때(grow.js) 함께 그린다.
;(()=>{
const V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
// 물건마다 크기와 자리: w=머리(목) 너비의 몇 배, y=그림의 어느 높이가 정수리(목)에 오는지
const fit={straw:[1.75,.78],party:[.72,.93],crown:[.9,.86],beanie:[1.16,.74],wizard:[1.5,.84],cap:[1.22,.72],flower:[1.3,.62],ranger:[1.7,.76],ribbon:[.72,.72],
 bell:[1.02,.3],bowtie:[.95,.36],pearl:[1.05,.3],scarf:[1.16,.28],medal:[.72,.14],lei:[1.2,.34],star:[.78,.2],muffler:[1.16,.26],sailor:[1.3,.3],
 hero:[2.1,.06],night:[2.2,.06],king:[2.1,.1],leaf:[2.2,.06],rainbow:[2.7,.4],angel:[2.7,.45],butterfly:[2.4,.42],rain:[2.1,.3],space:[2.2,.06]}
let heads={},worn={},over=null
const pics=new Map(),boxes=new Set()
const ready=fetch('img/film/heads.json'+tag).then(r=>r.ok?r.json():{}).then(j=>{heads=j},()=>{})
const src=id=>'img/item_'+id+'.webp'+tag
function img(id){let p=pics.get(id);if(!p){p=new Image();p.src=src(id);pics.set(id,p)}return p}
const base=look=>String(look).split('_')[0]
// 지금 만드는 그림에 입힐 옷: 남의 동물(공원)은 with로 정하고, 내 동물은 종류로 찾는다.
const of=look=>over!==null?over:worn[base(look)]||{}
const sign=w=>[w?.hat,w?.neck,w?.back].join()
// 아기 영상 위에 옷을 겹친다. el은 영상 그림, 그 부모가 기준 자리다.
function cover(el,parent,look,act){
 const w=of(look),key=base(look),t=heads[key]?.[act]
 if(!sign(w).replaceAll(',','')||!t||el.tagName==='CANVAS')return null
 const box=document.createElement('span'),parts={};box.className='wears';box.setAttribute('aria-hidden','true')
 for(const slot of ['back','neck','hat'])if(w[slot]&&fit[w[slot]]){const i=document.createElement('img');i.alt='';i.src=src(w[slot]);i.className='w-'+slot;box.append(i);parts[slot]=i}
 const b={el,box,parts,w,t,from:performance.now(),time:globalThis.Film?.length?.(look,act)||4000,seen:false};boxes.add(b)
 el.addEventListener('load',()=>{b.from=performance.now();step(b)},{once:true})
 // 망토는 몸 뒤, 나머지는 몸 앞이라 두 겹으로 나눈다.
 if(parts.back){b.under=document.createElement('span');b.under.className='wears under';b.under.setAttribute('aria-hidden','true');b.under.append(parts.back);parent.append(b.under)}
 parent.append(box);step(b);return b
}
function step(b){
 const e=b.el
 if(!e.isConnected){if(b.seen||performance.now()-b.from>9000){b.box.remove();b.under?.remove();boxes.delete(b)}return}
 b.seen=true
 const W=e.offsetWidth,H=e.offsetHeight;if(!W||!H)return
 const cs=getComputedStyle(e)
 for(const s of [b.box,b.under])if(s){const st=s.style;st.left=e.offsetLeft+'px';st.top=e.offsetTop+'px';st.width=W+'px';st.height=H+'px';st.transform=cs.transform;st.transformOrigin=cs.transformOrigin;st.opacity=cs.opacity==='0'?0:1;st.visibility=cs.visibility}
 const n=b.t.t.length,q=((performance.now()-b.from)%b.time)/b.time*n,i=Math.floor(q)%n,a=b.t.t[i],c=b.t.t[(i+1)%n]
 const on=!!a;for(const [slot,p] of Object.entries(b.parts))p.style.opacity=on&&!(slot==='hat'&&a[5])?1:0
 if(!on)return
 const f=c?q-Math.floor(q):0,v=a.slice(0,5).map((x,k)=>x+((c||a)[k]-x)*f)
 for(const [slot,p] of Object.entries(b.parts)){
  const [k,y]=fit[b.w[slot]],head=slot==='hat',width=(head?b.t.w:b.t.n)/1000*W*k,h=width*(p.naturalHeight||200)/(p.naturalWidth||300)
  p.style.width=width+'px'
  p.style.transform='translate('+(v[head?0:2]/1000*W-width/2).toFixed(1)+'px,'+(v[head?1:3]/1000*H-h*y).toFixed(1)+'px) rotate('+v[4].toFixed(1)+'deg)'
  p.style.transformOrigin='50% '+y*100+'%'
 }
}
let busy=0
function loop(){busy=0;if(!document.hidden)for(const b of [...boxes])step(b);if(boxes.size)busy=requestAnimationFrame(loop)}
const wake=()=>{busy||=requestAnimationFrame(loop)}
globalThis.Wear={ready,img,src,fit,of,sign,
 cover(...a){const b=cover(...a);if(b)wake();return b},
 // 우리 집 아이들이 입은 것 {종류:{hat,neck,back}}. 바뀌었으면 true
 set(next){const was=JSON.stringify(worn);worn=next||{};return was!==JSON.stringify(worn)},
 with(w,fn){const was=over;over=w||{};try{return fn()}finally{over=was}},
 // 이 물건을 새로 입었을 때 쓰는 열쇠(그림을 다시 만들지 정한다)
 key:look=>sign(of(look))}
})()
