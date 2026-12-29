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
  return inOrder(states).map((state) => SKIN_WORDS[state].label).join(", ");
}

/** 한 번에 고를 수 있는 수. "괜찮음"은 늘 혼자다. */
export const MAX_STATES = 2;

/** 화면에서 온 값 중 피부 상태만 남긴다. 다음에 먼저 고른 것부터 빼도록 고른 순서를 지킨다. */
export function readStates(values: string[]): SkinState[] {
  return [...new Set(values)].flatMap((value) => SKIN_STATES.find((state) => state === value) ?? []);
}

/** 고른 순서와 상관없이 늘 같은 순서로 말하게 한다 */
export function inOrder(states: SkinState[]): SkinState[] {
  return SKIN_STATES.filter((state) => states.includes(state));
}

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
 * "괜찮음"은 다른 상태와 함께 고를 수 없고, 이미 두 개면 먼저 고른 것이 빠진다.
 */
export function toggleSkinState(
  selected: SkinState[],
  state: SkinState,
): SkinState[] {
  if (selected.includes(state)) return selected.filter((s) => s !== state);
  if (state === "괜찮음") return ["괜찮음"];
  const others = selected.filter((s) => s !== "괜찮음");
  return [...others.slice(1 - MAX_STATES), state];
}
