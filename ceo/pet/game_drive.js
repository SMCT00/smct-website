// 마을 드라이브: 왼쪽 아래가 (0,0), 북쪽부터 시계 방향으로 돈다. 길이는 모두 미터다.
;(()=>{
const S=120,HALF=10.6,TURN=17,STOP=S-18,GATE=S-26,lanes=[2,5.3,8.6],D=[[0,1],[1,0],[0,-1],[-1,0]],pi=Math.PI
const {sin,cos,abs,min,max,hypot,floor,random}=Math
const places=['우리 집','학교','아이템샵','공원','동물병원','놀이공원','주유소·정비소','경찰서','친구 집'].map((name,i)=>{
 const [x,y]=[[0,2],[2,6],[6,4],[4,0],[0,5],[6,6],[6,1],[0,0],[3,6]][i]
 return {x,y,name,i}
})
const errands=['집에 데려다주세요!','학교에 늦을 것 같아요!','새 모자를 사러 가요!','공원에서 약속이 있어요!','건강 검진을 받으러 가요!','회전목마를 타고 싶어요!','기름 냄새… 아니, 간식 사러 가요!','경찰관님께 인사하러 가요!','친구가 기다려요!']
const same=(a,b)=>a.x===b.x&&a.y===b.y
const step=(a,d)=>({x:a.x+D[d][0],y:a.y+D[d][1]})
const inside=({x,y})=>min(x,y)>=0&&max(x,y)<=6
const direction=(a,b)=>D.findIndex((_,i)=>same(step(a,i),b))
const smooth=(a,b,x)=>{const r=max(0,min(1,(x-a)/(b-a)));return r*r*(3-2*r)}
const mix=(a,b,r)=>a+(b-a)*r
// 가장 짧은 길. d 를 주면 첫걸음에 뒤로 돌지 않는다.
function route(a,b,d=-1){
 const todo=[[a]],seen=new Set([a.x+','+a.y])
 for(const path of todo){
  const last=path.at(-1)
  if(same(last,b))return path
  for(let i=0;i<4;i++){
   const q=step(last,i),id=q.x+','+q.y
   if(!inside(q)||seen.has(id)||path.length===1&&d>=0&&i===(d+2)%4)continue
   seen.add(id);todo.push([...path,q])
  }
 }
}
// 초록 5초, 노랑 2초, 빨강 7초
const CYCLE=14
function light(x,y,t){
 const k=(t+x*3+y*5)%CYCLE,color=v=>v<5?'green':v<7?'yellow':'red'
 return [color(k),color((k+CYCLE/2)%CYCLE)]
}
// 차선 위 자리. x 는 가운데 노란 선에서 오른쪽으로 잰다.
const position=(n,d,m,x=lanes[1])=>({x:n.x*S+D[d][0]*m+D[d][1]*x,y:n.y*S+D[d][1]*m-D[d][0]*x,a:d*pi/2})
// 교차로에서 도는 곡선
function bend(n,d,x,out){
 const a=position(n,d,S-TURN,x),b=position(step(n,d),out,TURN,x),c=D[d][0]?{x:b.x,y:a.y}:{x:a.x,y:b.y}
 const at=r=>{
  const q=1-r,X=q*(c.x-a.x)+r*(b.x-c.x),Y=q*(c.y-a.y)+r*(b.y-c.y)
  return {x:q*q*a.x+2*q*r*c.x+r*r*b.x,y:q*q*a.y+2*q*r*c.y+r*r*b.y,a:Math.atan2(X,Y)}
 }
 return {at,out,x,s:0,long:.81*(hypot(c.x-a.x,c.y-a.y)+hypot(b.x-c.x,b.y-c.y))}
}
// 길마다 벌어지는 일은 늘 같다: 할머니 건널목은 두 방향이 함께 쓴다.
function event(n,d){
 if(((2*n.x+D[d][0])*3+(2*n.y+D[d][1])*5)%4===1)return 'walk'
 return ['hole','work','bump','bus'][(n.x*5+n.y*7+d*3)%4]
}
// 차의 몸통(길이·너비)과 두 몸통이 겹치는지
const long=[4.6,4.6,4.6,4.6,5,4.8,10.4,6.4,5.6]
const box=(p,l,w)=>({x:p.x,y:p.y,u:sin(p.a),g:cos(p.a),l:l/2,w:w/2})
const reach=(b,x,y)=>b.l*abs(b.u*x+b.g*y)+b.w*abs(b.g*x-b.u*y)
const overlap=(a,b)=>[[a.u,a.g],[a.g,-a.u],[b.u,b.g],[b.g,-b.u]].every(([x,y])=>abs((b.x-a.x)*x+(b.y-a.y)*y)<reach(a,x,y)+reach(b,x,y))
// a 의 앞길에 b 가 있으면 사이 거리, 없으면 999
function ahead_(a,b,side=.35){
 const X=b.x-a.x,Y=b.y-a.y,f=X*a.u+Y*a.g
 return f>0&&abs(X*a.g-Y*a.u)<a.w+reach(b,a.g,-a.u)+side?f-a.l-reach(b,a.u,a.g):999
}
// 건물: 앞모습 그림 여덟 가지. [너비, 높이, 식구 수]
const fronts=[[11.5,15,6],[13,19,0],[10.5,15,12],[13,22,0],[14,37,48],[11,9.5,0],[10.5,13,4],[12,18,8]]
const blocks=[]
for(let x=-1;x<7;x++)for(let y=-1;y<7;y++){
 const list=[]
 for(let side=0;side<4;side++){
  let u=-44.4,i=0
  while(u<22){
   const k=(x*7+y*11+side*5+i*3+i*i+40)%8,[w,h]=fronts[k]
   list.push({side,u:u+w/2,k,w,h:h*(.92+((x+y*3+i*5+side+9)%5)*.05),first:!i});u+=w+.25;i++
  }
 }
 blocks.push({x,y,list})
}
const people=blocks.reduce((n,b)=>n+b.list.reduce((m,h)=>m+fronts[h.k][2],0),0)
// 그림 모음에서 칸을 얼마나 채웠는지 [너비, 높이]
const fit=/*FIT*/[[0.978,0.81],[0.978,0.8],[0.978,0.94],[0.978,0.93],[0.978,0.841],[0.978,0.796],[0.854,0.981],[0.865,0.981],[0.899,0.981],[0.978,0.796],[0.978,0.8],[0.978,0.889],[0.978,0.837],[0.978,0.844],[0.978,0.81],[0.95,0.981],[0.957,0.981],[0.978,0.978],[0.978,0.342],[0.978,0.332],[0.978,0.461],[0.978,0.424],[0.978,0.393],[0.978,0.349],[0.978,0.376],[0.978,0.492],[0.978,0.468],[0.516,0.981],[0.574,0.981],[0.571,0.981],[0.591,0.981],[0.93,0.981],[0.656,0.981],[0.807,0.981],[0.978,0.974],[0.937,0.981],[0.978,0.981],[0.923,0.981],[0.967,0.981],[0.314,0.981],[0.978,0.735],[0.55,0.981],[0.978,0.605],[0.978,0.468],[0.978,0.581],[0.978,0.673],[0.625,0.981],[0.978,0.667],[0.954,0.981]]/*END*/,spotFit=/*SPOT*/[[0.988,0.932],[0.971,0.99],[0.988,0.914],[0.988,0.883],[0.988,0.891],[0.988,0.906],[0.988,0.711],[0.988,0.867],[0.988,0.928],[0.988,0.871],[0.988,0.729],[0.988,0.748],[0.988,0.93]]/*END*/
const BACK=0,FRONT=9,SIDE=18,WALK=27,TREE=36,HOLE=45,CONE=46,GATEBAR=47,COIN=48
const tall=[1.5,1.5,1.55,1.55,1.68,1.55,3.1,2.6,2.3]
const SHEETS=['road_fronts','road_items','road_spots','road_asphalt','road_paving','road_grass']
function load(name){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='img/'+name+'.webp'})}

function world(gl,images,dusk){
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 // off 는 늘 카메라를 보는 그림(나무·사람·차)의 옆 폭이다.
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p;attribute vec2 uv;attribute vec4 c;attribute float off;
 uniform vec3 eye;uniform vec4 lens;uniform vec3 tilt;
 varying vec4 tint;varying vec2 st;varying float far;
 void main(){
  vec3 v=p-eye;v.xy+=vec2(lens.y,-lens.x)*off;
  float f=dot(v.xy,lens.xy),r=dot(v.xy,vec2(lens.y,-lens.x));
  float z=f*tilt.x-v.z*tilt.y;
  gl_Position=vec4(r*lens.z,(v.z*tilt.x+f*tilt.y)*lens.w+tilt.z*z,z*1.002-.9,z);
  far=z;st=uv;tint=c;
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec4 tint;varying vec2 st;varying float far;
 uniform sampler2D sheet;uniform vec3 sun,haze;uniform float cut,close;
 void main(){
  vec4 q=mix(texture2D(sheet,st),vec4(1.),step(st.x,-4000.))*tint;
  if(cut>0.)q.a*=smoothstep(close,close*1.6,far);
  if(q.a<cut)discard;
  float glow=step(1.02,max(tint.r,max(tint.g,tint.b)));
  gl_FragColor=vec4(mix(q.rgb*mix(sun,vec3(1.),glow),haze,smoothstep(75.,330.,far)*(1.-.6*glow)),q.a);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const U=Object.fromEntries(['eye','lens','tilt','sun','haze','cut','close'].map(k=>[k,gl.getUniformLocation(program,k)]))
 const attrs=['p','uv','c','off'].map(k=>gl.getAttribLocation(program,k)),size=[3,2,4,1]
 const sharp=gl.getExtension('EXT_texture_filter_anisotropic')
 const tex=images.map((image,i)=>{
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const wrap=i>2?gl.REPEAT:gl.CLAMP_TO_EDGE
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,i>5?gl.CLAMP_TO_EDGE:wrap)
  if(sharp&&i!==1&&i<6)gl.texParameterf(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return t
 })
 const FRONTS=0,ITEMS=1,SPOTS=2,ROAD=3,PAVE=4,GRASS=5
 let ox=0,oy=0,s=0,c=1,out=[]
 const origin=(x=0,y=0,a=0)=>{ox=x;oy=y;s=sin(a);c=cos(a)}
 const vert=(x,y,z,u,v,k,off=0)=>out.push(ox+c*x+s*y,oy-s*x+c*y,z,u,v,k[0],k[1],k[2],k[3]??1,off)
 const quad=(a,b,d,e,A,B,k)=>{ // A=[u0,v0] 왼쪽 아래, B=[u1,v1] 오른쪽 위
  vert(...a,A[0],A[1],k);vert(...b,B[0],A[1],k);vert(...d,B[0],B[1],k)
  vert(...a,A[0],A[1],k);vert(...d,B[0],B[1],k);vert(...e,A[0],B[1],k)
 }
 const NO=[-9999,0],grey=v=>[v,v,v]
 const flat=(x,y,z,w,h,k)=>quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],NO,NO,k)
 // 바닥 무늬는 온 마을에서 이어진다.
 const floor2=(x0,y0,x1,y1,z,size,k)=>quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[x0/size,y0/size],[x1/size,y1/size],k)
 function box(x,y,z,w,h,H,k){
  const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,Z=z+H,f=q=>k.slice(0,3).map(n=>n*q)
  flat(x,y,Z,w,h,k)
  quad([a,u,z],[b,u,z],[b,u,Z],[a,u,Z],NO,NO,f(.9));quad([b,v,z],[a,v,z],[a,v,Z],[b,v,Z],NO,NO,f(.6))
  quad([a,v,z],[a,u,z],[a,u,Z],[a,v,Z],NO,NO,f(.75));quad([b,u,z],[b,v,z],[b,v,Z],[b,u,Z],NO,NO,f(.7))
 }
 function disc(x,y,z,r,k,up=true,N=14,soft=up){
  for(let i=0;i<N;i++){
   const a=i*2*pi/N,b=(i+1)*2*pi/N,edge=soft?[k[0],k[1],k[2],0]:k
   const at=q=>up?[x+cos(q)*r,y+sin(q)*r,z]:[x+cos(q)*r,y,z+sin(q)*r]
   vert(x,y,z,-9999,0,k);vert(...at(a),-9999,0,edge);vert(...at(b),-9999,0,edge)
  }
 }
 // 카메라를 보는 그림 한 장. 밑변 가운데가 (x,y,z).
 function stand(i,x,y,z,H,{cols=7,part=fit,flip=false,k=[1,1,1],wide=1}={}){
  const [w,h]=part[i]||[1,1],W=H*w/h*wide/2,X=i%cols,Y=floor(i/cols),q=.0015
  let l=(X+.5-w/2)/cols+q,r=(X+.5+w/2)/cols-q;const b=(Y+1)/cols-q,t=(Y+1-h)/cols+q
  if(flip)[l,r]=[r,l]
  vert(x,y,z,l,b,k,-W);vert(x,y,z,r,b,k,W);vert(x,y,z+H,r,t,k,W);vert(x,y,z,l,b,k,-W);vert(x,y,z+H,r,t,k,W);vert(x,y,z+H,l,t,k,-W)
 }
 // 건물 벽: 앞모습 그림을 붙인다. 높은 아파트는 위층을 한 번 더 쌓는다.
 function wall(a,b,H,k,shade,top=false){
  const X=k%4,Y=floor(k/4),q=.004,u=[X/4+q,(X+1)/4-q],v=r=>(Y+q*2+r*(1-q*4))/2,w=hypot(b[0]-a[0],b[1]-a[1])
  const put=(z,Z,low,high)=>quad([...a,z],[...b,z],[...b,Z],[...a,Z],[u[0],v(low)],[u[1],v(high)],grey(shade))
  const one=w*1.6
  if(top)put(0,H,.72,.04)
  else if(H>one*1.25){put(0,one,1,.02);put(one,H,.72,.72-.7*min(1,(H-one)/(one*.7)))}
  else put(0,H,1,0)
 }
 // 한 장씩 모은 다음 그림마다 하나의 묶음으로 만든다.
 const sheets=[[],[],[],[],[],[]],ranges=[[],[],[],[],[],[]],counts=[0,0,0,0,0,0]
 const into=(t,fn)=>{out=sheets[t];fn()}
 function chunk(x,y,fn){
  fn()
  sheets.forEach((list,t)=>{
   if(!list.length)return
   const n=list.length/10;ranges[t].push({x,y,start:counts[t],n,data:new Float32Array(list)});counts[t]+=n;list.length=0
  })
  origin()
 }
 const faceLight=[.97,.8,.86,1.05]
 for(const {x:bx,y:by,list} of blocks){
  const x=bx*S+S/2,y=by*S+S/2,B=S/2-HALF
  chunk(x,y,()=>{
   origin()
   into(GRASS,()=>floor2(x-S/2,y-S/2,x+S/2,y+S/2,-.12,9,grey(.95)))
   into(PAVE,()=>{
    floor2(x-B,y-B,x+B,y+B,.16,3.4,grey(1))
    for(let i=0;i<4;i++){origin(x,y,i*pi/2);quad([-B,-B,-.05],[B,-B,-.05],[B,-B,.16],[-B,-B,.16],NO,NO,grey(.78));flat(0,-B+.18,.17,2*B,.36,grey(.86))}
   })
   origin()
   into(GRASS,()=>floor2(x-31,y-31,x+31,y+31,.2,9,grey(1)))
   for(const h of list){
    origin(x,y,h.side*pi/2)
    const a=h.u-h.w/2,b=h.u+h.w/2,Y=-44.4,Z=Y+12.5,l=faceLight[h.side]
    into(FRONTS,()=>{
     wall([a,Y],[b,Y],h.h,h.k,l)
     wall([a,Z],[a,Y],h.h,h.k,faceLight[(h.side+1)%4]*(h.first?1:.72),!h.first)
     wall([b,Y],[b,Z],h.h,h.k,faceLight[(h.side+3)%4]*.72,true)
     quad([a,Y,h.h],[b,Y,h.h],[b,Z,h.h],[a,Z,h.h],NO,NO,[.52,.52,.55])
     box(h.u+1,Y+6,h.h,3,2.6,1.9,[.72,.71,.7])
    })
    into(PAVE,()=>quad([a,Y-1.7,.18],[b,Y-1.7,.18],[b,Y,.18],[a,Y,.18],[a/3.4,0],[b/3.4,.5],grey(.74)))
   }
   // 길가 나무와 물건, 사람
   for(let i=0;i<4;i++){
    origin(x,y,i*pi/2)
    const kind=TREE+(bx+by*2+i+9)%3
    for(let u=-40,j=0;u<42;u+=11.5,j++){
     const X=u+(j%2)*.8,Y=-B+3.1
     into(PAVE,()=>flat(X,Y,.18,1.1,1.1,[.3,.26,.2]))
     into(ITEMS,()=>{
      if(j%4===3)stand(TREE+3,X,-B+1,.16,8.2);else stand(kind,X,Y,.16,6.3+(j*7+i)%3*.5)
      const extra=(bx*3+by+i*5+j*7+20)%11
      if(extra<4)stand(TREE+4+extra,X+5,Y+[0,-.9,-.9,.2][extra],.16,[2.9,1.25,.85,1][extra])
      if(extra>6)stand(WALK+[1,4,5,8][extra-7],X+4.6,-42.2,.16,1.7,{flip:j%2===1})
     })
    }
   }
  })
 }
 const white=[.93,.93,.9],yellow=[.98,.72,.14],dark=[.17,.19,.22]
 const paint=(x,y,w,h,k=white)=>flat(x,y,.03,w,h,k)
 for(let i=0;i<49;i++){
  const a={x:i%7,y:floor(i/7)},x=a.x*S,y=a.y*S
  chunk(x,y,()=>into(ROAD,()=>{
   origin();floor2(x-HALF,y-HALF,x+HALF,y+HALF,0,8,grey(1))
   for(let d=0;d<4;d++){
    const go=step(a,d);origin()
    // 마을 끝: 길이 막힌 곳에는 작은 공원과 집이 보인다.
    if(!inside(go)){
     origin(x,y,d*pi/2)
     into(PAVE,()=>quad([-HALF-5,HALF,.1],[HALF+5,HALF,.1],[HALF+5,HALF+6,.1],[-HALF-5,HALF+6,.1],[0,0],[9,1.8],grey(1)))
     into(ITEMS,()=>{for(let q=-9,j=0;q<=9;q+=3,j++){stand(TREE+6,q,HALF+5.4,.1,.95);if(j%2)stand(TREE+(a.x+a.y)%3,q,HALF+15+j,-.1,7.5);stand(TREE+(a.x+a.y+1)%3,q,HALF+36,-.1,9)}})
     into(SPOTS,()=>stand((a.x+a.y+d)%3?11:12,0,HALF+24,-.1,10,{cols:4,part:spotFit}))
     out=sheets[ROAD];continue
    }
    const [u,v]=D[d],e=[x+u*HALF,y+v*HALF],f=[x+u*S/2,y+v*S/2],w=abs(v)*HALF,h=abs(u)*HALF
    floor2(min(e[0],f[0])-w,min(e[1],f[1])-h,max(e[0],f[0])+w,max(e[1],f[1])+h,0,8,grey(1))
    origin(x,y,d*pi/2)
    for(const q of [-.14,.14])paint(q,18+(S/2-18)/2,.13,S/2-18,yellow)
    for(const q of [-6.95,-3.65,3.65,6.95])for(let m=20;m<S/2;m+=8)paint(q,m+1.6,.14,3.4)
    for(const q of [-10.1,10.1])paint(q,(17+S/2)/2,.14,S/2-17)
    for(let q=-9.6;q<=9.6;q+=1.2)paint(q,14.2,.62,3.3)
    paint(-HALF/2,17.6,HALF-.4,.42)
    // 들어오는 차선의 화살표
    for(const [q,turn] of [[-2,-1],[-5.3,0],[-8.6,1]])for(const m of [25,42]){
     out=sheets[ROAD]
     paint(q,m+1,.2,2.2)
     const t=m-.1,z=.03
     if(turn){const k=-turn;paint(q+k*.45,t,.9,.2);quad([q+k*.8,t-.5,z],[q+k*1.6,t,z],[q+k*1.6,t,z],[q+k*.8,t+.5,z],NO,NO,white)}
     else quad([q-.5,t,z],[q+.5,t,z],[q,t-1.3,z],[q,t-1.3,z],NO,NO,white)
    }
    const kind=event(a,d)
    if(kind==='walk')for(let q=-9.6;q<=9.6;q+=1.2)paint(q,S/2-1,.62,2)
    if(event(go,(d+2)%4)==='walk'&&kind!=='walk')throw Error('건널목')
    if(kind==='bump')for(let j=0;j<9;j++)quad([.5+j*1.1,S/2-1.4,.04],[1.6+j*1.1,S/2-1.4,.04],[1.6+j*1.1,S/2-.1,.13],[.5+j*1.1,S/2-.1,.13],NO,NO,j%2?yellow:dark)
    // 신호등: 건너편에서 들어오는 차를 본다.
    box(-HALF-1,-15,0,.28,.28,6.9,dark);box(-HALF/2-1.6,-15,6.5,HALF-2,.18,.18,dark);box(-4.4,-15,5.9,3.1,.4,1.05,[.08,.09,.1])
   }
  }))
 }
 const fixed=ranges.map((list,t)=>{
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,counts[t]*40,gl.STATIC_DRAW)
  for(const q of list){gl.bufferSubData(gl.ARRAY_BUFFER,q.start*40,q.data);delete q.data}
  return b
 })
 const live=gl.createBuffer(),pools=[new Float32Array(60000),new Float32Array(60000)]
 function bind(b){
  gl.bindBuffer(gl.ARRAY_BUFFER,b);let at=0
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size[i],gl.FLOAT,false,40,at*4);at+=size[i]})
 }
 function flush(t,list){
  if(!list.length)return
  const pool=pools[0].length>=list.length?pools[0]:(pools[0]=new Float32Array(list.length*2))
  pool.set(list);bind(live);gl.bufferData(gl.ARRAY_BUFFER,pool.subarray(0,list.length),gl.STREAM_DRAW)
  gl.bindTexture(gl.TEXTURE_2D,tex[t]);gl.drawArrays(gl.TRIANGLES,0,list.length/10)
 }
 const sky=6,haze=dusk?[.93,.68,.6]:[.79,.88,.95],sun=dusk?[.94,.77,.72]:[1.04,1.02,.98]
 const FP=.975,SP=.2222,BACKWARD=8,HIGH=3.7
 // 한 장면. v: 화면과 카메라, 물건 목록은 세계 좌표다.
 function draw(v){
  const {w,h,pos,cam,t,wide,drift,jump}=v,F=min(h*.9,w*1.28)*(1-.17*wide),u=sin(cam),g=cos(cam)
  const cy=(w>h?h*.765:min(h*.765,h-150))-.215*F,ex=pos.x-u*BACKWARD-g*drift,ey=pos.y-g*BACKWARD+u*drift
  gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  gl.uniform3f(U.eye,ex,ey,HIGH);gl.uniform4f(U.lens,u,g,2*F/w,2*F/h);gl.uniform3f(U.tilt,FP,SP,1-2*cy/h)
  gl.uniform3fv(U.haze,haze);gl.uniform1f(U.cut,0)
  // 하늘: 고개를 돌리면 함께 돈다.
  gl.uniform3f(U.sun,1,1,1);const far=[]
  {
   const horizon=cy-F*SP/FP,lift=horizon/h,span=w/F/(2*pi)*1.6,mid=cam/(2*pi)*2,W=w/F
   origin(ex,ey,cam);out=far
   // 먼 벽 한 장에 하늘을 붙인다(안개가 덮지 않게 가까이 둔다).
   const R=40,half=R*W/2*1.05,low=HIGH-R*.03,up=HIGH+R*(horizon/F)*1.25+4
   quad([-half,R,low],[half,R,low],[half,R,up],[-half,R,up],[mid-span/2,1],[mid+span/2,max(.02,1-lift*1.5)],[1,1,1])
   flat(0,R/2,HIGH-9,half*6,R*2,[.5,.55,.5])
  }
  flush(sky,far)
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform3fv(U.sun,sun)
  const seen=q=>{const X=q.x-pos.x,Y=q.y-pos.y,f=X*u+Y*g;return f>-95&&f<400&&abs(X*g-Y*u)<95+max(0,f+30)*w/(2*F)}
  const fixedSheet=i=>{bind(fixed[i]);gl.bindTexture(gl.TEXTURE_2D,tex[i]);for(const q of ranges[i])if(seen(q))gl.drawArrays(gl.TRIANGLES,q.start,q.n)}
  for(const i of [FRONTS,ROAD,PAVE,GRASS])fixedSheet(i)
  // 바닥에 비치는 것: 안내 길, 그림자, 신호 빛
  const glow=[],items=[],spots=[]
  out=glow;origin()
  v.guide.forEach((p,i)=>{
   const q=v.guide[i+1];if(!q)return
   const r=1.15,fade=min(1,i/3)*min(1,(v.guide.length-i)/12),pulse=.5+.5*sin(i*.9-t*9),k=v.lost?[1.5,.35,.3,.5*fade]:[.1,.55+.35*pulse,1.35,(.42+.3*pulse)*fade]
   const A=[cos(p.a)*r,-sin(p.a)*r],B=[cos(q.a)*r,-sin(q.a)*r]
   quad([p.x-A[0],p.y-A[1],.06],[p.x+A[0],p.y+A[1],.06],[q.x+B[0],q.y+B[1],.06],[q.x-B[0],q.y-B[1],.06],NO,NO,k)
  })
  const shade=(x,y,r)=>disc(x,y,.07,r,[0,0,0,.55])
  for(let i=0;i<49;i++){
   const a={x:i%7,y:floor(i/7)},X=a.x*S,Y=a.y*S
   if(abs(X-pos.x)+abs(Y-pos.y)>300)continue
   const now=light(a.x,a.y,t)
   for(let d=0;d<4;d++)if(inside(step(a,d))){
    origin(X,Y,d*pi/2);out=glow
    ;['red','yellow','green'].forEach((name,j)=>{
     const on=now[d%2]===name,k=[[1.6,.12,.1],[1.6,1.1,.1],[.1,1.6,.55]][j],x=-3.4-j
     disc(x,-15+.22,6.42,.36,on?k:[.2,.2,.2],false,18)
     if(on)disc(x,-15+.25,6.42,1,[...k,.5],false,18,true)
    })
   }
  }
  origin()
  const back=q=>{const A=sin(q.a)*u+cos(q.a)*g;return A>.55?0:A<-.55?1:2}
  for(const q of v.cars){
   const see=back(q),H=tall[q.k];out=glow
   origin(q.x,q.y,q.a);const L=long[q.k],near=see===2?0:(see?1:-1)*(L/2-.3);quad([-1.15,-L/2,.07],[1.15,-L/2,.07],[1.15,L/2,.07],[-1.15,L/2,.07],NO,NO,[0,0,0,.5]);origin()
   out=items;stand([BACK,FRONT,SIDE][see]+q.k,q.x+sin(q.a)*near,q.y+cos(q.a)*near,.02,H,{flip:see===2&&sin(q.a)*g-cos(q.a)*u<0,k:q.stop&&!see?[1,.96,.96]:[1,1,1]})
  }
  for(const q of v.people){
   out=glow;shade(q.x,q.y,.75);out=items
   stand(WALK+q.k,q.x,q.y,.03+abs(sin(t*9+q.k))*.05,q.h,{flip:q.flip})
  }
  for(const q of v.things){
   out=glow
   if(q.k===HOLE){out=items;origin(q.x,q.y,q.a);const [w,h]=fit[HOLE]||[1,1],X=HOLE%7,Y=floor(HOLE/7);quad([-1.35,-1.35,.05],[1.35,-1.35,.05],[1.35,1.35,.05],[-1.35,1.35,.05],[(X+.5-w/2)/7,(Y+1)/7],[(X+.5+w/2)/7,(Y+1-h)/7],[1,1,1]);origin();continue}
   shade(q.x,q.y,q.k===COIN?.5:.8);out=items
   if(q.k===COIN)stand(COIN,q.x,q.y,q.z+sin(t*4+q.m)*.08,1.25,{wide:max(.12,abs(cos(t*3.4+q.m*.16))),k:[1.06,1.05,1.03]})
   else stand(q.k,q.x,q.y,q.z||.02,q.h)
  }
  for(const q of v.spots){out=spots;stand(q.i,q.x,q.y,.1,q.h,{cols:4,part:spotFit,wide:q.wide||1})}
  if(v.police){origin();out=spots;const a=pos.a;stand(9,pos.x-cos(a)*3.3-sin(a)*v.police,pos.y+sin(a)*3.3-cos(a)*v.police,.02,1.75,{cols:4,part:spotFit,k:sin(t*26)>0?[1.25,.95,.95]:[.95,.95,1.25]})}
  out=glow;origin();disc(pos.x,pos.y,.08,1.7,[0,0,0,.55]);disc(pos.x,pos.y,.08,1.2,[0,0,0,.5])
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  flush(ROAD,glow)
  gl.depthMask(true);gl.disable(gl.BLEND)
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.uniform1f(U.cut,.35)
  gl.uniform1f(U.close,6.5);fixedSheet(SPOTS);fixedSheet(ITEMS);gl.uniform1f(U.close,2.6);flush(SPOTS,spots);flush(ITEMS,items)
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  // 내 차는 그림으로 겹쳐 놓는다.
  const Z=HIGH-jump,z=BACKWARD*FP+Z*SP
  return [w/2+F*drift/z,cy+F*(Z*FP-BACKWARD*SP)/z,2.12*F/z]
 }
 return {draw,close(){tex.forEach(t=>gl.deleteTexture(t));fixed.forEach(b=>gl.deleteBuffer(b));gl.deleteBuffer(live);gl.deleteProgram(program)}}
}

Games.add('drive',{name:'마을 드라이브',age:'초등학생부터',icon:'dog',song:'wave',
 how:'화면에 손가락을 대고 앞으로 조금 밀면 달리고, 뒤로 당기면 멈춰요. 좌우로 밀면 차선을 옮겨요. 노란불이면 멈출 준비, 빨간불이면 멈춰요. 빨간불을 지나치거나 차와 부딪히면 벌금이에요!',
 logic:{route,light,places,people,event,position,bend,S,box,overlap,gap:ahead_},
 start(stage,api){
  const {make,signal,me}=api,root=make('div','trip'),view=make('canvas','view')
  stage.append(root);root.append(view,make('p','wait','거리를 꾸미고 있어요…'))
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
  const button=(label,fn,cls)=>{const b=api.button(label,fn,cls);b.onpointerdown=()=>api.tone(620,85);return b}
  function sorry(){if(signal.aborted)return;root.replaceChildren(make('p','wait','이 기기에서는 거리를 열 수 없어요. 다른 게임을 해 볼까요?'),button('돌아가기',()=>api.end({score:0,line:'다음에 같이 달려요!'})))}
  const dusk=random()<.4
  Promise.all([...SHEETS,dusk?'road_sky_dusk':'road_sky_day'].map(load)).then(images=>{
   if(signal.aborted)return
   const gl=view.getContext('webgl',{antialias:true,alpha:false})
   if(!gl)return sorry()
   const scene=world(gl,images,dusk)
   play(scene)
  }).catch(sorry)

  function play(scene){
   let over=false
   signal.addEventListener('abort',()=>{if(!over)scene.close()},{once:true})
   view.onwebglcontextlost=()=>finish('거리가 쉬고 있어요. 다음에 또 만나요!')
   root.querySelector('.wait').remove()
   // 화면 물건
   const car=make('div','mine'),seats=[make('div','rider'),make('div','rider two')],pet=api.animal(me.species,'idle',100),talk=make('div','talk')
   seats[0].append(pet);car.append(make('i','body'),...seats,make('i','trunk'),make('i','lamps'),talk)
   // 아이템샵에서 산 차: 그림과 앉는 자리, 기름과 힘이 차마다 다르다.
   const ride=globalThis.Items?.tune(Items.car(api.car),api.gear)||{r:.783,seat:.295,lamp:[17,54],eco:1,zip:1,grip:1},deep=ride.r*(1-ride.seat),bang=make('div','bang'),space=make('b','space')
   car.style.setProperty('--seat',(1-deep)*100+'%');car.style.setProperty('--sit',200*deep-48+'px');car.style.setProperty('--lx',ride.lamp[0]+'%');car.style.setProperty('--ly',(1-ride.r*(1-ride.lamp[1]/100))*100+'%')
   if(ride.id&&ride.id!=='car_red')for(const q of car.querySelectorAll('.body,.trunk'))q.style.backgroundImage='url('+Items.img(ride.id)+')'
   car.append(bang)
   // 부딪히면 별이 튄다.
   function burst(){talk.classList.remove('on');bang.replaceChildren(...Array.from({length:9},(_,i)=>{const s=make('i',null,i%3?'★':'✦');s.style.setProperty('--x',cos(i*.7)*(70+i%3*34)+'px');s.style.setProperty('--y',-sin(i*.7)*(54+i%2*40)-30+'px');s.style.animationDelay=i*.02+'s';return s}));bang.append(make('b',null,'쾅!'));api.later(()=>bang.replaceChildren(),1100)}
   const clock=make('b','left'),guide=make('div','guide'),arrow=make('i','arrow'),where=make('b'),far=make('span'),lamp=make('div','signal'),msg=make('div','notice')
   guide.append(arrow,where,far)
   for(const k of ['red','yellow','green'])lamp.append(make('i',k))
   const dash=make('div','dash'),map=make('canvas','map'),speedo=make('b','speed'),fuelBar=make('div','fuel'),fuelIn=make('i')
   fuelBar.append(fuelIn,make('span',null,'기름'));dash.append(map,speedo,fuelBar)
   const stick=make('div','stick'),knob=make('b');stick.append(make('i'),make('i'),make('i'),make('i'),knob)
   const turbo=button('',()=>{},'turbo'),horn=button('빵빵',()=>{},'horn')
   turbo.append(make('b',null,'터보'),make('small',null,'별 12개'))
   const menu=make('div','dest'),grid=make('div','spots'),gas=button('기름 넣기 (10 크레딧)',fill,'fill'),rush=make('div','rush')
   root.append(rush,stick,car,clock,guide,lamp,dash,space,horn,turbo,msg,menu)
   map.width=map.height=168
   const ctx=map.getContext('2d'),held=new Map(),keys=new Set(),visited=[]
   const friend=api.pets?.find(p=>p.name&&p.name!==me.name),name=p=>p.i===8&&friend?friend.name+'네 집':p.name
   const LIMIT=120,BONUS=50
   // 마음대로 돌아다니기: 갈 곳 없이 달리고, 건물 앞에서 내린다. 다섯 번 부딪치면 동물이 놀라 숨었다가 경찰서에서 꼭 다시 만난다.
   let free=false,hid=false,towing=false,seek=null,dents=0,bumps=0,tows=0,fixes=0;const seenAt=new Set(),stopBtn=button('',()=>near_&&visit(near_),'stopBtn'),towBtn=button('견인차 부르기 · 5 크레딧',()=>tow(),'towBtn');let near_=null;stopBtn.hidden=towBtn.hidden=true;root.append(stopBtn,towBtn)
   let total=0,used=0,fines=0,t=0,limit=LIMIT,mode='pick',fuel=api.fuel??100,busy=false
   let n={x:3,y:3},d=2,m=22,lane=lanes[1],aim=lane,push=0,turn=null,path=[],goal,clean=true,passed=false
   let steer=0,again=0,back=0,idle=0,speed=0,charge=0,boost=0,chain=0,stop=0,slow=0,lost=0,hit=0,jump=0,rise=0,alert=0,waiting=0,greenAt=-9,lastLight='',lastTick=99
   let pos=position(n,d,m,lane),cam=pos.a,drift=0,wide=0,width=0,height=0,shown=0,rider
   const edges=new Map()

   // 길 하나에 놓인 별과 장애물
   function edge(a,b){
    const id=a.x+','+a.y+','+b
    if(!edges.has(id)){
     const kind=event(a,b),e={n:a,d:b,kind,stars:[],holes:[],cones:[]},add=(m,x,z=.5)=>e.stars.push({m,x,z})
     let l=floor(random()*3),x=lanes[l]
     const avoid=kind==='work'||kind==='bus'?2:-1,holes=[(a.x+a.y+b)%3,(a.x+a.y+b+1)%3]
     if(kind==='hole')e.holes=[{m:48,x:lanes[holes[0]]},{m:74,x:lanes[holes[1]]}]
     if(kind==='work')e.cones=[44,49,54,59,64].map((m,i)=>({m,x:8.5-(i?0:.1),k:i?CONE:GATEBAR,h:i?.85:1.25}))
     if(kind==='bus')e.bus={m:62,x:8.9}
     if(kind==='walk')e.gran={x:12.6,k:random()<.55?0:random()<.5?1:2,state:0}
     for(let m=26,i=0;m<S-34;m+=4.2,i++){
      if(i%5===0){
       const ok=[0,1,2].filter(q=>abs(q-l)<2&&q!==avoid&&!e.holes.some(h=>abs(h.x-lanes[q])<1&&h.m>m-6&&h.m<m+24))
       l=ok[floor(random()*ok.length)]??1
      }
      x+=(lanes[l]-x)*.55
      const near=abs(m-S/2)
      if(kind==='walk'&&near<9)continue
      if(kind==='bump'&&m>S/2&&m<S/2+17){add(m,x,2.7-((m-S/2-8)/8)**2*1.5);continue}
      add(m,x)
     }
     edges.set(id,e)
    }
    return edges.get(id)
   }
   const around=()=>{
    const next=step(n,d),list=[edge(n,d)]
    for(const k of [d,(d+1)%4,(d+3)%4])if(inside(step(next,k)))list.push(edge(next,k))
    return list
   }
   // 다른 차들
   const cars=[]
   const body=(p,k)=>box(p,long[k],k===6?2.5:2.05),mine=(p=pos)=>box({x:p.x+sin(p.a)*1.9,y:p.y+cos(p.a)*1.9,a:p.a},8.8,2)
   const parked=()=>around().filter(e=>e.bus).map(e=>body(position(e.n,e.d,e.bus.m,e.bus.x),6))
   // 나와 다른 차들의 몸통
   const bodies=q=>[mine(),...parked(),...cars.filter(c=>c!==q&&c.at).map(c=>c.b)]
   const room=(q,x)=>{const p=position(q.n,q.d,q.m,x),b=box(p,long[q.k]+4,2.3);return !bodies(q).some(o=>overlap(b,o))}
   function place(q,first){
    for(let tries=0;tries<6;tries++){
     const i=min(path.length-2,floor(random()*4)),with_=random()<.6,a=with_?path[i]:path[i+1],b=with_?path[i+1]:path[i]
     if(!a||!b)return false
     const k=random()<.08?6:floor(random()*9),o={n:a,d:direction(a,b),m:24+random()*(S-60),x:lanes[floor(random()*3)]}
     if((event(o.n,o.d)==='bus'||event(o.n,o.d)==='work')&&o.x>8)o.x=lanes[1]
     const p=position(o.n,o.d,o.m,o.x)
     if(hypot(p.x-pos.x,p.y-pos.y)<(first?38:150))continue
     const wide_=box(p,long[k]+8,2.6)
     if(bodies(q).some(b=>overlap(wide_,b)))continue
     Object.assign(q,o,{to:o.x,turn:null,at:p,k,b:body(p,k),base:7+random()*3.5,v:8,done:false,still:0,was:false,f:undefined,way:undefined});return true
    }
    q.at=null;return false
   }
   for(let i=0;i<20;i++)cars.push({at:null})
   function traffic(dt){
    const u=sin(pos.a),g=cos(pos.a),me_=mine(),stands=parked(),folk=crowd().map(p=>box(p,.7,.7))
    for(const q of cars){
     if(!q.at){place(q);continue}
     const next=step(q.n,q.d),red=light(next.x,next.y,t)[q.d%2]!=='green',e=edges.get(q.n.x+','+q.n.y+','+q.d)
     let want=q.base
     const until=(space,k=7)=>want=min(want,space<.3?0:Math.sqrt(space*k))
     if(!q.turn&&q.m<STOP-2){
      const X=next.x*S,Y=next.y*S,leaves=!inside(step(next,q.d)),inBox=b=>abs(b.x-X)<14&&abs(b.y-Y)<14
      // 네거리에 가로지르는 차가 있으면 들어가지 않는다.
      const busy_=inBox(me_)&&(turn||d%2!==q.d%2||leaves)||cars.some(o=>o!==q&&o.at&&inBox(o.b)&&(o.turn||o.d%2!==q.d%2||leaves&&o.d!==q.d))
      if(red||busy_&&STOP-q.m<26)until(STOP-2-long[q.k]/2-q.m)
     }
     if(!q.turn&&e?.gran?.state===1&&q.m<S/2-3)until(S/2-4-long[q.k]/2-q.m)
     if(!q.turn&&e?.cones.length&&q.x>7&&q.m<42)until(40-q.m)
     // 앞에 있는 차와 사람
     for(const o of cars)if(o!==q&&o.at){const v=ahead_(q.b,o.b);if(v<40)until(v-2.2)}
     for(const b of stands){const v=ahead_(q.b,b);if(v<40)until(v-3)}
     for(const b of folk){const v=ahead_(q.b,b);if(v<16)until(v-1.5)}
     {const v=ahead_(q.b,me_);if(v<40)until(v-4.5)}
     if(!q.turn&&(e?.bus||e?.cones.length)&&q.x>7&&q.m<66&&q.to>7&&room(q,lanes[1]))q.to=lanes[1]
     q.v+=max(-16*dt,min(5*dt,want-q.v));q.stop=want<q.v-.3||q.v<.5
     q.still=q.v<.3?q.still+dt:0
     // 한 걸음 가 보고 겹치면 그 자리에 선다.
     const others=[me_,...stands,...cars.filter(c=>c!==q&&c.at).map(c=>c.b)],free=p=>{const b=body(p,q.k);return !others.some(o=>overlap(b,o))||others.some(o=>overlap(q.b,o))}
     const go_=q.v*dt
     if(q.turn){
      const s=q.turn.s+go_,p=q.turn.at(min(1,s/q.turn.long))
      if(free(p)){q.turn.s=s;q.at=p;if(s>=q.turn.long){q.n=step(q.n,q.d);q.d=q.turn.out;q.x=q.to=q.turn.x;q.m=TURN;q.turn=null}}else q.v=0
     }else{
      const x=q.x+max(-3*dt,min(3*dt,q.to-q.x))*min(1,q.v/3)
      let p=position(q.n,q.d,q.m+go_,x)
      if(free(p))q.x=x;else{p=position(q.n,q.d,q.m+go_,q.x);q.to=lanes.reduce((a,b)=>abs(b-q.x)<abs(a-q.x)?b:a)}
      if(free(p)){
       q.m+=go_;q.at=p
       if(q.m>=S-TURN&&q.m<S-TURN+3&&!inside(step(next,q.d)))q.turn=bend(q.n,q.d,q.x,[(q.d+1)%4,(q.d+3)%4].find(k=>inside(step(next,k))))
       if(q.m>=S){q.m-=S;q.n=next}
      }else q.v=0
     }
     q.b=body(q.at,q.k)
     const X=q.at.x-pos.x,Y=q.at.y-pos.y,f=X*u+Y*g,r=X*g-Y*u
     if(f<-30||hypot(X,Y)>330||q.still>16&&(f<0||f>80)||q.still>26&&f>25){place(q);continue}
     q.f=f;q.r=r;q.way=sin(q.at.a)*u+cos(q.at.a)*g
    }
   }
   function say(line,seconds=1.8){msg.textContent=line;msg.classList.remove('in');void msg.offsetWidth;msg.classList.add('in');alert=seconds}
   function chat(line){talk.textContent=line;talk.classList.add('on');api.later(()=>{if(talk.textContent===line)talk.classList.remove('on')},2600)}
   function points(v){total=max(0,total+v);api.points(total)}
   const plus=(v,label,x=.5,y=.5)=>{points(v);api.pop(label?label+' +'+v:'+'+v,x,y,!!label)}

   // 엔진 소리: 빠를수록 높다.
   const sound=api.audio,engine=sound&&(()=>{
    try{
     const o=sound.createOscillator(),o2=sound.createOscillator(),f=sound.createBiquadFilter(),g=sound.createGain()
     o.type='sawtooth';o2.type='triangle';f.type='lowpass';f.frequency.value=420;g.gain.value=0
     o.connect(f);o2.connect(f);f.connect(g);g.connect(sound.destination);o.start();o2.start()
     signal.addEventListener('abort',()=>{try{o.stop();o2.stop()}catch{}},{once:true})
     return {run(){const on=mode==='drive'&&!over&&api.loud(),v=46+speed*3.6,T=sound.currentTime;o.frequency.setTargetAtTime(v,T,.08);o2.frequency.setTargetAtTime(v*1.5,T,.08);f.frequency.setTargetAtTime(300+speed*34,T,.1);g.gain.setTargetAtTime(on?.035+speed*.0011:0,T,.1)}}
    }catch{}
   })()
   function finish(line='함께 달려서 즐거웠어!'){
    if(over)return
    over=true;engine?.run();scene.close();root.remove()
    api.end({score:total,line,more:{used:min(100,Math.ceil(used-1e-8)),fines,tow:tows,fix:fixes}})
   }
   async function fill(){
    if(busy||over)return
    busy=true;gas.disabled=true
    try{
     const value=await api.refuel?.()
     if(over||signal.aborted)return
     if(Number.isFinite(value)){fuel=max(0,min(100,value));api.chime();say('기름이 '+Math.round(fuel)+'만큼 있어요!')}
     else say('지금은 기름을 넣을 수 없어요')
    }catch{say('잠시 뒤에 다시 눌러 봐요')}
    finally{busy=false;gas.disabled=false;if(mode==='pick')pick();else if(mode==='visit'&&near_)visit(near_)}
   }
   function pick(){
    mode='pick';menu.hidden=false;root.classList.add('choosing')
    grid.replaceChildren()
    const here=step(n,d)
    for(const p of places){
     if(visited.includes(p)||same(p,here)&&m>40)continue
     const b=button('',()=>go(p),'spot'),pic=make('i','pic');pic.style.backgroundPosition=(p.i%4)/3*100+'% '+floor(p.i/4)/3*100+'%'
     b.append(pic,make('span',null,name(p)));grid.append(b)
    }
    menu.replaceChildren(...visited.length?[]:[button('🚗 마음대로 돌아다니기',roam,'roam')],make('strong',null,visited.length?'다음 손님은 어디로 갈까요?':'손님을 모셔다드릴까요?'),grid)
    const station=visited.at(-1)?.i===6
    if(fuel<20||station&&fuel<100)menu.append(gas)
    if(visited.length)menu.append(button('오늘은 여기까지',()=>finish()))
   }
   function go(p){
    if(busy||mode!=='pick')return
    goal=p;const next=step(n,d);path=[n,...route(next,p,d)];if(path.length<3&&m>GATE-4)path=[n,...route(next,p,d)]
    clean=true;mode='drive';menu.hidden=true;root.classList.remove('choosing')
    // 손님: 식구의 동물이나 마을 친구가 옆자리에 탄다.
    const others=(api.pets||[]).filter(q=>q.species&&q.name!==me.name),guest=others[visited.length]||{species:(api.species||[]).filter(s=>s!==me.species&&s!=='whale'&&s!==rider)[floor(random()*7)]||'rabbit'}
    rider=guest.species;seats[1].replaceChildren(api.animal(rider,'idle',100));api.cry(rider);chat(errands[p.i])
    if(!shown)cars.forEach(q=>place(q,true))
    idle=0;say(name(p)+'까지! 앞으로 밀면 달려요',2.6)
   }
   function roam(){
    if(busy||mode!=='pick')return
    free=true;goal=null;limit=600;mode='drive';menu.hidden=true;root.classList.remove('choosing');seats[1].hidden=true;aimPath()
    if(!shown)cars.forEach(q=>place(q,true))
    idle=0;chat('어디든 가 보자!');say('돌고 싶으면 옆으로 끝까지 밀고 있어요',3)
   }
   // 미는 쪽으로 돌고, 아니면 곧장 간다. 마을 끝에서는 돌 수 있는 쪽으로 돈다.
   function aimPath(){
    if(seek&&!turn){goal=seek;seek=null;path=[n,...route(step(n,d),goal,d)]}
    if(!free||goal||turn)return
    const next=step(n,d),can=k=>inside(step(next,(d+k)%4)),k=push>.9&&can(1)?1:push<-.9&&can(3)?3:can(0)?0:lane>lanes[1]&&can(1)||!can(3)?1:3
    path=[n,next,step(next,(d+k)%4)]
   }
   function dent(){
    if(!free)return
    dents=min(5,dents+1);bumps++
    if(bumps>=5&&!hid){bumps=0;hid=true;seek=places[7];seats[0].style.visibility='hidden';api.cry(me.species);api.later(()=>{if(!over)say(me.name+', 깜짝 놀라 숨었어요! 경찰서에 가면 만나요',3.4)},900)}
    else if(dents===3)api.later(()=>{if(!over)say('차가 덜컹거려요. 정비소에 들러 볼까요?',2.6)},900)
   }
   const TALK={0:'우리 집이에요. 푹 쉬고 갈까요?',1:'종소리가 딩동댕! 운동장이 넓어요.',2:'창문에 새 물건이 가득해요.',3:'분수가 시원하게 솟아요.',4:'간호사 선생님이 손을 흔들어요.',5:'회전목마 노래가 들려요.',6:'정비소 아저씨가 나왔어요. 무엇을 도와줄까요?',7:'경찰 아저씨가 반갑게 인사해요.',8:'친구가 창문으로 손을 흔들어요!'}
   const SAFE=['노란불에는 천천히! 멈출 준비를 해요.','길을 건널 땐 손을 들고 좌우를 봐요.','안전띠를 매면 모두 안전해요.','길을 잃으면 그 자리에서 기다리거나 경찰 아저씨께 말해요.']
   function visit(p,line){
    clear();mode='visit';speed=0;near_=p;goal=null;if(p.i===7)seek=null;stopBtn.hidden=towBtn.hidden=true;menu.hidden=false;root.classList.add('choosing')
    const act=[],again_=l=>visit(p,l)
    if(p.i===7&&hid)act.push(button(me.name+' 찾으러 왔어요',()=>{hid=false;seats[0].style.visibility='';pet.set('love');api.chime(4);api.confetti(.5,.4,24);api.later(()=>pet.set('idle'),2600);again_('여기 있었네! '+me.name+', 이제 천천히 갈게.')},'primary'))
    else if(p.i===7)act.push(button('경찰 아저씨와 이야기하기',()=>again_(SAFE[floor(random()*SAFE.length)])))
    if(p.i===6){
     if(dents)act.push(button('차 고치기 · '+dents*2+' 크레딧',()=>{fixes+=dents;dents=0;api.chime(3);again_('뚝딱뚝딱! 새 차처럼 말끔해졌어요.')},'primary'))
     if(fuel<100)act.push(gas)
    }
    if(p.i===0)act.push(button('집에 들어가기',()=>finish('신나게 달리고 집에 왔어!')))
    if(![0,6,7].includes(p.i)&&!seenAt.has(p))act.push(button('내려서 놀기',()=>{seenAt.add(p);points(15);pet.set('love');api.chime(2);api.later(()=>pet.set('idle'),2400);again_({1:'운동장을 한 바퀴 뛰었어요!',2:'구경만 해도 신나요!',3:'분수 옆에서 물장구쳤어요!',4:'오늘도 튼튼하대요!',5:'회전목마를 탔어요!',8:'친구랑 공놀이를 했어요!'}[p.i]||'재미있었어요!')},'primary'))
    menu.style.backgroundImage=p.i===6||p.i===7?'linear-gradient(#14283cb0,#14283c70),url(img/spot_'+(p.i===6?'garage':'police')+'.webp)':''
    menu.replaceChildren(make('strong',null,name(p)),make('p',null,line||(p.i===7&&hid?'경찰 아저씨가 '+me.name+' 옆에서 같이 기다려 주고 있어요.':TALK[p.i])),...act,button('다시 타기',()=>{mode='drive';menu.hidden=true;root.classList.remove("choosing");aimPath();idle=0}),...p.i?[button('오늘은 여기까지',()=>finish())]:[])
   }
   // 견인차: 정비소 앞으로 데려다준다. 동물이 숨었을 때는 경찰서로 먼저 간다.
   function tow(){
    if(mode!=='drive'||turn||towing)return
    clear();mode='rest';towing=true;tows++;speed=boost=0;say(hid?'견인차가 왔어요! 경찰서로 가요':'견인차가 왔어요! 정비소로 가요',1.8);api.tone(300,200);api.tone(400,200,{at:api.audio&&api.audio.currentTime+.25})
    api.later(()=>{
     towing=false;if(over)return
     const p=places[hid?7:6];d=p.y?0:2;n=step(p,(d+2)%4);m=GATE-8;lane=aim=lanes[1];passed=false;lastLight='';pos=position(n,d,m,lane);cam=pos.a;drift=0;goal=null
     path=[n,p,[0,1,2,3].map(i=>step(p,i)).find(q=>!same(q,n)&&min(q.x,q.y)>=0&&max(q.x,q.y)<=6)];cars.forEach(q=>place(q,true));fuel=max(fuel,1);visit(p)
    },1700)
   }
   function clear(){held.clear();keys.clear();push=steer=0;aim=lane;rest()}
   api.onpause=clear
   window.addEventListener('blur',clear,{signal})
   function arrive(){
    if(free){const p=goal;goal=null;api.chime(3);return visit(p)}
    clear();visited.push(goal);mode='rest'
    const v=60+(clean?20:0);points(v);api.chime(5);api.confetti(.5,.4,30);pet.set('love')
    say(name(goal)+' 도착! +'+v,2);chat(clean?'길을 정말 잘 찾네요!':'고마워요!')
    if(visited.length<3){limit+=BONUS;api.later(()=>api.pop('시간 +'+BONUS+'초',.5,.22,true),500)}
    api.later(()=>{
     if(over)return
     pet.set('idle');if(visited.length===3)finish('손님 셋을 모두 모셔다드렸어! 최고의 운전사야!');else pick()
    },2100)
   }
   root.onpointerdown=e=>{
    if(over||mode!=='drive'||e.button)return
    const b=e.target.closest('button')
    if(b===turbo)fire()
    else if(b===stopBtn||b===towBtn)return
    else if(b===horn)honk()
    else{
     held.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,lx:e.clientX,ly:e.clientY,go:0});lay(0,0);stick.classList.add('held')
     try{e.target.setPointerCapture(e.pointerId)}catch{}
    }
   }
   // 손가락이 처음 닿은 곳이 가운데. 앞으로 밀면 달리고 뒤로 당기면 멈춘다.
   // 손잡이 판은 늘 아래 그 자리에 있다. 공은 옆으로 넉넉히, 앞뒤로는 조금만 움직여 길을 가리지 않는다.
   function lay(x,y){knob.style.transform='translate('+x+'px,'+max(-14,min(14,y))+'px)'}
   root.onpointermove=e=>{
    const o=held.get(e.pointerId);if(!o||o.b)return
    const X=e.clientX,Y=e.clientY
    // 많이 밀어도 가운데가 따라와서, 조금만 되당기면 바로 바뀐다.
    o.y=max(Y-38,min(Y+38,o.y));o.go=Y<o.y-13?1:Y>o.y+13?-1:0
    if(abs(Y-o.ly)>abs(X-o.lx)*1.6)o.sx+=X-o.lx
    while(X-o.sx>40){o.sx+=40;shift(1)}
    while(X-o.sx<-40){o.sx-=40;shift(-1)}
    o.lx=X;o.ly=Y;lay(max(-46,min(46,(X-o.sx)*1.15)),Y-o.y)
   }
   root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{const o=held.get(e.pointerId);held.delete(e.pointerId);if(o&&!o.b){push=0;rest()}}
   function rest(){stick.classList.remove('held');knob.style.transform=''}
   for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(over||mode!=='drive'||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyB'].includes(e.code))return
    e.preventDefault()
    if(type==='keyup')keys.delete(e.code)
    else if(!e.repeat){keys.add(e.code);if(e.code==='Space')fire();if(e.code==='KeyB')honk()}
   },{signal})
   // 방향키: 한 번 누르면 한 차선, 누르고 있으면 이어서 옮긴다.
   function shift(k){
    const list=k>0?lanes.filter(x=>x>aim+.4):lanes.filter(x=>x<aim-.4)
    if(list.length){aim=k>0?list[0]:list.at(-1);push=0}else push=k*2
   }
   function fire(){
    if(charge<1||boost>0||stop)return
    charge=0;boost=3.2;[262,392,523,784].forEach((f,i)=>api.tone(f,220,{type:'sawtooth',gain:.07,at:api.audio&&api.audio.currentTime+i*.06}))
    say('터보!',1);chat('우와아아!')
   }
   function honk(){
    api.tone(392,260,{type:'square',gain:.07});api.tone(494,260,{type:'square',gain:.07})
    for(const q of cars)if(q.at&&!q.turn&&q.way>.7&&q.f>0&&q.f<34&&abs(q.r)<2){
     const list=lanes.filter(x=>abs(x-q.x)>2&&abs(x-q.x)<4&&!cars.some(o=>o!==q&&o.at&&same(o.n,q.n)&&o.d===q.d&&abs(o.x-x)<1.5&&abs(o.m-q.m)<9))
     const open=list.filter(x=>room(q,x));if(open.length){q.to=open[floor(random()*open.length)];q.base=7}
    }
   }
   function trip(why){chain=0;hit=1.2;points(-3);api.thud();say(why,1.3);if(!calm)root.animate?.([{translate:'0 0'},{translate:'-5px 3px'},{translate:'5px -2px'},{translate:'0 0'}],{duration:220})}

   // 벌금은 한 판에 다섯 번까지, 그다음에는 점수가 깎인다.
   function fine(why){if(fines<5){fines++;say(why+' 벌금 3 크레딧',2.2)}else{points(-10);say(why+' 점수 -10',2.2)}}

   const needed=i=>{const a=path[i],b=path[i+1],q=path[i+2];return q?(direction(b,q)-direction(a,b)+4)%4:0}
   const laneFor=rel=>rel===1?lanes[2]:rel===3?lanes[0]:lanes[1]
   // 바닥의 파란 안내 길
   function carpet(){
    const list=[];let i=0,at=m+5,from=null
    if(turn){for(let s=turn.s+4;s<turn.long;s+=2.5)list.push(turn.at(s/turn.long));i=1;at=TURN;from=turn.x}
    for(;i<path.length-1&&list.length<44;i++){
     const a=path[i],b=direction(a,path[i+1]),last=i===path.length-2,rel=needed(i),x=laneFor(rel),start=from??lanes[1],kind=event(a,b)
     const end=last?GATE+3:rel?S-TURN:S+TURN-1
     for(;at<end&&list.length<44;at+=2.5){
      let X=mix(mix(start,lanes[1],smooth(18,36,at)),x,smooth(S-52,S-32,at));if(!rel)X=mix(start,lanes[1],smooth(18,36,at))
      list.push(position(a,b,at,X))
     }
     if(last)break
     if(rel){const q=bend(a,b,x,(b+rel)%4);for(let s=0;s<q.long&&list.length<44;s+=2.5)list.push(q.at(s/q.long));at=TURN;from=x}
     else{at=TURN;from=lanes[1]}
    }
    return list
   }
   function advance(dt){
    const hands=[...held.values()],halt=hands.some(o=>o.go<0)||keys.has('ArrowDown'),gas_=!halt&&(hands.some(o=>o.go>0)||keys.has('ArrowUp'))
    stick.classList.toggle('back',halt);stick.classList.toggle('go',gas_);root.classList.toggle('braking',halt)
    const key=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    if(key){if(key!==steer){push=0;again=.42;shift(key)}else if((again-=dt)<=0){again=.3;shift(key)}}else if(!hands.some(o=>!o.b))push=0
    steer=key
    for(const k of ['stop','slow','lost','hit','boost'])({stop:()=>stop=max(0,stop-dt),slow:()=>slow=max(0,slow-dt),lost:()=>lost=max(0,lost-dt),hit:()=>hit=max(0,hit-dt),boost:()=>boost=max(0,boost-dt)})[k]()
    aimPath()
    const next=step(n,d),last=!!goal&&same(next,goal),color=last||passed?'':light(next.x,next.y,t)[d%2],line=STOP-m,rel=needed(0),e=edge(n,d)
    const u=sin(pos.a),g=cos(pos.a),F=q=>{const X=q.x-pos.x,Y=q.y-pos.y;return [X*u+Y*g,X*g-Y*u]}
    // 사람: 너무 가까이 가면 깜짝 놀라 물러난다. 차는 저절로 서지 않는다.
    const walkers=crowd(),ahead=walkers.map(q=>[q,...F(q)]).filter(([q,f,r])=>f>0&&f<40&&abs(r)<3.1+(q.gran?1.2:0))
    for(const q of walkers){
     const [f,r]=F(q)
     if(q.told||abs(r)>2.3||f<-3.4||f>(halt?speed*speed/48:max(0,speed)*.35)+3.2)continue
     q.flee((r>=0?1:-1)*(cos(q.a-pos.a)>0?1:-1))
     if(speed>1.5){chain=0;points(-5);api.oops();say(q.k===0?'할머니가 깜짝 놀라셨어요!':'사람이 깜짝 놀랐어요!')}
    }
    if(!alert&&speed>5&&ahead.some(([q,f])=>!q.told&&(q.gran||color!=='red'&&f<28)))say(ahead[0][0].k===0?'할머니가 건너셔요! 뒤로 당겨요':'사람이 건너요! 뒤로 당겨요',1)
    // 미는 대로만 간다: 앞으로 달리기, 뒤로 멈춤, 서 있을 때 계속 당기면 뒤로.
    if(halt)boost=0
    back=halt&&speed<=.05?back+dt:0
    let want=boost?28:gas_?15.5+ride.zip:0
    if(dents>=3)want=min(want,10)
    if(slow)want=min(want,5)
    if(turn)want=min(want,11)
    if(halt)want=back>.35&&!turn&&m>TURN+3?-2.6:0
    if(busy)want=0
    speed+=max(-(halt?speed>0?24:4:gas_||boost?13:3.4)*dt,min((boost?24:speed<0?20:9*ride.zip)*dt,want-speed))
    if(halt&&back<=.35)speed=max(0,speed)
    if(speed<0&&(turn||m<=TURN+3))speed=0
    idle=abs(speed)<.3&&color!=='red'&&!ahead.length&&!gas_?idle+dt:0
    if(idle>3.5&&!alert){idle=0;say('손가락을 앞으로 밀면 달려요',1.6)}
    // 신호를 기다리다 바로 출발하면 로켓 출발
    if(color!==lastLight){if(color==='green'&&lastLight==='red'&&line>-1&&line<14&&abs(speed)<1){greenAt=t;api.tone(880,140);say('초록불! 출발!',1.2)}lastLight=color}
    if(t-greenAt<1.3&&gas_&&line<14&&line>-4&&!boost){greenAt=-9;boost=1.3;plus(5,'로켓 출발!',.5,.42);api.tone(660,200,{type:'sawtooth',gain:.07})}
    // 나아가기
    const before=m
    let dist=min(speed*dt,fuel*35/ride.eco)
    const grip=max(gas_&&!turn?.3:0,min(1,abs(speed)/5))*(jump>.05?.4:1)
    let move=max(-11*dt*grip*ride.grip,min(11*dt*grip*ride.grip,(aim-lane)*min(1,dt*9*ride.grip)))
    // 다른 차는 뚫고 지나갈 수 없다.
    const others=[...parked(),...cars.filter(q=>q.at).map(q=>q.b)],touch=p=>{const b=mine(p);return others.find(o=>overlap(b,o))}
    if(!touch(pos)){
     const at=(go_,side)=>turn?turn.at(max(0,min(1,(turn.s+go_)/turn.long))):position(n,d,m+go_,lane+side)
     if(move&&!turn&&touch(at(dist,move))&&!touch(at(dist,0))){
      move=0;aim=lanes.reduce((a,b)=>abs(b-lane)<abs(a-lane)?b:a);push=0
      if(!alert)say('옆에 차가 있어요',1)
     }
     const o=touch(at(dist,move))
     if(o){
      const q=cars.find(c=>c.b===o),was=speed
      dist=0;boost=0;if(turn||touch(at(0,move)))move=0
      if(gas_&&!alert&&!hit)say('막혔어요! 옆으로 밀어요',1.4)
      speed=q&&was>0?max(0,min(was,q.v*(q.way??0)-.5)):0
      if(!hit&&was>2.5){if(q)q.done=true;trip('');hit=2.5;burst();fine('콩! 차와 부딪혔어요');dent()}
     }
    }
    {const burn=abs(dist)/35*ride.eco;used+=burn;fuel=max(0,fuel-burn)}
    if(turn){
     turn.s+=dist;const r=turn.s/turn.long
     if(r<1)pos=turn.at(r)
     else{const over=turn.s-turn.long;n=next;d=turn.out;m=TURN+over;lane=turn.x;aim=max(1.5,min(9.2,lane));path.shift();passed=false;lastLight='';turn=null;pos=position(n,d,m,lane);return drift_(dt,0)}
     return drift_(dt,0)
    }
    m+=dist;lane+=move
    // 튀어오르기
    if(e.kind==='bump'&&before<S/2-1&&m>=S/2-1){api.thud();if(speed>11){rise=speed>20?8.4:6.6;plus(3,'폴짝!',.5,.45);chat('하늘을 날았어요!')}else rise=1.6}
    if(rise||jump>0){jump+=rise*dt;rise-=15*dt;if(jump<=0){if(rise<-3)api.thud();jump=0;rise=0}}
    // 별
    for(const q of e.stars)if(!q.got&&abs(q.m-m-.6)<1.5+dist&&abs(q.x-lane)<1.55&&(q.z<1||jump>.25||q.z<1.7)){
     q.got=true;chain++;const was=charge;charge=boost?charge:min(1,charge+1/12);points(chain>=20?3:chain>=10?2:1)
     api.tone(523.25*2**([0,2,4,7,9,12,14,16,19,21,24][min(10,chain%11)]/12),110,{type:'triangle',gain:.13})
     if(chain%10===0)api.pop('별 '+chain+'개 콤보!',.5,.36,true)
     if(was<1&&charge===1){api.chime(3);say('터보가 가득 찼어요!',1.4)}
    }
    // 길 위의 것
    if(!hit&&jump<.3){
     for(const h of e.holes)if(before<h.m&&m>=h.m-.4&&abs(lane-h.x)<1.05){slow=1.1;trip('덜컹! 맨홀이에요')}
     for(const h of e.cones)if(!h.out&&abs(m+1.2-h.m)<1.6&&abs(lane-h.x)<1.55){h.out=t;h.dir=random()<.5?-1:1;speed*=.6;burst();trip('콩! 공사 중이에요');break}
    }
    for(const q of cars){
     if(!q.at||q.way===undefined)continue
     if(q.way>.7&&q.f>0)q.was=true
     else if(q.was&&q.f<-.5){q.was=false;if(!q.done&&speed>q.v+3&&abs(q.r)<4.6){q.done=true;plus(2,abs(q.r)<2.9?'아슬아슬 추월!':'추월!',q.r<0?.3:.7,.5)}}
    }
    // 할머니를 기다려 드리면 인사를 받는다.
    if(e.gran){
     const q=e.gran;if(q.state===0&&S/2-m<56&&m<S/2)q.state=1
     if(q.state===1){if(speed<1.5&&S/2-m<22&&S/2-m>0)q.kind=true;if(q.run||q.x<-.8){q.state=2;if(q.kind&&!q.told){plus(10,'고마워요!',.5,.42);api.chime(2)}}}
    }
    // 신호
    if(!passed&&m>=STOP&&!last){
     passed=true
     if(color==='red'){stop=2.2;boost=0;chain=0;api.oops();fine('신호 위반!')}
     else if(color==='green'){points(5)}
    }
    if(last&&(m>=GATE||m>GATE-24&&speed<.5)){pos=position(n,d,m,lane);return arrive()}
    // 모퉁이: 알맞은 차선에 있거나 바깥으로 더 끌면 돈다.
    if(before<S-TURN&&m>=S-TURN&&!last){
     const can=k=>inside(step(next,(d+k)%4))
     let way=rel===1&&lane>6.5||rel===3&&lane<4.1?rel:push>.9&&can(1)?1:push<-.9&&can(3)?3:0
     if(!can(way))way=rel||(can(1)?1:3)
     if(way!==rel&&free&&!goal)path=[n,next,step(next,(d+way)%4)]
     else if(way!==rel){
      clean=false;lost=2.4;say('길을 다시 찾을게요',1.8);api.tone(300,200)
      const out=(d+way)%4,q=step(next,out);path=[n,next,...route(q,goal,out)]
     }else if(rel){points(3);api.tone(740,90)}
     if(way){turn=bend(n,d,lane,(d+way)%4);turn.s=m-(S-TURN)}
    }
    pos=turn?turn.at(turn.s/turn.long):position(n,d,m,lane)
    if(m>=S){n=next;path.shift();m-=S;passed=false;lastLight=''}
    if(fuel<.00001){mode='tow';say('기름이 다 됐어요! 견인차가 와요',3);api.later(()=>finish('견인차와 함께 집으로 돌아왔어요!'),2400)}
    drift_(dt,move/dt)
   }
   function drift_(dt,side){
    const gap=((pos.a-cam+3*pi)%(2*pi)+2*pi)%(2*pi)-pi;cam+=gap*min(1,dt*5.5)
    drift+=((turn?0:(lane-lanes[1])*(width>height?.38:.16))+(calm?0:side*.13+gap*1.5)-drift)*min(1,dt*7);wide+=((calm?0:boost?1:0)-wide)*min(1,dt*5)
    const tilt=max(-9,min(9,side*.75+gap*16));car.style.setProperty('--tilt',tilt.toFixed(2)+'deg')
   }
   // 건널목 사람들: 차가 빨간불일 때만 건넌다.
   const told=new Map()
   function crowd(){
    const list=[]
    for(const e of around())if(e.gran&&abs(e.gran.x)<12.7)list.push({...position(e.n,e.d,S/2-.1,e.gran.x),k:e.gran.k,h:[1.58,1.7,1.35][e.gran.k],gran:e.gran,told:e.gran.told,flee:k=>{e.gran.told=true;e.gran.run=k}})
    const a=step(n,d)
    for(let b=0;b<4;b++){
     if(!inside(step(a,(b+2)%4)))continue
     const k=(t+a.x*3+a.y*5)%CYCLE,late=b%2?k:k-CYCLE/2
     // 내가 돌아 들어갈 길은 비워 둔다.
     if(path[2]&&needed(0)&&b===(direction(path[1],path[2])+2)%4)continue
     if(late<.3||late>5.9)continue
     const id=a.x+','+a.y+','+b+','+floor((t+a.x*3+a.y*5)/CYCLE)
     for(const [i,kind] of [[0,2],[1,3],[2,5]].slice(0,1+(a.x+a.y+b)%3)){
      const gone=told.get(id),x=11.5-late*4+i*1.1+(gone?gone.k*9*(t-gone.t):0)
      if(abs(x)<(gone?13:11.5))list.push({...position(a,b,-14.2+i*.5,x),k:kind,h:kind===5?1.75:1.36,told:!!gone,flee:k=>told.set(id,{k,t})})
     }
    }
    for(const q of list){const X=q.x-pos.x,Y=q.y-pos.y;q.flip=cos(q.a)*cos(cam)+sin(q.a)*sin(cam)>0}
    return list
   }
   function scenery(){
    const list=[]
    for(const e of around()){
     const at=(q,x=q.x)=>position(e.n,e.d,q.m,x)
     for(const q of e.holes)list.push({...at(q),k:HOLE})
     for(const q of e.cones){const r=q.out?t-q.out:0;if(r<1.2)list.push({...at({m:q.m+r*9},q.x+r*6*(q.dir||0)),k:q.k,h:q.h,z:r?max(0,r*5-r*r*6):.02})}
     for(const q of e.stars)if(!q.got)list.push({...at(q),k:COIN,z:q.z,m:q.m})
    }
    return list
   }
   function buildings(){
    const list=[]
    for(const p of places){
     const last=goal===p&&path.length>1?direction(path.at(-2),path.at(-1)):-1
     if(hypot(p.x*S-pos.x,p.y*S-pos.y)>380)continue
     if(last>=0&&mode!=='pick'){const a=path.at(-2);list.push({...position(a,last,GATE+2,19.5),i:p.i,h:11},{...position(a,last,GATE+1,HALF/2),i:10,h:7.4,wide:1.05})}
     else list.push({x:p.x*S+(p.x===6?-1:1)*19,y:p.y*S+(p.y===6?-1:1)*19,i:p.i,h:10})
    }
    return list
   }
   const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
   function panel(){
    const left=max(0,Math.ceil(limit-t));clock.hidden=free&&left>30;text(clock,left+'초')
    near_=mode==='visit'?near_:free&&mode==='drive'&&!turn?places.find(p=>hypot(p.x*S-pos.x,p.y*S-pos.y)<52)||null:null
    stopBtn.hidden=!near_||mode!=='drive'||!!goal;if(near_)text(stopBtn,name(near_)+' 앞에 내리기');towBtn.hidden=!free||mode!=='drive'||towing||!(hid||dents>=3||fuel<8)
    guide.hidden=free&&!goal;clock.classList.toggle('few',left<=10)
    if(left<=10&&left<lastTick&&left>0){api.tone(700,70)}lastTick=left
    const rel=needed(0),next=path[1],last=next&&goal&&same(next,goal),away=max(0,(path.length-2)*S+GATE-m)
    const there=rel?S-TURN-m:0
    arrow.className='arrow a'+(last?0:rel)+(rel&&there<60?' soon':'')
    text(where,last?'거의 다 왔어요':rel===1?'앞에서 오른쪽':rel===3?'앞에서 왼쪽':'곧장 가요')
    text(far,rel&&there<110?there<12?'지금 돌아요':Math.ceil(there/10)*10+' m 앞':(goal?name(goal):'')+' '+Math.ceil(away/10)*10+' m')
    guide.classList.toggle('lost',lost>0)
    const color=next&&!last&&!passed?light(next.x,next.y,t)[d%2]:'';lamp.className='signal '+color
    lamp.classList.toggle('near',color==='red'&&STOP-m<48)
    if(color==='red'&&STOP-m<42&&STOP-m>22&&!alert&&speed>6)say('빨간불! 뒤로 당겨 멈춰요',1)
    if(color==='yellow'&&STOP-m<46&&STOP-m>10&&!alert&&speed>4)say('노란불! 멈출 준비해요',1)
    // 앞차와의 거리
    {const near=mode==='drive'?min(999,...bodies().slice(1).map(o=>ahead_(mine(),o))):999;space.hidden=near>70;if(near<=70){text(space,'앞차 '+Math.max(0,Math.round(near))+' m');space.className='space '+(near<speed*.55+3?'bad':near<speed*1.1+6?'care':'')}}
    text(speedo,String(Math.round(speed*3.6)));fuelIn.style.width=fuel+'%';fuelBar.classList.toggle('few',fuel<20)
    turbo.style.setProperty('--full',Math.round(charge*100)+'%');turbo.classList.toggle('ready',charge>=1);turbo.classList.toggle('fire',boost>0)
    rush.classList.toggle('on',boost>0&&!calm)
    const M=168,K=(M-24)/6/S,px=x=>12+x*K,py=y=>M-12-y*K
    ctx.fillStyle='#16283b';ctx.fillRect(0,0,M,M);ctx.lineCap=ctx.lineJoin='round'
    ctx.beginPath();for(let i=0;i<7;i++){ctx.moveTo(px(i*S),py(0));ctx.lineTo(px(i*S),py(6*S));ctx.moveTo(px(0),py(i*S));ctx.lineTo(px(6*S),py(i*S))}
    ctx.strokeStyle='#4b6076';ctx.lineWidth=5;ctx.stroke()
    ctx.beginPath();ctx.moveTo(px(pos.x),py(pos.y));for(const p of path.slice(1))ctx.lineTo(px(p.x*S),py(p.y*S));ctx.strokeStyle='#36b7ff';ctx.lineWidth=8;ctx.stroke()
    if(goal){ctx.fillStyle='#ffcf4a';ctx.beginPath();ctx.arc(px(goal.x*S),py(goal.y*S),9,0,7);ctx.fill()}
    ctx.save();ctx.translate(px(pos.x),py(pos.y));ctx.rotate(pos.a);ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.fill();ctx.restore()
   }
   api.score('0점');path=[n,step(n,d)];goal=places[1];pick();if(api.opt==='free')roam()
   let chatAt=12
   api.every(ms=>{
    if(over)return
    const w=root.clientWidth,h=root.clientHeight
    if(!w||!h)return
    if(width!==w||height!==h){
     width=w;height=h;const ratio=min(devicePixelRatio||1,1.6,Math.sqrt(1100000/(w*h)))
     view.width=Math.round(w*ratio);view.height=Math.round(h*ratio)
    }
    if(alert>0&&(alert-=ms/1000)<=0){msg.textContent='';alert=0}
    let left=ms
    while(left>0){
     const dt=min(left,34)/1000;left-=dt*1000
     if(mode==='drive'){
      t+=dt;traffic(dt);advance(dt)
      for(const e of around())if(e.gran?.run)e.gran.x+=e.gran.run*dt*9;else if(e.gran?.state)e.gran.x-=dt*2.3
      if(over)return
      if(t>=limit&&mode==='drive')return finish('시간이 다 됐어! 다음엔 더 멀리 가 보자!')
      if(t>chatAt&&speed>8){chatAt=t+11+random()*8;chat(['바람이 시원해요!','저기 별이 있어요!','운전 정말 잘하네요!','거리가 참 예뻐요!','조금만 더 가면 돼요!'][floor(random()*5)])}
     }else if(mode==='rest'||mode==='tow'){
      t+=0;speed=max(0,speed-dt*14);if(m+speed*dt<S-TURN-1&&!turn){const p=position(n,d,m+speed*dt,lane),b=mine(p);if(!bodies().some((o,i)=>i&&overlap(b,o))){m+=speed*dt;aim=lane;pos=p}}drift_(dt,0)
     }
    }
    engine?.run()
    if((shown+=ms)>90||mode!=='drive'){shown=1;if(goal||free)panel()}
    const police=stop>.2?max(-.4,(stop-1.5)*14):0
    const [x,y,size]=scene.draw({w,h,pos,cam,t:t+(mode==='drive'?0:performance.now()/1000%600),wide,drift,jump,guide:mode==='drive'&&(!free||goal)?carpet():[],lost:lost>0,
     cars:[...cars.filter(q=>q.at).map(q=>({...q.at,k:q.k,stop:q.stop})),...around().filter(e=>e.bus).map(e=>({...position(e.n,e.d,e.bus.m,e.bus.x),k:6,stop:true}))],
     people:mode==='pick'?[]:crowd(),things:scenery(),spots:buildings(),police})
    car.style.transform='translate('+x.toFixed(1)+'px,'+(y-(slow?abs(sin(t*30))*4:0)).toFixed(1)+'px) scale('+(size/200).toFixed(4)+')'
   })
  }
 }
})
})()
