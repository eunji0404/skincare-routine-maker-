import type { SkinState } from "./skin-states.ts";

/** 아침에 일어났을 때 피부가 어땠는지 */
export const MORNINGS = [
  { key: "good", label: "좋음" },
  { key: "normal", label: "보통" },
  { key: "bad", label: "별로" },
] as const;
export type Morning = (typeof MORNINGS)[number]["key"];

/** 하루에 한 줄 남기는 기록. 바른 제품은 Use(lib/actives.ts)에 따로 있다. */
export type DailyLog = {
  /** 2026-12-23 */
  date: string;
  /** 루틴을 고를 때의 피부 상태 */
  skin_states: SkinState[];
  /** 그날 아침 피부. 남기지 않았으면 null */
  morning: Morning | null;
};
