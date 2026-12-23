// 초대 링크를 QR 그림으로 바꾼다(버전 6, 복원 M, 106글자까지). 링크가 밖으로 나가지 않게 앱 안에서 그린다.
;(()=>{
const N=41,EXP=[],LOG=[]
for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x>255)x^=0x11d}
const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0
let gen=[1]
for(let i=0;i<16;i++){const g=Array(gen.length+1).fill(0);gen.forEach((c,j)=>{g[j]^=c;g[j+1]^=mul(c,EXP[i])});gen=g}
function check(data){
 const r=[...data,...Array(16).fill(0)]
 for(let i=0;i<data.length;i++){const f=r[i];if(f)gen.forEach((c,j)=>{r[i+j]^=mul(c,f)})}
 return r.slice(-16)
}
const masks=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+Math.floor(c/3))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2]
function build(words,m){
 const g=Array.from({length:N},()=>Array(N).fill(null)),put=(r,c,v)=>{if(r>=0&&c>=0&&r<N&&c<N)g[r][c]=v?1:0}
 for(const [a,b] of [[0,0],[0,N-7],[N-7,0]])for(let r=-1;r<8;r++)for(let c=-1;c<8;c++){
  const d=Math.max(Math.abs(r-3),Math.abs(c-3));put(a+r,b+c,d!==2&&d<4)
 }
 for(let i=8;i<N-8;i++){put(6,i,i%2===0);put(i,6,i%2===0)}
 for(let r=-2;r<3;r++)for(let c=-2;c<3;c++)put(34+r,34+c,Math.max(Math.abs(r),Math.abs(c))!==1)
 // 복원 M(00)과 무늬 번호
 let f=m<<10;for(let i=14;i>9;i--)if(f>>i&1)f^=0x537<<(i-10)
 f=((m<<10)|f)^0x5412
 for(let i=0;i<15;i++){
  const b=f>>i&1
  put(i<6?i:i<8?i+1:N-15+i,8,b);put(8,i<8?N-1-i:i<9?7:14-i,b)
 }
 put(N-8,8,1)
 let i=0
 for(let right=N-1,up=true;right>0;right-=2,up=!up){
  if(right===6)right--
  for(let k=0;k<N;k++)for(const c of [right,right-1]){
   const r=up?N-1-k:k
   if(g[r][c]!==null)continue
   const bit=i<words.length*8?words[i>>3]>>(7-i%8)&1:0;i++
   g[r][c]=bit^(masks[m](r,c)===0?1:0)
  }
 }
 return g
}
function score(g){
 let s=0,dark=0
 for(const t of [g,g[0].map((_,c)=>g.map(r=>r[c]))])for(const row of t){
  let n=1
  for(let i=1;i<=N;i++)if(row[i]===row[i-1])n++;else{if(n>4)s+=n-2;n=1}
  const line=row.join('');for(const p of ['10111010000','00001011101'])for(let i=line.indexOf(p);i>=0;i=line.indexOf(p,i+1))s+=40
 }
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){dark+=g[r][c];if(r&&c&&g[r][c]===g[r-1][c]&&g[r][c]===g[r][c-1]&&g[r][c]===g[r-1][c-1])s+=3}
 return s+Math.floor(Math.abs(dark*20/(N*N)-10))*10
}
globalThis.QR=text=>{
 const b=[...new TextEncoder().encode(text)];if(b.length>106)throw Error()
 const bits='0100'+b.length.toString(2).padStart(8,'0')+b.map(x=>x.toString(2).padStart(8,'0')).join('')+'0000'
 const data=bits.match(/.{8}/g).map(x=>parseInt(x,2));for(let i=0;data.length<108;i++)data.push(i%2?17:236)
 const parts=[0,1,2,3].map(i=>data.slice(i*27,i*27+27)),checks=parts.map(check),words=[]
 for(let i=0;i<27;i++)for(const p of parts)words.push(p[i])
 for(let i=0;i<16;i++)for(const p of checks)words.push(p[i])
 return masks.map((_,m)=>build(words,m)).sort((a,b)=>score(a)-score(b))[0]
}
})()
