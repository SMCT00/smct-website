// 어른 확인: 주인이 어른으로 초대한 사람만, 스스로 정한 비밀번호를 맞혀야 열린다.
import code from './grown.js'
const MIN=60000,LOCK=30*MIN,DAY=86400000
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const mark=async(salt,pin)=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+pin)))
const view=(p,t)=>({set:!!p?.mark,wait:p?.until>t?Math.ceil((p.until-t)/MIN):0,reset:p?.reset?Math.max(0,Math.ceil((p.reset+DAY-t)/3600000)):undefined})
// 비밀번호는 알아볼 수 없게 바꾼 값만 둔다. 다섯 번 틀리면 30분 쉬고, 잊으면 하루 뒤에 새로 정한다.
export async function party(b,{s,change,device,t,check,tell}){
 const now=s.party
 if(b.op==='look')return view(now,t)
 if(b.op==='forgot'){
  check(now?.mark,409,'아직 정한 비밀번호가 없어요.')
  if(!now.reset){await change(x=>{x.party={...x.party,reset:t}});tell('어른 놀이 비밀번호를 새로 정하겠다고 했어요. 하루 뒤에 바꿀 수 있어요. 어른이 한 일이 아니면 지금 비밀번호로 한 번 열어 주세요. 그러면 취소돼요.')}
  return view({...now,reset:now.reset||t},t)
 }
 check(b.op==='set'||b.op==='open',400,'입력 내용을 확인해 주세요.')
 check(typeof b.pin==='string'&&/^\d{4}$/.test(b.pin),400,'숫자 네 자리를 적어 주세요.')
 if(b.op==='set'){
  check(b.agree===true,400,'만 19세 이상인지 확인해 주세요.')
  check(!/^(\d)\1{3}$|^1234$/.test(b.pin),400,'너무 쉬운 번호예요. 다른 번호로 정해 주세요.')
  const salt=crypto.randomUUID(),m=await mark(salt,b.pin)
  await change(x=>{
   check(!x.party?.mark||x.party.reset&&t>=x.party.reset+DAY,409,'이미 정한 비밀번호가 있어요.')
   x.party={salt,mark:m,at:t,open:{[device]:t+MIN}}
  })
  tell('어른 놀이 비밀번호를 정했어요. 어른이 한 일이 아니면 가족에게 확인해 주세요.')
  return {ok:true}
 }
 check(now?.mark,409,'비밀번호를 먼저 정해 주세요.')
 const m=await mark(now.salt,b.pin);let ok,left=0,held
 // 틀린 횟수는 답을 거절하기 전에 먼저 적어 둔다.
 await change(x=>{
  const p=x.party;held=p.until>t;ok=false;if(held)return
  ok=p.mark===m
  if(ok){delete p.n;delete p.until;delete p.reset;p.open={[device]:t+MIN};return}
  p.n=(p.n||0)+1;left=5-p.n
  if(left<=0){p.until=t+LOCK;delete p.n}
 })
 check(!held,429,'여러 번 틀려서 잠깐 쉬고 있어요. 조금 뒤에 다시 해 주세요.')
 check(ok,403,left>0?'번호가 달라요. '+left+'번 더 해 볼 수 있어요.':'다섯 번 틀려서 30분 동안 쉬어요.')
 return {ok:true}
}
// 비밀번호를 맞힌 그 기기에서 1분 안에만 놀이를 내려받는다.
export const game=(s,device,t)=>s.party?.open?.[device]>t?code:''
