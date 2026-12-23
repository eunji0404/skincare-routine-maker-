/** 사용자가 직접 고르는 오늘 피부 상태 */
export const SKIN_STATES = [
  "건조",
  "번들거림",
  "예민",
  "트러블",
  "괜찮음",
] as const;

export type SkinState = (typeof SKIN_STATES)[number];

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
