import type { SkinState } from "./skin-states.ts";

/**
 * 평소 피부타입. 첫 로그인 뒤의 짧은 설문으로 정하고 내 계정에서 고친다.
 * 날마다 바뀌는 피부 상태(lib/skin-states.ts)와는 따로 둔다.
 */
export const SKIN_BASES = ["건성", "지성", "복합성", "수부지", "중성"] as const;
export type SkinBase = (typeof SKIN_BASES)[number];

export type SkinType = {
  base: SkinBase;
  /** 새 제품에 쉽게 따갑거나 붉어지는 편 */
  sensitive: boolean;
  /** 뾰루지가 잘 나는 편 */
  breakout: boolean;
};

/** 설문의 첫 질문에서 고르는 말과, 고른 뒤에 알려 주는 말 */
export const BASE_WORDS: Record<SkinBase, { answer: string; hint: string; care: string }> = {
  건성: {
    answer: "얼굴 전체가 당겨요",
    hint: "푸석하거나 각질이 보여요",
    care: "촉촉하고 쫀쫀한 제품을 먼저 골라 드릴게요.",
  },
  지성: {
    answer: "얼굴 전체가 번들거려요",
    hint: "당기는 느낌은 거의 없어요",
    care: "가볍고 산뜻한 제품을 먼저 골라 드릴게요.",
  },
  복합성: {
    answer: "이마와 코만 번들거려요",
    hint: "볼은 당기거나 보통이에요",
    care: "너무 무겁지도 가볍지도 않은 제품을 먼저 골라 드릴게요.",
  },
  수부지: {
    answer: "겉은 번들, 속은 당겨요",
    hint: "수분이 부족한 지성이에요",
    care: "촉촉한 토너에 가벼운 크림을 먼저 골라 드릴게요.",
  },
  중성: {
    answer: "편안해요",
    hint: "당기지도 번들거리지도 않아요",
    care: "그날 피부 상태에 맞춰 골라 드릴게요.",
  },
};

/** 저장된 값이나 화면에서 온 값을 확인한다. 피부타입이 아니면 null */
export function readSkinType(value: unknown): SkinType | null {
  if (typeof value !== "object" || value === null) return null;
  const { base, sensitive, breakout } = value as Record<string, unknown>;
  const known = SKIN_BASES.find((name) => name === base);
  if (!known || typeof sensitive !== "boolean" || typeof breakout !== "boolean") return null;
  return { base: known, sensitive, breakout };
}

/** "지성, 민감한 편" 같은 한 줄 */
export function skinTypeLabel({ base, sensitive, breakout }: SkinType): string {
  return [base, sensitive && "민감한 편", breakout && "뾰루지가 잘 나는 편"]
    .filter(Boolean)
    .join(", ");
}

const USUAL: Record<SkinBase, SkinState[]> = {
  건성: ["건조"],
  지성: ["번들거림"],
  복합성: ["건조", "번들거림"],
  수부지: ["건조", "번들거림"],
  중성: [],
};

/**
 * 오늘 신경 쓸 것. 불편한 데를 골랐으면 그것이 먼저이고, "좋음"만 골랐으면
 * 평소와 같은 날이니 피부타입에서 가져온다. 바르는 방법과 성분 근거를 고를 때 쓴다.
 *
 * 액티브를 쉴지는 이것으로 정하지 않는다. 민감한 편이라고 늘 쉬게 되면 안 된다.
 */
export function concernsOf(states: SkinState[], skin: SkinType | null): SkinState[] {
  if (!skin || !isUsualDay(states)) return states;
  const usual: SkinState[] = [
    ...USUAL[skin.base],
    ...(skin.sensitive ? (["예민"] as const) : []),
    ...(skin.breakout ? (["트러블"] as const) : []),
  ];
  return usual.length > 0 ? usual : states;
}

export function isUsualDay(states: SkinState[]): boolean {
  return states.every((state) => state === "괜찮음");
}
