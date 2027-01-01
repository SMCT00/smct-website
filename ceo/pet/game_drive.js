// 마을 드라이브: 왼쪽 아래가 (0,0), 북쪽부터 시계 방향으로 돈다.
;(()=>{
const S=48,D=[[0,1],[1,0],[0,-1],[-1,0]],pi=Math.PI,{sin,cos,abs,min,max}=Math
const places=['우리 집','학교','아이템샵','공원','동물병원','놀이공원','주유소','경찰서','친구 집'].map((name,i)=>{
 const [x,y]=[[0,2],[2,6],[6,4],[4,0],[0,5],[6,6],[6,1],[0,0],[3,6]][i]
 return {x,y,name,i}
})
const houses=[]
for(let x=0;x<6;x++)for(let y=0;y<6;y++)for(let j=0;j<9;j++){
 const i=houses.length
 houses.push({x:x*S+13+j%3*11,y:y*S+13+Math.floor(j/3)*11,family:i%12===0&&i<168?5:3})
}
const same=(a,b)=>a.x===b.x&&a.y===b.y
const step=(a,d)=>({x:a.x+D[d][0],y:a.y+D[d][1]})
const inside=({x,y})=>min(x,y)>=0&&max(x,y)<=6
const direction=(a,b)=>D.findIndex((_,i)=>same(step(a,i),b))
function route(a,b){
 const path=[a]
 while(!same(a,b)){
  const d=a.x!==b.x?a.x<b.x?1:3:a.y<b.y?0:2
  path.push(a=step(a,d))
 }
 return path
}
const offRoute=(path,next)=>!path[1]||!same(path[1],next)
function light(x,y,t){
 const k=(t+x*3+y*5)%12
 const color=v=>v<5?'green':v<6?'yellow':'red'
 return [color(k),color((k+6)%12)]
}
const score=(total,arrive=false,clean=false,safe=0,bumps=0)=>max(0,total+(arrive?60+(clean?20:0):0)+5*(safe-bumps))
const colors=['#ff7558','#ffbb39','#ea6398','#44b887','#ed5261','#9163dc','#16b5ae','#3989e0','#fa8442']
const nodes=Array.from({length:49},(_,i)=>({x:i%7,y:Math.floor(i/7)}))
const hole=(a,d)=>(a.x*5+a.y*7+d)%3===0
// 한 장에 무늬를 모은다.
function atlas(gl){
 const c=document.createElement('canvas');c.width=c.height=1024
 const g=c.getContext('2d')
 let seed=51
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<16;i++){
  g.save();g.translate(i%4*256,Math.floor(i/4)*256)
  const rect=(color,...p)=>{g.fillStyle=color;g.fillRect(...p)}
  rect('white',0,0,256,256)
  if(i===1||i===2){
   const h=i===1?16:32
   for(let y=0;y<256;y+=h)for(let x=-(y/h%2)*24;x<256;x+=48){
    rect('rgba(90,46,39,'+(.04+rand()*.16)+')',x,y,47,h-2)
    if(i===2)rect('#55223444',x,y+h-5,48,5)
   }
  }
  if(i===3){
   const q=g.createLinearGradient(0,0,30,256);q.addColorStop(0,'#366185');q.addColorStop(1,'#b7effc')
   rect('#644a43',0,0,256,256);rect('#fff5dc',6,6,244,244);rect(q,19,19,218,218)
   rect('#fff9eb',120,12,12,230);rect('#fff9eb',15,95,225,10);rect('#ffffff44',22,25,208,18)
  }
  if(i>=4&&i<=6)for(let j=0;j<6500;j++)rect(rand()<.5?'#29334328':'#6e66352b',rand()*256,rand()*256,i===6?10:2,i===4?2:6)
  if(i>=7){
   rect(colors[i-7],0,0,256,256);g.fillStyle='white';g.textAlign='center';g.font='bold 50px sans-serif';g.fillText(places[i-7].name,128,147,235)
  }
  g.restore()
 }
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)
 return tex
}
function world(gl){
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p,c;attribute vec2 uv;
 uniform vec3 eye;uniform vec4 lens;
 varying vec3 tint;varying vec2 st;varying float mist;
 void main(){
  vec3 v=p-eye;
  float f=dot(v.xy,lens.xy),r=dot(v.xy,vec2(lens.y,-lens.x));
  float z=f*.92106-v.z*.38942;
  gl_Position=vec4(r*lens.z,(v.z*.92106+f*.38942)*lens.w,z*1.004-.401,z);
  mist=smoothstep(27.,94.,z);st=uv;tint=c;
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 tint;varying vec2 st;varying float mist;
 uniform sampler2D sheet;
 void main(){gl_FragColor=vec4(mix(texture2D(sheet,st).rgb*tint,vec3(.84,.94,.99),mist),1.);}`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const eye=gl.getUniformLocation(program,'eye'),lens=gl.getUniformLocation(program,'lens'),tex=atlas(gl)
 const attrs=['p','c','uv'].map(k=>gl.getAttribLocation(program,k))
 const fixed=gl.createBuffer(),live=gl.createBuffer(),chunks=[]
 let roll=0,data=[],offset=0,ox=0,oy=0,s=0,c=1
 function origin(x=0,y=0,a=0){ox=x;oy=y;s=sin(a);c=cos(a)}
 function face(a,b,d,e,color,t=0,l=1){
  const n=parseInt(color.slice(1),16),r=(n>>16)*l/255,g=(n>>8&255)*l/255,h=(n&255)*l/255
  function point([x,y,z],u,v){data.push(ox+c*x+s*y,oy-s*x+c*y,z+roll*x,r,g,h,(t%4+.025+.95*u)/4,(Math.floor(t/4)+.025+.95*v)/4)}
  point(a,0,1);point(b,1,1);point(d,1,0)
  if(e){point(a,0,1);point(d,1,0);point(e,0,0)}
 }
 const white='#fff9e9',dark='#283853',road='#687688',wood='#966048'
 function flat(x,y,z,w,h,k,t=0){
  const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2
  face([a,u,z],[b,u,z],[b,v,z],[a,v,z],k,t)
 }
 function box(x,y,z,w,h,H,k,t=0){
  const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,Z=z+H
  flat(x,y,Z,w,h,k,t)
  for(const i of [-1,1]){
   const X=x+i*w/2,Y=y+i*h/2
   face([a,Y,z],[b,Y,z],[b,Y,Z],[a,Y,Z],k,t,.84-i*.12)
   face([X,u,z],[X,v,z],[X,v,Z],[X,u,Z],k,t,.79+i*.13)
  }
 }
 function round(x,y,z,r,R,H,k,t=0,N=8){
  for(let i=0;i<N;i++){
   const a=i*2*pi/N,b=(i+1)*2*pi/N
   const p=(u,v,h)=>[x+cos(u)*v,y+sin(u)*v,h]
   face(p(a,r,z),p(b,r,z),p(b,R,z+H),R?p(a,R,z+H):null,k,t,.85+.16*cos(a+.8))
   if(R)face(p(a,R,z+H),p(b,R,z+H),[x,y,z+H],null,k,t)
  }
 }
 function tree(x,y,k='#62b567'){
  round(x-.5,y+.3,.06,1.8,0,0,'#64995e')
  box(x,y,0,.42,.42,2.7,wood)
  round(x,y,1.4,1,1.85,1.3,k,6);round(x,y,2.7,1.85,.6,2.1,k,6)
 }
 function house({x,y,family}){
  const n=x*7+y*3,H=family===5?10:4+n%2,k=colors[n%9]
  flat(x-.7,y+.8,.03,9,9,'#699c68')
  box(x,y,0,7,7,H,['#ffdeb3','#fff4dc','#fbbfa7','#b9e2e1'][n%4],1)
  for(let j=0;j<4;j++){
   origin(x,y,j*pi/2)
   for(let z=1;z<H-1;z+=3)for(const u of [-2,2])face([u-.8,-3.52,z],[u+.8,-3.52,z],[u+.8,-3.52,z+1.9],[u-.8,-3.52,z+1.9],white,3,1-j*.055)
   box(0,-3.54,0,1.3,.1,2.4,wood)
   for(let i=-2;i<=2;i++)box(i*.48,-3.94,2.45,.48,1,.24,i%2?white:k)
   if(!(j%2))face([-4,-4,H],[4,-4,H],[2,0,H+2.4],[-2,0,H+2.4],k,2,.99-j*.07)
   if(j%2)face([-4,-4,H],[4,-4,H],[0,-2,H+2.4],null,k,2)
  }
  origin();box(x+2,y+1,H,.8,.85,2.6,wood)
 }

 function landmark(p){
  const {x,y,i}=p,k=colors[i],X=x*S+(x===6?1:-1)*10,Y=y*S+(y===6?1:-1)*10
  origin(X,Y)
  round(0,0,0,4,3.7,.6,white)
  if(i===3){tree(0,0);tree(2,1,'#98cb55');round(-1,-1,.6,1.6,1.5,.4,'#55ccea')}
  else if(i===5){
   box(0,0,0,.5,.5,6,dark)
   for(let j=0;j<16;j++){
    const a=j*pi/8,u=4*sin(a),z=6+4*cos(a)
    face([0,0,6],[u,0,z],[4*sin(a+.05),0,6+4*cos(a+.05)],null,white)
    box(u,0,z,.99,.9,.9,colors[j%9])
   }
  }else if(i===6){
   for(const u of [-2,2]){box(u,0,0,.6,.6,5,white);box(u,0,.5,1.4,1.4,2,k)}
   box(0,0,5,8,7,.65,k)
  }else{
   box(0,0,.5,6,6,5,white,1)
   round(0,0,5.5,5,i===4?5:.6,i===1?5:2,k,2)
   if(i===4){box(0,0,7.5,1,1,3,k);box(0,0,8.5,3,1,1,k)}
   if(i===7)box(0,0,7,1,1,2,'#ff4747')
   if(i===2)for(let j=-3;j<=3;j++)box(j,-3,4,1,2,.6,j%2?white:k)
  }
  for(let j=0;j<4;j++){origin(X,Y,j*pi/2);face([-3,-3.2,1],[3,-3.2,1],[3,-3.2,4],[-3,-3.2,4],white,7+i)}
  origin()
 }
 function chunk(x,y,fn){
  fn();const count=data.length/8;chunks.push({x,y,start:offset,count,vertices:new Float32Array(data)});offset+=count;data.length=0
 }
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const x=i*S+24,y=j*S+24
  chunk(x,y,()=>{
   box(x,y,-.2,39,39,.21,'#e8dccc')
   flat(x,y,.02,36,36,'#9ccd74',5)
   houses.slice((6*i+j)*9,(6*i+j+1)*9).forEach(house)
   for(let d=0;d<4;d++){
    origin(x,y,d*pi/2)
    for(const u of [-16,-5,6,16])tree(u,-16,u>0?'#87be4e':'#47ae83')
    for(let u=-15;u<=15;u+=3)box(u,-17,0,.23,.24,1.1,white)
    for(const z of [.35,.85])box(0,-17,z,30,.14,.12,white)
   }
   origin()
  })
 }
 for(const a of nodes){
  const x=a.x*S,y=a.y*S
  chunk(x,y,()=>{
   flat(x,y,-.1,S,S,'#99c976',5);flat(x,y,0,9,9,road,4)
   for(let d=0;d<4;d++){
    if(!inside(step(a,d)))continue
    origin(x,y,d*pi/2)
    flat(0,14.25,0,9,19.5,road,4)
    flat(0,16,.01,.13,16,'#ffd066');flat(4.28,14,.01,.12,20,white)
    flat(-2.2,8,.014,4,.28,white)
    for(let i=-4;i<=4;i++)flat(i,6,.016,.55,1.7,white)
    box(4.85,5,0,.18,.18,5,dark);box(4,5,4.9,2,.2,.18,dark);box(3,5,4.75,.8,.48,.2,white)
    box(-4.8,7,0,.15,.15,4,dark);box(-4.8,7,3.9,.78,.48,2.2,dark)
    if(hole(a,d)){
     round(2.25,20,.03,.78,0,0,'#141e32',0,16)
     for(const i of [-1,1]){
      const u=2.25+i*.85
      round(u,20,.04,.24,.04,.64,'#ff7426');round(u,20,.29,.18,.13,.14,white)
     }
    }
   }
   origin()
   for(const p of places)if(same(a,p))landmark(p)
  })
 }
 function bind(buffer){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===2?2:3,gl.FLOAT,false,32,i*12)})
 }
 bind(fixed);gl.bufferData(gl.ARRAY_BUFFER,offset*32,gl.STATIC_DRAW)
 for(const q of chunks){gl.bufferSubData(gl.ARRAY_BUFFER,q.start*32,q.vertices);delete q.vertices}
 data=[]
 function car(x,y,a,k,z=0,police=false,t=0,open=false){
  origin(x,y,a);flat(0,0,.05,2.36,3.94,'#394759')
  for(const i of [-1,1])for(const j of [-1,1])box(i*.97,j*1.1,z+.06,.36,.77,.79,dark)
  box(0,0,.33+z,2.08,3.65,.58,k);box(0,0,.78+z,1.98,3.38,.27,k)
  box(0,-1.71,1.03+z,1.84,.12,.07,white)
  box(0,-1.84,.47+z,2.04,.13,.16,white);box(0,-1.84,.68+z,.68,.06,.23,'#ffedab')
  for(const i of [-1,1]){
   box(.76*i,-1.84,.73+z,.46,.09,.29,'#982d36')
   box(.76*i,-1.9,.76+z,.36,.06,.17,'#ff5357')
   box(.76*i,-1.94,.78+z,.27,.03,.06,'#ffcb87')
   box(i*1.11,.52,1.12+z,.32,.23,.2,k)
  }
  if(open){
   for(const i of [-1,1]){
    box(i*.92,-.15,1.03+z,.16,1.93,.16,k)
    box(i*.88,.72,1.08+z,.065,.12,.48,white)
   }
   box(0,.72,1.54+z,1.84,.12,.05,white)
   box(0,-.2,1.05+z,1.71,1.66,.06,wood)
   box(0,.72,1.05+z,1.86,.11,.44,'#8ed4e4')
   for(const i of [-1,1])box(i*.44,-.83,1.05+z,.75,.22,.33,'#ffdc94')
  }else{
   box(0,-.1,1+z,1.82,2,.66,dark);box(0,-.1,1.66+z,1.86,2,.15,k)
   if(police)for(const i of [-1,1])box(i*.37,0,1.82,.7,.4,.3,sin(t*26)*i>0?'#ff293d':'#429aff')
  }
  origin()
 }
 function draw(w,h,pos,t,path,people,cars,bump,police,lean){
  const {x,y,a}=pos,u=sin(a),v=cos(a),f=min(h*.87,w*1.25),back=8,high=5
  gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(eye,x-u*back,y-v*back,high);gl.uniform4f(lens,u,v,2*f/w,2*f/h)
  bind(fixed)
  for(const q of chunks){
   const X=q.x-x,Y=q.y-y,F=X*u+Y*v
   if(F>=-42&&F<119&&abs(X*v-Y*u)<42+max(0,F+42)*w/(2*f))gl.drawArrays(gl.TRIANGLES,q.start,q.count)
  }
  data.length=0
  for(const n of nodes){
   const X=n.x*S,Y=n.y*S
   if(abs(X-x)+abs(Y-y)>95)continue
   const lights=light(n.x,n.y,t)
   for(let d=0;d<4;d++)if(inside(step(n,d))){
    origin(X,Y,d*pi/2)
    const j=['red','yellow','green'].indexOf(lights[d%2])
    box(-4.8,7.26,5.51-.68*j,.53,.12,.5,['#ff272b','#ffdb30','#3aff93'][j])
   }
  }
  origin()
  for(const p of places){
   const X=p.x*S+(p.x===6?10:-10),Y=p.y*S+(p.y===6?10:-10)
   const active=path.length&&same(p,path[path.length-1])
   box(X,Y,7,.42,.42,22,active?'#fffa80':colors[p.i])
   round(X,Y,13+sin(t*3),.05,1.7,2,active?'#ffff68':colors[p.i])
  }
  for(let i=1;i<path.length;i++){
   const n=path[i-1],d=direction(n,path[i]);origin(n.x*S,n.y*S,d*pi/2)
   for(let y=4;y<48;y+=8)if(y!==20||!hole(n,d))for(const r of [1,.68]){
    const z=.065+(1-r)*.03,k=r===1?'#00eee9':'#edffff'
    face([2-1*r,y,z],[2+1*r,y,z],[2,y+2*r,z],null,k,0,1.2+.25*sin(t*5))
   }
  }
  origin()
  for(const p of people){
   const {x,y,kid}=p,H=kid?1.25:1.72
   round(x,y,.04,.46,0,0,'#414856')
   for(const i of [-1,1])box(x+i*.15,y+.13*i*sin(t*9),0,.16,.18,H*.4,dark)
   round(x,y,H*.35,.37,.24,H*.41,kid?'#ffb42b':'#bb75cc')
   round(x,y,H*.76,.23,.25,.32,'#ffca98');round(x,y,H*.76+.26,.29,.15,.2,kid?wood:white)
   if(!kid)box(x+.38,y,0,.06,.06,.9,wood)
  }
  for(const b of cars)car(b.x,b.y,b.a,b.k)
  if(police)car(x-2.7*v-u*police,y+2.7*u-v*police,a,white,0,true,t)
  roll=lean*.07;car(x,y,a,'#ff683f',bump,false,t,true);roll=0
  bind(live);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/8)
  const Z=high-.77-bump+lean*.028,depth=back*.92106+Z*.38942
  return [w/2-.4*f/depth,h/2+f*(Z*.92106-back*.38942)/depth,1.48*f/depth]
 }
 return {draw,close(){gl.deleteTexture(tex);gl.deleteBuffer(fixed);gl.deleteBuffer(live);gl.deleteProgram(program)}}
}
// 차선 중심을 따라가다 모퉁이에서 부드럽게 잇는다.
function position(n,d,m,lane=2.15){
 const [u,v]=D[d]
 return {x:n.x*S+u*m+v*lane,y:n.y*S+v*m-u*lane,a:d*pi/2}
}
Games.add('drive',{name:'마을 드라이브',age:'초등학생부터',icon:'dog',song:'wave',
 how:'손가락을 좌우로 끌어 운전해요. 빨간불에는 멈춤을 꾹 눌러요. 90초 동안 세 곳까지 가 볼까요?',
 logic:{route,light,offRoute,score,places,houses,position},
 start(stage,api){
  const {make,signal,me}=api,root=make('div','trip'),view=make('canvas','town')
  let total=0,used=0,fines=0,over=false,scene
  function finish(line='함께 달려서 즐거웠어!'){
   if(over)return
   over=true;scene?.close();root.remove()
   api.end({score:total,line,more:{used:min(100,Math.ceil(used-1e-8)),fines}})
  }
  function button(label,fn,cls){
   const b=api.button(label,fn,cls)
   b.onpointerdown=()=>api.tone(620,85)
   return b
  }
  stage.append(root)
  try{
   const gl=view.getContext('webgl',{antialias:true,alpha:true})
   if(!gl)throw Error()
   scene=world(gl)
  }catch(e){
   root.append(make('p','noGL','이 기기에서는 3D 마을을 열 수 없어요. WebGL을 켜 주세요.'),button('그만 운전하기',()=>finish('다음에 같이 달려요!')))
   return
  }
  signal.addEventListener('abort',()=>{if(!over)scene.close()},{once:true})
  view.onwebglcontextlost=()=>finish('마을 화면이 쉬고 있어요. 다음에 또 만나요!')
  const pet=api.animal(me.species,'idle',60),seat=make('div','seat'),dash=make('div','dash'),nav=make('b','nav'),meter=make('span'),map=make('canvas','map'),msg=make('div','notice')
  const brake=button('멈춤',()=>{},'stop'),fast=button('빠르게',()=>{},'fast'),quit=button('그만 운전하기',()=>finish(),'quit')
  const menu=make('div','dest'),grid=make('div','spots'),gas=button('기름 넣기 (10 크레딧)',fill,'fill')
  const friend=api.pets?.find(p=>p.name&&p.name!==me.name)
  const name=p=>p.i===8&&friend?friend.name+'네 집':p.name
  const pad=make('div','pad'),clock=make('b','seconds'),lamp=make('div','lamp')
  seat.append(pet);dash.append(map,nav,meter);pad.append(fast,brake)
  root.append(view,seat,dash,pad,quit,clock,lamp,msg,gas,menu)
  map.width=map.height=144
  const ctx=map.getContext('2d'),held=new Map(),keys=new Set(),visited=[]
  let fuel=api.fuel??100,busy=false,t=0,n={x:3,y:3},d=0,m=0,lane=2.15,path=[],goal,clean=true,mode='pick'
  let stop=0,slow=0,wrong=0,alert=0,speed=0,passed=false,waiting=false,turn=null,choice=0,steer=0,atPump=false
  let pos=position(n,d,m),width=0,height=0,dirty=true
  function say(line,seconds=2){msg.textContent=line;alert=seconds}
  async function fill(){
   if(busy||over)return
   busy=true;gas.disabled=true
   try{
    const value=await api.refuel?.()
    if(over||signal.aborted)return
    if(Number.isFinite(value)){fuel=max(0,min(100,value));api.chime();say('기름이 '+fuel+'만큼 있어요!')}
    else say('지금은 기름을 넣을 수 없어요')
   }catch{say('잠시 뒤에 다시 눌러 봐요')}
   finally{busy=false;gas.disabled=false;dirty=true;gas.hidden=mode==='pick'?fuel>=20&&(!same(n,places[6])||fuel>=100):!atPump}
  }
  function pick(){
   mode='pick';menu.hidden=false;gas.hidden=fuel>=20&&(!same(n,places[6])||fuel>=100)
   menu.replaceChildren(make('strong',null,visited.length?'다음엔 어디로 갈까요?':'어디로 갈까요?'),grid)
   grid.replaceChildren()
   for(const p of places){
    if(visited.includes(p))continue
    const b=button('',()=>go(p),'spot')
    b.style.setProperty('--paint',colors[p.i])
    b.append(make('i','mark m'+p.i,['♥','ABC','★','♣','✚','☸','P','◆','♥'][p.i]),make('span',null,name(p)))
    grid.append(b)
   }
   if(visited.length)menu.append(button('그만 운전하기',()=>finish()))
   if(!gas.hidden)menu.append(gas)
   root.classList.add('choosing')
  }
  function go(p){
   if(busy||mode!=='pick')return
   goal=p;path=route(n,p);d=direction(n,path[1]);pos=position(n,d,0);m=0;lane=2.15;choice=0;turn=null
   clean=true;passed=waiting=false;mode='drive';menu.hidden=true;gas.hidden=true;root.append(gas)
   root.classList.remove('choosing');pet.set('idle');say(name(p)+' 출발!');dirty=true
  }
  function points(...args){total=score(total,...args);api.points(total)}
  function arrive(){
   clear();visited.push(goal);points(true,clean);mode='rest';speed=0;pet.set('love');api.chime(5);api.confetti()
   say(name(goal)+' 도착!  +'+(clean?80:60),1.6)
   api.later(()=>{
    if(over)return
    if(visited.length===3||t>=90)finish('오늘도 멋진 드라이브였어!')
    else pick()
   },1650)
  }
  function clear(){held.clear();keys.clear();steer=choice=0}
  api.onpause=clear
  window.addEventListener('blur',clear,{signal})
  root.onpointerdown=e=>{
   if(over||mode!=='drive'||e.button!==0)return
   const b=e.target.closest('button')
   if(b&&b!==fast&&b!==brake)return
   if(!b)api.tone(350,60)
   held.set(e.pointerId,{b,x:e.clientX,value:0});e.target.setPointerCapture(e.pointerId)
  }
  root.onpointermove=e=>{
   const o=held.get(e.pointerId)
   if(o&&!o.b)o.value=max(-1,min(1,(e.clientX-o.x)/42))
  }
  root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>held.delete(e.pointerId)
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
   if(over||mode!=='drive'||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))return
   e.preventDefault()
   if(type==='keyup')keys.delete(e.code)
   else if(!e.repeat){keys.add(e.code);api.tone(440,65)}
  },{signal})
  const traffic=[0,1,2,4,5,6].map((x,i)=>({n:{x,y:i%2?6:0},d:i%2?2:0,m:i*6,k:colors[i]}))
  function others(dt,people){
   return traffic.map(b=>{
    const a=step(b.n,b.d),p=position(b.n,b.d,b.m),red=light(a.x,a.y,t)[0]!=='green'
    const near=q=>Math.hypot(q.x-p.x,q.y-p.y)<5
    if(!(red&&b.m>=37.8&&b.m<38.5)&&!people.some(near)&&!(near(pos)&&(pos.y-p.y)*D[b.d][1]>0))b.m+=dt*5
    if(b.m>=S){b.m-=S;b.n=a;if(!inside(step(a,b.d)))b.d=(b.d+2)%4}
    return {...p,k:b.k}
   })
  }
  function walk(){
   const people=[]
   for(const a of nodes){
    if(abs(a.x*S-pos.x)+abs(a.y*S-pos.y)>65)continue
    const k=(t+a.x*3+a.y*5)%12,j=k<6?1:0
    for(const dir of [j,j+2]){
     if(!inside(step(a,(dir+2)%4)))continue
     const kid=(a.x+a.y+dir)%3!==0
     for(let i=0;i<(kid?2:1);i++){
      const p=position(a,dir,-6,(k%6)*2-5.5-i*.8)
      if(Math.hypot(pos.x-p.x,pos.y-p.y)>3.1)people.push({...p,kid})
     }
    }
   }
   return people
  }
  function advance(dt,people,cars){
   const hands=[...held.values()],halt=hands.some(o=>o.b===brake)||keys.has('Space')||keys.has('ArrowDown')
   const quick=hands.some(o=>o.b===fast)||keys.has('ArrowUp')
   brake.classList.toggle('on',halt);fast.classList.toggle('on',quick)
   steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))||hands.find(o=>o.value)?.value||0
   const next=step(n,d),color=light(next.x,next.y,t)[d%2]
   if(m>24&&abs(steer)>.55)choice=Math.sign(steer)
   lane+=(2.15+(m<32?steer*1.14:0)-lane)*min(1,dt*7)
   stop=max(0,stop-dt);slow=max(0,slow-dt);wrong=max(0,wrong-dt)
   const ahead=(q,len)=>{
    const X=q.x-pos.x,Y=q.y-pos.y,r=X*D[d][0]+Y*D[d][1]
    return r>0&&r<len&&abs(X*D[d][1]-Y*D[d][0])<2.2
   }
   const walker=people.find(p=>ahead(p,14)),danger=people.some(p=>ahead(p,5.6)),blocked=cars.some(p=>ahead(p,5.5)&&p.a===d*pi/2)
   if(walker&&!alert)say(walker.kid?'친구들이 건너요':'할머니가 건너셔요',.8)
   if(danger&&!waiting&&!halt&&speed>0&&!stop){points(false,false,0,1);say('조심!');api.thud()}
   waiting=danger
   speed=halt||stop||danger||blocked||busy?0:slow?2:quick?9.6:4.8
   if(!passed&&color==='red'&&fines>=5&&m+dt*speed>=38.2){speed=0;if(!alert)say('초록불을 기다려요',1)}
   const before=m,dist=min(dt*speed,fuel*12)
   m+=dist;used+=dist/12;fuel=max(0,fuel-dist/12)
   if(hole(n,d)&&before<20&&m>=20&&abs(lane-2.25)<.92){slow=1.45;points(false,false,0,1);say('덜컹! 살짝 비켜 가요');api.thud()}
   if(!passed&&m>=38.2){
    passed=true
    if(color==='red'){
     fines++;stop=2.3;speed=0;say('신호 위반! 벌금 3 크레딧',2.3);api.oops()
     
    }else if(color==='green'){points(false,false,1);api.tone(825,100)}
   }
   if(!turn&&m>=43&&!same(next,goal)){
    const want=direction(next,path[2]),tryDir=(d+choice+4)%4
    const out=!choice&&want===(d+2)%4?want:inside(step(next,tryDir))?tryDir:want
    const delta=(out-d+4)%4
    turn={out,angle:(delta===3?-1:delta)*pi/2,from:position(n,d,43),to:position(next,out,0)}
    if(offRoute(path.slice(1),step(next,out))){
     clean=false;wrong=2;say('길을 다시 찾을게요');path=[n,next,...route(step(next,out),goal)]
    }
   }
   pos=position(n,d,m,lane)
   if(turn){
    const {from,to,angle}=turn,r=min(1,(m-43)/5),q=r*r*(3-2*r)
    pos={x:from.x+(to.x-from.x)*r,y:from.y+(to.y-from.y)*r,a:d*pi/2+angle*q}
   }
   if(m>=S){
    n=next;path.shift();m-=S;passed=false;choice=0
    if(fuel>.00001&&same(n,goal)){pos=position(n,d,0);return arrive()}
    d=turn?.out??d;turn=null
   }
   atPump=!speed&&(same(n,places[6])&&m<12||same(next,places[6])&&m>34)
   gas.hidden=!atPump
   if(fuel<.00001){
    mode='tow';speed=0;say('견인차예요! 기름이 다 됐네요. 같이 가요!',3)
    api.later(()=>finish('견인차와 함께 집으로 돌아왔어요!'),2400)
   }
  }
  function panel(){
   const next=path[1],dir=path[2]?(direction(next,path[2])-d+4)%4:0
   const line=(next?['↑ 곧장','↱ 앞에서 오른쪽','↶ 돌아가기','↰ 앞에서 왼쪽'][dir]:'도착')+'\n'+name(goal)
   if(nav.textContent!==line)nav.textContent=line
   nav.classList.toggle('lost',wrong>0)
   const text=Math.round(speed*3.6)+' km/h · 기름 '+Math.ceil(fuel)+'\n신호 위반 '+fines+' · '+visited.length+'/3곳'
   if(meter.textContent!==text)meter.textContent=text
   clock.textContent=Math.ceil(max(0,90-t))+'초'
   const color=next&&!passed?light(next.x,next.y,t)[d%2]:''
   lamp.textContent=({red:'● 멈춰요',yellow:'● 천천히',green:'● 가요'})[color]||''
   lamp.className='lamp '+color
   ctx.fillStyle='#203856';ctx.fillRect(0,0,144,144)
   ctx.beginPath()
   for(let i=12;i<=132;i+=20){ctx.moveTo(i,12);ctx.lineTo(i,132);ctx.moveTo(12,i);ctx.lineTo(132,i)}
   ctx.strokeStyle='#627890';ctx.lineWidth=4;ctx.stroke()
   ctx.beginPath();ctx.moveTo(12+pos.x*20/S,132-pos.y*20/S)
   for(const p of path.slice(1))ctx.lineTo(12+p.x*20,132-p.y*20)
   ctx.lineWidth=7;ctx.strokeStyle='#43f6c1';ctx.stroke()
   ctx.fillStyle='#ffd55b';ctx.fillRect(goal.x*20+5,125-goal.y*20,14,14)
   ctx.fillStyle='white';ctx.beginPath();ctx.arc(12+pos.x*20/S,132-pos.y*20/S,8,0,2*pi);ctx.fill()
  }
  api.score('0점');pick()
  let people=[],cars=[],refresh=0
  api.every(ms=>{
   if(over)return
   const w=root.clientWidth,h=root.clientHeight
   if(!w||!h)return
   if(width!==w||height!==h){
    width=w;height=h;dirty=true
    const ratio=min(devicePixelRatio||1,1.5,Math.sqrt(850000/(w*h)))
    view.width=Math.round(w*ratio);view.height=Math.round(h*ratio)
   }
   if(alert>0&&(alert-=ms/1000)<=0){msg.textContent='';alert=0}
   if(mode!=='drive'&&!dirty)return
   dirty=false
   while(ms>0&&mode==='drive'){
    const dt=min(ms,40)/1000;ms-=dt*1000;t=min(90,t+dt)
    people=walk();cars=others(dt,people);advance(dt,people,cars)
    if(t>=90&&mode==='drive')return finish('함께 마을을 누볐어! 다음에 또 가자!')
   }
   if(goal&&(t>=refresh||mode!=='drive')){panel();refresh=t+.09}
   const bump=slow>1.05?abs(sin(slow*27))*.22:0
   const lean=turn?Math.sign(turn.angle):steer
   const [x,y,size]=scene.draw(w,h,pos,t,path,people,cars,bump,stop>.3?max(.2,(stop-1.35)*5):0,lean)
   seat.style.transform='translate('+x+'px,'+y+'px) rotate('+(-lean*5)+'deg) scale('+size/60+')'
  })
 }
})
})()





