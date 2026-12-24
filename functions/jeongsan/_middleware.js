// /jeongsan/* (3_현장경비앱) — 휴대폰 문자인증을 거친 기기만 (Rev02)
// 2026-12-24 앱 설치형: 설치 안내(install)는 내용이 없어 인증 없이 열고, 인증 화면은 앱 주소 안(/jeongsan/login)에서 보여 준다
import { gateFor } from "../api/gate/[[route]].js";
const LOGIN = "/jeongsan/login";
const gate = gateFor("jeongsan");
export const onRequest = async (ctx) => {
  const u = new URL(ctx.request.url), p = u.pathname.replace(/\/$/, "");
  if (p === LOGIN) {
    const r = await ctx.env.ASSETS.fetch(new URL("/gate/", u));
    return new Response(r.body, { status: r.status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
  }
  if (p === "/jeongsan/install" || p === "/jeongsan/install.html") return ctx.next();
  const r = await gate(ctx);
  const to = r.status === 302 && r.headers.get("location");
  if (to && to.startsWith("/gate/?")) return new Response(null, { status: 302, headers: { location: LOGIN + to.slice(6), "cache-control": "no-store" } });
  return r;
};
