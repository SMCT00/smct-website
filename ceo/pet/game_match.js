// 한마음 마당: 같은 질문에 각자 몰래 고르고 함께 열어 본다. 각자 휴대폰으로도, 한 대를 돌려 가며도 한다.
;(()=>{
const same=picks=>picks.length>1&&new Set(picks).size===1
// 같은 아이를 고른 사람끼리 묶는다.
const groups=players=>{const g=new Map();for(const p of players)if(p.n!=null)g.set(p.n,[...(g.get(p.n)||[]),p.name]);return g}
Games.add('match',{name:'한마음 마당',age:'온 가족',icon:'parrot',logic:{same,groups},
 how:'질문을 보고 어울리는 아이를 몰래 골라요. 모두 고르면 함께 열어 봐요. 식구들과 마음이 몇 번이나 통할까요?',
 start(stage,api){
  const {make,button}=api
  const page=(cls,...kids)=>{const box=make('div','mPage '+cls);box.append(...kids.filter(Boolean));stage.replaceChildren(box);return box}
  const board=(options,onpick,mark)=>{
   const g=make('div','board'),tall=Math.min(118,stage.clientHeight*.155)
   options.forEach((o,i)=>{
    const b=button('',()=>onpick?.(i),'choice');b.disabled=!onpick;b.setAttribute('aria-label',o.name)
    const pet=api.animal(o.species,'idle',tall);b.append(pet,make('strong',null,o.name));mark?.(b,i,pet);g.append(b)
   })
   return g
  }
  // 고른 것을 함께 여는 화면
  const reveal=(v,next)=>{
   const g=groups(v.players),all=v.same
   api.score('통한 마음 '+v.hearts)
   page('mShow',make('h2',null,v.ask),make('p','verdict'+(all?' yes':''),all?'마음이 통했어요!':[...g.values()].some(l=>l.length>1)?[...g.values()].filter(l=>l.length>1).map(l=>l.join(', ')).join(' / ')+' 통했어요!':'모두 달라요. 왜 골랐는지 말해 볼까요?'),
    board(v.options,null,(b,i,pet)=>{const who=g.get(i);b.classList.toggle('picked',!!who);if(who){if(all)pet.set('love');b.append(make('small',null,who.join(', ')))}}),button(v.q+1<v.rounds?'다음 질문':'결과 보기',next,'primary'))
   if(all){api.chime(v.hearts);api.confetti(.5,.35,26);api.pop('통했다!',.5,.3,true);api.cry(v.options[v.players.find(p=>p.n!=null).n].species)}else api.tone(440,200)
  }
  const finish=v=>api.end({score:v.hearts,unit:'번 통했어요',line:v.hearts>=3?'우리는 정말 한마음이야!':'서로 몰랐던 마음을 알게 됐네!'})
  const choose=()=>page('mReady',make('h2',null,'어떻게 할까요?'),button('각자 휴대폰으로',far,'primary'),make('p',null,'식구들도 자기 휴대폰에서 한마음 마당을 열면 만나요.'),button('이 휴대폰 하나로',count),make('p',null,'돌려 가며 한 명씩 몰래 골라요.'))
  // 한 대로 하기
  const count=()=>{const box=page('mReady',make('h2',null,'몇 명이 할까요?')),row=make('div','row');for(const n of [2,3,4,5])row.append(button(n+'명',()=>near(n),'primary'));box.append(row)}
  let dealing=false
  const near=async n=>{
   if(dealing)return
   dealing=true;let d;try{d=await api.call('match',{op:'deal'})}catch{page('mReady',make('h2',null,'연결을 확인해 주세요.'),button('다시',()=>near(n),'primary'));return}finally{dealing=false}
   if(api.signal.aborted)return
   const v={options:d.options,rounds:d.asks.length,q:0,hearts:0}
   const ask=()=>{
    v.ask=d.asks[v.q];v.players=[]
    const turn=i=>{
     if(i===n){v.same=same(v.players.map(p=>p.n));if(v.same)v.hearts++;reveal(v,()=>{if(++v.q<v.rounds)ask();else finish(v)});return}
     page('mReady',make('h2',null,(i+1)+'번째 사람 차례'),make('p',null,'다른 사람은 보지 마세요.'),button('나 혼자 보고 있어요',()=>page('mPick',make('h2',null,v.ask),board(v.options,k=>{api.tone(620,90);v.players.push({name:(i+1)+'번',n:k});turn(i+1)})),'primary'))
    }
    turn(0)
   }
   ask()
  }
  // 각자 휴대폰으로 하기
  let joined=false
  const far=()=>{
   if(joined)return
   joined=true
   let seen='',busy=false,ended=false,again=-9999
   const send=async(op,more)=>{busy=true;try{draw(await api.call('match',{op,...more}))}catch(e){if(!api.signal.aborted)api.score(e?.userMessage||'연결을 확인해 주세요')}finally{busy=false}}
   const names=v=>{const l=make('div','people');for(const p of v.players){const s=make('span',p.done?'done':'',p.name+(p.me?' (나)':'')+(v.phase==='pick'&&p.done?' 골랐어요':''));l.append(s)}return l}
   const draw=v=>{
    if(api.signal.aborted||ended)return
    // 잠깐 끊겼다 돌아왔으면 다시 들어간다(못 들어갔으면 다음 차례에 또 해 본다).
    if(v.phase==='out'){seen='';if(performance.now()-again>1500){again=performance.now();send('enter')}return}
    const key=JSON.stringify(v);if(key===seen)return
    seen=key
    if(v.phase==='wait'){
     const b=button('시작하기',()=>send('start'),'primary');b.disabled=v.players.length<2
     page('mReady',make('h2',null,'식구들을 기다려요'),names(v),make('p',null,v.players.length<2?'다른 휴대폰에서도 게임 → 한마음 마당 → 각자 휴대폰으로를 눌러 주세요.':'모두 모였으면 시작해요!'),b)
    }else if(v.phase==='pick'){
     api.score((v.q+1)+'/'+v.rounds)
     page('mPick',make('h2',null,v.ask),board(v.options,k=>{api.tone(620,90);send('pick',{q:v.q,n:k})},(b,i)=>b.classList.toggle('picked',v.mine===i)),names(v),v.mine!=null&&make('p',null,'다른 식구를 기다리는 중이에요. 바꿔도 돼요.'))
    }else if(v.phase==='show')reveal(v,()=>send('next',{q:v.q}))
    else if(v.phase==='end'){ended=true;finish(v)}
   }
   const poll=async()=>{if(ended)return;if(!busy&&!document.hidden)try{const v=await api.call('match');if(!busy)draw(v)}catch{}api.later(poll,1800)}
   api.signal.addEventListener('abort',()=>{if(!ended)Promise.resolve(api.call('match',{op:'leave'})).catch(()=>{})},{once:true})
   send('enter').then(()=>api.later(poll,1500))
  }
  choose()
 }})
})()
