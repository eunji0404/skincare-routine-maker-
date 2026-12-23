import { daysBetween } from "./date.ts";

/** 이 날수 안으로 남으면 곧 끝난다고 알려 준다 */
const SOON_DAYS = 30;

export type Expiry = {
  /** 지났으면 루틴 추천에서 뺀다 */
  state: "ok" | "soon" | "expired";
  /** 화면에 보여 줄 말 (예: 12일 남음) */
  label: string;
};

/** 유통기한 당일까지는 쓸 수 있는 것으로 본다. 유통기한을 모르면 null */
export function expiryOf(expiresOn: string | null, today: string): Expiry | null {
  if (!expiresOn) return null;
  const left = daysBetween(today, expiresOn);
  if (left < 0) return { state: "expired", label: "기한 지남" };
  return {
    state: left <= SOON_DAYS ? "soon" : "ok",
    label: left === 0 ? "오늘까지" : `${left}일 남음`,
  };
}
