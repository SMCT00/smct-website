// 동물 울음소리: 말 길이에 맞춰 녹음 조각을 골라 이어 붙인다. 나이와 성별에 따라 높낮이가 달라진다.
const RATE=24000,near={baby:['baby','teen','adult'],teen:['teen','adult','baby'],adult:['adult','teen','baby'],old:['adult','teen','baby'],myth:['adult','teen','baby']}
const height={baby:1.12,teen:1,adult:.9,old:.84,myth:.88}
export function cry(load,{species,stage,sex},text){
 let pieces=[],from
 for(from of near[stage]||near.baby){pieces=load(species,from);if(pieces.length)break}
 if(!pieces.length)return null
 let seed=[...text].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)
 const rand=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296
 const want=Math.min(4.5,Math.max(.7,text.length*.11))*RATE,out=[]
 const pitch=height[stage]/height[from]*({m:.93,f:1.07}[sex]||1)
 let total=0,last=-1
 while(total<want){
  let i=Math.floor(rand()*pieces.length)
  if(i===last)i=(i+1)%pieces.length
  last=i
  const a=pieces[i],k=pitch*(.97+rand()*.06),n=Math.floor((a.length-1)/k),b=new Int16Array(n)
  for(let j=0;j<n;j++){const p=j*k,q=Math.floor(p);b[j]=a[q]+(a[q+1]-a[q])*(p-q)}
  const rest=new Int16Array(Math.floor((.09+rand()*.25)*RATE))
  out.push(b,rest);total+=n+rest.length
  if(total>want*.75&&out.length>2)break
 }
 const bytes=new Uint8Array(44+total*2),v=new DataView(bytes.buffer),tag=(i,s)=>[...s].forEach((c,j)=>{bytes[i+j]=c.charCodeAt(0)})
 tag(0,'RIFF');v.setUint32(4,36+total*2,true);tag(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,total*2,true)
 let at=44
 for(const b of out)for(const x of b){v.setInt16(at,x,true);at+=2}
 return bytes
}
// 24000Hz 한 줄 소리 파일(wav)에서 소리값만 꺼낸다.
export function samples(buf){
 for(let i=12;i+8<=buf.length;){
  const size=buf.readUInt32LE(i+4)
  if(buf.toString('latin1',i,i+4)==='data'){const n=Math.min(size,buf.length-i-8)>>1,a=new Int16Array(n);for(let j=0;j<n;j++)a[j]=buf.readInt16LE(i+8+j*2);return a}
  i+=8+size+(size&1)
 }
 return new Int16Array()
}
