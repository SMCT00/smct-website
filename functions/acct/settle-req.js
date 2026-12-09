// /acct/settle-req — 경리 보기 우체통. 요청에 who:"acct"가 붙고, 사무실 PC는 이것을 '경리' 권한으로만 처리한다(화면이 보낸 역할 값은 무시)
import { reqGet, reqPost } from "../ceo/settle-req.js";
import { checkPass } from "../api/gate/[[route]].js";
export const onRequestGet = ({ request, env }) => reqGet(request, env, "acct");
// 2026-12-09 마감 보고 승인란: 누가 눌렀는지 = 이 기기를 휴대폰 인증한 직원 이름(화면이 보낸 값은 쓰지 않음)
export const onRequestPost = async ({ request, env }) => {
  const d = await checkPass(env, request, "acct");
  return reqPost(request, env, "acct", (d && d.staff && d.staff.name) || "");
};
