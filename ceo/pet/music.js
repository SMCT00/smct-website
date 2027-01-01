// 게임 노래: 게임마다 직접 지은 열여섯 마디를 그 자리에서 소리로 만들어 되풀이한다. 음원 파일도 저작권 걱정도 없다.
;(()=>{
// 가락은 여덟 칸이 한 마디. 숫자는 계이름(1=도), '는 한 옥타브 위, ,는 아래, #은 반음 위, -는 이어서, .은 쉼.
const tunes={
 // 마당 블록: 통통 튀는 꽃밭
 block:{bpm:116,lead:'bell',beat:'pop',chords:'C F G C Am F G C F G Em Am F G C C',tune:[
  "5 . 3 5 1' . 5 .","6 . 4 6 1' . 6 .","7 . 5 7 2' . 7 5","1' . 7 1' 5 - - .","3' . 2' 1' 6 . 1' .","1' . 6 4 6 - . .","5 6 7 2' 7 . 5 .","1' . 1' . 1' - - .",
  "4' . 3' . 1' . 6 .","2' . 1' . 7 . 5 .","3' . 2' . 7 . 5 .","1' . 7 . 6 - - .","6 6 . 1' . 6 4 .","7 7 . 2' . 7 5 .","1' 3' 5' 3' 1' . 5 .","1' . 5 . 1' - - ."]},
 // 동물 숨바꼭질: 살금살금 까치발
 hide:{bpm:126,lead:'pluck',beat:'sneak',chords:'Am Am Dm E Am F E Am F C Dm E F C E Am',tune:[
  "6, . 1 . 3 . 1 .","6, . 1 2 3 . . .","4 . 2 . 4 . 6 .","5# . 3 . 7, . . .","6 . 5 . 3 . 1 .","4 . 3 . 1 . 6, .","7, . 3 . 5# . 7 .","6 . 3 . 6, - . .",
  "6 . 6 5 4 . 1 .","5 . 5 4 3 . 1 .","4 . 4 3 2 . 4 .","3 . 5# . 7 - . .","1' . 6 . 4 . 6 .","5 . 3 . 1 . 3 .","2 3 . 3 5# . 7 .","6 . 6 . 6 - . ."]},
 // 우리 집 몸짓왕: 쿵작쿵작 잔치
 charade:{bpm:138,lead:'reed',beat:'polka',chords:'C C G G G G C C F F C C G G C C',tune:[
  "3' . 3' 2' 1' . 5 .","1' . 3' . 5' - . .","4' . 4' 3' 2' . 7 .","2' . 4' . 5' - . .","2' . 2' 3' 4' . 2' .","7 . 2' . 5 - . .","3' 4' 3' 2' 1' . 3' .","1' . 5 . 1' - . .",
  "6 . 1' . 4' . 1' .","4' 3' 2' 1' 6 - . .","5 . 1' . 3' . 1' .","3' 2' 1' 7 5 - . .","2' . 2' . 7 . 5 .","2' 3' 4' 3' 2' . 7 .","1' . 3' . 5' . 3' .","1' . 1' . 1' - . ."]},
 // 한마음 마당: 도란도란
 match:{bpm:92,lead:'bell',beat:'soft',chords:'C Em F G C Am Dm G F G Em Am Dm G C C',tune:[
  "5 - 3 5 1' - - .","7 - 5 3 5 - - .","6 - 1' 6 4 - - .","5 - 7 2' 7 - - .","1' - 5 3 5 - 1' -","3' - 1' 6 1' - - .","2' - 6 4 6 - 1' -","7 - 6 5 7 - - .",
  "1' - 6 4 6 - - .","2' - 7 5 7 - - .","3' - 7 5 7 - 3' -","1' - - 7 6 - - .","4' - 2' 6 2' - - .","2' - 7 5 4 - - .","3 - 5 1' 5 - 3 -","1' - - - - - . ."]},
 // 마법 방울: 보글보글 떠오르는 방울
 drops:{bpm:112,lead:'bell',beat:'pop',chords:'C Am F G C Am F G F G Em Am Dm G C C',tune:[
  "1 3 5 . 1' . 5 .","6 . 5 3 1 . . .","4 6 1' . 6 . 4 .","5 . 7 . 2' - . .","1' . 5 3 5 . 1' .","3' . 1' . 6 - . .","4' . 3' 1' 6 . 1' .","2' . 7 . 5 - . .",
  "6 1' . 6 4 . 6 .","7 2' . 7 5 . 7 .","3' . 7 . 5 . 7 .","1' . 6 . 3 - . .","2' . 1' 6 4 . 6 .","5 6 7 . 2' . 7 .","1' 3' 5' . 3' . 1' .","1' . 5 . 1' - . ."]},
 // 박자 산책에서 고르는 노래. 별·환희·종·캉캉은 지은이가 세상을 떠난 지 오래되어 누구나 쓰는 옛 가락이고, 소리는 모두 여기서 만든다.
 star:{bpm:108,lead:'bell',beat:'soft',tick:true,chords:'C F/C F/C G/C C/F C/G C/F C/G C F/C F/C G/C C F/C F/C G/C',tune:[
  "1 . 1 . 5 . 5 .","6 . 6 . 5 - - .","4 . 4 . 3 . 3 .","2 . 2 . 1 - - .","5 . 5 . 4 . 4 .","3 . 3 . 2 - - .","5 . 5 . 4 . 4 .","3 . 3 . 2 - - .",
  "1 . 1 . 5 . 5 .","6 . 6 . 5 - - .","4 . 4 . 3 . 3 .","2 . 2 . 1 - - .","1' 1' 1' . 5 5 5 .","6 6 6 . 5 - - .","4 4 4 . 3 3 3 .","2 . 2 . 1 - - ."]},
 joy:{bpm:116,lead:'reed',beat:'pop',chords:'C G C C/G C G C G/C G/C G/C G/C Am/G C G C G/C',tune:[
  "3 . 3 . 4 . 5 .","5 . 4 . 3 . 2 .","1 . 1 . 2 . 3 .","3 - . 2 2 - - .","3 . 3 . 4 . 5 .","5 . 4 . 3 . 2 .","1 . 1 . 2 . 3 .","2 - . 1 1 - - .",
  "2 . 2 . 3 . 1 .","2 . 3 4 3 . 1 .","2 . 3 4 3 . 2 .","1 . 2 . 5, - - .","3 . 3 . 4 . 5 .","5 . 4 . 3 . 2 .","1 . 1 . 2 . 3 .","2 - . 1 1 - - ."]},
 bells:{bpm:126,lead:'bell',beat:'polka',chords:'C C C C F C Dm G C C C C F C G C',tune:[
  "3 . 3 . 3 - . .","3 . 3 . 3 - . .","3 . 5 . 1 . . 2","3 - - - . . . .","4 . 4 . 4 . . 4","4 . 3 . 3 . 3 3","3 . 2 . 2 . 3 .","2 - . . 5 - . .",
  "3 . 3 . 3 - . .","3 . 3 . 3 - . .","3 . 5 . 1 . . 2","3 - - - . . . .","4 . 4 . 4 . . 4","4 . 3 . 3 . 3 3","5 . 5 . 4 . 2 .","1 - - - . . . ."]},
 wave:{bpm:112,lead:'pluck',beat:'pop',chords:'C Am F G C F Dm G Am C F C F G C C',tune:[
  "5 . 6 5 3 . 5 .","1' . . 7 6 - . .","4 . 5 4 6 . 1' .","7 . . 6 5 - . .","3 . 4 3 5 . 1' .","6 . . 5 4 - . .","4 3 4 . 6 . 4 .","5 - - . 5 6 7 .",
  "1' . 1' 7 6 . 1' .","5 . . 3 5 - . .","6 . 6 5 4 . 6 .","3 . . 2 3 - . .","4 . 5 . 6 . 1' .","7 . 6 7 2' - . .","1' . 5 3 5 . 7 .","1' . . . 1' - . ."]},
 cancan:{bpm:132,lead:'reed',beat:'polka',chords:'C/G C G C/G C/G C G C C F/G G C C/G C G C',tune:[
  "1 - . . 2 4 3 2","5 . 5 . 5 6 3 4","2 . 2 . 2 4 3 2","1 1' 7 6 5 4 3 2","1 - . . 2 4 3 2","5 . 5 . 5 6 3 4","2 . 2 . 2 4 3 2","1 5 2 3 1 . . .",
  "1' . 5 . 1' . 5 .","6 5 4 3 2 . . .","7 . 5 . 7 . 5 .","1' 7 6 5 1' . . .","1 - . . 2 4 3 2","5 . 5 . 5 6 3 4","2 . 2 . 2 4 3 2","1 5 2 3 1 . . ."]}}
const scale=[0,2,4,5,7,9,11],roots={C:48,Dm:50,Em:52,E:52,F:53,G:55,Am:57}
const pitch=w=>72+scale[w[0]-1]+(w.includes('#')?1:0)+(w.includes("'")?12:0)-(w.includes(',')?12:0)
const read=bars=>bars.flatMap((bar,b)=>{const w=bar.split(' '),out=[];w.forEach((c,i)=>{if(!/[1-7]/.test(c))return;let len=1;while(w[i+len]==='-')len++;out.push([b*4+i/2,pitch(c),len/2])});return out})
function render(id,rate=24000){
 const t=tunes[id],beat=60/t.bpm,bars=t.tune.length,end=bars*4*beat,c=new OfflineAudioContext(1,Math.round(end*rate),rate),out=c.createGain(),soft=c.createBiquadFilter()
 soft.type='lowpass';soft.frequency.value=6500;out.gain.value=.75;out.connect(soft);soft.connect(c.destination)
 const hz=n=>440*2**((n-69)/12)
 const note=(n,at,len,type,gain,to)=>{
  const o=c.createOscillator(),g=c.createGain(),s=at*beat,e=Math.min(end,s+len*beat)
  o.type=type;o.frequency.setValueAtTime(hz(n),s);if(to)o.frequency.exponentialRampToValueAtTime(hz(to),s+.1)
  g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(gain,s+.008);g.gain.exponentialRampToValueAtTime(.0008,e)
  o.connect(g);g.connect(out);o.start(s);o.stop(e)
 }
 const noise=c.createBuffer(1,Math.round(rate*.2),rate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 const hiss=(at,len,gain,low)=>{
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),w=at*beat
  s.buffer=noise;f.type='highpass';f.frequency.value=low;g.gain.setValueAtTime(gain,w);g.gain.exponentialRampToValueAtTime(.0008,w+len);s.connect(f);f.connect(g);g.connect(out);s.start(w);s.stop(w+len)
 }
 const kick=at=>note(55,at,.35,'sine',.6,36),snap=(at,g=.2)=>hiss(at,.12,g,1600),hat=(at,g=.07)=>hiss(at,.04,g,6500)
 t.chords.split(' ').forEach((name,b)=>{
  // 'F/C'는 앞 두 박과 뒤 두 박의 화음이 다르다.
  const at=b*4,half=name.split('/').map(n=>{const r=roots[n];return {ch:[r+12,r+12+(n.endsWith('m')?3:4),r+19],low:r>=55?r-24:r-12}}),on=s=>half[s<2?0:half.length-1]
  if(t.beat==='soft'){
   if(half.length>1)for(const s of [0,2])note(on(s).low,at+s,1.8,'sine',.26);else note(half[0].low,at,3.6,'sine',.26)
   ;[0,1,2,1,0,1,2,1].forEach((k,i)=>note(on(i/2).ch[k],at+i/2,.9,'triangle',.07))
   if(t.tick)for(const s of [0,1,2,3]){if(s%2)snap(at+s,.07);else kick(at+s);hat(at+s+.5,.06)}
   return
  }
  const bass=t.beat==='sneak'?[[0,0],[1,7],[2,0],[3,7]]:t.beat==='polka'?[[0,0],[2,7]]:[[0,0],[1.5,0],[2,7],[3.5,7]]
  for(const [s,up] of bass)note(on(s).low+up,at+s,.5,'triangle',.3)
  for(const s of t.beat==='polka'?[1,3]:t.beat==='sneak'?[1.5,3.5]:[.5,1.5,2.5,3.5])for(const n of on(s).ch)note(n,at+s,.35,'triangle',.075)
  if(t.beat==='sneak'){for(const s of [0,1,2,3])hat(at+s,.1);snap(at+3,.09);if(b%4===3)snap(at+3.5,.09)}
  else{kick(at);kick(at+2);snap(at+1);snap(at+3);for(let s=0;s<8;s++)hat(at+s/2,s%2?.09:.05);if(b%8===7){snap(at+3.25,.12);snap(at+3.5,.16);snap(at+3.75,.2)}}
 })
 for(const [at,n,len] of read(t.tune)){
  if(t.lead==='bell'){note(n,at,len+.6,'sine',.2);note(n+12,at,.5,'sine',.07);note(n+19,at,.2,'sine',.03)}
  else if(t.lead==='pluck'){note(n,at,Math.min(len,.5)+.1,'triangle',.26);note(n+12,at,.18,'square',.03)}
  else{note(n,at,len+.1,'square',.075);note(n,at,len+.1,'triangle',.14)}
 }
 return c.startRendering()
}
const made=new Map()
globalThis.Music={tunes,read,get(id){if(!made.has(id)){const p=render(id);made.set(id,p);p.catch(()=>made.delete(id))}return made.get(id)}}
})()
