// /acct/settle-doc?id= — 거래처 서류 보기(사업자등록증·계약서). 입장은 acct/_middleware.js 가 먼저 막는다 (2026-12-09)
export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!env.JSR2 || !/^[0-9a-f]{24}$/.test(id)) return new Response("번호 오류", { status: 400 });
  const o = await env.JSR2.get(`settle/docs/${id}`);
  if (!o) return new Response("<meta charset=utf-8><p style='font-family:sans-serif;padding:30px'>아직 홈페이지에 올라오지 않은 서류입니다. 사무실 PC가 켜져 있으면 몇 분 안에 올라옵니다.</p>", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  let name = (o.customMetadata || {}).name || "서류"; try { name = decodeURIComponent(name); } catch {}
  return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "application/octet-stream", "cache-control": "private, max-age=300",
    "content-disposition": "inline; filename*=UTF-8''" + encodeURIComponent(name), "x-content-type-options": "nosniff" } });
}
