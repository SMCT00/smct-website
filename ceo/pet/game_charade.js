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
const bones=[[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10]],heavy=[.5,1.6,2.4,1.6,2.4,1.2,1,1.2,1]
const turn=p=>p.map(([x,y])=>[-x,y])
// 가장 가까운 몸까지의 거리(칸)
function far(m,w,h){
 const d=new Float32Array(m.length),at=(x,y)=>x<0||y<0||x>=w||y>=h?999:d[y*w+x]
 for(let i=0;i<m.length;i++)d[i]=m[i]?0:999
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=Math.min(at(x,y),at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+1.4,at(x+1,y-1)+1.4)
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)d[y*w+x]=Math.min(at(x,y),at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+1.4,at(x-1,y+1)+1.4)
 return d
}
const dots=p=>[[...p[0],1],...bones.flatMap(([i,j],n)=>[.2,.45,.7,1].map(q=>[p[i][0]+(p[j][0]-p[i][0])*q,p[i][1]+(p[j][1]-p[i][1])*q,heavy[n]]))]
const gap=(p,X,Y)=>{let m=Math.hypot(X-p[0][0],Y-p[0][1])-.04;for(const [i,j] of bones){const u=p[i],v=p[j],dx=v[0]-u[0],dy=v[1]-u[1],q=Math.max(0,Math.min(1,((X-u[0])*dx+(Y-u[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(X-u[0]-dx*q,Y-u[1]-dy*q))}return m}
// 그림의 팔다리 자리에 몸이 없으면 많이, 그림 밖에 몸이 더 있으면 조금 깎는다. 방 물건이 조금 섞여도 괜찮게.
function cost(m,d,w,h,p){
 let top=h,low=0,sum=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x]){top=Math.min(top,y);low=Math.max(low,y);sum+=x;n++}
 if(n<w*h*.02)return 9
 let best=[9]
 for(const q of [p,turn(p)]){const pts=dots(q)
  for(const [t,base] of [[low-top+1,top],[h*SIZE,h*TOP]])for(const k of [.86,.93,1,1.06])for(const up of [0,.04,.08])for(let sx=-7;sx<=7;sx++){
   const R=t*k,Y0=base+(t-R)*(up?1:0)-up*(up?.5:0)*R,X0=w/2+sx*w*.025;let s=0,W=0
   for(const [x,y,g] of pts){const X=Math.round(X0+x*R),Y=Math.round(Y0+y*R),v=X<0||Y<0||X>=w||Y>=h?.1*R:d[Y*w+X];s+=g*Math.min(.16,v/R);W+=g}
   s/=W;if(s<best[0])best=[s,R,X0,Y0,q]
  }}
 const [miss,R,X0,Y0,q]=best;let extra=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(m[y*w+x])extra+=Math.min(.1,Math.max(0,gap(q,(x-X0)/R,(y-Y0)/R)-.085))*((y-Y0)/R>.56?0.2:1)
 return miss+extra*4/n*1.1
}
// 그냥 서 있는 모습이 그 그림과 얼마나 다른지를 0점으로 삼는다.
let bank
const ready=()=>bank||=(()=>{
 const w=120,h=160,m=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(gap(plain[0],(x+.5-w/2)/(h*SIZE),(y/h-TOP)/SIZE)<.045)m[y*w+x]=1
 const d=far(m,w,h);return Object.fromEntries(Object.entries(poses).map(([k,v])=>[k,cost(m,d,w,h,v.p)]))
})()
// 비슷한 정도(0~100). 반을 넘고, 다른 동물과 아주 다르지 않으면 맞은 것이다. 아슬아슬하면 식구가 심판이 된다.
function judge(m,w,h,want){
 const base=ready(),d=far(m,w,h),idle=Math.min(...plain.map(p=>cost(m,d,w,h,p))),all=Object.fromEntries(Object.entries(poses).map(([k,v])=>[k,Math.round(100*Math.max(0,Math.min(1,(base[k]-cost(m,d,w,h,v.p))/(base[k]*.75))))])),[near,top]=Object.entries(all).sort((a,b)=>b[1]-a[1])[0],mine=cost(m,d,w,h,poses[want].p),times=mine/Math.max(.004,idle),far_=want==='turtle'||want==='lizard'?1.05:1.45,score=times<far_?all[want]:Math.min(all[want],times<far_*1.5?45:20)
 return {score,near:top?near:'',ok:score>=50&&score>=top-20,close:score>=25,all}
}
const SIZE=.82,TOP=.09
// 사람만 가려내기: 빈 방 사진이 필요 없어 손에 들고 찍어도 된다.
// 화면의 몸 틀 안(머리·몸통)과 먼 둘레의 색을 배워, 어느 쪽에 더 가까운지 거듭 나누어 본다.
const maps=new Map()
function zones(want,w,h){
 const id=want+w+'x'+h;if(maps.has(id))return maps.get(id)
 const trunk=(p,X,Y)=>{const u=p[1],v=p[2],dx=v[0]-u[0],dy=v[1]-u[1],q=Math.max(0,Math.min(1,((X-u[0])*dx+(Y-u[1])*dy)/(dx*dx+dy*dy)));return Math.min(Math.hypot(X-p[0][0],Y-p[0][1])-.02,Math.hypot(X-u[0]-dx*q,Y-u[1]-dy*q))}
 const core=new Uint8Array(w*h),away=new Uint8Array(w*h),near=new Uint8Array(w*h),mine=poses[want].p,all=[...Object.values(poses).map(v=>v.p),...plain].flatMap(p=>[p,turn(p)])
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const X=(x+.5-w/2)/(h*SIZE),Y=(y/h-TOP)/SIZE,i=y*w+x
  if(Math.min(trunk(mine,X,Y),trunk(turn(mine),X,Y))<.06)core[i]=1
  const d=Math.min(...all.map(p=>gap(p,X,Y)));if(d>.1)away[i]=1;else if(d<.05)near[i]=1
 }
 const z={core,away,near};if(maps.size>20)maps.clear();maps.set(id,z);return z
}
// 색 무리 여섯으로 한쪽의 색을 적는다.
function colors(F,weight,n,K=6){
 const C=[],pick=[];for(let i=0;i<n;i+=3)if(weight[i]>.5)pick.push(i);if(pick.length<12)return null
 for(let k=0;k<K;k++){const i=pick[(pick.length-1)*(k+.5)/K|0]*3;C.push({m:[F[i],F[i+1],F[i+2]],v:400,w:1/K})}
 for(let r=0;r<6;r++){
  const S=C.map(()=>[0,0,0,0,0])
  for(const i of pick){let b=0,best=1e9;for(let k=0;k<K;k++){const m=C[k].m,d=(F[i*3]-m[0])**2+(F[i*3+1]-m[1])**2+(F[i*3+2]-m[2])**2;if(d<best){best=d;b=k}}const q=S[b];q[0]+=F[i*3];q[1]+=F[i*3+1];q[2]+=F[i*3+2];q[3]++;q[4]+=best}
  S.forEach((q,k)=>{if(q[3])C[k]={m:[q[0]/q[3],q[1]/q[3],q[2]/q[3]],v:Math.max(40,q[4]/q[3]/3),w:q[3]/pick.length};else C[k].w=0})
 }
 return C.filter(c=>c.w>.01)
}
const fitness=(C,F,i,stray)=>{let p=stray;for(const c of C){const d=(F[i*3]-c.m[0])**2+(F[i*3+1]-c.m[1])**2+(F[i*3+2]-c.m[2])**2;p+=c.w*Math.exp(-d/(2*c.v))/c.v**1.5}return p}
function person(d,w,h,want){
 const n=w*h,F=new Float32Array(n*3),z=zones(want,w,h);let a=new Float32Array(n),b=new Float32Array(n)
 for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],u=d[i*4+2];F[i*3]=(r+g+u)/3*.75;F[i*3+1]=(r-g)*1.3;F[i*3+2]=((r+g)/2-u)*1.1}
 // 이웃한 칸은 색이 비슷할수록 같은 편이 되게 한다.
 const R=new Float32Array(n),D=new Float32Array(n),tie=(i,j)=>1.7*Math.exp(-((F[i*3]-F[j*3])**2+(F[i*3+1]-F[j*3+1])**2+(F[i*3+2]-F[j*3+2])**2)/260)+.12
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x<w-1)R[i]=tie(i,i+1);if(y<h-1)D[i]=tie(i,i+w)}
 // 벽과 바닥: 둘레에서 시작해 색이 부드럽게 이어지는 곳은 방이다.
 const wall=new Uint8Array(n),todo=[];for(let i=0;i<n;i++)if(z.away[i]){wall[i]=1;todo.push(i)}
 while(todo.length){const i=todo.pop(),x=i%w;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!wall[j]&&!z.core[j]&&(F[i*3]-F[j*3])**2+(F[i*3+1]-F[j*3+1])**2+(F[i*3+2]-F[j*3+2])**2<25){wall[j]=1;todo.push(j)}}
 const bias=i=>z.core[i]?2.2:z.away[i]?-3:wall[i]?-4:z.near[i]?.35:-.5
 for(let i=0;i<n;i++)a[i]=z.core[i]?1:0
 let out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=z.away[i]||wall[i]*.9
 for(let round=0;round<4;round++){
  const me=colors(F,a,n),room=colors(F,out,n,8);if(!me||!room)return new Uint8Array(n)
  const U=new Float32Array(n);for(let i=0;i<n;i++)U[i]=Math.max(-5,Math.min(5,Math.log(fitness(me,F,i,round?2e-7:6e-7)/fitness(room,F,i,1e-7))))+bias(i)
  for(let i=0;i<n;i++)a[i]=1/(1+Math.exp(-U[i]))
  for(let k=0;k<10;k++){
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let s=U[i];if(x)s+=R[i-1]*(2*a[i-1]-1);if(x<w-1)s+=R[i]*(2*a[i+1]-1);if(y)s+=D[i-w]*(2*a[i-w]-1);if(y<h-1)s+=D[i]*(2*a[i+w]-1);b[i]=1/(1+Math.exp(-s))}
   ;[a,b]=[b,a]
  }
  for(let i=0;i<n;i++)out[i]=1-a[i]
 }
 // 몸통과 이어진 덩어리만 남기고 속에 난 구멍을 메운다.
 const m=new Uint8Array(n),thin=(i,x,y)=>(x>0&&a[i-1]>.5)+(x<w-1&&a[i+1]>.5)+(y>0&&a[i-w]>.5)+(y<h-1&&a[i+w]>.5)
 for(let i=0;i<n;i++)if(a[i]>.5&&thin(i,i%w,i/w|0)>1)m[i]=1
 const flood=(from,val)=>{const seen=new Uint8Array(n),q=from.filter(i=>m[i]===val);for(const i of q)seen[i]=1;while(q.length){const c=q.pop(),x=c%w,y=c/w|0;for(const e of [x?c-1:-1,x<w-1?c+1:-1,y?c-w:-1,y<h-1?c+w:-1])if(e>=0&&m[e]===val&&!seen[e]){seen[e]=1;q.push(e)}}return seen}
 const cells=[...Array(n).keys()],body=flood(cells.filter(i=>z.core[i]),1);for(let i=0;i<n;i++)m[i]=body[i]
 const open=flood(cells.filter(i=>{const x=i%w,y=i/w|0;return !x||!y||x===w-1||y===h-1}),0),hole=[];for(let i=0;i<n;i++)if(!m[i]&&!open[i])hole.push(i)
 if(hole.length<n*.02)for(const i of hole)m[i]=1
 return m
}
const shuffle=(a,r=Math.random)=>a.map(v=>[r(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1])
// 눈으로 맞히기: 정답 하나와 헷갈리는 셋
function choices(card,species,r=Math.random){
 const acts=Object.keys(does),[s,d]=card,other=shuffle(species.filter(x=>x!==s),r),act2=shuffle(acts.filter(x=>x!==d),r)
 return shuffle([[s,d],[s,act2[0]],[other[0],d],[other[1],act2[1]]],r)
}
Games.add('charade',{name:'우리 집 몸짓왕',age:'온 가족',icon:'monkey',logic:{deck,like,act,poses,judge,person,choices},
 how:'몸으로 동물을 흉내 내요. 사진 겨루기는 하얀 선에 몸을 맞추면 카메라가 얼마나 비슷한지 봐요. 눈으로 맞히기는 식구가 네 가지 가운데 골라야 해요.',
 start(stage,api){
  const {make,button}=api;let best=0,turn=0
  const list=lines=>{const o=make('ol');for(const l of lines)o.append(make('li',null,l));return o}
  const finish=()=>api.end({score:best,unit:'개',line:'우리 식구 몸짓은 정말 최고야!'})
  const menu=()=>{
   const box=make('div','ready'),can=!!navigator.mediaDevices?.getUserMedia;box.append(make('h2',null,'어떻게 겨룰까요?'))
   if(can)box.append(button('사진 겨루기',()=>{box.remove();shoot()},'primary'),make('p',null,'식구가 휴대폰을 들어 주거나 세워 두세요. 조금 흔들려도 괜찮아요.'))
   box.append(button('눈으로 맞히기',()=>{box.remove();pass()},can?'':'primary'),make('p',null,'한 사람이 흉내 내고 식구가 답을 골라요.'));stage.append(box)
  }
  // 몸짓 그림: 동물 잠옷을 입은 아이
  const sketch=(k,size)=>{const i=Object.keys(poses).indexOf(k),c=make('i','sketch');c.style.cssText='width:'+size+'px;height:'+size+'px;background-position:'+i%4/3*100+'% '+Math.floor(i/4)/2*100+'%';return c}
  // ── 사진 겨루기 ──
  async function shoot(){
   const box=make('div','cam'),view=make('div','camView'),v=make('video'),frameOf=make('canvas','camFrame'),say=make('div','camSay'),side=make('div','camCard'),row=make('div','row'),big=make('b','camCount')
   v.playsInline=v.muted=true;v.setAttribute('playsinline','');v.setAttribute('aria-label','카메라 화면');view.append(v,frameOf,side,big);box.append(view,say,row);stage.append(box)
   // 앞뒤 카메라 바꾸기: 카메라가 둘 이상일 때만 단추가 나온다.
   let stream,facing='environment',turning=false;const flip=button('카메라 돌리기',async()=>{if(turning)return;turning=true;facing=facing==='user'?'environment':'user';if(await open())round();turning=false},'camFlip');flip.hidden=true;view.append(flip)
   const off=()=>{for(const t of stream?.getTracks()||[])t.stop();stream=null};api.signal.addEventListener('abort',off,{once:true})
   const again=text=>{run++;big.textContent='';say.textContent=text;row.replaceChildren(button('카메라 다시 켜기',async()=>{if(await open())round()},'primary'))}
   // 앱을 가리면 카메라를 바로 끄고, 돌아오면 다시 켤 단추를 보여 준다.
   api.onpause=hidden=>{if(!hidden||!stream||!box.isConnected)return;off();side.replaceChildren();again('쉬는 동안 카메라를 껐어요.')}
   const open=async()=>{
    off();run++;row.replaceChildren();side.replaceChildren();big.textContent='';say.textContent='카메라를 켜고 있어요. 허락을 물으면 허용을 눌러 주세요.'
    try{
     const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:640},height:{ideal:640}},audio:false});stream=s
     if(api.signal.aborted||!box.isConnected){off();return false}
     const at=s.getVideoTracks()[0];box.classList.toggle('rear',(at.getSettings?.().facingMode||facing)==='environment')
     // 전화가 오거나 다른 앱이 카메라를 쓰면 꺼진다. 다시 켤 길을 준다.
     at.addEventListener('ended',()=>{if(stream===s&&!api.signal.aborted)again('카메라가 꺼졌어요.')})
     v.srcObject=s;await v.play();for(let i=0;i<40&&!v.videoWidth;i++)await wait(50)
     const all=await navigator.mediaDevices.enumerateDevices?.().catch(()=>[])||[];flip.hidden=all.filter(d=>d.kind==='videoinput').length<2
     return true
    }catch{off();flip.hidden=true;say.textContent='카메라를 켤 수 없어요. 카메라를 허용하거나 눈으로 맞히기로 해 봐요.';row.replaceChildren(button('다시 켜기',async()=>{if(await open())round()}),button('눈으로 맞히기',()=>{box.remove();pass()},'primary'));return false}
   }
   // 몸 틀: 머리와 발을 여기에 맞추면 잘 알아본다. 손에 들고 흔들려도 괜찮다.
   const guide=k=>{
    const W=300,H=Math.round(W*(v.videoHeight||400)/(v.videoWidth||300)),x=frameOf.getContext('2d'),at=([a,b])=>[W/2+a*H*SIZE,H*(TOP+b*SIZE)];frameOf.width=W;frameOf.height=H;frameOf.hidden=!k;if(!k)return
    const p=poses[k].p,R=H*SIZE,draw=(more,color)=>{x.strokeStyle=x.fillStyle=color;x.lineCap=x.lineJoin='round';for(const [l,w] of [[[1,2],.15],[[1,3,4],.07],[[1,5,6],.07],[[2,7,8],.085],[[2,9,10],.085]]){x.beginPath();l.forEach((i,n)=>x[n?'lineTo':'moveTo'](...at(p[i])));x.lineWidth=w*R+more;x.stroke()}x.beginPath();x.arc(...at(p[0]),.075*R+more/2,0,7);x.fill()}
    draw(7,'#fff');x.globalCompositeOperation='destination-out';draw(0,'#000');x.globalCompositeOperation='source-over'
   }
   const w=108,frame=()=>{const c=make('canvas'),h=Math.max(60,Math.min(160,Math.round(w*(v.videoHeight||160)/(v.videoWidth||120))));c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,w,h);return {c,h,d:x.getImageData(0,0,w,h).data}}
   // 세는 동안 카메라를 돌리면 그 차례는 그만둔다.
   let run=0;const wait=ms=>new Promise(r=>api.later(r,ms)),count=async(n,text)=>{const mine=run;for(let i=n;i>0;i--){say.textContent=text;big.textContent=i;api.tone(i===1?784:520,110);await wait(1000);if(mine!==run)return false}big.textContent='';return true}
   let left=5,right=0,sum=0;const queue=shuffle(Object.keys(poses)),and=n=>(n.charCodeAt(n.length-1)-44032)%28?'과 ':'와 '
   const round=()=>{
    if(!left)return over()
    const k=queue[(5-left)%queue.length];guide(k)
    side.replaceChildren(sketch(k,132));say.textContent=api.names[k]+'! '+poses[k].say
    row.replaceChildren(button('다른 몸짓',()=>{queue.push(...queue.splice((5-left)%queue.length,1));round()}),button('찍을게요',async()=>{
     row.replaceChildren();if(!await count(5,'하얀 선에 몸을 맞추고 그대로!'))return
     // 이어서 다섯 장을 찍어 가장 잘 나온 것을 고른다.
     const mine=run,shots=[];for(let i=0;i<5;i++){shots.push(frame());await wait(150);if(mine!==run)return}
     api.tone(1040,90);say.textContent='얼마나 비슷한지 보고 있어요…';await wait(40);let got=null
     for(const f of shots){const m=person(f.d,w,f.h,k);let n=0;for(const q of m)n+=q;if(n>m.length*.03&&n<m.length*.6){const j=judge(m,w,f.h,k);if(!got||j.score+(j.ok?50:0)>got.score+(got.ok?50:0))got={...j,f,m}}await wait(0);if(mine!==run)return}
     guide('');left--;result(k,got)
    },'primary'))
   }
   const result=(k,got)=>{
    if(!got){left++;guide(k);say.textContent='몸이 잘 안 보였어요. 조금 뒤로 가서 머리부터 발까지 나오게 서 주세요.';row.replaceChildren(button('다시 해 보기',round,'primary'));return}
    const x=got.f.c.getContext('2d'),im=x.getImageData(0,0,w,got.f.h);for(let i=0;i<got.m.length;i++)if(!got.m[i]){im.data[i*4]=im.data[i*4]*.35+150;im.data[i*4+1]=im.data[i*4+1]*.35+140;im.data[i*4+2]=im.data[i*4+2]*.35+130}x.putImageData(im,0,0)
    const shot=make('div','camShot'),pct=make('b',null,got.score+'%');got.f.c.className='photo';shot.append(got.f.c,sketch(k,170),pct);box.append(shot)
    const next=()=>row.replaceChildren(button(left?'다음 몸짓':'결과 보기',()=>{shot.remove();round()},'primary'))
    const yes=line=>{right++;best=Math.max(best,right);api.score(right+'개');api.chime(right);api.confetti(.5,.35,26);say.textContent=line;next()}
    sum+=got.score
    if(got.ok)yes('맞았어요! '+api.names[k]+and(api.names[k])+got.score+'% 비슷해요!')
    else if(got.close){
     // 아슬아슬하면 둘러앉은 식구가 사진을 보고 정한다.
     say.textContent='아슬아슬해요! 식구들이 심판이에요. 그림과 비슷한가요?'
     row.replaceChildren(button('아직 아니에요',()=>{api.oops();say.textContent=poses[k].say;next()}),button('비슷해요!',()=>yes('식구들이 인정했어요!'),'primary'))
    }else{
     api.oops();say.textContent='조금 더 크게 해 봐요. '+poses[k].say
     row.replaceChildren(button('넘어가기',()=>{shot.remove();round()}),button('이 몸짓 다시',()=>{left++;sum-=got.score;shot.remove();round()},'primary'))
    }
   }
   const over=()=>{off();box.remove();const r=make('div','ready');api.chime(4);r.append(make('h2',null,right+'개 맞혔어요!'),make('p',null,'평균 '+Math.round(sum/5)+'% 비슷했어요. 찍은 사진은 남기지 않고 지웠어요.'),button('다음 사람',()=>{r.remove();shoot()},'primary'),button('여기까지',()=>{r.remove();finish()}));stage.append(r)}
   if(await open())round()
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
