import type { SkinState } from "./skin-states.ts";

/** 하루에 한 줄 남기는 기록. 바른 제품은 Use(lib/actives.ts)에 따로 있다. */
export type DailyLog = {
  /** 2026-12-23 */
  date: string;
  /**
   * 그날 처음 고른 피부 상태. 전날 바른 제품에 대한 피드백으로 쓴다.
   * 저녁에 상태를 바꿔 추천받아도 덮어쓰지 않는다.
   */
  feedback: SkinState[];
  /** 루틴을 고를 때의 피부 상태 */
  skin_states: SkinState[];
};

/** 피드백을 좋음, 보통, 별로로 받던 때의 기록도 읽는다 */
export function readLog(
  row: Pick<DailyLog, "date"> & Partial<DailyLog> & { morning?: string | null },
): DailyLog {
  const feedback = row.feedback ?? [];
  return {
    date: row.date,
    feedback: feedback.length === 0 && row.morning === "good" ? ["괜찮음"] : feedback,
    skin_states: row.skin_states ?? [],
  };
}
