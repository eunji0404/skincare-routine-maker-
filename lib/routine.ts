import { statusOf, type ActiveSetting, type Time, type Use } from "./actives.ts";
import { addDays } from "./date.ts";
import { expiryOf } from "./expiry.ts";
import { factsFor } from "./ingredients.ts";
import { textureOf, type Category, type Product } from "./product.ts";
import { conflictsOf } from "./rules.ts";
import { inOrder, type SkinState } from "./skin-states.ts";
import { concernsOf, isUsualDay, type Sensitivity, type SkinBase, type SkinType } from "./skin-type.ts";
import { settingFor } from "./start.ts";
import {
  ACTIVE_NAMES,
  activeIngredients,
  dailyActivesOf,
  isMedicine,
  objectParticle,
  subjectParticle,
  understand,
} from "./understand.ts";

/**
 * 오늘의 루틴을 짜는 규칙.
 *
 * 액티브를 먼저 정하고, 토너와 세럼과 크림은 그 액티브를 받쳐 주게 고른다.
 * 액티브를 쓰는 저녁에는 촉촉하고 순한 쪽으로, 매일 쓰는 액티브(나이아신아마이드)는
 * 세럼 자리에서 먼저 고른다. 약은 언제 쓸지 정하지 않고, 사용자가 적어 둔 간격으로
 * 쓰는 날을 셈해 나머지를 그날에 맞춘다.
 *
 * 무엇을 빼야 하는지(쉬는 액티브, 겹치면 안 되는 조합, 유통기한, 약)와
 * 피부 상태에 맞는 후보는 모두 여기서 정한다. AI(lib/routine-ai.ts)는 이 후보
 * 안에서만 고르고 이유를 쓴다. AI를 못 쓰면 가장 잘 맞는 후보로 완성한다.
 */

/** 액티브가 아닌 제품을 하나씩 고르는 자리 */
export const PLACES = ["토너", "세럼", "보습"] as const;
export type Place = (typeof PLACES)[number];
export type Picks = Record<Place, string | null>;

const PLACE_CATEGORIES: Record<Place, Category[]> = {
  토너: ["토너"],
  세럼: ["세럼"],
  보습: ["로션", "크림"],
};

/** 바르는 순서 */
const ORDER: Category[] = ["토너", "세럼", "기타", "로션", "크림", "선크림"];

type Texture = { viscosity: number; moisture: number; weight: number };
const texture = (viscosity: number, moisture: number, weight: number): Texture => ({
  viscosity,
  moisture,
  weight,
});

/** 피부 상태마다 어울리는 발림감. early는 토너와 세럼, late는 로션과 크림 */
const TARGETS: Record<SkinState, { early: Texture; late: Texture }> = {
  건조: { early: texture(4.5, 5, 3), late: texture(4, 5, 5) },
  번들거림: { early: texture(1, 2, 1), late: texture(2, 2, 1) },
  예민: { early: texture(3, 4, 2), late: texture(3, 4, 3) },
  트러블: { early: texture(2, 3, 1), late: texture(2, 3, 2) },
  괜찮음: { early: texture(3, 3, 2), late: texture(3, 3, 3) },
};
/** 속은 건조하고 겉은 번들거리면 평균 대신 쫀쫀한 토너 + 가벼운 크림 */
const DRY_AND_OILY = { early: texture(4.5, 5, 2), late: texture(2, 3, 1) };

/** 피부타입마다 평소에 어울리는 발림감 */
const TYPE_TARGETS: Record<SkinBase, { early: Texture; late: Texture }> = {
  건성: TARGETS.건조,
  지성: TARGETS.번들거림,
  복합성: { early: texture(3, 4, 2), late: texture(2.5, 3, 2) },
  수부지: DRY_AND_OILY,
};
/** 민감도에 따라 예민한 날의 발림감 쪽으로 옮기는 정도 */
const SENSITIVE_SHARE: Record<Sensitivity, number> = { 낮음: 0, 보통: 0.15, 높음: 0.35 };
/** 불편한 데를 고른 날에는 피부타입을 이만큼만 섞는다. 그날의 상태가 먼저다. */
const TYPE_SHARE = 0.25;

/** 점수를 모르는 항목은 이만큼 어긋난 것으로 본다 */
const UNKNOWN_GAP = 1.5;
/** 가장 잘 맞는 제품보다 이만큼까지 덜 맞는 제품은 후보로 남긴다 */
const CLOSE_ENOUGH = 0.7;
/** 세럼은 이보다 어긋나면 바르지 않는다 */
const SERUM_LIMIT = 1.6;
/** 매일 쓰는 액티브가 든 세럼은 발림감이 이만큼 덜 맞아도 같은 것으로 본다 */
const DAILY_BONUS = 0.7;
/**
 * 쓴 날 피부가 당기기 쉬운 액티브. 이날은 받쳐 주는 제품을 한 단계 더 촉촉하게 고른다.
 * 각질 제거 뒤 보습: https://health.clevelandclinic.org/5-ways-to-exfoliate-your-skin-without-irritation
 * 나이아신아마이드 등이 든 보습제를 함께 바르면 트레티노인 자극이 덜했다는 연구: PMID 17121065
 */
const DRYING = ["레티노이드", "AHA", "BHA", "벤조일퍼옥사이드"];

export type RoutineInput = {
  products: Product[];
  uses: Use[];
  settings: ActiveSetting[];
  states: SkinState[];
  /** 평소 피부타입. 모르면 null이고, 그날 상태로만 고른다. */
  skin: SkinType | null;
  /** 저녁 세안에 쓴 클렌징 제품의 id */
  cleanserIds: string[];
  waterOnly: boolean;
  today: string;
  /** 지금이 아침인지 저녁인지 */
  now: Time;
};

export type Resting = { active: string; reason: string };

export type RoutinePlan = {
  date: string;
  time: Time;
  /** 이때 바를 액티브 제품 */
  actives: Product[];
  /** 사용자가 적어 둔 간격으로 이때 쓰는 약. 바르는 순서에는 넣지 않는다. */
  medicines: Product[];
  /** 자리마다 고를 수 있는 제품. 잘 맞는 것부터 */
  candidates: Record<Place, Product[]>;
  /** 규칙만으로 고른 제품 */
  picks: Picks;
  sunscreen: Product | null;
  resting: Resting[];
  notes: string[];
};

export type RoutineStep = {
  product: Product;
  /** 바르는 방법. 특별한 게 없으면 null */
  how: string | null;
};

/** 지금 바를 루틴과 그다음 루틴을 짠다. 저녁이면 오늘 저녁과 내일 아침이다. */
export function planRoutines(input: RoutineInput): RoutinePlan[] {
  const { today, now, products, cleanserIds } = input;
  const slots =
    now === "am"
      ? ([[today, "am"], [today, "pm"]] as const)
      : ([[today, "pm"], [addDays(today, 1), "am"]] as const);

  // 앞에서 고른 액티브도 쓴 것으로 치고 다음 루틴을 짠다
  const uses = [...input.uses];
  const pretend = (product: Product, date: string, time: Time) =>
    uses.push({
      id: "",
      date,
      time,
      product_id: product.id,
      product_name: product.name,
      actives: product.actives,
    });

  return slots.map(([date, time]) => {
    const cleansers =
      time === "pm" ? products.filter(({ id }) => cleanserIds.includes(id)) : [];
    cleansers.forEach((product) => pretend(product, date, time));
    const plan = planSlot({ ...input, uses, cleansers, date, time });
    plan.actives.forEach((product) => pretend(product, date, time));
    plan.medicines.forEach((product) => pretend(product, date, time));
    return plan;
  });
}

function planSlot(
  input: RoutineInput & { cleansers: Product[]; date: string; time: Time },
): RoutinePlan {
  const { products, states, skin, cleansers, waterOnly, date, time } = input;
  const usable = products.filter(
    (product) =>
      product.category !== "클렌징" &&
      !isMedicine(product) &&
      expiryOf(product.expires_on, date)?.state !== "expired",
  );
  const medicines = medicinesDue(input);
  const { chosen, resting } = chooseActives(input, usable, medicines);
  const drying = [...chosen, ...medicines].some(({ actives }) =>
    actives.some((active) => DRYING.includes(active)),
  );

  const targets = targetsFor(states, skin, drying || (time === "pm" && dryingCleanse(cleansers)));
  const gentle = usable.filter(({ actives }) => actives.length === 0);
  const candidates = Object.fromEntries(
    PLACES.map((place) => [
      place,
      candidatesFor(place, gentle, place === "보습" ? targets.late : targets.early, states, skin, drying),
    ]),
  ) as Record<Place, Product[]>;

  const sunscreen =
    time === "am"
      ? (usable
          .filter(({ category }) => category === "선크림")
          .sort((a, b) => gap(a, targets.late) - gap(b, targets.late))[0] ?? null)
      : null;

  const notes: string[] = [];
  if (candidates.보습.length === 0) {
    notes.push("쓸 수 있는 로션이나 크림이 화장대에 없어요.");
  }
  if (time === "am" && !sunscreen) {
    notes.push("쓸 수 있는 선크림이 화장대에 없어요. 아침에는 마지막에 선크림을 발라 주세요.");
  }
  if (time === "pm" && waterOnly && products.some((p) => p.category === "선크림")) {
    notes.push("선크림을 발랐던 날이면 물로만 씻었을 때 남아 있을 수 있어요.");
  }

  return {
    date,
    time,
    actives: chosen,
    medicines,
    candidates,
    picks: {
      토너: candidates.토너[0]?.id ?? null,
      세럼: candidates.세럼[0]?.id ?? null,
      보습: candidates.보습[0]?.id ?? null,
    },
    sunscreen,
    resting,
    notes,
  };
}

type Slot = RoutineInput & { date: string; time: Time };

/**
 * 사용자가 적어 둔 간격으로 이때 쓰는 약. 이미 썼다고 기록했으면 그것도 넣는다.
 * 아침 약인지 저녁 약인지는 마지막 기록을 따르고, 기록이 없으면 저녁으로 본다.
 * (디페린 설명서: 취침 전 하루 한 번 https://health.kr/drug/A11ABBBBB2172)
 */
function medicinesDue({
  products,
  uses,
  settings,
  date,
  time,
}: Pick<Slot, "products" | "uses" | "settings" | "date" | "time">): Product[] {
  return products.filter((product) => {
    if (!isMedicine(product) || product.actives.length === 0) return false;
    if (expiryOf(product.expires_on, date)?.state === "expired") return false;
    const mine = uses
      .filter((use) => use.date <= date && use.product_id === product.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const last = mine.at(-1);
    if (mine.some((use) => use.date === date)) {
      return mine.some((use) => use.date === date && use.time === time);
    }
    if ((last?.time ?? "pm") !== time) return false;
    return product.actives.some((active) => {
      const setting = settings.find(({ active_name }) => active_name === active);
      return setting && (!last || addDays(last.date, setting.min_interval_days) <= date);
    });
  });
}

/**
 * 이때 바를 액티브를 많아야 하나 고른다. 약을 쓰는 때에는 고르지 않는다. 쓸 수 있는
 * 것이 여럿이면 오늘 피부와 이어지는 근거가 있는 것(lib/ingredients.json), 그다음은
 * 가장 오래 쉰 것. 다만 바로 전에 쓴 액티브를 거듭 고르지는 않아서 번갈아 쓰게 된다.
 * 비타민C는 아침, 나머지는 저녁에 놓는다 (출처: lib/rules.ts 의 아침저녁 나누기).
 */
function chooseActives(
  { products, uses, settings, states, skin, date, time }: Slot,
  usable: Product[],
  due: Product[],
): { chosen: Product[]; resting: Resting[] } {
  const owned = ACTIVE_NAMES.filter((active) =>
    usable.some(
      ({ actives, category }) => category !== "선크림" && actives.includes(active),
    ),
  );
  const medicines = products.filter(isMedicine);
  const status = (active: string, medicine = false) =>
    statusOf({
      active,
      uses,
      setting: settingFor(active, settings, skin, medicine),
      medicine,
      today: date,
      time,
    });
  /** 내일이 약을 쓰는 날이면 오늘 써도 내일 겹친다 */
  const tomorrow = addDays(date, 1);
  const dueTomorrow = (["am", "pm"] as const).flatMap((slot) =>
    medicinesDue({ products, uses, settings, date: tomorrow, time: slot }),
  );
  const apartByDay = (active: string, { actives }: Product) =>
    conflictsOf(active).some(({ other, apart }) => apart === "day" && actives.includes(other));

  /** 쉬어야 하면 그 이유, 써도 되면 null */
  const blocked = (active: string): string | null => {
    const same = medicines.find(({ actives }) => actives.includes(active));
    if (same) return `같은 종류의 약(${same.name})이 있어서 추천에 넣지 않아요.`;
    if (states.includes("예민")) return "예민한 날이라 쉬는 걸 권해요.";
    if (due.length > 0) return `${due[0].name}${objectParticle(due[0].name)} 쓰는 때라 다른 액티브는 쉬어요.`;
    const clash = medicines.find(({ actives }) =>
      actives.some(
        (name) =>
          !["rest", "used"].includes(status(name, true).state) &&
          conflictsOf(active).some(({ other, apart }) => other === name && apart === "day"),
      ),
    );
    if (clash) {
      return `${clash.name}과 겹칠 수 있어 뺐어요. 함께 써도 되는지 처방받은 곳이나 약국에 확인해 주세요.`;
    }
    const next = dueTomorrow.find((medicine) => apartByDay(active, medicine));
    if (next) return `내일이 ${next.name}${objectParticle(next.name)} 쓰는 날이라 오늘은 쉬는 걸 권해요.`;
    const { state, reasons } = status(active);
    if (state === "ok") return null;
    if (state === "used") return "오늘 이미 썼어요.";
    if (state === "unset") return "며칠마다 쓸지 정하면 추천에 넣어 드려요.";
    return reasons[0];
  };
  const reasons = new Map(owned.map((active) => [active, blocked(active)]));

  const morningOnly = ({ actives }: Product) => actives.every((a) => a === "비타민C");
  const lastUsed = ({ actives }: Product) =>
    uses
      .filter((use) => use.actives.some((active) => actives.includes(active)))
      .map((use) => use.date)
      .sort()
      .at(-1) ?? "";
  const ready = usable
    .filter(
      (product) =>
        product.actives.length > 0 &&
        product.category !== "선크림" &&
        morningOnly(product) === (time === "am") &&
        product.actives.every((active) => reasons.get(active) === null),
    )
    .sort((a, b) => lastUsed(a).localeCompare(lastUsed(b)));
  const concerns = concernsOf(states, skin);
  const latest = ready.map(lastUsed).sort().at(-1) ?? "";
  const fitting = ready.find(
    (product) =>
      (lastUsed(product) === "" || lastUsed(product) < latest) &&
      factsFor(activeIngredients(product.ingredients), concerns).length > 0,
  );
  const chosen = [fitting ?? ready[0]].filter(Boolean);

  const resting = owned
    .filter((active) => (active === "비타민C") === (time === "am"))
    .filter((active) => !chosen.some(({ actives }) => actives.includes(active)))
    .map((active) => ({
      active,
      reason:
        reasons.get(active) ??
        (chosen[0]
          ? `이번에는 ${chosen[0] === ready[0] ? "더 오래 쉰" : "오늘 피부에 더 맞는"} ${chosen[0].actives.join(", ")} 차례예요.`
          : "함께 든 다른 액티브가 쉬는 날이에요."),
    }));
  return { chosen, resting };
}

function targetsFor(states: SkinState[], skin: SkinType | null, drying: boolean) {
  const dryAndOily = states.includes("건조") && states.includes("번들거림");
  const list = dryAndOily
    ? [DRY_AND_OILY, ...states.filter((s) => s !== "건조" && s !== "번들거림").map((s) => TARGETS[s])]
    : states.map((state) => TARGETS[state]);
  // "좋음"은 평소와 같은 날이니 피부타입에 그대로 맞춘다
  const share = !skin ? 0 : isUsualDay(states) ? 1 : TYPE_SHARE;
  const average = (part: "early" | "late"): Texture => {
    const mean = (key: keyof Texture) => {
      const day = list.reduce((sum, target) => sum + target[part][key], 0) / list.length;
      if (!skin) return day;
      const usual = mix(
        TYPE_TARGETS[skin.base][part][key],
        TARGETS.예민[part][key],
        SENSITIVE_SHARE[skin.sensitivity],
      );
      return mix(day, usual, share);
    };
    // 액티브를 쓰거나, 폼으로 씻거나 두 번 씻으면 당기기 쉽다고 보고 한 단계 더 촉촉하게 고른다
    const extra = drying ? 1 : 0;
    return {
      viscosity: mean("viscosity"),
      moisture: Math.min(5, mean("moisture") + extra),
      weight: mean("weight"),
    };
  };
  return { early: average("early"), late: average("late") };
}

/** a에 b를 share만큼 섞는다 */
function mix(a: number, b: number, share: number): number {
  return a * (1 - share) + b * share;
}

export function dryingCleanse(cleansers: Product[]): boolean {
  return cleansers.length >= 2 || cleansers.some((c) => c.cleanser_type === "폼");
}

/** 바라는 발림감과 평균 몇 점 어긋나는지 */
function gap(product: Product, target: Texture): number {
  const keys = ["viscosity", "moisture", "weight"] as const;
  const gaps = keys.map((key) =>
    product[key] === null ? UNKNOWN_GAP : Math.abs(product[key] - target[key]),
  );
  return gaps.reduce((sum, value) => sum + value, 0) / keys.length;
}

function candidatesFor(
  place: Place,
  gentle: Product[],
  target: Texture,
  states: SkinState[],
  skin: SkinType | null,
  /** 당기기 쉬운 액티브를 쓰는 때 */
  drying: boolean,
): Product[] {
  const sensitive = concernsOf(states, skin).includes("예민");
  const scored = gentle
    .filter(({ category }) => PLACE_CATEGORIES[place].includes(category))
    .map((product) => ({
      product,
      gap:
        gap(product, target) -
        (place === "세럼" && !sensitive && dailyActivesOf(product).length > 0 ? DAILY_BONUS : 0),
    }))
    .filter(({ product, gap }) => {
      if (place !== "세럼") return true;
      // 예민한 날에는 단계를 줄이고, 수분이나 진정 쪽 세럼만 남긴다
      if (states.includes("예민") && !isSoothing(product)) return false;
      return gap <= SERUM_LIMIT || concernsOf(states, skin).includes("건조");
    })
    .sort((a, b) => a.gap - b.gap);
  // 민감도가 높거나 당기기 쉬운 액티브를 쓰는 때에는 수분이나 진정 쪽 세럼이 있을 때 그중에서 고른다
  const soothing =
    place === "세럼" && (skin?.sensitivity === "높음" || drying)
      ? scored.filter(
          ({ product }) =>
            isSoothing(product) || (!sensitive && dailyActivesOf(product).length > 0),
        )
      : [];
  const list = soothing.length > 0 ? soothing : scored;
  return list
    .filter(({ gap }) => gap <= list[0].gap + CLOSE_ENOUGH)
    .slice(0, 4)
    .map(({ product }) => product);
}

function isSoothing(product: Product): boolean {
  const { role, verdicts } = understand(product);
  return Boolean(role?.startsWith("수분")) || verdicts.some(({ level }) => level === "good");
}

/** AI가 고른 제품이 후보 안에 있는지 확인한다. 하나라도 어긋나면 null */
export function checkPicks(plan: RoutinePlan, picks: Picks): Picks | null {
  const valid = PLACES.every((place) => {
    const list = plan.candidates[place];
    if (picks[place] === null) return place === "세럼" || list.length === 0;
    return list.some(({ id }) => id === picks[place]);
  });
  return valid ? picks : null;
}

/** 고른 제품을 바르는 순서대로 놓는다 */
export function stepsOf(
  plan: RoutinePlan,
  picks: Picks,
  states: SkinState[],
  skin: SkinType | null,
): RoutineStep[] {
  const picked = PLACES.flatMap(
    (place) => plan.candidates[place].find(({ id }) => id === picks[place]) ?? [],
  );
  return [...plan.actives, ...picked, ...(plan.sunscreen ? [plan.sunscreen] : [])]
    .sort(
      (a, b) =>
        ORDER.indexOf(a.category) - ORDER.indexOf(b.category) ||
        // 같은 종류면 물 같은 것부터
        (a.viscosity ?? 3) - (b.viscosity ?? 3),
    )
    .map((product) => ({ product, how: howTo(product, concernsOf(states, skin), skin) }));
}

function howTo(
  product: Product,
  concerns: SkinState[],
  skin: SkinType | null,
): string | null {
  const { category, viscosity, weight, actives } = product;
  if (category === "선크림") return "마지막에 발라요";
  if (actives.length > 0) return skin?.sensitivity === "높음" ? "적은 양부터 발라요" : null;
  const oily = concerns.includes("번들거림");
  if (category === "토너" && concerns.includes("건조")) {
    return oily && (viscosity ?? 0) >= 4 ? "얇게 한 겹만 발라요" : "조금씩 나눠 발라요";
  }
  if ((category === "크림" || category === "로션") && oily && (weight ?? 0) >= 4) {
    return "아주 조금만 발라요";
  }
  return null;
}

export type Focus = { name: string; line: string };

/** 이 루틴의 주인공. 액티브를 쓰는지, 약에 맞췄는지, 쉬는지 한눈에 보여 준다. */
export function focusOf(plan: RoutinePlan, steps: RoutineStep[], states: SkinState[]): Focus {
  const medicine = plan.medicines[0];
  if (medicine) {
    const sore = states.includes("예민")
      ? " 오늘처럼 붉거나 따가우면 써도 되는지 처방받은 곳이나 약국에 먼저 물어봐 주세요."
      : "";
    return {
      name: medicine.name,
      line: `적어 두신 간격으로는 이때 쓰는 날이에요. 다른 액티브는 쉬고 나머지를 맞췄어요.${sore}`,
    };
  }
  const active = plan.actives[0];
  const daily = [
    ...new Set(steps.flatMap(({ product }) => (product === active ? [] : dailyActivesOf(product)))),
  ].join(", ");
  if (active) {
    return {
      name: active.actives.join(", "),
      line: daily
        ? `${daily}${subjectParticle(daily)} 든 제품도 함께 골랐어요.`
        : "나머지는 이 액티브를 받쳐 주는 제품으로 골랐어요.",
    };
  }
  if (daily) return { name: daily, line: "매일 쓰는 액티브예요. 쉬는 날이 필요한 액티브는 이번에 쉬어요." };
  return { name: "쉬어 가기", line: "이번에는 액티브 없이 피부를 편하게 두는 조합이에요." };
}

/** AI 없이 규칙만으로 쓰는 추천 이유 */
export function reasonOf(
  plan: RoutinePlan,
  steps: RoutineStep[],
  states: SkinState[],
  skin: SkinType | null,
  cleansers: Product[],
): string {
  const words = steps
    .filter(
      ({ product }) =>
        product.actives.length === 0 && ["토너", "로션", "크림"].includes(product.category),
    )
    .flatMap(({ product }) => {
      const word = textureOf(product);
      return word ? `${TEXTURE_PHRASE[word]} ${product.category}` : [];
    });
  const last = words.at(-1);
  const first = `${dayPhrase(states, skin)} ${
    last
      ? `${words.join("와 ")}${objectParticle(last)} 골랐어요.`
      : "가진 제품 중에서 잘 맞는 것으로 골랐어요."
  }`;

  const active = [...plan.actives, ...plan.medicines][0];
  if (active?.actives.some((name) => DRYING.includes(name))) {
    return `${first} 액티브를 쓰는 때라 한 단계 더 촉촉하게 맞췄어요.`;
  }
  if (plan.time === "pm" && dryingCleanse(cleansers)) {
    return `${first} 씻고 나서 당길 수 있어 한 단계 더 촉촉하게 맞췄어요.`;
  }
  return first;
}

const TEXTURE_PHRASE: Record<string, string> = {
  쫀쫀: "쫀쫀한",
  물처럼: "물 같은",
  묵직: "묵직한",
  가벼움: "가벼운",
};

function dayPhrase(states: SkinState[], skin: SkinType | null): string {
  if (skin && isUsualDay(states)) return `평소 같은 날이라 ${skin.base} 피부에 맞춰`;
  if (states.length === 2 && states.includes("건조") && states.includes("번들거림")) {
    return "속은 건조하고 겉은 번들거리는 날이라";
  }
  const phrase: Record<SkinState, string> = {
    건조: "건조한 날이라",
    번들거림: "번들거리는 날이라",
    예민: "예민한 날이라",
    트러블: "트러블이 있는 날이라",
    괜찮음: "피부가 괜찮은 날이라",
  };
  const joined: Record<SkinState, string> = {
    건조: "건조하고",
    번들거림: "번들거리고",
    예민: "예민하고",
    트러블: "트러블이 있고",
    괜찮음: "피부가 괜찮고",
  };
  // 앞의 것은 "건조하고"처럼 잇고 마지막 것으로 맺는다
  return inOrder(states)
    .map((state, i) => (i === states.length - 1 ? phrase : joined)[state])
    .join(" ");
}
