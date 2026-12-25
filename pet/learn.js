// 배우기: 동물이 선생님이 되어 짧게 가르치고 문제를 낸다. 수학·영어 단어·맞춤법은 앱이 직접 내서 답이 틀리지 않고 AI가 없어도 된다.
;(()=>{
const LEVELS=['초등 1~3학년','초등 4~6학년','중학생','고등학생','어른']
const int=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),one=a=>a[int(0,a.length-1)]
const mix=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=int(0,i);[b[i],b[j]]=[b[j],b[i]]}return b}
// 정답과 헷갈릴 만한 답을 섞는다.
function ask(q,right,wrong,why){
 const rest=[...new Set(wrong.map(String))].filter(x=>x!==String(right)).slice(0,3),choices=mix([String(right),...rest])
 return {q,choices,answer:choices.indexOf(String(right)),why}
}
const near=(n,steps=[1,-1,2,10,-10,-2])=>mix(steps).map(s=>n+s).concat(n+3,n+4,n+5)
const num=n=>n.toLocaleString('ko-KR'),neg=n=>n<0?'('+n+')':String(n)
const sums=[
 {tip:['더하기는 10을 먼저 만들면 쉬워요. 8+5는 8+2+3이에요.','빼기는 거꾸로 더해서 맞는지 볼 수 있어요.'],make:[
  ()=>{const a=int(6,49),b=int(5,40);return ask(a+' + '+b+' = ?',a+b,near(a+b),a+'에 '+b+'를 더하면 '+(a+b)+'이에요.')},
  ()=>{const b=int(4,30),c=int(3,40),a=b+c;return ask(a+' − '+b+' = ?',c,near(c).filter(x=>x>=0),c+' + '+b+' = '+a+'이니까요.')},
  ()=>{const a=int(2,5),b=int(2,9);return ask('사탕이 '+b+'개씩 '+a+'봉지면 모두 몇 개일까?',a*b,near(a*b).filter(x=>x>0),b+'을 '+a+'번 더하면 '+a*b+'이에요.')}]},
 {tip:['두 자리 곱셈은 나눠서 해요. 24×6은 20×6 더하기 4×6이에요.','몇 분의 일은 그 수로 나누는 거예요.'],make:[
  ()=>{const a=int(12,89),b=int(3,9);return ask(a+' × '+b+' = ?',a*b,near(a*b,[b,-b,10,-10]),(a-a%10)+'×'+b+'='+(a-a%10)*b+', '+a%10+'×'+b+'='+a%10*b+', 둘을 더하면 '+a*b+'이에요.')},
  ()=>{const b=int(3,9),c=int(12,60);return ask(b*c+' ÷ '+b+' = ?',c,near(c),c+' × '+b+' = '+b*c+'이니까요.')},
  ()=>{const d=one([3,4,5,6,8]),n=int(2,d-1),k=int(3,12);return ask(d*k+'의 '+d+'분의 '+n+'은?',n*k,[k,d*k-n*k,n*k+k,n*k+1,n*k+2],d*k+'를 '+d+'로 나누면 '+k+', 거기에 '+n+'을 곱하면 '+n*k+'이에요.')},
  ()=>{const a=int(2,9),b=int(2,9),c=int(2,9);return ask(a+' + '+b+' × '+c+' = ?',a+b*c,[(a+b)*c,a*b+c,a+b+c,a+b*c+1,a+b*c+2],'곱하기를 먼저 해요. '+b+'×'+c+'='+b*c+', 거기에 '+a+'를 더해요.')}]},
 {tip:['음수를 빼면 더하는 것과 같아요. 3−(−2)=5','방정식은 양쪽에 같은 일을 해도 그대로예요.'],make:[
  ()=>{const a=int(-15,15)||4,b=-int(2,15);return ask(a+' − '+neg(b)+' = ?',a-b,[a+b,b-a,-(a+b),a-b+1,a-b+2,a-b-1],'음수를 빼면 더하기가 돼요. '+a+' + '+-b+' = '+(a-b))},
  ()=>{const a=int(2,9),x=int(-9,12),b=int(1,20);return ask(a+'x + '+b+' = '+(a*x+b)+'일 때 x는?',x,[-x,x+1,x-1,x+2,x+3],'양쪽에서 '+b+'를 빼면 '+a+'x = '+a*x+', '+a+'로 나누면 x = '+x)},
  ()=>{const a=int(2,9),b=int(2,5);return ask('(−'+a+')² + '+b+' = ?',a*a+b,[-a*a+b,a*2+b,-(a*a+b),a*a-b,a*a+b+1],'음수를 두 번 곱하면 양수예요. '+a*a+' + '+b+' = '+(a*a+b))},
  ()=>{const [a,b,c]=one([[3,4,5],[6,8,10],[5,12,13],[8,15,17]]);return ask('직각을 낀 두 변이 '+a+', '+b+'인 직각삼각형의 빗변은?',c,[a+b,c+1,c-1,b+1,c+2],a+'² + '+b+'² = '+(a*a+b*b)+' = '+c+'²이에요.')}]},
 {tip:['x²+bx+c=0의 두 근은 더하면 −b, 곱하면 c예요.','로그는 "몇 번 곱했나"를 묻는 말이에요.'],make:[
  ()=>{const p=int(-7,7)||3,q=int(-7,7)||2,b=-(p+q),c=p*q,t=(n,v)=>n===0?'':(n<0?' − ':' + ')+(v&&Math.abs(n)===1?'':Math.abs(n))+v;return ask('x²'+t(b,'x')+t(c,'')+' = 0의 두 근의 합은?',p+q,[b,c,c-1,p-q,p+q+1,p+q+2,p+q-1],'두 근은 '+p+', '+q+'이고 더하면 '+(p+q)+'예요.')},
  ()=>{const b=one([2,3,5]),n=int(2,b===2?8:4);return ask('log'+({2:'₂',3:'₃',5:'₅'})[b]+' '+b**n+' = ?',n,[n+1,n-1,n*b,n+2,b],b+'를 '+n+'번 곱하면 '+b**n+'이에요.')},
  ()=>{const a=int(1,9),d=int(2,7),n=int(8,20);return ask('첫째항 '+a+', 공차 '+d+'인 등차수열의 제'+n+'항은?',a+(n-1)*d,[a+n*d,a+(n-2)*d,a*n+d,a+(n-1)*d+1],a+' + '+(n-1)+'×'+d+' = '+(a+(n-1)*d))},
  ()=>{const a=int(2,5),b=int(1,9),x=int(1,5);return ask('f(x) = '+a+'x² + '+b+'x일 때 f′('+x+')은?',2*a*x+b,[a*x*x+b*x,2*a*x,a*x+b,2*a*x+b+2,2*a*x+b+1],'f′(x) = '+2*a+'x + '+b+'이에요. x에 '+x+'을 넣어요.')}]},
 {tip:['부가세 포함 금액에서 공급가액은 1.1로 나누면 나와요.','30% 할인은 0.7을 곱하는 것과 같아요.'],make:[
  ()=>{const a=int(2,40)*10000,r=one([10,20,30,40]),v=a*(100-r)/100;return ask(num(a)+'원짜리를 '+r+'% 깎으면?',num(v)+'원',[a*r/100,v+a/10,v-a/10,v+1000].map(x=>num(x)+'원'),num(a)+' × '+(100-r)/100+' = '+num(v)+'원')},
  ()=>{const a=int(3,90)*10000,v=a*1.1;return ask('부가세 포함 '+num(Math.round(v))+'원이면 공급가액은?',num(a)+'원',[Math.round(v*.9),a-10000,a+10000,a+20000].map(x=>num(x)+'원'),num(Math.round(v))+' ÷ 1.1 = '+num(a)+'원')},
  ()=>{const a=int(12,48),b=int(11,29);return ask('머리로 풀어 보기: '+a+' × '+b+' = ?',num(a*b),[a*b+10,a*b-10,a*b+a,a*b-b,a*b+2].map(num),a+'×'+(b-b%10)+'='+a*(b-b%10)+', '+a+'×'+b%10+'='+a*(b%10)+', 더하면 '+num(a*b))},
  ()=>{const r=one([3,4,5]),p=int(2,30)*1000000,m=p*r/100/12;return ask(num(p)+'원을 연 '+r+'%로 맡기면 한 달 이자는? (세금 빼기 전)',num(Math.round(m))+'원',[m*2,m*12,m/2,m*1.5].map(x=>num(Math.round(x))+'원'),'한 해 이자 '+num(p*r/100)+'원을 12로 나눠요.')}]}]
const words=[
 'apple 사과,water 물,friend 친구,school 학교,happy 행복한,small 작은,book 책,tree 나무,run 달리다,sing 노래하다,cloud 구름,star 별,milk 우유,morning 아침,family 가족,bird 새',
 'weather 날씨,library 도서관,hungry 배고픈,dangerous 위험한,remember 기억하다,travel 여행하다,kitchen 부엌,answer 대답,health 건강,quiet 조용한,borrow 빌리다,island 섬,strange 이상한,dream 꿈,exercise 운동,choose 고르다',
 'environment 환경,improve 나아지다,decision 결정,necessary 필요한,ancient 고대의,avoid 피하다,opinion 의견,patient 참을성 있는,challenge 도전,provide 제공하다,success 성공,recent 최근의,protect 보호하다,knowledge 지식,suddenly 갑자기,promise 약속',
 'abundant 풍부한,reluctant 마지못해 하는,contribute 기여하다,inevitable 피할 수 없는,perspective 관점,sufficient 충분한,emphasize 강조하다,distinguish 구별하다,temporary 일시적인,consequence 결과,accurate 정확한,adapt 적응하다,obstacle 장애물,evidence 증거,maintain 유지하다,curiosity 호기심',
 'invoice 청구서,deadline 마감일,reservation 예약,refund 환불,receipt 영수증,contract 계약서,available 이용할 수 있는,appointment 약속(진료·면담),recommend 추천하다,luggage 짐,delay 지연,prescription 처방전,estimate 견적,boarding pass 탑승권,exchange 교환하다,warranty 품질 보증'
].map(l=>l.split(',').map(x=>{const m=x.match(/^([a-z ]+) (.+)$/);return [m[1],m[2]]}))
const spelling=[[
 ['안 해요','않 해요','"안"은 "아니"가 줄어든 말이에요. 뒤에 다른 말이 올 때 써요.'],['가지 않아요','가지 안아요','"-지" 뒤에는 "않아요"를 써요.'],['그러면 안 돼요','그러면 안 되요','"되어요"가 줄면 "돼요"예요.'],
 ['며칠 뒤','몇일 뒤','날짜를 셀 때는 늘 "며칠"이에요.'],['설거지','설겆이','소리 나는 대로 "설거지"라고 써요.'],['떡볶이','떡볶기','"볶다"에 "이"가 붙은 말이에요.'],['김치찌개','김치찌게','"찌개"가 맞아요.'],
 ['내가 할게요','내가 할께요','소리는 "께"여도 "게"로 적어요.'],['베개','배개','"베다"에서 온 말이라 "베개"예요.'],['깨끗이','깨끗히','"깨끗이"가 맞아요.'],['색깔이 달라요','색깔이 틀려요','같지 않으면 "다르다", 맞지 않으면 "틀리다"예요.'],['병이 나았다','병이 낳았다','아기는 낳고, 병은 나아요.']],[
 ['오랜만이야','오랫만이야','"오래간만"이 줄어서 "오랜만"이에요.'],['내일 봬요','내일 뵈요','"뵈어요"가 줄어서 "봬요"예요.'],['금세 왔다','금새 왔다','"금시에"가 줄어서 "금세"예요.'],['왠지 좋아','웬지 좋아','"왜인지"가 줄어서 "왠지"예요.'],
 ['웬일이야','왠일이야','"왠지"만 빼면 거의 다 "웬"이에요.'],['문을 잠갔다','문을 잠궜다','"잠그다"는 "잠가, 잠갔다"로 바뀌어요.'],['김치를 담갔다','김치를 담궜다','"담그다"는 "담가, 담갔다"로 바뀌어요.'],['희한하다','희안하다','"희한하다"가 맞아요.'],
 ['어이없다','어의없다','"어이없다"가 맞아요.'],['굳이','구지','"굳다"에서 온 말이라 "굳이"예요.'],['카드로 결제','카드로 결재','돈을 치르면 결제, 윗사람이 허락하면 결재예요.'],['방법을 가르쳐 줘','방법을 가리켜 줘','알려 주는 것은 가르치다, 손으로 짚는 것은 가리키다예요.'],
 ['합격하기를 바라요','합격하기를 바래요','"바라다"에서 온 말이라 "바라요"예요.'],['뒤치다꺼리','뒤치닥거리','"뒤치다꺼리"가 맞아요.'],['역할','역활','"역할"이 맞아요.'],['일일이','일일히','"일일이"가 맞아요.']]]
function make(subject,level){
 if(subject==='수학'){
  const s=sums[level],quiz=[],kinds=mix(s.make)
  while(quiz.length<5){const q=kinds[quiz.length%kinds.length]();if(q.choices.length===4&&!quiz.some(x=>x.q===q.q))quiz.push(q)}
  return {title:LEVELS[level]+' 수학',points:s.tip,quiz}
 }
 if(subject==='영어 단어'){
  const all=words[level],day=mix(all).slice(0,5)
  return {title:'오늘의 단어 다섯 개',points:day.map(([e,k])=>e+' · '+k),quiz:mix(day).map(([e,k],i)=>{
   const rest=mix(all.filter(x=>x[0]!==e))
   return i%2?ask('"'+k+'"를 영어로 하면?',e,rest.map(x=>x[0]),e+'는 "'+k+'"예요.'):ask(e+'의 뜻은?',k,rest.map(x=>x[1]),e+'는 "'+k+'"예요.')})}
 }
 const picked=mix(spelling[level<2?0:1]).slice(0,5)
 return {title:'헷갈리는 우리말',points:picked.slice(0,2).map(x=>x[2]),quiz:picked.map(([a,b,why])=>ask('바르게 쓴 것은?',a,[b],why))}
}
// 큰 과목은 누를 때마다 다른 주제로 배운다. 앞은 초등학생, 뒤는 중학생부터.
const topics={
 과학:['무지개가 생기는 까닭,달의 모양이 바뀌는 까닭,화산,자석,개미의 생활,얼음과 수증기,그림자,태양계 행성,씨앗이 퍼지는 방법,심장과 피,지진,고래가 물고기가 아닌 까닭','판 구조론,산과 염기,관성의 법칙,유전과 DNA,광합성과 세포 호흡,전류와 저항,블랙홀,백신의 원리,밀도와 부력,원소 주기율표,빛의 굴절,호르몬'],
 역사:['고인돌,광개토대왕,첨성대,장영실의 발명품,이순신과 거북선,한글이 만들어진 까닭,고려청자,유관순과 3·1 운동,피라미드,조선 시대 아이들의 놀이','신라의 삼국 통일,고려와 몽골의 전쟁,병자호란,정조의 개혁,갑신정변과 동학 농민 운동,대한민국 임시 정부,프랑스 혁명,산업 혁명,제1차 세계 대전의 원인,실크로드,로마 공화정,냉전'],
 '생활 상식':['불이 났을 때,교통 표지판,이 닦기,분리배출,날씨와 옷차림,돈과 저축,인터넷 안전,음식이 상하는 까닭','전세와 월세의 차이,신용 점수,전기 요금 아끼기,심폐 소생술,식품 보관,감기와 독감의 차이,세탁 기호,물가와 금리,보이스 피싱 막기,소비 기한,자외선 차단제,수면과 건강']}
const wide=(name,level)=>Object.hasOwn(topics,name)?one(topics[name][level<2?0:1].split(',')):name
const own=['수학','영어 단어','맞춤법'],smart=['과학','역사','생활 상식']
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
const button=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
let box,hooks,busy=false,turn=0
const face=name=>{const me=hooks.me(),look=me.look||me.species,p=Film.picture(look,name)||Film.picture(look,'idle');if(p?.node)return p.node();const i=el('img');i.alt='';i.src=p?.src||'img/char_'+me.species+'.png';return i}
function scene(act,line,...rest){
 const top=el('div',null,'teacher');top.append(face(act),el('p',line,'said'));box.replaceChildren(top,...rest)
}
const level=()=>hooks.saved()?.level??(hooks.adult()?4:1)
function start(){
 busy=false;turn++
 const s=hooks.saved()||{},pick=el('select');pick.setAttribute('aria-label','학년')
 LEVELS.forEach((l,i)=>pick.add(new Option(l,i)));pick.value=level()
 pick.onchange=()=>hooks.save({level:+pick.value})
 const label=el('label','누가 배우나요? ');label.append(pick)
 const list=el('div',null,'subjects')
 for(const n of own)list.append(button(n,()=>teach(n,+pick.value)))
 if(hooks.ai())for(const n of smart)list.append(button(n,()=>teach(n,+pick.value)))
 const parts=[label,list]
 if(hooks.ai()){
  const f=el('form'),i=el('input'),b=el('button','배우기','primary');i.maxLength=60;i.required=true;i.placeholder='다른 것도 물어봐. 예: 공룡, 커피, 조선 시대';i.setAttribute('aria-label','배우고 싶은 것');f.append(i,b)
  f.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(v)teach(v,+pick.value)};parts.push(f)
 }
 if(s.wrong?.length)parts.push(button('틀렸던 문제 다시 풀기 ('+s.wrong.length+')',()=>play({title:'다시 풀어 보기',points:[],quiz:mix(s.wrong).slice(0,5).map(w=>({...w,again:true}))}),'primary'))
 if(s.total)parts.push(el('small','지금까지 '+s.total+'문제를 풀어 '+s.right+'개 맞혔어요 · '+s.days+'일째 함께 공부'))
 scene('idle','오늘은 내가 선생님이야! 뭐부터 배울래?',...parts)
}
async function teach(want,level){
 const subject=wide(want,level)
 const mine=++turn;busy=true
 if(own.includes(subject))return show({...make(subject,level),subject})
 scene('talk','"'+subject+'" 이야기를 준비하고 있어. 20초쯤 걸려!',el('div',null,'thinking'),button('그만두기',start))
 try{const l=await hooks.lesson(subject,level);if(mine===turn)show({...l,ai:true,subject})}
 catch(e){if(mine===turn)scene('idle',e?.userMessage||'지금은 이야기가 잘 안 떠올라. 조금 뒤에 다시 해 보자!',button('다시 해 보기',()=>teach(want,level),'primary'),button('다른 것 배우기',start))}
}
function show(l){
 if(!l.points.length)return play(l)
 const list=el('ul');for(const p of l.points)list.append(el('li',p))
 scene('talk','잘 들어 봐. 이따가 문제 낼 거야!',el('h2',l.title),list,...(l.ai?[el('small','AI가 만든 내용이라 틀릴 수 있어요. 중요한 것은 책이나 어른에게 한 번 더 확인하세요.')]:[]),button('문제 풀래!',()=>play(l),'primary'),button('다른 것 배우기',start))
}
function play(l){
 busy=true;turn++
 const wrong=[],solved=[];let at=0,right=0,run=0
 function next(){
  const q=l.quiz[at]
  if(!q)return finish()
  const bar=el('div',(at+1)+' / '+l.quiz.length,'step'),list=el('div',null,'choices')
  const say=el('p',null,'why');say.setAttribute('role','status')
  q.choices.forEach((c,i)=>list.append(button(c,()=>{
   for(const b of list.children)b.disabled=true
   const good=i===q.answer;list.children[q.answer].classList.add('right');if(!good)list.children[i].classList.add('wrong')
   if(good){right++;run++;if(q.again)solved.push(q.q+[...q.choices].sort().join())}else{run=0;wrong.push({q:q.q,choices:q.choices,answer:q.answer,why:q.why})}
   const top=box.querySelector('.teacher');top.firstChild.replaceWith(face(good?'love':'talk'));top.lastChild.textContent=good?run>=3?run+'개 연속이야! 대단해!':one(['딩동댕!','맞았어! 잘하는데?','정답! 역시!']):one(['아깝다! 이건 이렇게 생각해 봐.','괜찮아, 나도 헷갈렸어.','거의 다 왔어!'])
   say.textContent=q.why;hooks.cheer?.(good);at++
   const go=button(at<l.quiz.length?'다음 문제':'결과 보기',next,'primary');say.after(go);go.scrollIntoView({block:'nearest'});go.focus({preventScroll:true})
  })))
  scene('idle',at?'다음 문제야!':'자, 첫 문제!',bar,el('h2',q.q),list,say)
 }
 async function finish(){
  const n=l.quiz.length
  const all=right===n
  scene(all?'love':'idle',all?'다 맞혔어! 오늘은 네가 선생님 해!':right*2>=n?'잘했어! '+right+'개나 맞혔네!':'오늘 새로 배운 게 많네! 또 하면 금방 늘 거야.',el('h2',n+'문제 가운데 '+right+'개 맞혔어요'),
   ...(wrong.length?[el('p','틀린 문제는 모아 뒀어요. 나중에 다시 풀 수 있어요.')]:[]),button('더 배우기',start,'primary'))
  await hooks.done({right,total:n,wrong,solved,...(l.subject?{subject:l.subject}:{})});busy=false
 }
 next()
}
globalThis.Learn={LEVELS,make,words,spelling,wide,connect(b,h){box=b;hooks=h},show(){if(!busy&&box)start()}}
})()
