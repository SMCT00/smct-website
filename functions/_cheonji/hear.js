// 말 듣기: 소리를 우리 서버 안에서 글자로 바꾼다. 소리도 글자도 저장하지 않고, 구글로 보내지 않는다.
export const HEAR_MAX=700000,DAY=8400,EACH=3000
// 조용할 때 받아쓰기가 지어내는 말은 버린다.
const ghost=/^(시청해\s*주셔서\s*감사합니다|구독과?\s*좋아요.*|구독.{0,12}부탁.*|다음\s*영상에서.*|한글\s*자막.*|자막\s*(제공|제작|by).*|MBC\s*뉴스.*|KBS\s*뉴스.*|이\s*시각\s*세계.*|감사합니다\.?\s*시청.*)[.!\s]*$/i
export const clean=t=>{
 const s=String(t||'').replace(/\s+/g,' ').trim().slice(0,500)
 return ghost.test(s)||!/[\p{L}\p{N}]/u.test(s)||/(.{2,12}?)(\s*\1){6,}/u.test(s)?'':s
}
export async function hear(ai,db,who,audio,now){
 if(!ai)throw 503
 if(typeof audio!=='string'||audio.length>HEAR_MAX||!/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(audio))throw 400
 const sec=Math.ceil((audio.length*3/4-44)/32000)
 if(sec<1||sec>16)throw 400
 // 무료 한도 안에서만: 하루 모두 합쳐 140분, 한 집에 50분.
 const day='hear:'+new Date(now).toISOString().slice(0,10)+':',take=(k,max)=>db.prepare('INSERT INTO pet_meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=v+excluded.v WHERE v+excluded.v<=? RETURNING v').bind(day+k,sec,max).first()
 await db.prepare("DELETE FROM pet_meta WHERE k LIKE 'hear:%' AND k NOT LIKE ?").bind(day+'%').run()
 if(!await take(who,EACH)||!await take('all',DAY))throw 429
 const r=await ai.run('@cf/openai/whisper-large-v3-turbo',{audio,task:'transcribe',language:'ko',vad_filter:true,condition_on_previous_text:false})
 return clean(r?.text)
}
