import type { Use } from "./actives.ts";
import type { DailyLog } from "./daily-log.ts";
import { addDays } from "./date.ts";

/** 좋았던 아침이 이만큼은 모여야 조합을 보여 준다 */
export const MIN_GOOD_MORNINGS = 3;
/** 좋았던 아침 중 이 비율 이상에서 썼어야 "자주"로 친다 */
const OFTEN = 0.4;
const MAX_COMBOS = 3;

export type Combo = {
  products: { id: string | null; name: string }[];
  /** 전날 저녁에 이 조합을 쓴 좋았던 아침의 수 */
  good: number;
  /** 전날 저녁에 이 조합을 쓴, 보통이거나 별로였던 아침의 수 */
  other: number;
};

export type GoodDays = {
  /** 전날 저녁 기록이 있는 좋았던 아침의 수 */
  goodMornings: number;
  /** 전날 저녁 기록이 있는 보통이거나 별로였던 아침의 수 */
  otherMornings: number;
  combos: Combo[];
};

/**
 * 피부가 좋았던 아침의 전날 저녁에 자주 함께 쓴 제품 2~3개를 찾는다.
 *
 * 날짜를 세기만 하고 원인은 따지지 않는다. 늘 쓰는 제품만 나오지 않도록
 * 다른 날보다 좋았던 날에 더 자주 쓴 조합을 앞에 놓는다.
 */
export function goodDaysOf(logs: DailyLog[], uses: Use[]): GoodDays {
  const combos = new Map<string, Combo>();
  const count = { good: 0, other: 0 };

  for (const { date, morning } of logs) {
    if (!morning) continue;
    const night = addDays(date, -1);
    const evening = new Map(
      uses
        .filter((use) => use.date === night && use.time === "pm")
        .map((use) => [use.product_id ?? use.product_name, use]),
    );
    if (evening.size === 0) continue;
    const kind = morning === "good" ? "good" : "other";
    count[kind]++;
    for (const keys of groups([...evening.keys()].sort())) {
      const key = JSON.stringify(keys);
      const combo = combos.get(key) ?? {
        products: keys.map((k) => {
          const use = evening.get(k)!;
          return { id: use.product_id, name: use.product_name };
        }),
        good: 0,
        other: 0,
      };
      combo[kind]++;
      combos.set(key, combo);
    }
  }

  const result = { goodMornings: count.good, otherMornings: count.other };
  if (count.good < MIN_GOOD_MORNINGS) return { ...result, combos: [] };

  const lead = ({ good, other }: Combo) =>
    good / count.good - (count.other ? other / count.other : 0);
  const ranked = [...combos.values()]
    .filter(({ good }) => good >= 2 && good / count.good >= OFTEN)
    .sort(
      (a, b) =>
        lead(b) - lead(a) || b.good - a.good || b.products.length - a.products.length,
    );

  // 앞에 나온 조합과 두 개 이상 겹치거나, 새로운 제품이 없는 조합은 건너뛴다
  const picked: Combo[] = [];
  const keysOf = ({ products }: Combo) => products.map(({ id, name }) => id ?? name);
  for (const combo of ranked) {
    const keys = keysOf(combo);
    const shown = picked.map(keysOf);
    const overlaps = shown.some((other) => keys.filter((k) => other.includes(k)).length >= 2);
    const nothingNew = keys.every((k) => shown.flat().includes(k));
    if (!overlaps && !nothingNew) picked.push(combo);
    if (picked.length === MAX_COMBOS) break;
  }
  return { ...result, combos: picked };
}

/** 두 개씩, 세 개씩 묶는 모든 방법 */
function groups(keys: string[]): string[][] {
  return keys.flatMap((a, i) =>
    keys.slice(i + 1).flatMap((b, j) => [
      [a, b],
      ...keys.slice(i + j + 2).map((c) => [a, b, c]),
    ]),
  );
}

/** 뭔가 난 아침이 이만큼은 모여야 제품을 보여 준다 */
export const MIN_SYMPTOM_MORNINGS = 3;
/** 다른 아침보다 이만큼은 더 자주 나와야 한다. 거의 매일 쓰는 제품을 거른다. */
const MIN_LEAD = 0.3;
const MAX_PRODUCTS = 3;

export type SymptomDays = {
  /** 전날 기록이 있는 아침 중 뭔가 난 아침의 수 */
  withSymptoms: number;
  /** 전날 기록이 있는 아침 중 아무것도 나지 않은 아침의 수 */
  without: number;
  /** 뭔가 난 아침의 전날에 더 자주 쓴 제품 */
  products: { id: string | null; name: string; withSymptoms: number; without: number }[];
};

/**
 * 피부에 뭔가 난 아침의 전날에, 다른 날보다 더 자주 쓴 제품을 찾는다.
 *
 * 여기서도 세기만 하고 원인은 따지지 않는다. 늘 쓰는 제품은 어느 아침의 전날에나
 * 나오므로, 비교할 아침이 없으면 아무것도 보여 주지 않는다.
 */
export function symptomDaysOf(logs: DailyLog[], uses: Use[]): SymptomDays {
  const products = new Map<string, SymptomDays["products"][number]>();
  const count = { withSymptoms: 0, without: 0 };

  for (const { date, morning, symptoms } of logs) {
    if (!morning && symptoms.length === 0) continue;
    const before = addDays(date, -1);
    const used = new Map(
      uses
        .filter((use) => use.date === before)
        .map((use) => [use.product_id ?? use.product_name, use]),
    );
    if (used.size === 0) continue;
    const kind = symptoms.length > 0 ? "withSymptoms" : "without";
    count[kind]++;
    for (const [key, { product_id: id, product_name: name }] of used) {
      const product = products.get(key) ?? { id, name, withSymptoms: 0, without: 0 };
      product[kind]++;
      products.set(key, product);
    }
  }
  if (count.withSymptoms < MIN_SYMPTOM_MORNINGS || count.without === 0) {
    return { ...count, products: [] };
  }

  const lead = (product: SymptomDays["products"][number]) =>
    product.withSymptoms / count.withSymptoms - product.without / count.without;
  return {
    ...count,
    products: [...products.values()]
      .filter((product) => product.withSymptoms >= 2 && lead(product) >= MIN_LEAD)
      .sort((a, b) => lead(b) - lead(a))
      .slice(0, MAX_PRODUCTS),
  };
}
