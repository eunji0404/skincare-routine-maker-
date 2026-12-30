import type { SkinState } from "./skin-states.ts";

const SLUG: Record<SkinState, string> = {
  괜찮음: "good",
  건조: "dry",
  번들거림: "oily",
  예민: "red",
  트러블: "spot",
};

/** 두 상태를 합친 정지 구슬 파일 이름 (알파벳순) */
const COMBO_SLUGS = new Set([
  "dry-oily",
  "dry-red",
  "dry-spot",
  "oily-red",
  "oily-spot",
  "red-spot",
]);

/** 여러 상태를 골랐을 때의 기준 순서 (최대 2개를 합쳐서 보여 준다) */
export const ORB_ORDER: SkinState[] = ["예민", "트러블", "건조", "번들거림", "괜찮음"];

/** 고른 피부 상태에 맞는 정지 구슬 그림 경로. 아직 고르지 않았으면 null. */
export function orbImageOf(states: SkinState[]): string | null {
  const picked = ORB_ORDER.filter((state) => states.includes(state)).slice(0, 2);
  if (picked.length === 0) return null;
  if (picked.length === 2) {
    const pair = picked
      .map((state) => SLUG[state])
      .sort()
      .join("-");
    if (COMBO_SLUGS.has(pair)) return `/orbs/${pair}.webp`;
  }
  return `/orbs/${SLUG[picked[0]]}.webp`;
}
