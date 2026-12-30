/** 사용자가 직접 고르는 오늘 피부 상태 */
export const SKIN_STATES = [
  "괜찮음",
  "건조",
  "번들거림",
  "예민",
  "트러블",
] as const;

export type SkinState = (typeof SKIN_STATES)[number];

/** 화면에 보여 주는 말. short는 달력 칸처럼 좁은 곳에 쓴다. */
export const SKIN_WORDS: Record<SkinState, { label: string; hint: string; short: string }> = {
  괜찮음: { label: "좋음", hint: "평소와 같거나 더 좋아요", short: "좋음" },
  건조: { label: "당김·건조", hint: "당기거나 푸석해요", short: "건조" },
  번들거림: { label: "번들거림", hint: "유분이 많이 올라와요", short: "번들" },
  예민: { label: "붉음·따가움", hint: "평소보다 예민해요", short: "예민" },
  트러블: { label: "뾰루지", hint: "뭔가 났어요", short: "뾰루지" },
};

export function labelsOf(states: SkinState[]): string {
  return states.map((state) => SKIN_WORDS[state].label).join(", ");
}

/** 한 번에 고를 수 있는 수. "괜찮음"은 늘 혼자다. */
export const MAX_STATES = 2;
/** 두 개를 고른 채 하나를 더 눌렀을 때의 안내 */
export const FULL_NOTICE = "최대 2개까지예요. 고른 것을 다시 누르면 꺼져요.";

/** 저장하거나 추천하기 전에 확인한다. 문제가 있으면 안내 문구 */
export function problemOf(states: SkinState[]): string | null {
  if (states.length > MAX_STATES) return "오늘 피부 상태는 두 개까지 골라 주세요.";
  if (states.length > 1 && states.includes("괜찮음")) {
    return `"${SKIN_WORDS.괜찮음.label}"은 다른 상태와 함께 고를 수 없어요.`;
  }
  return null;
}

/**
 * 상태 하나를 눌렀을 때의 새 선택 목록.
 * "괜찮음"은 다른 상태와 함께 고를 수 없다. 이미 두 개면 "괜찮음"도 포함해
 * 다른 것은 눌리지 않고 그대로 돌려준다. 고른 것을 다시 누르면 꺼진다.
 */
export function toggleSkinState(
  selected: SkinState[],
  state: SkinState,
): SkinState[] {
  if (selected.includes(state)) return selected.filter((s) => s !== state);
  if (selected.length >= MAX_STATES) return selected;
  if (state === "괜찮음") return ["괜찮음"];
  return [...selected.filter((s) => s !== "괜찮음"), state];
}
