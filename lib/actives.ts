import { addDays, daysBetween, formatDay } from "./date.ts";
import { conflictsOf } from "./rules.ts";
import { objectParticle } from "./understand.ts";

export const TIMES = [
  { key: "am", label: "아침" },
  { key: "pm", label: "저녁" },
] as const;
export type Time = (typeof TIMES)[number]["key"];

/** 제품을 한 번 쓴 기록 */
export type Use = {
  id: string;
  /** 2026-12-23 */
  date: string;
  time: Time;
  /** 화장대에서 뺀 제품이면 null */
  product_id: string | null;
  product_name: string;
  /** 쓸 때 들어 있던 액티브. 제품을 고치거나 빼도 기록은 그대로 남는다. */
  actives: string[];
};

/** 사용자가 정한 사용 간격 */
export type ActiveSetting = {
  active_name: string;
  min_interval_days: number;
  note: string;
  /** 사용자가 정하지 않아 앱이 제안한 시작 간격 (lib/start.ts). 저장하지 않는다. */
  suggested?: boolean;
};

export const MAX_INTERVAL_DAYS = 60;

export type ActiveStatus = {
  /**
   * used: 오늘 이미 썼다, rest: 쉬는 날, care: 살펴보고 써야 하는 날,
   * ok: 써도 되는 날, unset: 간격을 정하지 않아 알 수 없다
   */
  state: "used" | "rest" | "care" | "ok" | "unset";
  label: string;
  /** 왜 그런지 한두 문장 */
  reasons: string[];
  /** 마지막으로 쓴 날 (예: 어제). 없으면 null */
  lastUsed: string | null;
  /** 간격 때문에 쉬는 날이면 다시 쓸 수 있는 날 (예: 12월 30일). 아니면 null */
  next: string | null;
  /** 오늘까지 7일 동안 쓴 횟수 */
  weekCount: number;
  /** 근거로 삼은 조합 규칙의 출처 */
  sources: string[];
};

/**
 * 오늘 이 액티브를 어떻게 하면 좋은지 계산한다.
 * 간격은 사용자가 정한 값이나 시작 간격(lib/start.ts)을 쓰고, 조합은 lib/rules.ts 의 표만 쓴다.
 */
export function statusOf({
  active,
  uses,
  setting,
  medicine,
  today,
  time,
}: {
  active: string;
  /** 모든 액티브의 기록 */
  uses: Use[];
  setting: ActiveSetting | null;
  /** 약이 들어 있으면 앱이 쉬라고 하지 않고 확인하라고만 한다 */
  medicine: boolean;
  today: string;
  /** 아침이나 저녁 한때만 볼 때. 그러면 다른 때에 쓴 것은 나눠 쓴 것으로 본다. */
  time?: Time;
}): ActiveStatus {
  const past = uses.filter(({ date }) => date <= today);
  const mine = past.filter(({ actives }) => actives.includes(active));
  const last = mine.map(({ date }) => date).sort().at(-1) ?? null;
  const weekCount = mine.filter(({ date }) => daysBetween(date, today) < 7).length;

  const base = {
    lastUsed: last && dayAgo(last, today),
    next: null as string | null,
    weekCount,
    sources: [] as string[],
  };
  const reasons: string[] = [];

  let resting = false;
  const pace =
    setting &&
    `${intervalText(setting.min_interval_days)} ${setting.suggested ? "쓰기로 제안했어요" : "쓰기로 했어요"}.`;
  if (setting && last) {
    const next = addDays(last, setting.min_interval_days);
    resting = next > today;
    if (resting) base.next = formatDay(next);
    reasons.push(
      resting
        ? `${pace} 다음은 ${formatDay(next)}이에요.`
        : `${pace} 그 간격은 지났어요.`,
    );
  } else if (setting) {
    reasons.push(`${pace} 아직 쓴 기록은 없어요.`);
  }

  // 한 제품에 같이 들어 있는 액티브끼리는 따지지 않는다
  const others = past.filter(({ actives }) => !actives.includes(active));
  const clashes = conflictsOf(active).flatMap(({ other, apart, source }) => {
    const reach = apart === "day" ? 1 : 0;
    const date = others
      .filter(({ actives }) => actives.includes(other))
      .filter((use) => apart === "day" || !time || use.time === time)
      .map((use) => use.date)
      .sort()
      .at(-1);
    if (!date || daysBetween(date, today) > reach) return [];
    return [{ other, apart, source, when: dayAgo(date, today) }];
  });
  // 조합 때문에 쉬어야 하면 그 이유를 먼저 보여 준다
  const warnings = clashes.map(({ other, apart, when }) => {
    const used = `${when} ${other}${objectParticle(other)} 썼어요.`;
    return medicine
        ? `${used} 함께 써도 되는지 처방받은 곳이나 약국에 확인해 주세요.`
        : apart === "day"
          ? `${used} 겹치면 자극이 될 수 있어 오늘은 쉬는 걸 권해요.`
          : `${used} 겹치면 자극이 될 수 있어 아침과 저녁으로 나눠 쓰는 걸 권해요.`;
  });
  reasons.unshift(...warnings);
  base.sources = [...new Set(clashes.map(({ source }) => source))];

  if (last === today) {
    return { ...base, state: "used", label: "오늘 썼어요", reasons };
  }
  if (resting || (!medicine && clashes.some(({ apart }) => apart === "day"))) {
    return { ...base, state: "rest", label: "쉬는 날", reasons };
  }
  if (clashes.length > 0) {
    return { ...base, state: "care", label: "확인하고 쓰기", reasons };
  }
  if (!setting) {
    return {
      ...base,
      state: "unset",
      label: "간격 정하기",
      reasons: ["며칠마다 쓸지 정하면 쉬는 날을 알려 드려요."],
    };
  }
  return { ...base, state: "ok", label: "써도 되는 날", reasons };
}

export function intervalText(days: number): string {
  return days === 1 ? "매일" : `${days}일마다`;
}

export function dayAgo(date: string, today: string): string {
  const days = daysBetween(date, today);
  return days === 0 ? "오늘" : days === 1 ? "어제" : `${days}일 전`;
}
