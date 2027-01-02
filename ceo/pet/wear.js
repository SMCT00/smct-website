// 입은 것: 모자·목걸이·망토를 동물에게 입힌다. 아기는 영상에서 미리 찾아 둔 머리 자리(img/film/heads.json)를 따라가고,
// 자란 동물은 그림을 그릴 때(grow.js) 함께 그린다.
;(()=>{
const V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
// 물건마다 크기와 자리: w=머리(목) 너비의 몇 배, y=그림의 어느 높이가 정수리(목)에 오는지
const fit={straw:[1.75,.78],party:[.72,.93],crown:[.9,.86],beanie:[1.16,.74],wizard:[1.5,.84],cap:[1.22,.72],flower:[1.3,.62],ranger:[1.7,.76],ribbon:[.72,.72],
 bell:[1.02,.3],bowtie:[.95,.36],pearl:[1.05,.3],scarf:[1.16,.28],medal:[.72,.14],lei:[1.2,.34],star:[.78,.2],muffler:[1.16,.26],sailor:[1.3,.3],
 hero:[2.9,.1],night:[2.95,.1],king:[2.9,.13],leaf:[2.95,.1],rainbow:[3.3,.42],angel:[3.3,.46],butterfly:[3,.44],rain:[2.8,.34],space:[2.95,.1],
 h_chef:[1.15,.86],h_beret:[1.35,.72],h_pirate:[1.6,.6],h_santa:[1.4,.72],h_bunny:[1.15,.64],h_kitty:[1.25,.36],h_astro:[1.55,.16],h_fire:[1.35,.66],h_rose:[1.75,.72],h_tiara:[.95,.7],h_ice:[1.05,.74],h_top:[1.15,.84],h_chick:[1.25,.5],h_frog:[1.25,.52],h_berry:[1.2,.42],h_pumpkin:[1.2,.42],h_mush:[1.35,.55],h_lion:[1.75,.26],h_gat:[1.7,.86],h_jokduri:[1,.72],h_laurel:[1.2,.74],h_grad:[1.6,.6],h_phones:[1.5,.2],h_unicorn:[1.2,.62],h_deer:[1.4,.72],h_galaxy:[1.15,.42],
 n_dot:[.95,.36],n_tux:[.95,.36],n_tie:[.8,.14],n_heart:[.85,.18],n_shell:[1,.25],n_silver:[.85,.18],n_blue:[.95,.25],n_green:[.95,.25],n_tag:[.9,.18],n_snow:[1.16,.26],n_rain:[1.16,.26],n_red:[1.05,.22],n_yellow:[1.05,.22],n_lace:[1.25,.26],n_sun:[1.1,.28],n_acorn:[.95,.22],n_silverm:[.72,.14],n_moon:[.78,.18],n_hanbok:[1,.22],n_norigae:[.62,.14],n_gold:[.72,.16],n_wreath:[1.05,.3],n_maple:[1.05,.25],n_pinkbow:[.9,.35],n_bluebow:[.9,.35],n_note:[.72,.16],n_compass:[.68,.16],
 c_starhero:[2.95,.1],c_mage:[2.95,.1],c_knight:[2.95,.1],c_santa:[2.95,.12],c_snow:[2.95,.1],c_cherry:[2.95,.1],c_sea:[2.95,.1],c_maple:[2.95,.1],c_phoenix:[2.95,.1],c_gdragon:[3.3,.35],c_rdragon:[3.3,.35],c_fairy:[3.1,.42],c_omoth:[3,.44],c_pmoth:[3,.42],c_ladybug:[2.6,.25],c_dragonfly:[3.3,.42],c_goldwing:[2.8,.22],c_galaxy:[2.8,.22],c_durumagi:[2.95,.1],c_royal:[2.95,.1],c_blanket:[2.95,.1],c_turtle:[2,.2],c_rocket:[2.2,.25],c_peacock:[3.2,.3],c_owl:[3.2,.3],c_seed:[3.2,.35],c_rainbowcoat:[2.8,.3]}
// 망토는 깃과 리본이 가슴 앞에도 보여야 입은 티가 난다: [자르는 높이, 크기(목 너비의 몇 배)]
const clasp={hero:[.36,1.5],night:[.36,1.5],king:[.34,1.5],leaf:[.36,1.5],space:[.36,1.5]}
for(const k of ['starhero','mage','knight','santa','snow','cherry','sea','maple','phoenix','durumagi','royal','blanket'])clasp['c_'+k]=[.34,1.5]
// 앞에 보일 깃만 오려 둔다.
const front=new Map()
function collar(id){
 const c=clasp[id];if(!c)return null
 let n=front.get(id);if(n)return n
 const p=img(id);if(!p.naturalWidth)return null
 const w=p.naturalWidth,h=p.naturalHeight,cut=Math.round(h*c[0]),x0=Math.round(w*.3),cw=Math.round(w*.4);n=document.createElement('canvas');n.width=cw;n.height=cut;const x=n.getContext('2d');x.drawImage(p,x0,0,cw,cut,0,0,cw,cut)
 // 아래와 옆은 부드럽게 사라져 털 위에 얹힌 것처럼 보인다.
 x.globalCompositeOperation='destination-in';let g=x.createLinearGradient(0,0,0,cut);g.addColorStop(.62,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,cw,cut);g=x.createLinearGradient(0,0,cw,0);g.addColorStop(0,'#0000');g.addColorStop(.16,'#000');g.addColorStop(.84,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,cw,cut)
 front.set(id,n);return n
}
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
 if(parts.back&&clasp[w.back]&&!w.neck){const p=img(w.back),put=()=>{const c=collar(w.back);if(!c||b.parts.front)return;const n=document.createElement('canvas');n.width=c.width;n.height=c.height;n.naturalWidth=c.width;n.naturalHeight=c.height;n.getContext('2d').drawImage(c,0,0);n.className='w-front';box.append(n);b.parts.front=n};if(p.complete)put();else p.addEventListener('load',put,{once:true})}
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
  const [k,y]=slot==='front'?[clasp[b.w.back][1],.2]:fit[b.w[slot]],head=slot==='hat',tall=(p.naturalHeight||200)/(p.naturalWidth||300)
  let width=(head?b.t.w:b.t.n)/1000*W*k
  // 망토 자락은 발끝까지만 내려온다.
  if(slot==='back'&&clasp[b.w.back])width=Math.min(width,Math.max(0,H-v[3]/1000*H)*1.04/(1-y)/tall)
  if(slot==='back')b.wide=width;if(slot==='front'&&b.wide)width=Math.min(width,b.wide*.56)
  const h=width*tall
  p.style.width=width+'px'
  p.style.transform='translate('+(v[head?0:2]/1000*W-width/2).toFixed(1)+'px,'+(v[head?1:3]/1000*H-h*y).toFixed(1)+'px) rotate('+v[4].toFixed(1)+'deg)'
  p.style.transformOrigin='50% '+y*100+'%'
 }
}
let busy=0
function loop(){busy=0;if(!document.hidden)for(const b of [...boxes])step(b);if(boxes.size)busy=requestAnimationFrame(loop)}
const wake=()=>{busy||=requestAnimationFrame(loop)}
globalThis.Wear={ready,img,src,fit,of,sign,clasp,collar,
 cover(...a){const b=cover(...a);if(b)wake();return b},
 // 우리 집 아이들이 입은 것 {종류:{hat,neck,back}}. 바뀌었으면 true
 set(next){const was=JSON.stringify(worn);worn=next||{};return was!==JSON.stringify(worn)},
 with(w,fn){const was=over;over=w||{};try{return fn()}finally{over=was}},
 // 이 물건을 새로 입었을 때 쓰는 열쇠(그림을 다시 만들지 정한다)
 key:look=>sign(of(look))}
})()
