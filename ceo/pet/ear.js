// 앱이 직접 듣는 귀. 브라우저의 음성 인식(구글·애플)을 쓰지 않는다. 말이 끝나면 짧은 소리를 우리 서버로만 보내 글자로 받는다.
(()=>{
const RATE=16000,LONGEST=15,ok=!!(navigator.mediaDevices?.getUserMedia&&(window.AudioContext||window.webkitAudioContext))
function wav(parts,n){
 const b=new ArrayBuffer(44+n*2),v=new DataView(b),s=(at,t)=>[...t].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)))
 s(0,'RIFF');v.setUint32(4,36+n*2,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,n*2,true)
 let at=44
 for(const p of parts)for(const x of p){v.setInt16(at,Math.max(-1,Math.min(1,x))*32767,true);at+=2}
 return b
}
// 마이크 속도(44.1k·48k)를 16k로 줄인다.
function shrink(x,from){
 const step=from/RATE,n=Math.floor(x.length/step),out=new Float32Array(n)
 for(let i=0;i<n;i++){let sum=0,c=0;for(let j=Math.floor(i*step);j<Math.floor((i+1)*step)&&j<x.length;j++){sum+=x[j];c++}out[i]=c?sum/c:0}
 return out
}
const b64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
// 말이 시작되고 끝나는 때를 소리 크기로 안다. 주변 소음에 맞춰 스스로 맞춘다.
function gate(){
 let floor=.006,loud=0,still=0,spoke=false
 return (level,sec)=>{
  const talk=level>Math.max(.012,floor*3)
  if(!talk)floor=floor*.95+Math.min(level,.03)*.05
  if(talk){loud+=sec;still=0}else{still+=sec;if(!spoke&&still>.3)loud=0}
  if(!spoke&&loud>.15)spoke=true
  return {spoke,done:spoke&&still>.9}
 }
}
// 아이폰: 들을 때와 말할 때 소리 길이 다르다. 말로 대화하는 동안에는 무음 스위치가 켜져 있어도 대답이 들리게 한다.
let idle='auto'
const way=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}}
class Ear{
 async start(){
  const fail=e=>{this.free();if(!this.gone){this.onerror?.({error:e});this.onend?.()}}
  way('play-and-record')
  try{this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){return fail(/NotAllowed|Security/.test(e?.name)?'not-allowed':'audio-capture')}
  if(this.gone||this.over)return this.free(),this.gone||this.onend?.()
  try{
   const c=this.context=new (window.AudioContext||window.webkitAudioContext)();await c.resume?.()
   const from=this.from=c.createMediaStreamSource(this.stream),tap=this.tap=c.createScriptProcessor(4096,1,1),check=gate()
   const parts=[];let n=0,spoke=false
   this.finish=()=>{
    if(this.over)return
    this.over=true;this.free()
    if(!spoke)return this.onend?.()
    this.onhear?.();this.send(parts,n)
   }
   tap.onaudioprocess=e=>{
    if(this.over)return
    const raw=e.inputBuffer.getChannelData(0),x=shrink(raw,c.sampleRate)
    let sum=0;for(const v of raw)sum+=v*v
    const g=check(Math.sqrt(sum/raw.length),raw.length/c.sampleRate)
    parts.push(x);n+=x.length
    // 말하기 전의 조용한 때는 반 초만 남긴다.
    if(!g.spoke)while(n-parts[0].length>RATE/2)n-=parts.shift().length
    else if(!spoke){spoke=true;this.onspeech?.()}
    if(g.done||n>=RATE*(LONGEST-.5))this.finish()
   }
   from.connect(tap);tap.connect(c.destination)
  }catch{fail('audio-capture')}
 }
 async send(parts,n){
  this.stopper=new AbortController()
  let text='',error=''
  try{
   const r=await fetch(Ear.at+'hear',{method:'POST',signal:AbortSignal.any?AbortSignal.any([this.stopper.signal,AbortSignal.timeout(20000)]):this.stopper.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:b64(wav(parts,n))})})
   if(r.ok)text=(await r.json()).text;else error=r.status===429?'limit':'network'
  }catch{error='network'}
  if(this.gone)return
  if(error)this.onerror?.({error});else if(text)this.onresult?.({results:[[{transcript:text}]]})
  this.onend?.()
 }
 free(){
  this.over=true
  try{this.from?.disconnect();this.tap?.disconnect()}catch{}
  this.stream?.getTracks().forEach(t=>t.stop());this.context?.close?.().catch(()=>{})
  this.stream=this.context=this.from=this.tap=null;way(idle)
 }
 stop(){if(this.finish)this.finish();else this.over=true}
 abort(){this.gone=true;this.stopper?.abort();this.free()}
}
Ear.rest=t=>{idle=t;way(t)};Ear.at='/api/';Ear.gate=gate;Ear.wav=wav;Ear.shrink=shrink
globalThis.Ear=Ear;Ear.ok=ok
})()
