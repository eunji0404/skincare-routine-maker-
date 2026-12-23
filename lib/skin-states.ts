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

/**
 * 상태 하나를 눌렀을 때의 새 선택 목록.
 * 여러 개를 고를 수 있지만 "괜찮음"은 다른 상태와 함께 고를 수 없다.
 */
export function toggleSkinState(
  selected: SkinState[],
  state: SkinState,
): SkinState[] {
  if (selected.includes(state)) return selected.filter((s) => s !== state);
  if (state === "괜찮음") return ["괜찮음"];
  return [...selected.filter((s) => s !== "괜찮음"), state];
}
