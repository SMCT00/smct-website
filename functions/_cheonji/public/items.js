// 아이템샵 물건 목록. 서버와 화면이 같은 표를 읽는다. 크레딧으로만 사고, 진짜 돈은 받지 않는다.
;(()=>{
const kinds={food:'간식',hat:'모자',neck:'목걸이·스카프',back:'망토·날개',bed:'침대·가구',deco:'방 꾸미기',home:'살림',toy:'장난감',gear:'자동차 부품',theme:'집 고치기',car:'자동차',song:'피아노 악보',help:'도우미'}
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
// 2027-01-02에 들어온 물건 143개. 이름표는 종류 머리글자로 시작한다.
add('hat',[["h_chef","요리사 모자",70],["h_beret","하늘색 베레모",80],["h_pirate","발바닥 해적 모자",130],["h_santa","산타 모자",90],["h_bunny","토끼 귀 머리띠",60],["h_kitty","고양이 귀 머리띠",60],
 ["h_astro","우주 헬멧",220],["h_fire","소방관 모자",120],["h_rose","분홍 꽃 챙 모자",90],["h_tiara","은빛 티아라",180],["h_ice","눈송이 얼음 왕관",240],["h_top","신사 모자",110],
 ["h_chick","병아리 모자",90],["h_frog","개구리 모자",90],["h_berry","딸기 모자",80],["h_pumpkin","호박 모자",80],["h_mush","버섯 모자",80],["h_lion","사자 갈기 모자",140],
 ["h_gat","검은 갓",150],["h_jokduri","비단 족두리",160],["h_laurel","월계관",130],["h_grad","졸업 모자",100],["h_phones","커다란 헤드폰",140],
 ["h_unicorn","유니콘 뿔 머리띠",170],["h_deer","사슴뿔 머리띠",100],["h_galaxy","은하수 머리띠",250]])
add('neck',[["n_dot","물방울 나비넥타이",50],["n_tux","정장 나비넥타이",60],["n_tie","줄무늬 넥타이",50],["n_heart","하트 목걸이",80],["n_shell","조개 목걸이",70],["n_silver","은방울 목걸이",60],
 ["n_blue","파란 보석 목걸이",180],["n_green","초록 보석 목걸이",180],["n_tag","뼈다귀 이름표",40],["n_snow","눈꽃 목도리",80],["n_rain","무지개 목도리",90],["n_red","빨간 반다나",50],
 ["n_yellow","노란 반다나",50],["n_lace","레이스 깃",90],["n_sun","해바라기 목걸이",70],["n_acorn","도토리 목걸이",50],["n_silverm","은메달",120],["n_moon","달 목걸이",90],
 ["n_hanbok","색동 깃과 고름",120],["n_norigae","노리개 목걸이",130],["n_gold","금빛 태양 목걸이",190],["n_wreath","솔방울 화환",80],["n_maple","단풍잎 목걸이",60],["n_pinkbow","커다란 분홍 리본",60],
 ["n_bluebow","커다란 파란 리본",60],["n_note","음표 목걸이",70],["n_compass","나침반 목걸이",100]])
add('back',[["c_starhero","별 영웅 망토",160],["c_mage","보라 마법사 망토",180],["c_knight","은빛 기사 망토",200],["c_santa","산타 망토",170],["c_snow","눈꽃 얼음 망토",210],["c_cherry","벚꽃 망토",180],
 ["c_sea","바다 물결 망토",180],["c_maple","단풍 망토",160],["c_phoenix","금빛 봉황 망토",290],["c_gdragon","초록 용 날개",290],["c_rdragon","빨간 용 날개",290],["c_fairy","투명한 요정 날개",260],
 ["c_omoth","주황 나비 날개",230],["c_pmoth","보라 나비 날개",230],["c_ladybug","무당벌레 날개",180],["c_dragonfly","잠자리 날개",200],["c_goldwing","금빛 천사 날개",300],["c_galaxy","은하수 날개",300],
 ["c_durumagi","색동 두루마기",220],["c_royal","푸른 왕의 옷",270],["c_blanket","체크 담요 망토",100],["c_turtle","거북 등딱지 가방",130],["c_rocket","로켓 가방",240],["c_peacock","공작 깃털 날개",280],
 ["c_owl","부엉이 날개",230],["c_seed","민들레 홀씨 날개",210],["c_rainbowcoat","무지개 비옷",140]])
add('food',[["f_bibimbap","비빔밥",14,"",{"food":48,"love":4}],["f_tteok","떡볶이",10,"",{"food":28,"fun":14}],["f_japchae","잡채",12,"",{"food":36,"love":6}],["f_bulgogi","불고기",16,"",{"food":52,"love":6}],["f_mandu","군만두",9,"",{"food":28,"fun":8}],["f_roll","계란말이",8,"",{"food":26,"love":4}],
 ["f_juk","호박죽",9,"",{"food":30,"love":6}],["f_tteokguk","떡국",13,"",{"food":42,"love":8}],["f_songpyeon","송편",9,"",{"food":18,"fun":12,"love":6}],["f_pizza","피자 한 조각",11,"",{"food":30,"fun":14}],["f_burger","햄버거",13,"",{"food":42,"fun":10}],["f_pasta","토마토 스파게티",13,"",{"food":42,"fun":8}],
 ["f_corn","옥수수 구이",7,"",{"food":22,"fun":6}],["f_goguma","군고구마",6,"",{"food":20,"love":5}],["f_bingsu","팥빙수",11,"",{"food":14,"fun":22}],["f_macaron","마카롱 탑",12,"",{"food":12,"fun":24}],["f_donut","도넛 접시",9,"",{"food":16,"fun":16}],["f_milk","딸기 우유",6,"",{"food":14,"fun":8}]])
add('bed',[["b_petal","꽃잎 침대",200,"bed"],["b_shell","조개껍데기 침대",240,"bed"],["b_car","자동차 침대",230,"bed"],["b_boat","배 침대",210,"bed"],["b_rocket","로켓 침대",250,"bed"],["b_hammock","해먹",170,"bed"],
 ["b_mush","버섯 집",190,"left"],["b_gsofa","초록 소파",140,"bed"],["b_igloo","이글루 집",200,"left"],["b_hanok","한옥 평상",260,"bed"],["b_horse","흔들 목마",150,"left"],["b_slide","미끄럼틀",170,"right"],
 ["b_swing","작은 그네",160,"left"],["b_balls","공 놀이장",180,"right"],["b_kitchen","부엌 놀이대",170,"right"],["b_rabbit","커다란 토끼 인형",100,"left"],["b_dino","커다란 공룡 인형",110,"right"],["b_whale","커다란 고래 인형",110,"left"]])
add('deco',[["d_sunflower","해바라기 화분",60,"left"],["d_cactus","선인장 화분",50,"right"],["d_cherry","벚꽃 나무 화분",130,"left"],["d_xmas","크리스마스 나무",180,"left"],["d_snowman","눈사람 장식",90,"right"],["d_globe","지구본",90,"right"],
 ["d_scope","망원경",140,"left"],["d_fire","벽난로",230,"left"],["d_fountain","작은 분수",200,"right"],["d_drum","북 세트",170,"right"],["d_guitar","기타",120,"left"],["d_phono","축음기",150,"right"],
 ["d_mlamp","버섯 조명",90,"right"],["d_moonlamp","달 조명",110,"left"],["d_robot","로봇 장난감",100,"right"],["d_castle","블록 성",120,"left"],["d_train","기차 장난감",110,"right"],["d_easel","이젤과 그림",100,"left"],
 ["d_cloudrug","구름 깔개",90,"rug"],["d_flowerug","꽃 깔개",90,"rug"],["d_starug","별 깔개",90,"rug"],["d_paper","종이 등",100,"hang"],["d_starmob","별 모빌",120,"hang"],["d_airmob","열기구 모빌",120,"hang"],
 ["d_bow","무지개 벽걸이",80,"wall"],["d_wreath","꽃 벽걸이",80,"wall"],["d_seapic","바다 그림 액자",100,"wall"]])
// 자동차: 진짜 차 값 10만 원을 1 크레딧으로 셈했다. r 높이/너비, seat 좌석을 가리는 선, lamp 뒷등 자리(가로·세로 %), eco 기름 쓰는 정도, zip 힘
add('car',[['car_light','노란 경차',150,'car',{r:.865,seat:.29,lamp:[12,47],eco:.7,zip:.9}],['car_small','하늘색 소형차',210,'car',{r:.85,seat:.28,lamp:[13,46],eco:.8,zip:.95}],['car_truck','파란 짐차',230,'car',{r:.885,seat:.3,lamp:[7,50],eco:1.2,zip:.85}],['car_mid','하얀 승용차',330,'car',{r:.758,seat:.23,lamp:[19,42],eco:1,zip:1.05}],['car_suv','초록 사륜구동차',450,'car',{r:.981,seat:.28,lamp:[9,43],eco:1.35,zip:1.05}],['car_ev','은빛 전기차',550,'car',{r:.694,seat:.24,lamp:[14,39],eco:.45,zip:1.25}],['car_lux','검은 고급차',950,'car',{r:.738,seat:.24,lamp:[7,50],eco:1.3,zip:1.2}],['car_sport','주황 스포츠카',1500,'car',{r:.629,seat:.23,lamp:[20,45],eco:1.5,zip:1.45}],['car_super','청록 슈퍼카',4000,'car',{r:.554,seat:.27,lamp:[27,46],eco:1.8,zip:1.7}]])
// 살림은 방을 둘러볼 때 놓는 자리에 들어간다. 부품은 어느 차에나 달린다(eco 기름, zip 힘, grip 차선 옮기는 힘).
add('home',[['t_white','하얀 변기',90,'toilet'],['t_gold','금빛 변기',400,'toilet'],['k_white','거울 세면대',110,'sink'],['k_wood','나무 세면대',50,'sink'],['r_silver','은빛 냉장고',180,'fridge'],['r_sky','하늘색 냉장고',200,'fridge'],['p_rice','전기밥솥',70,'cook'],['p_gama','가마솥과 아궁이',150,'cook'],['u_tub','거품 욕조',190,'tub']])
add('toy',[['y_house','이층 장난감 집',160,'toybox'],['y_disc','하늘색 원반',40,'toybox'],['y_feather','깃털 낚싯대',50,'toybox'],['y_bubble','비눗방울 막대',40,'toybox'],['y_rope','줄다리기 밧줄',40,'toybox'],['y_kite','노란 연',60,'toybox'],['y_jump','줄넘기',30,'toybox']])
add('gear',[['w_strong','튼튼한 바퀴',80,'tire',{eco:.9,grip:1.1}],['w_snow','눈길 바퀴',120,'tire',{grip:1.25}],['w_race','경주용 바퀴',200,'tire',{grip:1.45}],['e_small','은빛 엔진',120,'engine',{zip:.1}],['e_blue','파란 엔진',220,'engine',{zip:.2}],['e_gold','금빛 엔진',380,'engine',{zip:.35}]])
const redCar={id:'car_red',name:'빨간 지붕 열린 차',r:.783,seat:.295,lamp:[17,54],eco:1,zip:1}
// 피아노 악보: 가락은 game_piano.js에 같은 이름표로 있다.
add('song',[['s_birthday','생일 축하 노래 악보',30],['s_butter','나비야 악보',30],['s_jacques','자크 형제의 종소리 악보',30],['s_row','노를 저어라 악보',30],['s_yankee','양키 두들 악보',40],['s_saints','성자들의 행진 악보',40],['s_clementine','클레멘타인 악보',40],['s_susanna','오 수재너 악보',50],['s_oldlang','작별(올드 랭 사인) 악보',50],['s_silent','고요한 밤 악보',50],['s_home','즐거운 나의 집 악보',50],['s_cradle','브람스 자장가 악보',60],['s_green','그린슬리브즈 악보',60],['s_minuet','미뉴에트 사장조 악보',70],['s_spring','비발디 봄 악보',70],['s_largo','신세계 교향곡 라르고 악보',80],['s_swan','백조의 호수 악보',80]])
const wears=['hat','neck','back'],spots=['bed','left','right','rug','hang','wall','theme','toilet','sink','fridge','cook','tub','toybox']
// 먹고 싶은 간식: 사는 곳 시각 아침 9시부터 저녁 9시까지 세 시간마다, 절반쯤은 하나를 떠올린다.
// 서버와 화면이 같은 답을 내도록 아이와 날짜로만 정한다. 못 먹어도 나빠지는 것은 없다.
const foods=Object.values(all).filter(i=>i.kind==='food')
function crave(p,t,had){
 if(!p||p.passed||p.rest||p.sleeping||p.sulking||p.sitting||p.farewellAt!=null||p.food>=88)return null
 const d=new Date(t+(p.tz??540)*6e4),h=d.getUTCHours();if(h<9||h>20)return null
 const part=Math.floor((h-9)/3),slot=d.toISOString().slice(0,10)+'/'+part
 if(had?.[p.id]===slot)return null
 let n=2166136261;for(const c of p.id+slot)n=Math.imul(n^c.charCodeAt(0),16777619);n=Math.imul(n^n>>>15,2246822519)>>>0
 return n%100<50?{id:foods[(n>>>8)%foods.length].id,slot,late:((h-9)%3*60+d.getUTCMinutes())>=40}:null
}
globalThis.Items={crave,kinds,all,wears,spots,GIFT:300,ADOPT:100,FUEL:10,redCar,tune:(c,g={})=>{const a=all[g.tire]||{},b=all[g.engine]||{};return {...c,eco:c.eco*(a.eco||1),zip:c.zip+(b.zip||0),grip:a.grip||1}},car:id=>Object.hasOwn(all,id)&&all[id].kind==='car'?all[id]:redCar,of:id=>Object.hasOwn(all,id)?all[id]:null,
 img:id=>'img/'+(/^car_/.test(id)?id:/^s_/.test(id)?'sheet':'item_'+id)+'.webp'}
})()
