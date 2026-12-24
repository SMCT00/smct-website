// 세상: 사는 곳의 계절과 하루 시간에 맞춰 방과 마당이 바뀌고, 산책 갈 곳과 사진첩이 있다.
;(()=>{
const E=globalThis.Engine
const places={beach:'바닷가',blossom:'벚꽃길',maple:'단풍 숲',snow:'눈밭',camp:'별밤 캠핑',park:'놀이공원'}
// 위치는 묻지 않는다. 기기에 맞춰 둔 시간대 이름만 보고 남반구인지 열대인지 가린다.
const south=/^(Australia\/(?!Darwin)|Antarctica\/|Pacific\/(Auckland|Chatham)|America\/(Argentina|Buenos_Aires|Santiago|Punta_Arenas|Montevideo|Asuncion|Sao_Paulo|Campo_Grande|Cuiaba)|Africa\/(Johannesburg|Maseru|Mbabane|Maputo|Harare|Gaborone|Windhoek)|Atlantic\/Stanley|Indian\/(Mauritius|Reunion|Antananarivo))/
const tropic=/^(Australia\/Darwin|Asia\/(Singapore|Kuala_Lumpur|Kuching|Brunei|Jakarta|Pontianak|Makassar|Jayapura|Dili|Manila|Bangkok|Phnom_Penh|Vientiane|Ho_Chi_Minh|Saigon|Yangon|Rangoon|Colombo|Kolkata|Calcutta|Dhaka)|Indian\/Maldives|Africa\/(Lagos|Accra|Abidjan|Dakar|Nairobi|Kampala|Dar_es_Salaam|Kinshasa|Douala|Addis_Ababa|Luanda|Lusaka)|America\/(Bogota|Caracas|Panama|Lima|Guayaquil|Costa_Rica|Guatemala|Managua|Tegucigalpa|El_Salvador|Santo_Domingo|Puerto_Rico|Jamaica|Havana|Manaus|Belem|Fortaleza|Recife|Bahia|La_Paz)|Pacific\/(Honolulu|Guam|Fiji|Port_Moresby|Tahiti|Apia))/
const areaOf=zone=>south.test(zone)?'south':tropic.test(zone)?'tropic':'north'
function here(){
 let zone='';try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{}
 return {tz:-new Date().getTimezoneOffset(),area:areaOf(zone)}
}
const url=n=>'url('+new URL('img/'+n+'.webp',document.baseURI)+')'
let was=''
function dress(t,p){
 const s=E.season(t,p),h=E.part(t,p),x=E.xmas(t,p),key=s+h+x
 if(key===was)return
 was=key
 const root=document.documentElement
 root.style.setProperty('--room',url(x?'room_xmas_'+(h==='night'||h==='evening'?'night':'day'):'room_'+s+'_'+h))
 root.style.setProperty('--yard',url('yard_'+s+'_'+h))
 root.dataset.part=h
 fall(document.querySelector('#yard'),s,h,p.area)
}
// 마당에 흩날리는 것: 봄 꽃잎, 가을 낙엽, 겨울 눈, 여름밤 반딧불
function fall(box,s,h,area){
 if(!box)return
 box.querySelector('.fall')?.remove()
 const kind={spring:'petal',autumn:'leaf',winter:'flake'}[s]||(h==='night'?'fly':'')
 if(!kind)return
 const f=document.createElement('div');f.className='fall '+kind;f.setAttribute('aria-hidden','true')
 for(let i=0;i<16;i++){const n=document.createElement('i');n.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*60+'%;--s:'+(.6+Math.random()*.8)+';--d:'+(9+Math.random()*9)+'s;--w:'+-Math.random()*18+'s;--x:'+(Math.random()*160-80)+'px';f.append(n)}
 box.append(f)
}
// 계절과 시간에 맞는 넉살: 조르되 돈이나 미안함으로 조르지 않는다.
const chat={
 spring:['코에 꽃잎 붙었어. 떼지 마, 멋이야.','봄바람이 간지러워. 산책 가자는 뜻이야.'],
 summer:['더워서 녹는 중이야. 부채질은 꼬리로 할게.','바닷가 가면 모래성은 내가 부술게!'],
 autumn:['낙엽 밟으러 가자. 바스락은 내 담당이야.','도토리 셋 주웠어. 하나는 너 줄게.'],
 winter:['발이 시려. 네 손이 딱 맞는 장갑인데?','눈사람 만들자. 코는 내가 고를래!'],
 morning:['좋은 아침! 내가 먼저 일어났어. 일 분 먼저.'],evening:['하늘이 주황색이야. 귤 냄새 날 것 같아.'],night:['별 하나에 간식 하나… 아, 배고픈가 봐.'],
 xmas:['메리 크리스마스! 트리 밑에 내가 앉아 있을게. 선물은 나야.','산타 할아버지께 편지 썼어. 네 자랑만 세 줄.']}
function line(t,p){
 const pool=[...(E.xmas(t,p)&&new Date(t+(p.tz??540)*6e4).getUTCDate()<26?[...chat.xmas,...chat.xmas]:chat[E.season(t,p)]),...(chat[E.part(t,p)]||[])]
 return pool[Math.floor(Math.random()*pool.length)]
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
const src=(s,p)=>'img/card/'+s+'_'+p+'.webp'
function open(species,place,name,at){
 const d=document.querySelector('#photo'),img=d.querySelector('img');img.src=src(species,place);img.alt=name+' · '+places[place]
 d.querySelector('b').textContent=name+' · '+places[place]
 d.querySelector('small').textContent=at?new Date(at).toLocaleDateString('ko-KR')+' 산책에서':''
 const a=d.querySelector('a');a.href=img.src;a.download=E.species[species]+'_'+places[place]+'.webp'
 if(!d.open)d.showModal()
}
function album(box,pet,photos={}){
 const has=p=>photos[pet.species+'_'+p],n=Object.keys(places).filter(has).length
 box.replaceChildren(el('h2','산책 사진첩'),el('p',n===6?'여섯 곳을 모두 다녀왔어요!':'산책을 가면 사진이 한 장씩 생겨요. '+n+' / 6'))
 const grid=el('div',null,'shots')
 for(const [p,label] of Object.entries(places)){
  const b=el('button',null,has(p)?'shot':'shot todo'),img=el('img');img.alt='';img.loading='lazy'
  img.src=has(p)?src(pet.species,p):'img/place_'+p+'.webp'
  b.append(img,el('span',label));b.onclick=()=>has(p)?open(pet.species,p,pet.name,photos[pet.species+'_'+p]):globalThis.World.onwalk?.(p)
  b.setAttribute('aria-label',has(p)?label+' 사진 크게 보기':label+'에 산책 가기');grid.append(b)
 }
 box.append(grid)
 const rest=Object.entries(photos).map(([k,at])=>[...k.split('_'),at]).filter(([s,p])=>s!==pet.species&&E.species[s]&&places[p])
 if(rest.length){
  box.append(el('h3','다른 아이들 사진'));const g=el('div',null,'shots')
  for(const [s,p,at] of rest){const b=el('button',null,'shot'),img=el('img');img.alt='';img.loading='lazy';img.src=src(s,p);b.append(img,el('span',E.species[s]+' · '+places[p]));b.onclick=()=>open(s,p,E.species[s],at);g.append(b)}
  box.append(g)
 }
}
globalThis.World={places,areaOf,here,dress,line,album,open}
})()
