// 천지창조 대표님 자리의 주소(/mypet/). /ceo/ 밑에 두면 휴대폰에 깔린 슈퍼앱이 주소를 가로채서 따로 둔다.
// 문은 슈퍼앱과 똑같이 대표님 문자인증이고, 파일은 ceo/pet 것을 그대로 쓴다.
import {gateFor} from "../api/gate/[[route]].js"
import {onRequest as guard} from "../ceo/pet/_middleware.js"
const gate=gateFor("ceo")
const file=async({request:r,env})=>{
 const u=new URL(r.url)
 if(u.pathname==="/mypet")return new Response(null,{status:302,headers:{Location:"/mypet/"+u.search}})
 const f=await env.ASSETS.fetch(new Request(new URL("/ceo/pet/"+u.pathname.slice(7),u.origin),{method:r.method==="HEAD"?"HEAD":"GET",headers:r.headers}))
 if(!u.pathname.endsWith("/manifest.webmanifest")||r.method==="HEAD"||f.status!==200)return f
 return new Response((await f.text()).replaceAll("/ceo/pet/","/mypet/"),{headers:{"Content-Type":"application/manifest+json","Cache-Control":"no-cache"}})
}
export const onRequest=ctx=>["GET","HEAD"].includes(ctx.request.method)?gate({...ctx,request:ctx.request,env:ctx.env,next:()=>guard({next:()=>file(ctx)})}):new Response(null,{status:405})
