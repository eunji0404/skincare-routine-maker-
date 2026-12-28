import type { SkinState } from "./skin-states.ts";

/**
 * 평소 피부타입. 로그인한 뒤 직접 고르고 내 계정에서 고친다.
 * 날마다 바뀌는 피부 상태(lib/skin-states.ts)와는 따로 둔다.
 */
export const SKIN_BASES = ["건성", "지성", "복합성", "수부지"] as const;
export type SkinBase = (typeof SKIN_BASES)[number];

export const SENSITIVITIES = ["낮음", "보통", "높음"] as const;
export type Sensitivity = (typeof SENSITIVITIES)[number];

export type SkinType = { base: SkinBase; sensitivity: Sensitivity };

/** hint는 고를 때, care는 고른 뒤에 보여 주는 말 */
export const BASE_WORDS: Record<SkinBase, { hint: string; care: string }> = {
  건성: {
    hint: "얼굴 전체가 당겨요",
    care: "촉촉하고 쫀쫀한 제품을 먼저 골라 드릴게요.",
  },
  지성: {
    hint: "얼굴 전체가 번들거려요",
    care: "가볍고 산뜻한 제품을 먼저 골라 드릴게요.",
  },
  복합성: {
    hint: "이마와 코만 번들거려요",
    care: "너무 무겁지도 가볍지도 않은 제품을 먼저 골라 드릴게요.",
  },
  수부지: {
    hint: "겉은 번들거리고 속은 당겨요",
    care: "촉촉한 토너에 가벼운 크림을 먼저 골라 드릴게요.",
  },
};

export const SENSITIVITY_HINTS: Record<Sensitivity, string> = {
  낮음: "새 제품도 대부분 잘 맞아요",
  보통: "가끔 따갑거나 붉어져요",
  높음: "자주 따갑거나 붉어져요",
};

/** 저장된 값이나 화면에서 온 값을 확인한다. 피부타입이 아니면 null */
export function readSkinType(value: unknown): SkinType | null {
  if (typeof value !== "object" || value === null) return null;
  const saved = value as Record<string, unknown>;
  const base = SKIN_BASES.find((name) => name === saved.base);
  const sensitivity = SENSITIVITIES.find((level) => level === saved.sensitivity);
  return base && sensitivity ? { base, sensitivity } : null;
}

/** "지성, 민감도 높음" 같은 한 줄 */
export function skinTypeLabel({ base, sensitivity }: SkinType): string {
  return `${base}, 민감도 ${sensitivity}`;
}

const USUAL: Record<SkinBase, SkinState[]> = {
  건성: ["건조"],
  지성: ["번들거림"],
  복합성: ["건조", "번들거림"],
  수부지: ["건조", "번들거림"],
};

/**
 * 오늘 신경 쓸 것. 불편한 데를 골랐으면 그것이 먼저이고, "좋음"만 골랐으면
 * 평소와 같은 날이니 피부타입에서 가져온다. 바르는 방법과 성분 근거를 고를 때 쓴다.
 *
 * 액티브를 쉴지는 이것으로 정하지 않는다. 민감도가 높다고 늘 쉬게 되면 안 된다.
 */
export function concernsOf(states: SkinState[], skin: SkinType | null): SkinState[] {
  if (!skin || !isUsualDay(states)) return states;
  return [...USUAL[skin.base], ...(skin.sensitivity === "높음" ? (["예민"] as const) : [])];
}

export function isUsualDay(states: SkinState[]): boolean {
  return states.every((state) => state === "괜찮음");
}
