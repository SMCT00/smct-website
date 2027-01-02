// 자란 모습(청소년·어른·노년)을 사진 한 장으로 살아 움직이게 그린다.
// 사진을 잘게 나눈 그물에 붙이고 숨쉬기·고개·꼬리·입·눈을 그때그때 계산해 휜다. 영상 파일이 없어 가볍고 같은 몸짓이 되풀이되지 않는다.
;(()=>{
const V=globalThis.document?.currentScript?.src?.split('?v=')[1]||'',tag=V?'?v='+V:''
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),bump=(t,a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0,sin=(t,s,p=0)=>Math.sin(2*Math.PI*(t/s+p)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// 끊기지 않는 잔잔한 우연: 고개를 어디로 돌릴지 같은 데 쓴다.
const rnd=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
const drift=(t,step,seed)=>{const i=Math.floor(t/step),f=sm(((t/step)-i-.55)/.45);return (rnd(i+seed)*2-1)*(1-f)+(rnd(i+1+seed)*2-1)*f}
const low={turtle:.6,snake:.62,whale:.8,chameleon:.75,lizard:.8}
// 동작마다 걸리는 시간과, 몸 밖으로 더 필요한 자리(위, 옆). 키가 1이다.
const room={idle:[0,.06,.08],talk:[0,.07,.08],love:[4000,.2,.14],eat:[5200,.42,.14],ball:[5400,.5,.45],wash:[5000,.24,.26],sulk:[8000,.08,.1],show1:[4000,.42,.24],show2:[4000,.24,.3],show3:[4400,.6,.5],doze:[4600,.08,.12],sleep:[0,.1,.06],ride:[0,.24,.2]}
// 자는 그림의 이름: 노년은 old, 환상의 동물은 myth, 나머지는 grown
const nap=look=>{const [k,s]=look.split('_');return k+'_'+(s==='old'||s==='myth'?s:'grown')+'_sleep'}
let list={}
const kindOf=k=>k.split('_')[0]
const ready=typeof fetch==='undefined'||typeof document==='undefined'?Promise.resolve():fetch('img/grow/list.json'+tag).then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>{list=j||{}})
// 몸을 가운데 두는 자리: 꼬리 때문에 한쪽으로 쏠리지 않게 머리 쪽으로 당긴다.
const mid=m=>.5+(m.head[0]-.5)*.45
function size(look,act){
 const on=globalThis.Wear?.of(look)||{},r=[...(room[act]||room.idle)],m=list[look],sleep=act==='sleep',asp=sleep?m.sleep[0]:m.asp,c=sleep?.5:mid(m)
 // 모자와 날개가 잘리지 않게 자리를 더 둔다.
 if(on.hat)r[1]=Math.max(r[1],.3);if(on.back)r[2]=Math.max(r[2],.3)
 const wide=Math.max(c,1-c)*asp+r[2]*(sleep?asp:1),half=act==='doze'?Math.max(wide,m.sleep[0]*m.sleep[1]/m.k/2+.06):wide,tall=1+r[1],base=.03
 return {half,tall,base,aspect:half*2/(tall+base),ratio:(tall+base)*(sleep?m.sleep[1]:m.k),time:r[0]||4000}
}

// ── 움직임: t초일 때 몸이 어떤 모양인지 ──
const plain=()=>({sy:1,sx:1,hop:0,turn:0,rot:0,lean:0,x:0,hr:0,hx:0,hy:0,yaw:0,pitch:0,tail:0,fin:0,open:0,wide:0,round:0,shut:0,breath:0})
function jump(s,t,a,d,h){s.sy-=.11*bump(t,a-.32,a+.04);s.hop+=h*bump(t,a,a+d);s.sy+=.06*bump(t,a,a+d*.5);s.sy-=.13*bump(t,a+d-.03,a+d+.24);s.sy+=.04*bump(t,a+d+.2,a+d+.45)}
function alive(s,t,seed,calm=1){
 s.breath=sin(t,3.3);s.yaw+=.6*drift(t,2.7,seed)*calm;s.pitch+=.3*drift(t,3.4,seed+9)*calm;s.hr+=.055*drift(t,3.1,seed+31)*calm
 const wag=sm(drift(t,5,seed+50)*2+.4);s.tail+=.05*sin(t,2.9)+.13*wag*sin(t,.62)
 s.fin+=.13*sin(t,3.6);s.lean+=.008*sin(t,5.3)
 // 깜빡임: 3~5초에 한 번, 가끔 두 번
 const n=Math.floor(t/3.8),at=n*3.8+.6+rnd(n+seed)*2.4;s.shut=Math.max(s.shut,bump(t,at,at+.2),rnd(n+seed+5)>.75?bump(t,at+.3,at+.48):0)
}
function chew(s,t,a,b){if(t>a&&t<b){const q=(t-a)/.36;s.open+=.42*Math.max(0,Math.sin(2*Math.PI*q));s.pitch-=.12*Math.max(0,Math.sin(2*Math.PI*q))}}
function pose(act,t,kind,seed,weights){
 const s=plain(),p=low[kind]||1
 if(act==='sleep'){s.breath=2.2*sin(t,4.2);s.sy=1+.018*sin(t,4.2);return s}
 alive(s,t,seed,['idle','talk'].includes(act)?1:.25)
 if(kind==='whale')s.hop+=.022*sin(t,4.1)+.022
 // 환상의 동물은 구름을 타고 다닌다.
 if(act==='ride'){s.hop+=.12+.02*sin(t,2.6);s.rot+=.022*sin(t,3.4);s.tail+=.12*sin(t,1.7);s.fin+=.16*sin(t,1.5)}
 if(kind==='snake')s.hr+=.05*sin(t,4.4)
 if(act==='talk'){
  if(weights){s.wide=Math.min(1,weights[1]*1.2);s.open=Math.min(1,weights[4]+weights[2]*.5);s.round=Math.min(1,weights[3]*1.15)*Math.max(0,1-s.open*1.5)}
  else s.open=.55*Math.max(0,sin(t,.31)*sin(t,1.13,.2)+.25)
  s.pitch+=.16*sin(t,1.4);s.hr+=.035*sin(t,2.3);s.pitch-=.2*s.open;s.lean+=.012*sin(t,1.9)
 }
 if(act==='love'){
  const e=Math.min(1,t/.4,(4-t)/.4);s.lean+=.05*sin(t,1.3)*e;s.hr+=.1*sin(t,1.3,.06)*e;s.shut=Math.max(s.shut,.95*sm((t-.35)/.3)*sm((3.5-t)/.3));s.tail+=.22*sin(t,.36)*e;s.fin+=.22*sin(t,.7)*e
  s.open+=.3*bump(t,.6,3.3);s.pitch+=.35*e;jump(s,t,.7,.3,.07*p);jump(s,t,1.75,.3,.09*p);jump(s,t,2.8,.32,.07*p)
 }
 if(act==='eat'){
  s.pitch+=.7*bump(t,.05,.95)-.55*sm((t-.8)/.35)*sm((4.05-t)/.3);s.hy-=.035*sm((t-.8)/.35)*sm((4.05-t)/.3)
  s.open+=.75*bump(t,.9,1.35);chew(s,t,1.35,2.2);s.open+=.6*bump(t,2.2,2.5);chew(s,t,2.5,3.95)
  s.shut=Math.max(s.shut,.9*bump(t,3.9,4.9));s.tail+=.22*sin(t,.4)*sm((t-3.8)/.3);s.hr+=.08*sin(t,.9)*bump(t,3.9,5.1);jump(s,t,4.25,.3,.07*p)
 }
 if(act==='ball'){
  s.yaw+=-1.1*sm(t/.35)*sm((1.1-t)/.3)+1.1*sm((t-4.35)/.3)*sm((5.3-t)/.25);s.pitch-=.5*sm(t/.3)*sm((1.1-t)/.3)
  for(const a of HITS){s.sy-=.05*bump(t,a-.3,a-.05);s.hop+=.09*p*bump(t,a-.12,a+.22);s.pitch+=.7*bump(t,a-.3,a+.45)}
  s.pitch+=.45*bump(t,1.1,4.4);s.tail+=.2*sin(t,.42);s.open+=.35*bump(t,1.1,4.5);s.hr+=.06*sin(t,1.05)*bump(t,1.1,4.3)
 }
 if(act==='wash'){
  const e=sm(t/.4)*sm((3.5-t)/.3);s.shut=Math.max(s.shut,sm((t-.25)/.25)*sm((4.5-t)/.3));s.hr+=.09*sin(t,.62)*e;s.lean+=.02*sin(t,.62,.25)*e;s.sy+=.012*sin(t,.31)*e
  const q=bump(t,3.45,4.5);s.hr+=.16*sin(t,.13)*q;s.x+=.012*sin(t,.13,.2)*q;s.sx*=1+.03*sin(t,.13,.4)*q;s.tail+=.3*sin(t,.14)*q
 }
 if(act==='sulk'){
  const e=sm(t/.5)*sm((8-t)/.5);s.sy-=.035*e;s.shut=Math.max(s.shut,.42*e);s.pitch-=.55*e;s.tail*=1-.8*e
  s.sx*=1+.035*(bump(t,.6,1.2)+bump(t,1.5,2.2));s.breath+=2*(bump(t,.6,1.2)+bump(t,1.5,2.2))
  s.hr+=.09*sin(t,.5)*bump(t,2.4,3.9);s.yaw+=.8*sin(t,.5)*bump(t,2.4,3.9)
  s.yaw+=1.5*sm((t-4)/.35)*sm((7.5-t)/.4);s.hr+=.1*sm((t-4)/.35)*sm((7.5-t)/.4);s.yaw-=.9*bump(t,5.6,6.6);s.shut=Math.max(s.shut,.9*bump(t,4.05,5.2))
  for(const a of [2.5,2.95,3.4])s.sy-=.03*bump(t,a,a+.22)
 }
 if(act==='show1'){jump(s,t,.45,.5,.24*p);s.turn+=sm((t-.47)/.46);jump(s,t,1.45,.72,.34*p);s.turn+=2*sm((t-1.47)/.68);s.lean+=.06*bump(t,2.6,3.1)-.06*bump(t,3,3.5);s.open+=.5*bump(t,2.3,3.7);s.tail+=.2*sin(t,.4)}
 if(act==='show2'){
  const e=Math.min(1,t/.3,(4-t)/.35),b=t/.5,side=Math.sin(Math.PI*b);s.lean=.15*side*e;s.x=.07*side*e;s.hr-=.12*side*e;s.hop+=.055*Math.abs(Math.sin(Math.PI*(b+.5)))*e;s.sy=1-.05*Math.abs(Math.cos(Math.PI*(b+.5)))*e
  s.tail+=.25*side;s.fin+=.35*side;s.open+=.35*bump(t,.3,3.7);if(t>1.95&&t<2.5){s.turn=sm((t-1.98)/.48);s.hop+=.12*p*bump(t,1.95,2.5)}
 }
 if(act==='show3'){s.sy-=.05*bump(t,.15,.5);jump(s,t,.95,.85,.42*p);s.rot=2*Math.PI*sm((t-.99)/.77);s.lean+=.05*sin(t-2.1,.6)*bump(t,2.1,3.2);jump(s,t,3.2,.36,.12*p);s.open+=.5*bump(t,1.9,4);s.tail+=.2*sin(t,.4)}
 if(act==='doze'){
  s.open+=.95*bump(t,.3,1.5);s.pitch+=.6*bump(t,.3,1.5);s.shut=Math.max(s.shut,.95*bump(t,.4,1.5),.55*sm((t-1.6)/.4),sm((t-2.4)/.5))
  s.pitch-=.6*sm((t-1.9)/.8);s.hy-=.05*sm((t-1.9)/.8);s.hr+=.1*sm((t-2)/.9);s.sy-=.05*sm((t-1.9)/.8)+.3*sm((t-3.1)/.7)
 }
 return s
}
const HITS=[1.5,2.5,3.5]
// 공이 있는 자리(머리 위 높이를 기준으로): 굴러 와서 머리로 세 번 받고 굴러 나간다.
function ballAt(t,m){
 const r=.115,top=1+.0,hx=(m.head[0]-mid(m))*m.asp,side=Math.max(mid(m),1-mid(m))*m.asp+.6
 if(t<1){const q=sm(t/1);return {x:-side+(hx-.2+side)*q,y:r,r,a:q*7}}
 if(t<1.5){const q=(t-1)/.5;return {x:hx-.2+.2*q,y:r+(top-r+r*.7)*Math.sin(q*Math.PI/2),r,a:7+q*2}}
 if(t<3.5){const q=(t-1.5)%1;return {x:hx+.03*Math.sin(t*3),y:top+r*.7+4*.2*q*(1-q),r,a:9+t}}
 const q=t-3.5
 if(q<.62)return {x:hx+q*.75,y:top+r*.7+.55*q-(top+r*.7-r+.55*.62)*(q/.62)**2,r,a:12+q*5}
 const b=q-.62;return {x:hx+.465+b*1.1,y:r+Math.max(0,.13*Math.sin(Math.PI*Math.min(1,b/.4))),r,a:15+b*7}
}

// ── 그리기 ──
const VS=`attribute vec2 a;uniform vec4 H,B,T;uniform vec3 R;uniform vec4 L0,L1,L2;uniform vec3 LA;uniform vec4 Q,W;uniform vec2 C;uniform float soft;varying vec2 t;
vec2 ro(vec2 p,float r){float c=cos(r),s=sin(r);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
vec2 limb(vec2 p,vec4 l,float r){vec2 d=l.zw-l.xy;float n=dot(d,d);if(n<.0001)return p;vec2 q=p-l.xy;float k=dot(q,d)/n,e=abs(q.x*d.y-q.y*d.x)/n;float w=smoothstep(0.,1.1,k)*(1.-smoothstep(.5,.9,e));return l.xy+ro(q,r*w);}
void main(){t=a;vec2 p=vec2((a.x-C.x)*C.y,1.-a.y);
p=limb(p,L0,LA.x);p=limb(p,L1,LA.y);p=limb(p,L2,LA.z);
vec2 d=(p-H.xy)/H.zw;if(d.y<0.)d.y/=soft;float w=1.-smoothstep(.8,1.45,length(d));vec2 v=H.xy-vec2(0.,H.w*.8*soft);
float g=max(0.,1.-dot(d,d)*.55);vec2 q=p+vec2(R.y*H.z*.2*g,R.z*H.w*.16*g);q=v+ro(q-v,-R.x)+T.xy;p=mix(p,q,w);
float y=max(0.,p.y);p.x*=1.+T.z*.011*sin(3.1416*clamp(y/.75,0.,1.));p.y*=1.+T.z*.006*min(1.,y*2.);
p.x+=B.z*pow(y,1.5);p*=B.xy;p.y-=.5;p=ro(p,B.w);p.y+=.5;p+=Q.xy;
gl_Position=vec4(p.x/W.x,(p.y+W.z)/(W.y+W.z)*2.-1.,0.,1.);}`
const FS=`precision highp float;varying vec2 t;uniform sampler2D I,F;uniform float alpha,shut;uniform vec3 M;uniform float mode;uniform vec4 X;uniform vec2 Z;uniform vec2 A0,A1,A2,A3;uniform vec3 J;uniform vec2 lip;uniform vec4 E;uniform vec2 ER;uniform vec4 N;
vec4 pic(vec2 q){return texture2D(I,q);}
vec4 spr(vec2 px,vec2 at,float i){vec2 s=(px-at)/Z;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return vec4(0.);return texture2D(F,vec2((i+clamp(s.x,.004,.996))/4.,s.y));}
vec4 over(vec4 c,vec4 s,float k){return s*k+c*(1.-s.a*k);}
vec4 lid(vec4 c,vec2 e){vec2 q=(t-e)/ER;float n=dot(q,q);if(n>1.)return c;float l=mix(-1.1,.72-.18*q.x*q.x,shut);if(q.y>l)return c;
float k=(q.y+1.)/(l+1.001);vec4 s=pic(vec2(t.x,e.y+ER.y*(-1.55+.5*k)));s=vec4(s.rgb/max(s.a,.35),1.)*c.a;s.rgb*=.95-.34*smoothstep(.86,1.,k);return mix(c,s,min(1.,smoothstep(1.,.8,n)+step(.0,q.y)*.5)*smoothstep(0.,.12,shut));}
void main(){vec4 c;
if(mode<.5)c=pic(t);
else if(mode<1.5){c=pic(t);vec2 px=X.xy+t*X.zw;c=over(c,spr(px,A1,1.),M.y);c=over(c,spr(px,A2,2.),M.z);if(M.x>.01)c=over(c,spr(lip+(px-lip)/J.xy,A0,0.),J.z);c=over(c,spr(px,A3,3.),smoothstep(.35,.8,shut));}
else{float u=(t.x-N.x)/N.z;vec2 q=t;float dark=0.;if(abs(u)<1.&&M.x>.01){float y0=N.y+N.w*u*u,o=M.x*N.z*C_ASP*(1.-u*u);float y=t.y-y0;if(y>0.){if(y<o)dark=smoothstep(0.,.12*o+.002,y)*smoothstep(o,o*.9-.002,y);else q.y=t.y-o*exp(-(y-o)/(N.z*C_ASP*1.1));}}
c=pic(q);if(shut>.01){c=lid(c,E.xy);c=lid(c,E.zw);}
if(dark>0.){float k=(t.y-N.y)/(M.x*N.z*C_ASP);vec3 inn=mix(vec3(.22,.04,.05),vec3(.86,.42,.44),smoothstep(.45,.95,k-abs(u)*.35));c=mix(c,vec4(inn,1.),dark);}}
gl_FragColor=c*alpha;}`.replaceAll('C_ASP','asp').replace('uniform vec4 N;','uniform vec4 N;uniform float asp;')
const NX=26,NY=34
let gl,board,prog,at={},pics=new Map(),dead=false
function begin(){
 if(gl||dead)return !!gl
 board=document.createElement('canvas');const o={alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'low-power'}
 gl=board.getContext('webgl2',o)||board.getContext('webgl',o)
 if(!gl){dead=true;return false}
 const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error('grow',gl.getShaderInfoLog(s));return s}
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){dead=true;gl=null;return false}
 gl.useProgram(prog);at={};const n=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(prog,i);at[u.name]=gl.getUniformLocation(prog,u.name)}
 const v=[],ix=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)v.push(i/NX,j/NY)
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*(NX+1)+i;ix.push(k,k+1,k+NX+1,k+1,k+NX+2,k+NX+1)}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW)
 const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.uniform1i(at.I,0);gl.uniform1i(at.F,1)
 // 휴대폰이 그림판을 거둬 가면 다음 장면에서 새로 만든다.
 board.addEventListener('webglcontextlost',()=>{gl=null;for(const p of pics.values())p.tex=null},{once:true})
 return true
}
function pic(name){
 let p=pics.get(name)
 if(!p){p={img:new Image()};p.img.onload=()=>{p.ok=true};p.img.onerror=()=>{p.bad=true};p.img.src='img/grow/'+name+'.webp'+tag;pics.set(name,p)}
 return p
}
function bind(p,unit){
 gl.activeTexture(gl.TEXTURE0+unit)
 if(!p.tex){
  p.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,p.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,p.img)
  const two=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  if(two&&!unit)gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,two&&!unit?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
 }else gl.bindTexture(gl.TEXTURE_2D,p.tex)
}
const need=(look,act)=>{const m=list[look],k=kindOf(look),l=[];if(act!=='sleep'){l.push(pic(look));if(m.face)l.push(pic(look+'_face'))}
 if(act==='sleep'||act==='doze')l.push(pic(nap(look)));if(act==='eat')l.push(pic('prop_'+k));if(act==='ball')l.push(pic('prop_ball'));return l}
// 몸 한 번 그리기. 빠른 순간은 여러 번 겹쳐 잔상을 만든다.
function body(look,g,s,alpha,add,sleep){
 const m=list[look],k=kindOf(look),c=sleep?.5:mid(m),asp=sleep?m.sleep[0]:m.asp,f=(x,y)=>[(x-c)*asp,1-y],scale=sleep&&g.act==='doze'?m.sleep[1]/m.k:1
 bind(sleep?pic(nap(look)):pic(look),0)
 gl.blendFunc(gl.ONE,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
 const cs=Math.cos(2*Math.PI*s.turn),h=m.head
 gl.uniform2f(at.C,c,asp);gl.uniform4f(at.H,...(sleep?[0,9]:f(h[0],h[1])),h[2]*m.asp,h[3]);gl.uniform1f(at.soft,k==='snake'?2.6:1.1)
 gl.uniform4f(at.B,(sleep?1:s.sx*(1+(1-s.sy)*.7))*Math.sign(cs||1)*Math.max(.12,Math.abs(cs))*scale,s.sy*scale,s.lean,s.rot);gl.uniform4f(at.T,s.hx,s.hy,s.breath,0);gl.uniform3f(at.R,s.hr,s.yaw,s.pitch)
 for(let i=0;i<3;i++){const l=!sleep&&m.limb[i];gl.uniform4f(at['L'+i],...(l?[...f(l[0],l[1]),...f(l[2],l[3])]:[0,0,0,0]))}
 // 고래는 앞의 하나가 꼬리, 나머지 둘이 지느러미다.
 gl.uniform3f(at.LA,k==='whale'?s.tail*1.3:s.tail,-s.fin,s.fin)
 gl.uniform4f(at.Q,s.x,s.hop,0,0);gl.uniform4f(at.W,g.half,g.tall,g.base,0);gl.uniform1f(at.alpha,alpha);gl.uniform1f(at.shut,s.shut);gl.uniform1f(at.asp,asp)
 let mode=0
 if(!sleep&&m.face){
  mode=1;bind(pic(look+'_face'),1);const F=m.face,b=m.box,j=globalThis.Face.lipOf(look),o=Math.min(1,s.open)
  gl.uniform4f(at.X,b[0],b[1],b[2]-b[0],b[3]-b[1]);gl.uniform2f(at.Z,F.w,F.h);F.at.forEach((p,i)=>gl.uniform2f(at['A'+i],...p));gl.uniform3f(at.J,.86+.14*o,.1+.9*o,Math.min(1,o/.12));gl.uniform2f(at.lip,j[0]*1080,j[1]*1440)
 }else if(!sleep){mode=2;gl.uniform4f(at.E,...m.eye);gl.uniform2f(at.ER,...m.eyer);gl.uniform4f(at.N,...m.mouth)}
 const gape={parrot:1.1,whale:.42,lizard:.42,chameleon:.42,snake:.6}[k]||.7
 gl.uniform1f(at.mode,mode);gl.uniform3f(at.M,mode===2?Math.min(1,s.open+s.wide*.2+s.round*.4)*gape:s.open,s.wide,s.round)
 gl.drawElements(gl.TRIANGLES,NX*NY*6,gl.UNSIGNED_SHORT,0)
}
// 몸의 한 자리가 지금 어디에 있는지(머리에 붙는 거품·먹이에 쓴다)
function where(s,m,x,y,head=true){
 if(head){const a=(m.head[0]-mid(m))*m.asp,v=1-m.head[1]-m.head[3]*.88,c=Math.cos(-s.hr),n=Math.sin(-s.hr);let u=x+s.yaw*m.head[2]*m.asp*.14-a,w=y+s.pitch*m.head[3]*.11-v;x=a+u*c-w*n+s.hx;y=v+u*n+w*c+s.hy}
 x+=s.lean*Math.max(0,y)**1.5;return [x*s.sx+s.x,y*s.sy+s.hop]
}
let puff,mist
// 발밑 구름의 한 뭉치: 가장자리가 스르르 옅어진다.
function mistBall(){
 if(mist)return mist
 mist=document.createElement('canvas');mist.width=mist.height=128;const c=mist.getContext('2d'),g=c.createRadialGradient(64,56,6,64,64,63);g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#fffffff0');g.addColorStop(.78,'#eef2fb9c');g.addColorStop(1,'#dfe6f600');c.fillStyle=g;c.fillRect(0,0,128,128);return mist
}
function foamBall(){
 if(puff)return puff
 puff=document.createElement('canvas');puff.width=puff.height=96;const c=puff.getContext('2d'),g=c.createRadialGradient(38,32,4,48,48,46);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#f7f9fd');g.addColorStop(.86,'#d9e0ee');g.addColorStop(1,'#c3cde0');c.fillStyle=g;c.beginPath();c.arc(48,48,46,0,7);c.fill();return puff
}
function extras(b,s,t,W,H,g){
 const m=list[b.look],k=kindOf(b.look),c=b.ctx,X=x=>(x+g.half)/(2*g.half)*W,Y=y=>(g.tall-y)/(g.tall+g.base)*H,U=W/(2*g.half),cx=(m.head[0]-mid(m))*m.asp,cy=1-m.head[1]
 const put=(im,x,y,w,a=0,al=1)=>{const h=w*im.height/im.width;c.save();c.globalAlpha=al;c.translate(X(x),Y(y));c.rotate(a);c.drawImage(im,-w*U/2,-h*U/2,w*U,h*U);c.restore()}
 if(b.act==='ride'){
  const im=mistBall(),w=Math.max(.32,m.asp*.47)
  for(let i=0;i<26;i++){const back=i<11,q=back?i/10*2-1:(i-11)/14*2-1,r=(back?.12:.1)*(1-.45*q*q)*(.85+.4*rnd(i+5));put(im,q*w*(back?.86:1)+.008*sin(t,3.1,rnd(i)),s.hop-(back?.02:.06)+.018*(1-q*q)*sin(t,2.3,rnd(i+9)),2*r,0,.92)}
 }
 if(b.act==='ball'){const p=ballAt(t,m);put(pic('prop_ball').img,p.x,p.y,p.r*2,p.a*.35)}
 if(b.act==='eat'){
  const im=pic('prop_'+k).img,mouth=m.mouth?[(m.mouth[0]-mid(m))*m.asp,1-m.mouth[1]]:(()=>{const l=globalThis.Face.lipOf(b.look),q=m.box;return [((l[0]*1080-q[0])/(q[2]-q[0])-mid(m))*m.asp,1-(l[1]*1440-q[1])/(q[3]-q[1])]})()
  const w={dog:.22,cat:.28,rabbit:.11,parrot:.5,whale:.13,turtle:.17,lizard:.3,chameleon:.12,snake:.15,monkey:.3}[k],h=w*im.height/im.width,left=1-.5*sm((t-1.3)/.7)-.5*sm((t-2.4)/1.2)
  const hang=k==='rabbit'?h*.42:h*.3,[x,y]=where(s,m,mouth[0],mouth[1]-hang),fall=sm(t/.85),from=g.tall+.1
  if(left>.03){
   // 먹을수록 아래에서 위로 줄어든다.
   c.save();c.beginPath();c.rect(X(x)-w*U,Y(y+h/2)-4,2*w*U,h*U*left+4+(1-left)*0);if(t>1.3)c.clip();put(im,x,(from*(1-fall)+y*fall)-(1-left)*0,w,(1-fall)*.7+(k==='rabbit'?0:.03*sin(t,.36)));c.restore()
  }
  if(t>1.3&&t<3.9)for(let i=0;i<5;i++){const q=(t*1.7+i*.2)%1;c.fillStyle={dog:'#a8712c',cat:'#aeb8c2',rabbit:'#ff8c1a',parrot:'#c5773a',whale:'#f7a6b9',turtle:'#e33a34',lizard:'#4b8a35',chameleon:'#3d5478',snake:'#f4eee2',monkey:'#f2d256'}[k];c.globalAlpha=1-q;c.beginPath();c.arc(X(x+(rnd(i)-.5)*w*(.5+q)),Y(y-hang*.4-q*q*.22),U*.008,0,7);c.fill();c.globalAlpha=1}
 }
 if(b.act==='wash'){
  // 거품이 얹히는 자리: 머리, 거북이는 등딱지
  let rx=m.head[2]*m.asp,ry=m.head[3],fx=cx,fy=cy
  const im=foamBall();if(k==='turtle'){rx=.42;ry=.36;fx=-.12;fy=.62}
  const up=sm((t-.05)/.7),off=sm((t-3.5)/.75),shell=k==='turtle'
  for(let i=0;i<46;i++){
   const crown=i<30||shell,a=crown?Math.PI*(-.08+1.16*rnd(i+3)):Math.PI*2*rnd(i+3),d=crown?.55+.5*rnd(i+40):rnd(i+40)*.9,r=(.05+.055*rnd(i+80))*Math.max(.55,Math.min(1,ry*5))
   const bx=crown?fx+Math.cos(a)*rx*d*.92:cx+(rnd(i+60)-.5)*Math.min(.62,m.asp*.55),by=crown?fy+Math.sin(a)*ry*d*.98+ry*.12:Math.max(.12,cy-ry-.03-.24*rnd(i+70))
   const born=sm((up*1.35-rnd(i+20)*.35)),[x,y]=where(s,m,bx,by,crown&&!shell),fly=off*(1+rnd(i+90)),dir=(bx-cx)*3+(rnd(i+33)-.5)
   const al=1-sm((off-.25)/.75);if(al<=.01||born<=.01)continue
   put(im,x+dir*fly*.45,y+fly*.22-fly*fly*.3,2*r*born*(1+.05*sin(t,.7,rnd(i))),0,al)
  }
  for(let i=0;i<9;i++){const q=((t*.45+rnd(i+7))%1),al=.55*Math.sin(Math.PI*q)*sm(t/.5)*sm((4.7-t)/.4);if(al<=0)continue;c.globalAlpha=al;c.strokeStyle='#ffffff';c.lineWidth=Math.max(1,U*.006);c.beginPath();c.arc(X(cx+(rnd(i+11)-.5)*1.1),Y(.35+q*.85),U*(.015+.025*rnd(i+13)),0,7);c.stroke();c.globalAlpha=1}
 }
 if(b.act==='love')for(let i=0;i<6;i++){
  const q=(t-.4-i*.5)/1.5;if(q<=0||q>=1)continue
  const x=X(cx+(i%2?1:-1)*(m.head[2]*m.asp*.75+.05*rnd(i))+.03*sin(t,.9,i*.3)),y=Y(cy+m.head[3]*.2+q*.34),r=U*.035*(.7+.5*rnd(i+4))*Math.min(1,q*5)
  c.globalAlpha=Math.min(1,(1-q)*2.2);c.fillStyle='#ff5f7e';c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-r*1.9,y-r*.2,x-r*.9,y-r*1.5,x,y-r*.45);c.bezierCurveTo(x+r*.9,y-r*1.5,x+r*1.9,y-r*.2,x,y+r);c.fill();c.globalAlpha=1
 }
 if(b.act==='sulk'&&(t>.6&&t<1.5||t>1.5&&t<2.5)){const q=t<1.5?(t-.6)/.9:(t-1.5)/1;c.globalAlpha=.7*(1-q);c.fillStyle='#fff';for(const d of [-1,1]){c.beginPath();c.arc(X(cx+d*(m.head[2]*m.asp*(.7+q*.5))),Y(cy-m.head[3]*.35+q*.03),U*(.02+.03*q),0,7);c.fill()}c.globalAlpha=1}
}
// 옷이 놓이는 자리: [머리 너비 배수, 정수리 높이, 목 너비 배수, 목 높이]. 머리 타원 기준으로 종마다 다듬는다.
const seat={dog:[1.35,.72,1.5,-.95],cat:[1.3,.62,1.45,-1],rabbit:[1.25,.7,1.5,-1],monkey:[1.35,.85,1.35,-1],turtle:[1.3,.9,1.3,-.95],parrot:[1.25,.72,1.5,-1.05],lizard:[1.4,.85,1.4,-.95],chameleon:[1.15,.6,1.3,-.95],snake:[1.45,.85,1,-1.05],whale:[1.2,.9,1.1,-1]}
// 몸 그림에서 둥근 자리만 오려 다시 얹는다: 턱과 귀는 옷 위로, 옷이 닿는 털에는 그늘.
let bit=null
function patch(c,W,H,x,y,rx,ry,from,dark){
 const l=Math.max(0,Math.floor(x-rx)),u=Math.max(0,Math.floor(y-ry)),w=Math.min(W,Math.ceil(x+rx))-l,h=Math.min(H,Math.ceil(y+ry))-u;if(w<2||h<2)return
 bit||=document.createElement('canvas');if(bit.width<w)bit.width=w;if(bit.height<h)bit.height=h
 const q=bit.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='copy';q.drawImage(board,l,board.height-H+u,w,h,0,0,w,h)
 q.globalCompositeOperation='source-atop';if(dark){q.fillStyle='rgba(20,10,5,'+dark+')';q.fillRect(0,0,w,h)}
 q.globalCompositeOperation='destination-in';q.setTransform(rx,0,0,ry,x-l,y-u);const r=q.createRadialGradient(0,0,0,0,0,1);r.addColorStop(from,'#000');r.addColorStop(1,'#0000');q.fillStyle=r;q.fillRect(-9,-9,18,18);q.setTransform(1,0,0,1,0,0)
 c.drawImage(bit,0,0,w,h,l,u,w,h)
}
function wearing(b,s,t,W,H,g,under){
 const w=b.wear,m=list[b.look];if(!w||!globalThis.Wear||b.act==='sleep'||b.act==='doze'||b.act==='wash')return
 const kind=kindOf(b.look),k=seat[kind],c=b.ctx,U=W/(2*g.half),hx=(m.head[0]-mid(m))*m.asp,hy=1-m.head[1],rx=m.head[2]*m.asp,ry=m.head[3],turn=Math.cos(2*Math.PI*s.turn),side=Math.max(.12,Math.abs(turn)),lean=(s.hr||0)+(s.rot||0)
 const at=(p,q)=>{const [x,y]=where(s,m,p,q,true);return [(x+g.half)/(2*g.half)*W,(g.tall-y)/(g.tall+g.base)*H]}
 const top=at(hx,hy+ry*k[1]*(b.act==='roam'?.55:.85)),neck=at(hx,hy+ry*k[3]),hw=rx*k[0]*U,nw=rx*k[2]*U,floor=g.tall/(g.tall+g.base)*H
 const sit=Wear.sit[w.hat],robed=!!Wear.clasp[w.back],deep=sit?(Wear.brow[kind]||.2)*sit[2]*(Wear.hoop[w.hat]?1.1:.3):0,brim=[top[0]+(neck[0]-top[0])*deep,top[1]+(neck[1]-top[1])*deep],long=Math.hypot(neck[0]-top[0],neck[1]-top[1])
 const put=(im,to,wide,y,flat)=>{const IW=im&&(im.naturalWidth||im.width);if(!IW)return;const high=wide*(im.naturalHeight||im.height)/IW*(flat||1);c.save();c.translate(...to);c.rotate(lean);c.drawImage(im,-wide*side/2,-high*y,wide*side,high);c.restore()}
 // 망토 자락은 발끝까지, 날개는 그림 칸 안까지만 펼친다.
 const cape=im=>{const f=Wear.fit[w.back],IW=im&&(im.naturalWidth||im.width);if(!f||!IW)return;let wide=nw*f[0];const tall=(im.naturalHeight||im.height)/IW;wide=Math.min(wide,1.96*Math.min(neck[0],W-neck[0])/side);if(robed)wide=Math.min(wide,Math.max(0,floor-neck[1])*1.04/(1-f[1])/tall);put(im,neck,wide,f[1])}
 if(under){if(w.back)cape(Wear.img(w.back));if(sit&&Wear.hoop[w.hat])put(Wear.img(w.hat),brim,hw*sit[0],sit[1],sit[4]);return}
 const nf=Wear.fit[w.neck]
 if(robed||nf)patch(c,W,H,neck[0],neck[1]+nw*.1,nw*.72*side,nw*.5,.35,.4)
 if(robed&&Math.abs(turn)>.5)cape(Wear.robe(w.back))
 if(nf)put(Wear.img(w.neck),neck,nw*nf[0],nf[1])
 if(robed||nf)patch(c,W,H,(top[0]+neck[0])/2,top[1]+(neck[1]-top[1])*.3,hw*1.15,long*.7,.95)
 if(sit){patch(c,W,H,brim[0],brim[1],hw*.62*side,long*.2,.35,.4);put(Wear.hatPic(w.hat),brim,hw*sit[0],sit[1],sit[4])}
}
const live=new Set()
function draw(b,now){
 const g=b.g,H=Math.round(clamp((b.el.clientHeight||150)*Math.min(globalThis.devicePixelRatio||1,2),40,1100)),W=Math.round(H*g.aspect)
 if(b.el.height!==H||b.el.width!==W){b.el.width=W;b.el.height=H}
 if(board.width<W||board.height<H){board.width=Math.max(board.width,W);board.height=Math.max(board.height,H)}
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
 const long=g.time/1000,t=b.at!=null?b.at:b.once?(now-b.start)/1000%long:(now-b.start)/1000+b.seed*7,k=kindOf(b.look),weights=globalThis.Face?.weights
 const s=pose(b.act,t,k,b.seed,weights)
 if(b.act==='sleep')body(b.look,g,s,1,false,true)
 else if(b.act==='doze'){
  const q=sm((t-3.35)/.5);if(q<1)body(b.look,g,s,1-q,false,false)
  if(q>0)body(b.look,g,pose('sleep',t,k,b.seed),q,true,true)
 }else{
  const n=pose(b.act,t+.03,k,b.seed),fast=Math.abs(n.turn-s.turn)*6+Math.abs(n.rot-s.rot)*1.3+Math.abs(n.hop-s.hop)*8
  if(fast<.3)body(b.look,g,s,1,false,false)
  else for(let i=0;i<5;i++)body(b.look,g,pose(b.act,t+i*.006-.012,k,b.seed),.2,true,false)
 }
 b.ctx.clearRect(0,0,W,H);wearing(b,s,t,W,H,g,true);b.ctx.drawImage(board,0,board.height-H,W,H,0,0,W,H);wearing(b,s,t,W,H,g);extras(b,s,t,W,H,g)
}
let running=0,odd=0
function frame(now){
 running=0;odd^=1
 for(const b of live){
  // 마당처럼 다 받은 뒤에 붙이는 곳도 있어, 아직 안 붙었어도 첫 그림까지는 그려 알려 준다.
  if(b.el.isConnected)b.lived=true
  else{if(b.lived||now-b.born>15000){live.delete(b);continue}if(b.ok)continue}
  if(!b.ok){const l=need(b.look,b.act);if(l.some(p=>p.bad)){live.delete(b);b.el.dispatchEvent(new Event('error'));continue}if(!l.every(p=>p.ok))continue}
  // 가만히 있을 때는 절반만 그려 배터리를 아낀다.
  if(b.ok&&odd&&(!b.once||live.size>3))continue
  if(b.ok&&!b.el.clientHeight)continue
  if(!begin()){live.delete(b);b.el.dispatchEvent(new Event('error'));continue}
  if(!b.ok)b.start=now
  draw(b,now)
  if(!b.ok){b.ok=true;b.el.dispatchEvent(new Event('load'))}
 }
 if(live.size)wake()
}
const wake=()=>{running||=requestAnimationFrame(frame)}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden&&live.size)wake()})
// at을 주면 그 순간에 멈춘 그림을 그린다(확인·시험용).
function canvas(look,act,at){
 const el=document.createElement('canvas'),g={...size(look,act),act};el.className='grown';el.height=300;el.width=Math.round(300*g.aspect)
 live.add({el,ctx:el.getContext('2d'),look,act,g,seed:Math.floor(Math.random()*40),born:performance.now(),start:performance.now(),once:!!room[act][0],at,wear:{...globalThis.Wear?.of(look)}});need(look,act);wake()
 return el
}
globalThis.Grow={ready,canvas,
 // 밥·공·자는 그림을 미리 받아 두면 누르자마자 움직인다.
 warm(look){if(list[look])for(const n of Object.keys(room))need(look,n)},
 size,pose,ballAt,acts:Object.keys(room).filter(n=>n!=='ride'),get looks(){return Object.keys(list)},meta:k=>list[k],get ok(){return !dead},use(j){list=j},
 // 나이에 맞는 모습 이름: 아기는 dog, 자라면 dog_teen처럼 부른다.
 look:(species,stage)=>stage&&stage!=='baby'&&list[species+'_'+stage]?species+'_'+stage:stage==='myth'&&list[species+'_adult']?species+'_adult':species}
})()
