// /acct/settle — 2_정산서앱 경리 보기. 화면 파일은 사무실 PC가 경리 권한 자료로 따로 올린 settle/acct.html (대표님 재무 자료 없음)
// 2026-12-09 대표님: 이민준 부장은 모두 볼 수 있음(대표판 화면, 역할 mgr) — 최종 결정 버튼은 이민규 대표만
import { settleView } from "../ceo/settle.js";
import { checkPass } from "../api/gate/[[route]].js";
export const onRequestGet = async ({ request, env }) => {
  const d = await checkPass(env, request, "acct");
  const nm = (d && d.staff && d.staff.name) || "";
  return settleView(env, nm === "이민준" ? "mgr" : "acct");
};
