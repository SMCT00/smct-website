// /ceo/* (슈퍼앱 대표 전용 설치·로그인) — 대표님 휴대폰 문자인증을 거친 기기만
import { gateFor } from "../api/gate/[[route]].js";
export const onRequest = gateFor("ceo");
