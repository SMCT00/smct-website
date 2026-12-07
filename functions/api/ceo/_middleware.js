// /api/ceo/* — 대표님 휴대폰 문자인증을 거친 기기만
import { gateFor } from "../gate/[[route]].js";
export const onRequest = gateFor("ceo", { api: true });
