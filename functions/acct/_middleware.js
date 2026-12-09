// /acct/* — 2_정산서앱 경리 보기 (2026-12-09 대표님 지시). 직원명단 전권(full) 직원 휴대폰 + 대표님 코드로 인증한 기기만
import { gateFor } from "../api/gate/[[route]].js";
export const onRequest = gateFor("acct");
