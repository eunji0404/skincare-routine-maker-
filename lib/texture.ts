import type { Category } from "./product.ts";
import { EMOLLIENT, frontIngredients, HUMECTANT, matches } from "./understand.ts";

/**
 * 후기를 찾지 못했을 때 제품 종류와 성분으로 발림감을 짐작한다.
 *
 * 성분표에는 함량이 없으니 대략의 값이다. 화면에는 "추정"으로 보여 주고,
 * 사용자가 써 본 느낌으로 고칠 수 있다. AI나 웹을 쓰지 않아서 한도와 상관없다.
 */

export type TextureScores = {
  viscosity: number | null;
  moisture: number | null;
  weight: number | null;
};

const UNKNOWN: TextureScores = { viscosity: null, moisture: null, weight: null };

/** 종류마다 흔한 발림감. 클렌징은 점수를 쓰지 않고, 기타는 종류가 너무 다양해 짐작하지 않는다. */
const USUAL: Partial<Record<Category, [viscosity: number, moisture: number, weight: number]>> = {
  토너: [1, 3, 1],
  세럼: [2, 3, 2],
  로션: [2, 3, 2],
  크림: [3, 3, 3],
  선크림: [3, 3, 3],
};

/** 적은 양으로도 물을 걸쭉하게 만드는 성분 */
const THICKENER = /카보머|잔탄검|셀룰로오스|carbomer|xanthan gum|cellulose/i;
/** 앞쪽에 있으면 빨리 날아가 산뜻하게 느껴진다. 세틸알코올 같은 지방 알코올은 아니다. */
const DRYING = /^(에탄올|에틸알코올|변성알코올|알코올|alcohol|alcohol denat\.?|ethanol)$/i;

const LIGHT_NAME = /(?<!엔)젤|라이트|산뜻|\bgel\b|\blight\b/i;
const RICH_NAME = /리치|고보습|쫀쫀|\brich\b/i;

export function guessTexture({
  name,
  category,
  ingredients,
  complete,
}: {
  name: string;
  category: Category | null;
  ingredients: string[];
  /** 성분표를 끝까지 읽었는지. 일부만 읽었으면 "없다"고 판단하지 않는다. */
  complete: boolean;
}): TextureScores {
  const usual = category && USUAL[category];
  if (!usual) return UNKNOWN;
  let [viscosity, moisture, weight] = usual;

  const front = frontIngredients(ingredients);
  const count = (pattern: RegExp) => front.filter((item) => matches(pattern, item)).length;
  const oils = count(EMOLLIENT);

  if (count(HUMECTANT) >= 2) moisture++;
  if (oils >= 2) {
    viscosity++;
    moisture++;
    weight++;
  }
  const watery = category === "토너" || category === "세럼";
  if (watery && ingredients.some((item) => matches(THICKENER, item))) viscosity++;
  if (count(DRYING) > 0) moisture--;

  // 유분이 적은 크림은 젤크림에 가깝다
  const oilFree = category === "크림" && complete && ingredients.length > 0 && oils < 2;
  if (oilFree || LIGHT_NAME.test(name)) {
    viscosity--;
    weight--;
  } else if (RICH_NAME.test(name)) {
    viscosity++;
    weight++;
  }

  const clamp = (score: number) => Math.min(5, Math.max(1, score));
  return { viscosity: clamp(viscosity), moisture: clamp(moisture), weight: clamp(weight) };
}
