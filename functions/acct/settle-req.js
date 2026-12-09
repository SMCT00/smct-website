// /acct/settle-req — 경리 보기 우체통. 요청에 who:"acct"가 붙고, 사무실 PC는 이것을 '경리' 권한으로만 처리한다(화면이 보낸 역할 값은 무시)
import { reqGet, reqPost } from "../ceo/settle-req.js";
export const onRequestGet = ({ request, env }) => reqGet(request, env, "acct");
export const onRequestPost = ({ request, env }) => reqPost(request, env, "acct");
