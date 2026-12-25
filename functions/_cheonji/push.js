// 휴대폰 알림 보내기(Web Push). 라이브러리 없이 표준 암호만 쓴다.
// 내용은 받는 기기만 풀 수 있게 잠그고(RFC 8291), 우리가 보냈다는 표(RFC 8292)를 붙인다.
const te=new TextEncoder(),KEY='base/push',SUB='https://www.smct00.co.kr/pet/'
export const b64u=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
export const un64u=s=>Uint8Array.from(atob(String(s).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const cat=(...a)=>{const out=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){out.set(x,i);i+=x.length}return out}
// 알림을 대신 전해 주는 곳: 구글(크롬·삼성 인터넷), 애플, 모질라, 마이크로소프트만 받는다.
const HOSTS=/^(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/
// 화면이 보낸 알림 주소가 제대로 된 것인지 본다. 아니면 null.
export function subscription(sub){
 try{
  const u=new URL(sub.endpoint)
  if(u.protocol!=='https:'||u.port||u.username||u.password||!HOSTS.test(u.hostname)||u.href.length>1000)return null
  const p=un64u(sub.keys.p256dh),a=un64u(sub.keys.auth)
  if(p.length!==65||p[0]!==4||a.length!==16)return null
  return {endpoint:u.href,p256dh:b64u(p),auth:b64u(a)}
 }catch{return null}
}
const hkdf=async(salt,ikm,info,len)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),len*8))
// 내용 잠그기. pair와 salt는 시험할 때만 넣는다.
export async function seal(sub,text,{pair,salt}={}){
 const ua=un64u(sub.p256dh),auth=un64u(sub.auth),data=te.encode(text)
 if(data.length>3000)throw Error('알림이 너무 길어요')
 pair??=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
 salt??=crypto.getRandomValues(new Uint8Array(16))
 const as=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[])},pair.privateKey,256))
 const ikm=await hkdf(auth,shared,cat(te.encode('WebPush: info\0'),ua,as),32)
 const cek=await hkdf(salt,ikm,te.encode('Content-Encoding: aes128gcm\0'),16),nonce=await hkdf(salt,ikm,te.encode('Content-Encoding: nonce\0'),12)
 const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),cat(data,new Uint8Array([2]))))
 const head=new Uint8Array(21);head.set(salt);new DataView(head.buffer).setUint32(16,4096);head[20]=65
 return cat(head,as,body)
}
// 우리 서버의 알림 열쇠: 처음 한 번 만들어 서버 안에만 둔다. 화면에는 공개 열쇠만 준다.
async function vapid(env){
 let v=await env.store.get(KEY)
 if(!v){
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign'])
  const made={rev:1,pub:b64u(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))),jwk:await crypto.subtle.exportKey('jwk',pair.privateKey)}
  v=await env.store.compareAndSet(KEY,0,made)?made:await env.store.get(KEY)
 }
 return v
}
export const publicKey=async env=>(await vapid(env)).pub
export async function token(v,aud,t){
 const key=await crypto.subtle.importKey('jwk',v.jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const part=o=>b64u(te.encode(JSON.stringify(o))),head=part({typ:'JWT',alg:'ES256'})+'.'+part({aud,exp:Math.floor(t/1000)+43200,sub:SUB})
 return head+'.'+b64u(new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,te.encode(head))))
}
// 한 기기에 알림 하나를 보낸다. 돌려주는 것은 상태 번호: 201이면 받았고, 404·410이면 그 기기는 알림을 껐다.
export async function push(env,sub,payload,{ttl=3600,urgent=false}={}){
 const s=subscription({endpoint:sub.endpoint,keys:sub})
 if(!s)return 410
 const v=await vapid(env),body=await seal(s,JSON.stringify(payload))
 const r=await env.fetch(s.endpoint,{method:'POST',headers:{Authorization:'vapid t='+await token(v,new URL(s.endpoint).origin,env.now())+', k='+v.pub,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:String(ttl),Urgency:urgent?'high':'normal',...(env.cloud?{}:{'Content-Length':String(body.length)})},body,signal:AbortSignal.timeout(10000)})
 await r.body?.cancel?.()
 return r.status
}
