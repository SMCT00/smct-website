// /api/jeongsan/* — 문자인증 휴대폰만 (Rev02 2026-12-06)
// · 대표님 PC 동기화(/sync, 전용 키)는 그대로 통과
// · 직원번호+비번 로그인(/login)·비번 바꾸기(/pin)는 막음 — 정산앱은 문자코드만으로 입장(대표님 답)
// · 경비앱 토큰은 그 휴대폰에 등록된 직원 것만 통과(남의 계정 사용 차단)
import { gateFor } from "../gate/[[route]].js";
export const onRequest = gateFor("jeongsan", { api: true, skip: ["/api/jeongsan/sync"], block: ["/api/jeongsan/login", "/api/jeongsan/pin"], ownToken: true });
