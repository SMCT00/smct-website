// 우리 집 몸짓왕: 한 사람만 동물 영상을 보고 말없이 흉내 내면 식구들이 맞힌다.
;(()=>{
const does={eat:'밥 먹기',ball:'공놀이하기',sleep:'쿨쿨 자기',wash:'목욕하기',love:'쓰다듬으면 좋아하기',roam:'걸어가기'},TIME=60000
// 같은 동물이나 같은 행동이 잇달아 나오지 않게 섞는다.
function deck(species,rand=Math.random){
 const left=species.flatMap(s=>Object.keys(does).map(d=>[s,d])).sort(()=>rand()-.5),out=[]
 while(left.length){const [s,d]=out.at(-1)||[];let i=left.findIndex(c=>c[0]!==s&&c[1]!==d);if(i<0)i=0;out.push(...left.splice(i,1))}
 return out
}
Games.add('charade',{name:'우리 집 몸짓왕',age:'온 가족',icon:'monkey',logic:{deck},
 how:'한 사람만 화면을 보고 말없이 흉내 내요. 식구들이 동물과 행동을 맞히면 "맞혔다"를 눌러요. 1분 동안 몇 개나 맞힐까요?',
 start(stage,api){
  const cards=deck(api.species),{make,button}=api
  let turn=0
  const ready=()=>{
   turn++;api.score('')
   const box=make('div','ready');box.append(make('h2',null,turn===1?'흉내 낼 사람이 휴대폰을 들어요':'다음 사람 차례예요'),make('p',null,'화면이 다른 사람에게 보이지 않게 돌려 주세요. 소리를 내면 안 돼요.'),button('준비됐어요',()=>{box.remove();go()},'primary'))
   stage.append(box)
  }
  const go=()=>{
   let left=TIME,right=0,beep=5,card,over=false
   const box=make('div','play'),bar=make('div','clock'),fill=make('i'),frame=make('div','card'),what=make('strong'),row=make('div','row')
   bar.append(fill);box.append(bar,frame,what,row);stage.append(box)
   const next=()=>{
    card=cards.shift();cards.push(card)
    frame.replaceChildren(api.animal(card[0],card[1],Math.min(frame.clientHeight*.62,frame.clientWidth*.5)))
    what.textContent=api.names[card[0]]+' · '+does[card[1]]
   }
   row.append(button('넘기기',()=>{api.tone(300,120);next()}),button('맞혔다!',()=>{right++;api.score(right+'개');api.tone(660,120);api.later(()=>api.tone(880,180),110);next()},'primary'))
   api.score('0개');next()
   api.every(dt=>{
    if(over)return
    left-=dt;fill.style.width=Math.max(0,left/TIME*100)+'%'
    if(left<beep*1000&&beep>0){beep--;api.tone(520,80)}
    if(left<=0){over=true;box.remove();done(right)}
   })
  }
  const done=right=>{
   api.tone(784,400)
   const box=make('div','ready');box.append(make('h2',null,right+'개 맞혔어요!'),make('p',null,right?'최고의 몸짓이었어요. 휴대폰을 다음 사람에게 넘겨 주세요.':'괜찮아요, 웃었으면 이긴 거예요!'),button('다음 사람',()=>{box.remove();ready()},'primary'),button('여기까지',()=>{box.remove();api.end({score:best,unit:'개',line:'우리 식구 몸짓은 정말 최고야!'})}))
   best=Math.max(best,right);stage.append(box)
  }
  let best=0
  ready()
 }})
})()
