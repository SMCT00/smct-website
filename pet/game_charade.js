// 우리 집 몸짓왕: 사진 겨루기는 카메라로 몸짓을 찍어 동물 몸짓과 얼마나 비슷한지 재고, 눈으로 맞히기는 식구가 네 가지 가운데 고른다.
// 사진은 이 기기 안에서만 견주고 어디에도 보내거나 남기지 않는다.
;(()=>{
const does={eat:'밥 먹기',ball:'공놀이하기',sleep:'쿨쿨 자기',wash:'목욕하기',love:'쓰다듬으면 좋아하기',roam:'걸어가기'},TIME=60000
// 흉내 내는 사람에게만 보이는 몸짓 도움말: 동물 하나, 행동 하나.
const like={dog:'두 손을 머리 옆에 늘어뜨려 귀를 만들고 엉덩이를 흔들어요',cat:'손을 둥글게 말아 얼굴을 닦고 살금살금 움직여요',rabbit:'두 손을 머리 위에 세우고 깡충 뛰어요',parrot:'두 팔을 파닥이고 고개를 까딱까딱해요',whale:'두 팔을 크게 벌려 천천히 헤엄치고 물을 뿜어요',turtle:'등을 웅크리고 목을 쏙 넣었다 천천히 빼요',lizard:'바닥에 엎드려 팔다리를 넓게 벌리고 재빨리 멈춰요',chameleon:'눈을 이리저리 굴리다 혀를 쭉 내밀어요',snake:'두 손을 모아 몸을 구불구불 흔들고 혀를 날름해요',monkey:'한 손은 머리, 한 손은 옆구리를 긁으며 폴짝여요'},
 act={eat:'손을 입으로 가져가 냠냠 씹어요',ball:'공을 던지고 받는 시늉을 해요',sleep:'두 손을 베고 눈을 감아요',wash:'머리와 몸을 북북 문질러요',love:'머리를 내밀고 기분 좋게 눈을 감아요',roam:'제자리에서 그 동물처럼 걸어요'}
// 같은 동물이나 같은 행동이 잇달아 나오지 않게 섞는다.
function deck(species,rand=Math.random){
 const left=species.flatMap(s=>Object.keys(does).map(d=>[s,d])).sort(()=>rand()-.5),out=[]
 while(left.length){const [s,d]=out.at(-1)||[];let i=left.findIndex(c=>c[0]!==s&&c[1]!==d);if(i<0)i=0;out.push(...left.splice(i,1))}
 return out
}
// 사진 겨루기 몸짓: 관절 자리(키를 1로 본 가로·세로). 거울처럼 뒤집어 해도 된다.
// 차례: 머리, 목, 엉덩이, 왼팔꿈치, 왼손, 오른팔꿈치, 오른손, 왼무릎, 왼발, 오른무릎, 오른발
const poses={
 dog:{say:'두 손을 머리 옆에 대고 팔꿈치를 활짝 벌려 귀를 만들어요',p:[[0,.09],[0,.2],[0,.52],[-.25,.19],[-.1,.1],[.25,.19],[.1,.1],[-.1,.75],[-.12,1],[.1,.75],[.12,1]]},
 cat:{say:'한 손은 얼굴 옆에 둥글게 들고, 다른 팔은 옆으로 비스듬히 내려요',p:[[.02,.09],[0,.2],[0,.52],[-.2,.32],[-.3,.45],[.2,.3],[.17,.1],[-.08,.75],[-.1,1],[.08,.75],[.1,1]]},
 rabbit:{say:'두 팔을 머리 위로 곧게 모아 긴 귀를 만들고, 무릎을 활짝 벌려 뛸 준비를 해요',p:[[0,.32],[0,.43],[0,.72],[-.1,.26],[-.07,.02],[.1,.26],[.07,.02],[-.24,.82],[-.19,1],[.24,.82],[.19,1]]},
 parrot:{say:'두 팔을 양옆으로 쭉 펴서 날개를 만들어요',p:[[0,.09],[0,.2],[0,.52],[-.22,.21],[-.43,.2],[.22,.21],[.43,.2],[-.07,.75],[-.08,1],[.07,.75],[.08,1]]},
 whale:{say:'두 팔을 위로 크게 벌려 물을 뿜는 모양을 만들어요',p:[[0,.24],[0,.34],[0,.62],[-.2,.19],[-.33,.02],[.2,.19],[.33,.02],[-.05,.81],[-.05,1],[.05,.81],[.05,1]]},
 turtle:{say:'쪼그려 앉아 무릎을 안고 몸을 동그랗게 말아요',p:[[0,.17],[0,.34],[0,.78],[-.3,.5],[-.14,.68],[.3,.5],[.14,.68],[-.28,.62],[-.2,1],[.28,.62],[.2,1]]},
 lizard:{say:'다리를 아주 넓게 벌리고 두 팔을 비스듬히 아래로 뻗어요',p:[[0,.12],[0,.25],[0,.6],[-.24,.38],[-.42,.52],[.24,.38],[.42,.52],[-.23,.78],[-.38,1],[.23,.78],[.38,1]]},
 chameleon:{say:'한 팔만 옆으로 쭉 뻗어 긴 혀를 만들어요',p:[[0,.09],[0,.2],[0,.52],[-.1,.35],[-.09,.5],[.23,.21],[.45,.2],[-.07,.75],[-.08,1],[.07,.75],[.08,1]]},
 snake:{say:'두 손을 머리 위로 모으고 몸을 옆으로 활처럼 휘어요',p:[[.14,.28],[.07,.38],[-.06,.65],[.16,.2],[.34,.08],[.27,.24],[.36,.1],[-.02,.83],[.04,1],[.02,.83],[.1,1]]},
 monkey:{say:'한 손은 머리를 긁고 한 손은 허리에 대고 다리를 벌려 구부려요',p:[[0,.12],[0,.24],[0,.6],[-.25,.36],[-.07,.5],[.26,.16],[.07,.06],[-.25,.77],[-.17,1],[.25,.77],[.17,1]]}}
// 그냥 서 있는 모습들: 이쪽에 더 가까우면 몸짓을 한 것이 아니다.
const plain=[[[0,.09],[0,.2],[0,.52],[-.12,.36],[-.12,.52],[.12,.36],[.12,.52],[-.06,.75],[-.07,1],[.06,.75],[.07,1]],[[0,.09],[0,.2],[0,.52],[-.16,.35],[-.2,.5],[.16,.35],[.2,.5],[-.1,.75],[-.13,1],[.1,.75],[.13,1]]]
const GW=64,GH=56
// 관절 그림을 작은 칸 그림(0/1)으로 그린다. 이 칸 그림끼리 겹치는 만큼이 비슷한 정도다.
function figure(p,fat=1){
 const g=new Float32Array(GW*GH),limb=[[1,2,.105],[1,3,.05],[3,4,.042],[1,5,.05],[5,6,.042],[2,7,.065],[7,8,.05],[2,9,.065],[9,10,.05]]
 const put=(a,b,r)=>{for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const X=(x+.5-GW/2)/(GH-4),Y=(y-1.5)/(GH-4),dx=b[0]-a[0],dy=b[1]-a[1],q=Math.max(0,Math.min(1,((X-a[0])*dx+(Y-a[1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(X-a[0]-dx*q,Y-a[1]-dy*q)<r*fat)g[y*GW+x]=1}}
 put(p[0],p[0],.085);for(const [a,b,r] of limb)put(p[a],p[b],r)
 return g
}
// 오려 낸 사람 모양을 같은 크기 칸에 맞춘다: 머리끝과 발끝을 위아래에, 몸 무게의 가운데를 가운데에.
function fitMask(m,w,h){
 let top=h,low=-1,sum=0,n=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x]){top=Math.min(top,y);low=Math.max(low,y);sum+=x;n++}
 const tall=low-top+1;if(n<w*h*.012||tall<h*.22)return null
 const mid=sum/n,k=tall/(GH-4),g=new Float32Array(GW*GH)
 for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const X=Math.round(mid+(x+.5-GW/2)*k),Y=Math.round(top+(y-1.5)*k);if(X>=0&&Y>=0&&X<w&&Y<h&&m[Y*w+X])g[y*GW+x]=1}
 return g
}
// 가장 가까운 몸까지의 거리(칸). 팔이 조금 비껴 가도 그만큼만 깎이게 겹침 대신 거리로 잰다.
function far(g){
 const d=new Float32Array(g.length),at=(x,y)=>x<0||y<0||x>=GW||y>=GH?99:d[y*GW+x]
 for(let i=0;i<g.length;i++)d[i]=g[i]?0:99
 for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)d[y*GW+x]=Math.min(at(x,y),at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+1.4,at(x+1,y-1)+1.4)
 for(let y=GH-1;y>=0;y--)for(let x=GW-1;x>=0;x--)d[y*GW+x]=Math.min(at(x,y),at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+1.4,at(x-1,y+1)+1.4)
 return d
}
const shape=g=>({g,d:far(g)})
// 두 모양이 다른 정도: 벗어난 칸의 거리 합을 몸 넓이로 나눈다.
function apart(a,b){let s=0,n=0;for(let i=0;i<a.g.length;i++){if(a.g[i]){s+=Math.min(9,b.d[i])**1.5;n++}if(b.g[i]){s+=Math.min(9,a.d[i])**1.5;n++}}return n?s/n:99}
const flipped=g=>{const o=new Float32Array(g.length);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)o[y*GW+x]=g[y*GW+GW-1-x];return o}
const shifted=(g,d)=>{const o=new Float32Array(g.length);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const q=x-d;if(q>=0&&q<GW)o[y*GW+x]=g[y*GW+q]}return o}
const nearest=(mine,l)=>Math.min(...mine.flatMap(m=>l.map(t=>apart(m,t))))
let bank
// 몸짓 그림은 사진과 똑같이 크기를 맞춰 둔다.
const ready=()=>bank||=(()=>{
 const sets=Object.fromEntries([...Object.entries(poses).map(([k,v])=>[k,[v.p]]),['plain',plain]].map(([k,l])=>[k,l.flatMap(p=>[.9,1.25].flatMap(f=>{const g=fitMask(figure(p,f),GW,GH);return [shape(g),shape(flipped(g))]}))]))
 return {sets,base:Object.fromEntries(Object.keys(poses).map(k=>[k,nearest(sets.plain,sets[k])]))}
})()
// 비슷한 정도(0~100): 가만히 서 있으면 0, 그림과 거의 같으면 100. 50은 몸짓을 절반 넘게 해낸 것이다.
function compare(g){
 const {sets,base}=ready(),mine=[-3,0,3].map(d=>shape(shifted(g,d))),out={}
 for(const k of Object.keys(poses))out[k]=Math.round(100*Math.max(0,Math.min(1,(base[k]-nearest(mine,sets[k]))/(base[k]*.82))))
 return out
}
// 반을 넘고, 열 동물 가운데 이 동물과 가장 비슷해야 맞은 것이다.
function judge(g,want){
 const all=compare(g),[near,top]=Object.entries(all).sort((a,b)=>b[1]-a[1])[0],score=all[want]
 return {score,near:top?near:'',ok:score>=50&&score>=top-4,all}
}
// 빈 배경 사진과 견주어 사람만 오려 낸다(w×h, RGBA 두 장).
function cut(back,now,w,h){
 const n=w*h,d=new Float32Array(n),gain=[1,1,1]
 // 사람이 들어오면 카메라 밝기가 바뀐다. 가장자리 색으로 밝기를 맞춘다.
 for(let c=0;c<3;c++){const r=[];for(let y=0;y<h;y++)for(const x of [0,1,2,w-3,w-2,w-1]){const i=(y*w+x)*4+c;if(now[i]>12)r.push((back[i]+1)/(now[i]+1))}r.sort((a,b)=>a-b);gain[c]=Math.max(.5,Math.min(2,r[r.length>>1]||1))}
 for(let i=0;i<n;i++){const a=[0,1,2].map(c=>back[i*4+c]),b=[0,1,2].map(c=>now[i*4+c]*gain[c]),la=(a[0]+a[1]+a[2])/3+12,lb=(b[0]+b[1]+b[2])/3+12
  // 밝기만 어두워진 곳은 그림자일 수 있어 색 차이를 더 본다.
  const tint=Math.abs(a[0]/la-b[0]/lb)+Math.abs(a[1]/la-b[1]/lb)+Math.abs(a[2]/la-b[2]/lb);d[i]=Math.abs(la-lb)*.8+tint*110}
 const s=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0,c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<w&&Y<h){v+=d[Y*w+X];c++}}s[y*w+x]=v/c}
 // 빈 방의 잔 반짝임보다 뚜렷하게 달라진 곳이 사람이다. 맨팔처럼 벽과 비슷한 색도 놓치지 않게 낮게 잡는다.
 const sorted=Float32Array.from(s).sort(),mid=sorted[n*.3|0],cutAt=Math.max(11,Math.min(26,mid*2.6+4))
 const m=new Uint8Array(n);for(let i=0;i<n;i++)m[i]=s[i]>cutAt?1:0
 // 가장 큰 덩어리만 남기고 속에 난 구멍을 메운다.
 const keep=(val,pick)=>{const seen=new Int32Array(n),q=new Int32Array(n),sizes=[0];let id=0;for(let i=0;i<n;i++)if(m[i]===val&&!seen[i]){id++;let a=0,b=0,edge=false;q[b++]=i;seen[i]=id;while(a<b){const c=q[a++],x=c%w,y=c/w|0;if(!x||!y||x===w-1||y===h-1)edge=true;for(const e of [x?c-1:-1,x<w-1?c+1:-1,y?c-w:-1,y<h-1?c+w:-1])if(e>=0&&m[e]===val&&!seen[e]){seen[e]=id;q[b++]=e}}sizes.push(edge&&!val?-1:b)}pick(seen,sizes)}
 keep(1,(seen,sizes)=>{const big=sizes.indexOf(Math.max(...sizes));for(let i=0;i<n;i++)if(m[i]&&seen[i]!==big&&sizes[seen[i]]<sizes[big]*.12)m[i]=0})
 keep(0,(seen,sizes)=>{for(let i=0;i<n;i++)if(!m[i]&&sizes[seen[i]]>0&&sizes[seen[i]]<n*.012)m[i]=1})
 return m
}
// 단추를 누르다 휴대폰이 조금 밀리면 방 전체가 달라진 것으로 보인다. 빈 방 사진을 옮겨 가며 가장 잘 맞는 자리를 찾는다.
function align(back,now,w,h){
 const lum=(d,i)=>d[i*4]+d[i*4+1]+d[i*4+2],A=new Float32Array(w*h),B=new Float32Array(w*h);for(let i=0;i<w*h;i++){A[i]=lum(back,i);B[i]=lum(now,i)}
 // 사람이 가린 곳이 결과를 흔들지 않게 한 칸의 차이는 60까지만 센다.
 const off=(dx,dy,st)=>{let s=0,n=0;for(let y=Math.max(0,dy);y<Math.min(h,h+dy);y+=st)for(let x=Math.max(0,dx);x<Math.min(w,w+dx);x+=st){s+=Math.min(60,Math.abs(B[y*w+x]-A[(y-dy)*w+x-dx]));n++}return s/n}
 const still=off(0,0,2);let best=[still,0,0]
 for(let dy=-14;dy<=14;dy+=2)for(let dx=-20;dx<=20;dx+=2){const v=off(dx,dy,3);if(v<best[0]-.01)best=[v,dx,dy]}
 const [,X,Y]=best;best[0]=off(X,Y,2);for(let dy=Y-1;dy<=Y+1;dy++)for(let dx=X-1;dx<=X+1;dx++){const v=off(dx,dy,2);if(v<best[0])best=[v,dx,dy]}
 const [v,dx,dy]=best;if(!dx&&!dy||v>still*.9)return {d:back,dx:0,dy:0}
 const d=new Float32Array(back.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=x-dx,sy=y-dy,inside=sx>=0&&sy>=0&&sx<w&&sy<h,i=(y*w+x)*4,j=(sy*w+sx)*4;for(let c=0;c<4;c++)d[i+c]=inside?back[j+c]:now[i+c]}
 return {d,dx,dy}
}
const shuffle=(a,r=Math.random)=>a.map(v=>[r(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1])
// 눈으로 맞히기: 정답 하나와 헷갈리는 셋
function choices(card,species,r=Math.random){
 const acts=Object.keys(does),[s,d]=card,other=shuffle(species.filter(x=>x!==s),r),act2=shuffle(acts.filter(x=>x!==d),r)
 return shuffle([[s,d],[s,act2[0]],[other[0],d],[other[1],act2[1]]],r)
}
Games.add('charade',{name:'우리 집 몸짓왕',age:'온 가족',icon:'monkey',logic:{deck,like,act,poses,figure,fitMask,compare,judge,cut,align,choices},
 how:'몸으로 동물을 흉내 내요. 사진 겨루기는 카메라가 몸짓을 찍어 50% 넘게 비슷하면 맞은 거예요. 눈으로 맞히기는 식구가 네 가지 가운데 골라야 해요.',
 start(stage,api){
  const {make,button}=api;let best=0,turn=0
  const list=lines=>{const o=make('ol');for(const l of lines)o.append(make('li',null,l));return o}
  const finish=()=>api.end({score:best,unit:'개',line:'우리 식구 몸짓은 정말 최고야!'})
  const menu=()=>{
   const box=make('div','ready'),can=!!navigator.mediaDevices?.getUserMedia;box.append(make('h2',null,'어떻게 겨룰까요?'))
   if(can)box.append(button('사진 겨루기',()=>{box.remove();shoot()},'primary'),make('p',null,'휴대폰을 세워 두고 몸 전체가 나오게 서요.'))
   box.append(button('눈으로 맞히기',()=>{box.remove();pass()},can?'':'primary'),make('p',null,'한 사람이 흉내 내고 식구가 답을 골라요.'));stage.append(box)
  }
  // 몸짓 그림: 관절을 굵은 선으로 잇는다.
  const sketch=(k,size)=>{
   const c=make('canvas','sketch'),x=c.getContext('2d'),p=poses[k].p,at=([a,b])=>[size*.5+a*size*.88,size*.05+b*size*.88];c.width=c.height=size*2;c.style.width=c.style.height=size+'px';x.scale(2,2);x.lineCap=x.lineJoin='round'
   const line=(ids,w,color)=>{x.beginPath();ids.forEach((i,n)=>x[n?'lineTo':'moveTo'](...at(p[i])));x.lineWidth=w*size;x.strokeStyle=color;x.stroke()}
   line([2,7,8],.085,'#4f6fb3');line([2,9,10],.085,'#4f6fb3');line([1,2],.17,'#e5762f');line([1,3,4],.07,'#f3b27a');line([1,5,6],.07,'#f3b27a');x.beginPath();x.arc(...at(p[0]),.082*size,0,7);x.fillStyle='#f3b27a';x.fill();return c
  }
  // ── 사진 겨루기 ──
  async function shoot(){
   const box=make('div','cam'),v=make('video'),say=make('div','camSay'),side=make('div','camCard'),row=make('div','row'),big=make('b','camCount')
   v.playsInline=v.muted=true;v.setAttribute('playsinline','');v.setAttribute('aria-label','카메라 화면');box.append(v,side,big,say,row);stage.append(box)
   // 앞뒤 카메라 바꾸기: 카메라가 둘 이상일 때만 단추가 나온다.
   let stream,facing='user',turning=false;const flip=button('카메라 돌리기',async()=>{if(turning)return;turning=true;facing=facing==='user'?'environment':'user';if(await open())empty();turning=false},'camFlip');flip.hidden=true;box.append(flip)
   const off=()=>{for(const t of stream?.getTracks()||[])t.stop();stream=null};api.signal.addEventListener('abort',off,{once:true})
   // 앱을 가리면 카메라를 바로 끄고, 돌아오면 다시 켤 단추를 보여 준다.
   api.onpause=hidden=>{if(!hidden||!stream||!box.isConnected)return;off();run++;big.textContent='';side.replaceChildren();say.textContent='쉬는 동안 카메라를 껐어요.';row.replaceChildren(button('카메라 다시 켜기',async()=>{if(await open())empty()},'primary'))}
   const open=async()=>{
    off();run++;row.replaceChildren();side.replaceChildren();big.textContent='';say.textContent='카메라를 켜고 있어요. 허락을 물으면 허용을 눌러 주세요.'
    try{
     const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:640},height:{ideal:640}},audio:false});stream=s
     if(api.signal.aborted||!box.isConnected){off();return false}
     const at=s.getVideoTracks()[0];box.classList.toggle('rear',(at.getSettings?.().facingMode||facing)==='environment')
     // 전화가 오거나 다른 앱이 카메라를 쓰면 꺼진다. 다시 켤 길을 준다.
     at.addEventListener('ended',()=>{if(stream!==s||api.signal.aborted)return;run++;big.textContent='';say.textContent='카메라가 꺼졌어요.';row.replaceChildren(button('카메라 다시 켜기',async()=>{if(await open())empty()},'primary'))})
     v.srcObject=s;await v.play();for(let i=0;i<40&&!v.videoWidth;i++)await wait(50)
     const all=await navigator.mediaDevices.enumerateDevices?.().catch(()=>[])||[];flip.hidden=all.filter(d=>d.kind==='videoinput').length<2
     return true
    }catch{off();flip.hidden=true;say.textContent='카메라를 켤 수 없어요. 카메라를 허용하거나 눈으로 맞히기로 해 봐요.';row.replaceChildren(button('다시 켜기',async()=>{facing='user';if(await open())empty()}),button('눈으로 맞히기',()=>{box.remove();pass()},'primary'));return false}
   }
   const w=120,frame=()=>{const c=make('canvas'),h=Math.max(60,Math.round(w*(v.videoHeight||160)/(v.videoWidth||120)));c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,w,h);return {c,h,d:x.getImageData(0,0,w,h).data}}
   // 세는 동안 카메라를 돌리면 그 차례는 그만둔다.
   let run=0;const wait=ms=>new Promise(r=>api.later(r,ms)),count=async(n,text)=>{const mine=run;for(let i=n;i>0;i--){say.textContent=text;big.textContent=i;api.tone(i===1?784:520,110);await wait(1000);if(mine!==run)return false}big.textContent='';return true}
   let back=null,left=5,right=0,sum=0;const queue=shuffle(Object.keys(poses))
   const empty=()=>{
    side.replaceChildren();say.textContent='휴대폰을 세워 두고, 모두 화면 밖으로 나가 주세요. 빈 방을 먼저 찍어요.'
    row.replaceChildren(button('빈 방 찍기',async()=>{row.replaceChildren();if(!await count(4,'화면 밖으로 나가요!'))return;const all=[];for(let i=0;i<5;i++){all.push(frame());await wait(90)}
     // 다섯 장을 섞어 반짝임을 줄인다.
     const d=new Float32Array(all[0].d.length);for(const f of all)for(let i=0;i<d.length;i++)d[i]+=f.d[i]/all.length;back={h:all[0].h,d};api.chime(1);round()},'primary'))
   }
   const round=()=>{
    if(!left)return over()
    const k=queue[(5-left)%queue.length]
    side.replaceChildren(api.animal(k,'idle',84),sketch(k,118));say.textContent=api.names[k]+'! '+poses[k].say
    row.replaceChildren(button('다시 빈 방 찍기',empty),button('찍을게요',async()=>{
     row.replaceChildren();if(!await count(6,poses[k].say))return;let got=null,moved=0;const mine=run
     // 짧게 여섯 장을 찍어 가장 잘 나온 것을 고른다.
     for(let i=0;i<6;i++){const f=frame();if(f.h!==back.h)moved++;else{const m=cut(align(back.d,f.d,w,f.h).d,f.d,w,f.h);let n=0;for(const q of m)n+=q;if(n>m.length*.55){moved++;await wait(130);continue}const g=fitMask(m,w,f.h);if(g){const j=judge(g,k);if(!got||j.score>got.score)got={...j,f,m}}}await wait(130)}
     if(mine!==run)return
     // 휴대폰이 움직이거나 돌아가면 빈 방 사진과 맞지 않는다. 점수를 깎지 않고 다시 찍게 한다.
     if(moved>3){api.oops();say.textContent='휴대폰이 움직였거나 너무 가까이 있어요. 휴대폰을 세워 두고 빈 방부터 다시 찍어요.';row.replaceChildren(button('빈 방부터 다시',empty,'primary'));return}
     api.tone(1040,90);left--;result(k,got)
    },'primary'))
   }
   const result=(k,got)=>{
    if(!got){left++;say.textContent='몸이 잘 안 보였어요. 조금 뒤로 가서 머리부터 발까지 나오게 서 주세요.';row.replaceChildren(button('다시 빈 방 찍기',empty),button('다시 해 보기',round,'primary'));return}
    const x=got.f.c.getContext('2d'),im=x.getImageData(0,0,w,got.f.h);for(let i=0;i<got.m.length;i++)if(!got.m[i]){im.data[i*4]=im.data[i*4]*.35+150;im.data[i*4+1]=im.data[i*4+1]*.35+140;im.data[i*4+2]=im.data[i*4+2]*.35+130}x.putImageData(im,0,0)
    const shot=make('div','camShot'),pct=make('b',null,got.score+'%');got.f.c.className='photo';shot.append(got.f.c,sketch(k,130),pct);box.append(shot);sum+=got.score
    if(got.ok){right++;best=Math.max(best,right);api.score(right+'개');api.chime(right);api.confetti(.5,.35,26);say.textContent='맞았어요! '+api.names[k]+((api.names[k].charCodeAt(api.names[k].length-1)-44032)%28?'과 ':'와 ')+got.score+'% 비슷해요!'}
    else{api.oops();say.textContent=got.score>=50&&got.near?'비슷하긴 한데 '+api.names[got.near]+'에 더 가까워 보여요!':got.score+'% 비슷해요. 50%를 넘어야 맞아요. '+poses[k].say}
    row.replaceChildren(button(left?'다음 몸짓':'결과 보기',()=>{shot.remove();round()},'primary'))
   }
   const over=()=>{off();box.remove();const r=make('div','ready');api.chime(4);r.append(make('h2',null,right+'개 맞혔어요!'),make('p',null,'평균 '+Math.round(sum/5)+'% 비슷했어요. 찍은 사진은 남기지 않고 지웠어요.'),button('다음 사람',()=>{r.remove();shoot()},'primary'),button('여기까지',()=>{r.remove();finish()}));stage.append(r)}
   if(await open())empty()
  }
  // ── 눈으로 맞히기: 맞았다고 누르는 단추는 없다. 식구가 답을 골라야 한다. ──
  const cards=deck(api.species)
  const pass=()=>{
   turn++;api.score('')
   const box=make('div','ready');box.append(make('h2',null,turn===1?'흉내 낼 사람이 휴대폰을 들어요':'다음 사람 차례예요'),list(['혼자만 그림을 보고 외운 뒤, 휴대폰을 식구에게 건네요.','말하지 말고 몸으로만 흉내 내요.','식구는 네 가지 가운데 하나를 골라요. 기회는 한 번이에요!']),button('준비됐어요',()=>{box.remove();go()},'primary'))
   stage.append(box)
  }
  const go=()=>{
   let left=TIME+30000,right=0,beep=5,card,over=false,fast=false,hold=true
   const box=make('div','play'),bar=make('div','clock'),fill=make('i'),body=make('div','guess');bar.append(fill);box.append(bar,body);stage.append(box)
   const next=()=>{
    hold=true;card=cards.shift();cards.push(card);const frame=make('div','card'),tip=make('div','tip')
    tip.append(make('b',null,'혼자만 보고 이렇게 흉내 내요'),make('span',null,like[card[0]]),make('span',null,act[card[1]]))
    const row=make('div','row');row.append(button('외웠어요, 식구에게 건네기',()=>ask(),'primary'));body.replaceChildren(frame,make('strong',null,api.names[card[0]]+' · '+does[card[1]]),tip,row)
    frame.append(api.animal(card[0],card[1],Math.min((frame.clientHeight||260)*.62,(frame.clientWidth||300)*.5)))
   }
   const ask=()=>{
    hold=false;const grid=make('div','four')
    for(const [s,d] of choices(card,api.species)){const b=button('',()=>{
     if(grid.dataset.done)return
     grid.dataset.done=1;const ok=s===card[0]&&d===card[1];for(const n of grid.children)n.classList.toggle('yes',n.dataset.k===card.join());b.classList.toggle('no',!ok)
     if(ok){right++;api.score(right+'개');api.chime(right);api.pop(right+'개!',.5,.35,right%5===0);api.confetti(.5,.4,14)}else api.oops()
     api.later(()=>{if(!over)next()},ok?900:1700)
    });b.dataset.k=s+','+d;b.append(api.animal(s,d,Math.min(118,stage.clientHeight*.16)),make('span',null,api.names[s]+' · '+does[d]));grid.append(b)}
    body.replaceChildren(make('strong',null,'무엇을 흉내 냈을까요?'),make('p',null,'흉내를 다 보고 나서 하나만 골라요.'),grid)
   }
   api.score('0개');next()
   api.every(dt=>{
    if(over)return
    left-=dt;fill.style.width=Math.max(0,left/(TIME+30000)*100)+'%'
    if(left<15000&&!fast){fast=true;api.speed(1.18);api.pop('15초 남았어요!',.5,.3,true)}
    if(left<beep*1000&&beep>0){beep--;api.tone(520,80)}
    if(left<=0){over=true;api.speed(1);box.remove();done(right)}
   })
  }
  const done=right=>{
   api.chime(4);if(right)api.confetti(.5,.3,24);best=Math.max(best,right)
   const box=make('div','ready');box.append(make('h2',null,right+'개 맞혔어요!'),make('p',null,right?'최고의 몸짓이었어요. 휴대폰을 다음 사람에게 넘겨 주세요.':'괜찮아요, 웃었으면 이긴 거예요!'),button('다음 사람',()=>{box.remove();pass()},'primary'),button('여기까지',()=>{box.remove();finish()}));stage.append(box)
  }
  menu()
 }})
})()
