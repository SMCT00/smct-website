// /acct/settle — 2_정산서앱 경리 보기. 화면 파일은 사무실 PC가 경리 권한 자료로 따로 올린 settle/acct.html (대표님 재무 자료 없음)
import { settleView } from "../ceo/settle.js";
export const onRequestGet = ({ env }) => settleView(env, "acct");
