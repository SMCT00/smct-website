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
// 모자: [머리 너비의 몇 배, 이마에 닿는 선이 그림의 어느 높이인지, 얼마나 깊이 쓰는지(1=눈썹 바로 위), 띠 다리를 털 속으로 감추는 높이, 납작하게 누르기]
const sit={straw:[1.85,.97,1],party:[.68,.9,.5],crown:[1.06,.8,.62],beanie:[1.2,.85,.95],wizard:[1.62,.97,.95],cap:[1.2,.95,1],flower:[1.14,.93,.95,0,.5],ranger:[1.8,.97,1],ribbon:[.6,.75,.35],
 h_chef:[1.3,.78,.72],h_beret:[1.3,.73,.72],h_pirate:[1.5,.6,.8],h_santa:[1.28,.66,.8],h_bunny:[1.02,.5,.3,.56],h_kitty:[1.16,.24,.25,.32],h_astro:[1.62,.2,.1],h_fire:[1.4,.64,.8],h_rose:[1.85,.51,.8],h_tiara:[1,.7,.5],h_ice:[1.05,.82,.55],h_top:[1.35,.97,.85],h_chick:[1.22,.5,.6],h_frog:[1.25,.42,.55],h_berry:[1.25,.48,.6],h_pumpkin:[1.25,.51,.6],h_mush:[1.5,.48,.6,.6],h_lion:[1.95,.24,.12],h_gat:[1.75,.95,.8],h_jokduri:[.78,.97,.55],h_laurel:[1.12,.95,.9,0,.36],h_grad:[1.65,.78,.72],h_phones:[1.78,.1,.04],h_unicorn:[.95,.43,.35,.5],h_deer:[1.35,.5,.3,.56],h_galaxy:[1.05,.35,.4,.42]}
// 머리 꼭대기에서 목까지를 1로 볼 때 눈썹 바로 위
const brow={dog:.25,cat:.28,rabbit:.21,monkey:.25,turtle:.13,parrot:.23,lizard:.17,chameleon:.15,snake:.18,whale:.19}
// 뒤쪽 반은 머리 뒤로 돌아가는 둥근 화관
const hoop={flower:.5,h_laurel:.45}
// 아래에서 본 모자는 안쪽 구멍이 보여 떠 있는 것 같다. 구멍을 오려 내 이마가 그 자리를 채우게 한다: [가운데 높이, 반너비, 반높이]
const hole={beanie:[.965,.4,.125],party:[.96,.36,.065]}
// 원숭이는 귀가 한쪽으로 커서 정수리가 조금 옆에 있다
const aside={monkey:.14}
// 앞이 열린 옷처럼 가슴과 앞발이 보이게 가운데를 연 망토. 어깨와 옆구리는 몸 앞을 덮는다.
const robes=new Map()
function robe(id){
 if(!clasp[id])return null
 let n=robes.get(id);if(n)return n
 const p=img(id);if(!p.naturalWidth)return null
 const w=p.naturalWidth,h=p.naturalHeight;n=document.createElement('canvas');n.width=w;n.height=h;const x=n.getContext('2d');x.drawImage(p,0,0)
 x.globalCompositeOperation='destination-out';x.filter='blur('+w*.008+'px)';x.beginPath();x.moveTo(w*.5,h*.27);x.quadraticCurveTo(w*.4,h*.5,w*.3,h*1.05);x.lineTo(w*.7,h*1.05);x.quadraticCurveTo(w*.6,h*.5,w*.5,h*.27);x.fill();x.filter='none'
 // 트인 가장자리 안쪽은 살짝 어둡게 해서 천 두께가 보이게 한다.
 x.globalCompositeOperation='source-atop';x.strokeStyle='#0005';x.lineWidth=w*.016;x.stroke()
 robes.set(id,n);return n
}
// 띠 다리는 아래로 갈수록 털 속으로 사라지고, 화관은 앞쪽 반만 이마 위에 남는다.
const caps=new Map()
function hatPic(id){
 const c=sit[id],p=img(id);if(!p.naturalWidth)return null
 if(!c?.[3]&&!hoop[id]&&!hole[id]&&id!=='h_phones')return p
 let n=caps.get(id);if(n)return n
 const w=p.naturalWidth,h=p.naturalHeight;n=document.createElement('canvas');n.width=w;n.height=h;const x=n.getContext('2d');caps.set(id,n)
 // 헤드폰은 가운데 띠를 늘려 양쪽 귀 덮개가 얼굴이 아니라 볼 옆에 오게 한다.
 if(id==='h_phones'){const m=Math.round(w*.5);n.width=w+m;x.drawImage(p,0,0,w/2,h,0,0,w/2,h);x.drawImage(p,w/2-1,0,2,h*.3,w/2-1,0,m+2,h*.3);x.drawImage(p,w/2,0,w/2,h,w/2+m,0,w/2,h);return n}
 x.drawImage(p,0,0)
 if(hole[id]){const o=hole[id];x.globalCompositeOperation='destination-out';x.beginPath();x.ellipse(w/2,h*o[0],w*o[1],h*o[2],0,0,7);x.fill();x.fillRect(w*(.5-o[1]),h*o[0],w*o[1]*2,h);return n}
 x.globalCompositeOperation='destination-in';const g=x.createLinearGradient(0,0,0,h)
 if(hoop[id]){g.addColorStop(hoop[id]-.12,'#0000');g.addColorStop(hoop[id]+.06,'#000')}else{g.addColorStop(c[3],'#000');g.addColorStop(Math.min(1,c[3]+.24),'#0000')}
 x.fillStyle=g;x.fillRect(0,0,w,h);return n
}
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
// 겹치는 차례: 등 쪽 옷 → 몸 → 옷 그늘 → 망토 앞자락 → 목걸이 → 머리(턱과 귀가 옷을 덮는다) → 모자 그늘 → 모자
const copy=(el,cls)=>{const i=document.createElement('img');i.alt='';i.src=el.src;i.className=cls;i.style.cssText='width:100%;height:100%';return i}
function cover(el,parent,look,act){
 const w=of(look),key=base(look),t=heads[key]?.[act]
 if(!sign(w).replaceAll(',','')||!t||el.tagName==='CANVAS')return null
 const box=document.createElement('span'),under=document.createElement('span'),parts={};box.className='wears';under.className='wears under';for(const s of [box,under])s.setAttribute('aria-hidden','true')
 const b={el,box,under,parts,w,key,t,move:act!=='idle'&&act!=='talk',from:performance.now(),time:globalThis.Film?.length?.(look,act)||4000,seen:false,skins:[]};boxes.add(b)
 const pic=(slot,id,make)=>{const hold=document.createElement('span');hold.className='wearHold';(slot==='back'||slot==='hoop'?under:box).append(hold)
  const p=img(id),put=()=>{const c=make?make(id):p;if(!c)return;let n;if(c===p){n=document.createElement('img');n.alt='';n.src=src(id)}else{n=document.createElement('canvas');n.width=c.width;n.height=c.height;n.getContext('2d').drawImage(c,0,0)}n.className='w-'+slot;n.tall=(c.naturalHeight||c.height)/(c.naturalWidth||c.width);hold.replaceWith(n);parts[slot]=n}
  if(p.complete&&p.naturalWidth)put();else p.addEventListener('load',put,{once:true})}
 const skin=cls=>{const n=copy(el,cls);box.append(n);b.skins.push(n);return n}
 if(w.back&&fit[w.back])pic('back',w.back)
 const robed=!!clasp[w.back]
 if(robed||fit[w.neck])b.dark=skin('w-dark')
 if(robed)pic('robe',w.back,robe)
 if(fit[w.neck])pic('neck',w.neck)
 if(robed||fit[w.neck])b.head=skin('w-head')
 if(sit[w.hat]){if(hoop[w.hat])pic('hoop',w.hat);b.shade=skin('w-shade');pic('hat',w.hat,hatPic)}
 el.addEventListener('load',()=>{b.from=performance.now();for(const n of b.skins)if(n.src!==el.src)n.src=el.src;step(b)},{once:true})
 parent.append(under,box);step(b);return b
}
// 가려 보이는 자리(타원)를 바꾼다. 조금 움직인 것은 그대로 두어 휴대폰이 덜 바쁘다.
function veil(n,x,y,rx,ry,from){
 const now=[x,y,rx,ry].map(Math.round).join();if(n.veil===now)return;n.veil=now
 const m='radial-gradient('+Math.max(1,rx).toFixed(0)+'px '+Math.max(1,ry).toFixed(0)+'px at '+x.toFixed(0)+'px '+y.toFixed(0)+'px,#000 '+from+'%,transparent 100%)';n.style.webkitMaskImage=n.style.maskImage=m
}
function step(b){
 const e=b.el
 if(!e.isConnected){if(b.seen||performance.now()-b.from>9000){b.box.remove();b.under.remove();boxes.delete(b)}return}
 b.seen=true
 const W=e.offsetWidth,H=e.offsetHeight;if(!W||!H)return
 const cs=getComputedStyle(e)
 for(const s of [b.box,b.under]){const st=s.style;st.left=e.offsetLeft+'px';st.top=e.offsetTop+'px';st.width=W+'px';st.height=H+'px';st.transform=cs.transform;st.transformOrigin=cs.transformOrigin;st.opacity=cs.opacity==='0'?0:1;st.visibility=cs.visibility}
 for(const n of b.skins)if(n.src!==e.src&&e.src)n.src=e.src
 const n=b.t.t.length,q=((performance.now()-b.from)%b.time)/b.time*n,i=Math.floor(q)%n,a=b.t.t[i],c=b.t.t[(i+1)%n]
 const on=!!a,hatOn=on&&!a[5];for(const [slot,p] of Object.entries(b.parts))p.style.opacity=on&&(hatOn||slot!=='hat'&&slot!=='hoop')?1:0
 for(const k of b.skins)k.style.display=on&&(hatOn||k!==b.shade)?'':'none'
 if(!on)return
 const f=c?q-Math.floor(q):0,v=a.slice(0,5).map((x,k)=>x+((c||a)[k]-x)*f)
 const hx=(v[0]+(aside[b.key]||0)*b.t.w)/1000*W,hw=b.t.w/1000*W,low=b.move?hw*(b.key==='snake'||b.key==='parrot'?.14:0):0,hy=v[1]/1000*H+low,nx=v[2]/1000*W,ny=v[3]/1000*H+low+(b.move?hw*.06:0),nw=b.t.n/1000*W,long=Math.max(ny-hy,hw*.5),cut=clasp[b.w.back]
 for(const [slot,p] of Object.entries(b.parts)){
  const hat=slot==='hat'||slot==='hoop',h0=hat&&sit[b.w.hat],[k,y]=hat?h0:fit[b.w[slot==='robe'?'back':slot]]
  const tall=p.tall*(h0?.[4]||1)
  let width=(hat?hw:nw)*k
  // 망토 자락은 발끝까지만 내려온다.
  if(!hat&&slot!=='neck'&&cut)width=Math.min(width,Math.max(0,H-ny)*1.04/(1-y)/tall)
  const high=width*tall,drape=slot==='robe'||slot==='back'&&cut;if(drape)width*=.86
  const x=hat?hx:nx,to=hat?hy+long*(brow[b.key]||.26)*h0[2]:ny
  p.style.width=width+'px';p.style.height=high+'px'
  p.style.transform='translate('+(x-width/2).toFixed(1)+'px,'+(to-high*y).toFixed(1)+'px) rotate('+(v[4]*(drape?.3:1)).toFixed(1)+'deg)'
  p.style.transformOrigin='50% '+y*100+'%'
 }
 if(b.head)veil(b.head,(hx+nx)/2,hy+long*.3,hw*1.15,long*.7,95)
 if(b.dark)veil(b.dark,nx,ny+nw*.1,nw*.72,nw*.5,35)
 if(b.shade)veil(b.shade,hx,hy+long*(brow[b.key]||.26)*sit[b.w.hat][2]*.9,hw*.62,long*.2,35)
}
let busy=0
function loop(){busy=0;if(!document.hidden)for(const b of [...boxes])step(b);if(boxes.size)busy=requestAnimationFrame(loop)}
const wake=()=>{busy||=requestAnimationFrame(loop)}
globalThis.Wear={ready,img,src,fit,sit,brow,hoop,robe,hatPic,of,sign,clasp,collar,
 cover(...a){const b=cover(...a);if(b)wake();return b},
 // 우리 집 아이들이 입은 것 {종류:{hat,neck,back}}. 바뀌었으면 true
 set(next){const was=JSON.stringify(worn);worn=next||{};return was!==JSON.stringify(worn)},
 with(w,fn){const was=over;over=w||{};try{return fn()}finally{over=was}},
 // 이 물건을 새로 입었을 때 쓰는 열쇠(그림을 다시 만들지 정한다)
 key:look=>sign(of(look))}
})()
