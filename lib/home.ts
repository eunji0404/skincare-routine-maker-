import { dayAgo, type Time, type Use } from "./actives.ts";
import type { BoardItem } from "./board.ts";
import type { Product } from "./product.ts";
import { focusOf, reasonOf, stepsOf, type RoutinePlan } from "./routine.ts";
import type { SkinState } from "./skin-states.ts";
import type { SkinType } from "./skin-type.ts";
import { dailyActivesOf, isMedicine } from "./understand.ts";

/** 홈 화면의 액티브 한 줄 */
export type HomeRow = {
  name: string;
  href: string;
  /** 그림으로 보여 줄 제품. 화장대에서 뺐으면 null */
  product: Product | null;
  medicine: boolean;
  detail: string;
  badge: string;
  /** now: 지금 바를 것, care: 살펴볼 것, quiet: 나머지 */
  tone: "now" | "care" | "quiet";
};

export type Home = { title: [string, string]; why: string; rows: HomeRow[] };

/**
 * 홈 화면의 제목과 액티브 목록. 오늘의 조합과 같은 규칙(lib/routine.ts)으로 짠
 * 루틴을 그대로 말로 옮기기만 하고, 여기서 새로 정하지 않는다.
 */
export function homeOf({
  board,
  products,
  uses,
  plans,
  states,
  skin,
  today,
  time,
}: {
  board: BoardItem[];
  products: Product[];
  uses: Use[];
  /** 지금 루틴과 그다음 루틴. 피부 상태를 아직 고르지 않았으면 비어 있다. */
  plans: RoutinePlan[];
  states: SkinState[];
  skin: SkinType | null;
  today: string;
  time: Time;
}): Home {
  const slots = plans.map((plan) => ({
    label: `${plan.date === today ? "오늘" : "내일"} ${plan.time === "am" ? "아침" : "저녁"}`,
    plan,
    steps: stepsOf(plan, plan.picks, states, skin),
  }));
  const slotWith = (has: (product: Product) => boolean) =>
    slots.findIndex(({ steps }) => steps.some(({ product }) => has(product)));
  const sensitive = states.includes("예민");
  const resting = sensitive ? "쉬는 날" : "이번엔 쉬기";

  const rows = board.map(({ active, products, medicine, status }): HomeRow => {
    const base = {
      name: active,
      href: `/actives/${encodeURIComponent(active)}`,
      product: products[0] ?? null,
      medicine,
      detail: status.lastUsed
        ? `마지막 ${status.lastUsed}${status.next ? `, 다음 ${status.next}` : ""}`
        : "아직 기록 없음",
    };
    const plain: HomeRow = {
      ...base,
      badge: status.label,
      tone: status.state === "care" ? "care" : "quiet",
    };
    // 약은 언제 쓸지 앱이 정하지 않으므로 기록판의 말만 보여 준다
    if (medicine || slots.length === 0 || status.state === "used") return plain;
    const slot = slotWith(({ actives }) => actives.includes(active));
    if (slot >= 0) return { ...base, badge: slots[slot].label, tone: slot === 0 ? "now" : "quiet" };
    if (status.state !== "ok") return plain;
    return { ...base, badge: resting, tone: "quiet" };
  });

  const cosmetics = products.filter((product) => !isMedicine(product));
  const daily = new Map<string, Product[]>();
  for (const product of cosmetics) {
    if (product.category === "클렌징") continue;
    for (const name of dailyActivesOf(product)) {
      daily.set(name, [...(daily.get(name) ?? []), product]);
    }
  }
  for (const [name, owned] of daily) {
    const isOwned = ({ id }: Product) => owned.some((product) => product.id === id);
    const slot = slotWith(isOwned);
    const last = uses
      .filter(({ date, product_id }) => date <= today && owned.some(({ id }) => id === product_id))
      .map(({ date }) => date)
      .sort()
      .at(-1);
    const shown = slots[Math.max(slot, 0)]?.steps.find(({ product }) => isOwned(product));
    const product = shown?.product ?? owned[0];
    rows.push({
      name,
      href: `/vanity/${product.id}`,
      product,
      medicine: false,
      detail: last ? `마지막 ${dayAgo(last, today)}` : "아직 기록 없음",
      badge:
        slot >= 0 ? slots[slot].label : slots.length === 0 ? "매일 쓰는 액티브" : resting,
      tone: slot === 0 ? "now" : "quiet",
    });
  }
  // 지금 바를 것을 맨 위에 놓는다
  rows.sort((a, b) => Number(b.tone === "now") - Number(a.tone === "now"));

  return { ...headline(), rows };

  function headline(): Pick<Home, "title" | "why"> {
    if (rows.length === 0) {
      return {
        title: ["내 액티브부터", "등록해 볼까요?"],
        why: "레티놀, 비타민C, 나이아신아마이드처럼 신경 써서 쓰는 성분이에요.",
      };
    }
    if (slots.length === 0) {
      return {
        title: ["오늘 피부", "어때요?"],
        why: "고르면 지금 쓸 액티브를 알려 드려요. 두 개까지 고를 수 있어요.",
      };
    }
    const { plan, steps, label } = slots[0];
    const focus = focusOf(plan, steps, states);
    const why = reasonOf(plan, steps, states, skin, []);
    if (plan.medicines.length > 0) return { title: [focus.name, "쓰는 날이에요"], why: focus.line };
    if (plan.actives.length > 0) return { title: [`${label}은`, `${focus.name} 차례예요`], why };
    if (sensitive) {
      return {
        title: ["오늘은 액티브를", "쉬어 가요"],
        why: products.some(isMedicine)
          ? "예민한 날이라 쉬는 걸 권해요. 약은 앱이 정하지 않으니 처방받은 곳이나 약국의 안내를 따라 주세요."
          : "예민한 날이라 보습만 하고 쉬는 걸 권해요.",
      };
    }
    const done = uses.some(
      (use) =>
        use.date === today &&
        use.time === time &&
        use.actives.length > 0 &&
        cosmetics.some(({ id, category }) => id === use.product_id && category !== "클렌징"),
    );
    if (done) return { title: [`${label}에 쓸 액티브는`, "다 발랐어요"], why: "나머지는 오늘의 조합에서 볼 수 있어요." };
    if (steps.some(({ product }) => dailyActivesOf(product).length > 0)) {
      return { title: [`${label}은`, `${focus.name}만 발라요`], why };
    }
    return { title: [`${label}은`, "액티브를 쉬어요"], why };
  }
}
