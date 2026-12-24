// 우리 집 몸짓왕: 한 사람만 동물 영상을 보고 말없이 흉내 내면 식구들이 맞힌다.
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
Games.add('charade',{name:'우리 집 몸짓왕',age:'온 가족',icon:'monkey',logic:{deck,like,act},
 how:'둘이서부터 하는 몸으로 말해요 놀이예요. 휴대폰을 든 사람이 화면 속 동물을 말없이 흉내 내고, 식구들이 무엇인지 맞혀요. 1분 동안 몇 개나 맞힐까요?',
 start(stage,api){
  const cards=deck(api.species),{make,button}=api
  let turn=0
  const list=lines=>{const o=make('ol');for(const l of lines)o.append(make('li',null,l));return o}
  const ready=()=>{
   turn++;api.score('')
   const box=make('div','ready');box.append(make('h2',null,turn===1?'흉내 낼 사람이 휴대폰을 들어요':'다음 사람 차례예요'),list(['식구들에게 화면이 안 보이게 들어요.','나온 동물과 행동을 몸으로만 흉내 내요. 말하면 안 돼요!','식구가 맞히면 초록 단추를 눌러요. 어려우면 넘겨요.']),button('준비됐어요',()=>{box.remove();go()},'primary'))
   stage.append(box)
  }
  const go=()=>{
   let left=TIME,right=0,beep=5,card,over=false,fast=false
   const box=make('div','play'),bar=make('div','clock'),fill=make('i'),frame=make('div','card'),what=make('strong'),tip=make('div','tip'),row=make('div','row')
   bar.append(fill);box.append(bar,frame,what,tip,row);stage.append(box)
   const next=()=>{
    card=cards.shift();cards.push(card)
    frame.replaceChildren(api.animal(card[0],card[1],Math.min(frame.clientHeight*.62,frame.clientWidth*.5)))
    what.textContent=api.names[card[0]]+' · '+does[card[1]]
    tip.replaceChildren(make('b',null,'말하지 말고 이렇게 흉내 내요'),make('span',null,like[card[0]]),make('span',null,act[card[1]]))
   }
   row.append(button('넘기기',()=>{api.tone(300,120);next()}),button('식구가 맞혔다!',()=>{right++;api.score(right+'개');api.chime(right);api.pop(right+'개!',.5,.4,right%5===0);api.confetti(.5,.4,14);next()},'primary'))
   api.score('0개');next()
   api.every(dt=>{
    if(over)return
    left-=dt;fill.style.width=Math.max(0,left/TIME*100)+'%'
    if(left<15000&&!fast){fast=true;api.speed(1.18);api.pop('15초 남았어요!',.5,.3,true)}
    if(left<beep*1000&&beep>0){beep--;api.tone(520,80)}
    if(left<=0){over=true;api.speed(1);box.remove();done(right)}
   })
  }
  const done=right=>{
   api.chime(4);if(right)api.confetti(.5,.3,24)
   const box=make('div','ready');box.append(make('h2',null,right+'개 맞혔어요!'),make('p',null,right?'최고의 몸짓이었어요. 휴대폰을 다음 사람에게 넘겨 주세요.':'괜찮아요, 웃었으면 이긴 거예요!'),button('다음 사람',()=>{box.remove();ready()},'primary'),button('여기까지',()=>{box.remove();api.end({score:best,unit:'개',line:'우리 식구 몸짓은 정말 최고야!'})}))
   best=Math.max(best,right);stage.append(box)
  }
  let best=0
  ready()
 }})
})()
