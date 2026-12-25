// 정해진 말로 답하는 집(만 14세 미만 · AI가 없는 식구)에서 하는 말놀이: 끝말잇기, 수수께끼, 이야기 이어 짓기.
// AI는 쓰지 않는다. 동물은 가끔 져 주고, 틀려도 나무라지 않는다.
import {RIDDLES,STARTS,TWISTS,ENDS,CHEERS,GUESSES,LINES,WORDS} from './bank.js'
import {mark} from './days.js'
const any=(a,rnd)=>a[Math.floor(rnd()*a.length)]
const tail=w=>(w.charCodeAt(w.length-1)-44032)%28
const ro=w=>{const c=tail(w);return c&&c!==8?'으로':'로'},iga=w=>tail(w)?'이':'가',eun=w=>tail(w)?'은':'는',ya=w=>tail(w)?'이야':'야'
// 두음법칙: 력→역, 림→임, 락→낙, 녀→여 …
export function soft(ch){
 const n=ch.charCodeAt(0)-44032
 if(!(n>=0&&n<11172))return ch
 const cho=Math.floor(n/588),jung=Math.floor(n%588/28),to=c=>String.fromCharCode(44032+c*588+jung*28+n%28)
 if(cho===5)return [2,3,6,7,12,17,20].includes(jung)?to(11):[0,1,8,11,13,18].includes(jung)?to(2):ch
 if(cho===2&&[6,12,17,20].includes(jung))return to(11)
 return ch
}
const BY=new Map()
for(const w of WORDS){if(!BY.has(w[0]))BY.set(w[0],[]);BY.get(w[0]).push(w)}
// 그 글자로 시작하는, 동물이 아는 낱말
export const starts=ch=>[...(BY.get(ch)||[]),...(soft(ch)!==ch?BY.get(soft(ch))||[]:[])]
const BAD=/시발|씨발|씨팔|ㅅㅂ|병신|새끼|좆|지랄|닥쳐|꺼져|개같|미친놈|미친년|섹스|야동|자지|보지|엿먹/
const STOP=/그만|끝낼래|끝내자|안\s*할래|하기\s*싫|재미없|다른\s*거\s*(?:하자|할래)/
const YES=/^(?:응|웅|네|넹|넵|그래|좋아|ㅇㅇ|어|오케이|콜|한\s*번\s*더|또|다음|하나\s*더|더\s*해|계속)/
const HINT=/힌트|모르겠|몰라|어려워|생각이?\s*안\s*나|도와\s*줘/
const GIVEUP=/졌어|내가\s*졌|포기|항복|패스|정답\s*(?:이\s*)?뭐|답\s*(?:이\s*)?뭐|답\s*알려|정답\s*알려/
const GO=/하자|할래|하고\s*싶|해\s*줘|해\s*볼래|시작|내\s*줘|내\s*봐|낼게/
const T={
 chain:/끝말\s*잇기/,
 pose:/내가\s*(?:수수께끼|문제|퀴즈)?\s*(?:낼게|내\s*볼게|낼래)|내가\s*내는\s*(?:수수께끼|문제)|맞[혀춰]\s*봐/,
 riddle:/수수께끼|퀴즈\s*(?:내|하자|할래)|문제\s*내/,
 story:/이야기\s*(?:짓|지어|만들|이어)|(?:이야기|얘기)\s*해\s*줘|옛날\s*(?:이야기|얘기)|동화\s*(?:들려|해\s*줘|만들|짓|지어)/
}
// 이 말이 놀이와 얽혀 있는가(얽혀 있을 때만 저장을 한 번 더 한다).
export const wants=(x,text)=>!!x.play||Object.values(T).some(re=>re.test(text))
// 세상에 대해 묻는 말: 동물은 모른다고 말하고 부모에게 전할 것으로 적어 둔다.
const ASK=/왜|어떻게|얼마나|몇\s|몇\S|무엇|뭐가|뭐야|뭘까|뭐예요|어디에|어디서|누가|언제/,SELF=/너|넌|네가|니가|우리|나는|내가|나를|나랑|나도|나한테|내\s|엄마|아빠|선생님|친구|오늘|어제|내일/
export const wonder=text=>text.length>=5&&text.length<=120&&ASK.test(text)&&/[가-힣][은는이가]\s/.test(text)&&!SELF.test(text)&&!BAD.test(text)
const key=s=>String(s).replace(/[^가-힣a-zA-Z0-9]/g,'')
// 다음에 이을 글자를 알려 주는 말. 두음법칙으로 바꿔도 되는 글자는 같이 알려 준다.
const next=last=>"이제 '"+last+"'"+ro(last)+' 시작하는 낱말!'+(soft(last)!==last?" ('"+soft(last)+"'"+ro(soft(last))+' 시작해도 돼.)':'')
const dot=s=>/[.!?…~]$/.test(s)?s:s+'.'
function right(r,text){
 const said=key(text)
 return [r[1],...r.slice(3)].some(a=>a.length>1?said.includes(a):said.replace(/(?:이야|이요|이에요|예요|입니다|이지|야|요|임)$/,'')===a)
}
export function play(x,text,t,rnd=Math.random){
 const p=x.play&&t-x.play.at<1800000?x.play:null,keep=o=>{x.play={...o,at:t}},end=()=>{delete x.play}
 const on=kind=>T[kind].test(text)&&(p?p.kind!==(kind==='pose'?'riddle':kind)&&GO.test(text):true)
 const riddle=intro=>{
  const seen=(x.quiz||[]).filter(i=>i<RIDDLES.length),left=RIDDLES.map((_,i)=>i).filter(i=>!seen.includes(i)),i=any(left.length?left:RIDDLES.map((_,i)=>i),rnd)
  x.quiz=left.length?[...seen,i]:[i]
  keep({kind:'riddle',mode:'ask',i,tries:0})
  return {say:intro+RIDDLES[i][0]+(seen.length?'':" 모르겠으면 '힌트'라고 말해 줘.")}
 }
 if(p&&STOP.test(text)){end();return {say:p.kind==='chain'?any(LINES.chainStop,rnd):'좋아, 여기까지 하자! 다음에 또 하자.'}}
 if(on('chain')){
  const first=any(WORDS.filter(w=>starts(w.at(-1)).length>=8),rnd)
  keep({kind:'chain',used:[first],need:first.at(-1),turns:0,miss:0})
  return {say:any(LINES.chainStart,rnd)+" '"+first+"'! "+next(first.at(-1))}
 }
 if(on('pose')){keep({kind:'riddle',mode:'pose'});return {say:'좋아, 이번엔 네가 내 봐! 내가 맞혀 볼게.'}}
 if(on('riddle'))return riddle('수수께끼 나간다! ')
 if(on('story')){
  const first=any(STARTS,rnd)
  keep({kind:'story',lines:[first],n:0})
  return {say:'우리 같이 이야기를 지어 보자. 내가 먼저 시작할게. "'+first+'" 그다음은 네가 이어 줘!'}
 }
 if(!p){end();return}
 if(p.kind==='chain'){
  const need=p.need,spare=()=>starts(need).find(w=>!p.used.includes(w))
  if(GIVEUP.test(text)){
   const h=spare();end();mark(x,t,'chainLose')
   return {say:'괜찮아, 정말 잘했어! '+(h?"'"+need+"'"+ro(need)+" 시작하는 낱말에는 '"+h+"'"+iga(h)+' 있어. ':'')+"한 판 더 하고 싶으면 '끝말잇기'라고 말해 줘."}
  }
  if(HINT.test(text)){
   const h=spare()
   if(!h){end();return {say:"나도 '"+need+"'"+ro(need)+" 시작하는 낱말이 생각이 안 나! 이번 판은 비긴 걸로 하자. 또 하려면 '끝말잇기'라고 말해 줘."}}
   keep(p);return {say:"힌트! '"+h+"'"+eun(h)+' 어때? 그대로 말해도 돼.'}
  }
  const w=key(text)
  if(BAD.test(w)){keep(p);return {say:'그 말은 빼고, 다른 낱말로 해 보자.'}}
  if(!/^[가-힣]{2,8}$/.test(w)||![need,soft(need)].includes(w[0])){
   const miss=p.miss+1,h=miss>=2&&spare()
   keep({...p,miss})
   return {say:"'"+need+"'"+ro(need)+' 시작하는 낱말을 말해 줘! '+(h?"'"+h+"' 같은 낱말이야.":"어려우면 '힌트'라고 해도 돼.")}
  }
  if(p.used.includes(w)){keep(p);return {say:"'"+w+"'"+eun(w)+' 아까 나왔어! 다른 낱말로 해 보자.'}}
  const used=[...p.used,w],turns=p.turns+1,mine=starts(w.at(-1)).filter(c=>!used.includes(c))
  // 여섯 번쯤 주고받으면 동물이 슬슬 생각이 안 난다고 져 준다.
  if(!mine.length||turns>=6&&rnd()<.15+.07*(turns-6)){
   end();mark(x,t,'chainWin')
   return {say:any(LINES.chainLose,rnd)+' 우리 낱말을 '+used.length+"개나 이었어! 한 판 더 하려면 '끝말잇기'라고 말해 줘."}
  }
  const easy=mine.filter(c=>starts(c.at(-1)).filter(n=>n!==c&&!used.includes(n)).length>=3),word=any(easy.length?easy:mine,rnd),last=word.at(-1)
  keep({kind:'chain',used:[...used,word],need:last,turns,miss:0})
  return {say:any(LINES.chainGood,rnd)+" 나는 '"+word+"'! "+next(last)}
 }
 if(p.kind==='riddle'){
  if(p.mode==='pose'){keep({kind:'riddle',mode:'guess'});return {say:"음… 정답은 '"+any(GUESSES,rnd)+"'? 맞으면 '딩동댕', 틀리면 답을 알려 줘!"}}
  if(p.mode==='guess'){
   keep({kind:'riddle',mode:'more'})
   return {say:(/딩동|맞아|맞았|정답이야|^정답|^응|^웅/.test(text)?'야호, 내가 맞혔다! 재미있는 문제였어.':any(LINES.riddleLearn,rnd))+' 이번엔 내가 하나 낼까?'}
  }
  if(p.mode==='more'){
   if(YES.test(text))return riddle('좋아, 다음 문제! ')
   end();return
  }
  const r=RIDDLES[p.i],more=' 하나 더 낼까?',answer="정답은 '"+r[1]+"'"+ya(r[1])+'!'
  if(right(r,text)){mark(x,t,'riddle');keep({kind:'riddle',mode:'more'});return {say:any(LINES.riddleRight,rnd)+more}}
  if(GIVEUP.test(text)||HINT.test(text)&&p.hinted){keep({kind:'riddle',mode:'more'});return {say:answer+more}}
  if(HINT.test(text)){keep({...p,hinted:true});return {say:'힌트! '+r[2]}}
  const tries=p.tries+1
  if(tries>=3){keep({kind:'riddle',mode:'more'});return {say:'아깝다! '+answer+more}}
  keep({...p,tries,hinted:p.hinted||tries>=2})
  return {say:any(LINES.riddleWrong,rnd)+(tries>=2&&!p.hinted?' 힌트! '+r[2]:'')}
 }
 if(p.kind==='story'){
  const done=/^끝[.!~]*$|이제\s*끝|여기까지/.test(text.trim()),lines=done?p.lines:[...p.lines,dot(text.trim().slice(0,200))],n=done?p.n:p.n+1
  if(done&&!p.n){end();return {say:'좋아, 이야기는 다음에 또 짓자!'}}
  if(done||n>=3){
   const last=any(ENDS,rnd)
   x.tales=[{id:crypto.randomUUID(),at:t,text:[...lines,last].join(' ')},...(x.tales||[])].slice(0,12)
   end();mark(x,t,'story')
   return {say:any(CHEERS.filter(s=>!s.endsWith('?')),rnd)+' '+last+" 우리가 지은 이야기는 '기억'에 적어 뒀어."}
  }
  const turn=any(TWISTS.filter(s=>!lines.includes(s)),rnd)
  keep({kind:'story',lines:[...lines,turn],n})
  return {say:any(CHEERS,rnd)+' '+turn+' 그다음은?'}
 }
 end()
}
