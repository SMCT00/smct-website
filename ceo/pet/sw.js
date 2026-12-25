self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
// 이 컴퓨터의 앱(주소가 /sw.js)에서만 화면 파일을 그대로 지나가게 한다. 홈페이지에서는 알림만 맡는다.
if(self.location.pathname==='/sw.js')self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===self.location.origin&&e.request.method==='GET'&&!u.pathname.startsWith('/api/'))e.respondWith(fetch(e.request))
})
// 휴대폰 알림: 동물의 안부와 부모에게 가는 알림. 받은 것은 반드시 띄운다.
const spot=v=>/^#[a-z]{0,12}$/.test(v||'')?v:''
self.addEventListener('push',e=>{
 let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(String(d.title||'천지창조').slice(0,40),{body:String(d.body||'').slice(0,200),tag:String(d.tag||'cheonji').slice(0,20),icon:'img/icon-192.png',badge:'img/icon-192.png',data:{url:spot(d.url)}}))
})
// 알림을 누르면 열려 있는 앱을 앞으로 가져오고, 없으면 새로 연다.
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const go=spot(e.notification.data?.url),scope=self.registration.scope
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  const open=list.find(c=>c.url.startsWith(scope))
  if(!open)return self.clients.openWindow(scope+go)
  if(go)open.postMessage({go})
  return open.focus()
 }))
})
