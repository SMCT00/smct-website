// 아이템샵 물건 목록. 서버와 화면이 같은 표를 읽는다. 크레딧으로만 사고, 진짜 돈은 받지 않는다.
;(()=>{
const kinds={food:'맛있는 것',hat:'모자',neck:'목걸이·스카프',back:'망토·날개',bed:'침대·가구',deco:'방 꾸미기',theme:'집 고치기',help:'도우미'}
// slot: 몸이나 방에서 놓이는 자리. 한 자리에 하나만 놓인다.
const all={}
const add=(kind,rows)=>{for(const [id,name,price,slot,more] of rows)all[id]={id,kind,name,price,slot:slot||kind,...more}}
add('hat',[['straw','밀짚모자',60],['party','생일 고깔모자',50],['crown','금빛 왕관',200],['beanie','방울 털모자',70],['wizard','마법사 모자',120],['cap','야구 모자',60],['flower','들꽃 화관',80],['ranger','탐험가 모자',90],['ribbon','커다란 리본',50]])
add('neck',[['bell','방울 목걸이',40],['bowtie','나비넥타이',50],['pearl','진주 목걸이',120],['scarf','체크 스카프',60],['medal','금메달',150],['lei','꽃 목걸이',50],['star','별 목걸이',90],['muffler','초록 목도리',60],['sailor','세일러 깃',80]])
add('back',[['hero','영웅 망토',150],['night','별무늬 망토',160],['king','임금님 망토',250],['leaf','숲 망토',140],['rainbow','무지개 날개',280],['angel','하얀 날개',260],['butterfly','나비 날개',240],['rain','노란 비옷',110],['space','우주 망토',200]])
// food: 먹이·재미·사랑이 얼마나 차는지
add('food',[['rice','고기 덮밥',12,'',{food:45}],['salmon','연어 스테이크',15,'',{food:50,love:6}],['fruit','과일 바구니',10,'',{food:28,fun:8}],['cake','딸기 케이크',14,'',{food:22,fun:20}],['cookie','쿠키 접시',6,'',{food:14,fun:10}],['ice','컵 아이스크림',8,'',{food:12,fun:18}],['melon','시원한 수박',7,'',{food:20,fun:6}],['pancake','팬케이크 탑',11,'',{food:32,fun:10}],['lunch','김밥 도시락',13,'',{food:40,love:10}]])
add('bed',[['cloud','구름 침대',180,'bed'],['princess','지붕 달린 침대',260,'bed'],['log','통나무 침대',150,'bed'],['moon','초승달 침대',220,'bed'],['sofa','빨간 소파',140,'bed'],['tent','별무늬 텐트',130,'left'],['tower','놀이 탑',160,'right'],['toybox','장난감 상자',80,'right'],['bear','커다란 곰인형',100,'left']])
add('deco',[['plant','키 큰 화분',60,'left'],['lamp','별 스탠드',80,'right'],['rug','무지개 러그',90,'rug'],['fish','어항',120,'right'],['piano','작은 피아노',240,'left'],['books','책장',110,'left'],['balloon','풍선 묶음',50,'right'],['light','크리스털 등',200,'hang'],['clock','벽시계',70,'wall']])
add('theme',[['castle','성 안의 방',400],['cabin','숲속 통나무집',350],['space_room','우주선 방',450],['sea','바닷속 유리집',450],['tree','나무 위의 집',380]])
add('help',[['day1','밥 주는 점원 하루',40,'',{days:1}],['day3','밥 주는 점원 사흘',100,'',{days:3}]])
const wears=['hat','neck','back'],spots=['bed','left','right','rug','hang','wall','theme']
globalThis.Items={kinds,all,wears,spots,GIFT:300,ADOPT:100,FUEL:10,of:id=>Object.hasOwn(all,id)?all[id]:null,
 img:id=>'img/item_'+id+'.webp'}
})()
