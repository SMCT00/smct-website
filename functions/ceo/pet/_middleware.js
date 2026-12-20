// 천지창조 휴대폰 화면: 대표님 문자인증(/ceo 문)을 지난 뒤 보안 머리글을 붙인다
export const onRequest=async ctx=>{
 const r=await ctx.next(),out=new Response(r.body,r)
 out.headers.set("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 out.headers.set("X-Content-Type-Options","nosniff")
 out.headers.set("Referrer-Policy","no-referrer")
 out.headers.set("X-Robots-Tag","noindex, nofollow")
 return out
}
