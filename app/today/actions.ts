"use server";

import { mySkinType, takeAiTurn } from "@/lib/access";
import type { Time } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { currentSlot } from "@/lib/date";
import { INGREDIENTS } from "@/lib/ingredients";
import { expiryOf } from "@/lib/expiry";
import type { Look } from "@/lib/look";
import { lookOf, textureOf } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { focusOf, planRoutines, reasonOf, stepsOf, type Focus, type Resting } from "@/lib/routine";
import { chooseWithAi, type AiChoice } from "@/lib/routine-ai";
import { papersFor, type LinkedPaper } from "@/lib/research";
import { save } from "@/lib/save";
import { problemOf, SKIN_STATES, type SkinState } from "@/lib/skin-states";
import { concernsOf } from "@/lib/skin-type";
import { dailyActivesOf, isMedicine } from "@/lib/understand";

export type RoutineView = {
  date: string;
  time: Time;
  isToday: boolean;
  steps: {
    id: string;
    name: string;
    category: string;
    look: Look;
    actives: string[];
    /** 매일 쓰는 액티브 */
    daily: string[];
    texture: string | null;
    /** 발림감이 AI의 짐작인지 */
    estimated: boolean;
    how: string | null;
  }[];
  /** 이 루틴의 주인공인 액티브 */
  focus: Focus;
  reason: string;
  /** 고른 제품에 든 성분의 논문. 조합을 정한 뒤에 붙인다. */
  papers: LinkedPaper[];
  /** 최종 조합을 AI가 골랐는지. 아니면 규칙만으로 골랐다. */
  byAi: boolean;
  resting: Resting[];
  /** "이대로 발랐어요"를 누르면 기록할 제품. 저녁이면 클렌징도 들어간다. */
  usedIds: string[];
  /** 이때의 기록에 이미 있는 제품 */
  recordedIds: string[];
  /** 루틴을 이미 기록했는지. 액티브나 약만 따로 적어 둔 것은 치지 않는다. */
  recorded: boolean;
  notes: string[];
};

export type Recommendation = {
  routines: RoutineView[];
  states: SkinState[];
  /** 화장대에 있는 약. 앱은 언제 바를지 정하지 않는다. */
  medicines: { id: string; name: string; actives: string[]; hasInterval: boolean }[];
  /** 유통기한이 지나서 뺀 제품 */
  expired: string[];
};

export async function recommend(input: {
  states: string[];
  cleanserIds: string[];
  waterOnly: boolean;
}): Promise<{ result: Recommendation } | { error: string }> {
  const states = SKIN_STATES.filter((state) => input.states.includes(state));
  if (states.length === 0) return { error: "오늘 피부 상태를 하나 이상 골라 주세요." };
  const problem = problemOf(states);
  if (problem) return { error: problem };

  await keepFirstFeedback(states);
  try {
    const store = await activeStore();
    const [products, uses, settings, skin] = await Promise.all([
      productStore().then((store) => store.list()),
      store.uses(),
      store.settings(),
      mySkinType(),
    ]);
    if (!products.some(({ category }) => category !== "클렌징")) {
      return { error: "내 화장대에 바를 제품을 먼저 등록해 주세요." };
    }
    const { date: today, time: now } = currentSlot();
    const plans = planRoutines({
      products,
      uses,
      settings,
      states,
      skin,
      cleanserIds: input.cleanserIds,
      waterOnly: input.waterOnly,
      today,
      now,
    });
    const cleansers = products.filter(({ id }) => input.cleanserIds.includes(id));

    let choices: (AiChoice | null)[] = plans.map(() => null);
    try {
      if (await takeAiTurn()) choices = await chooseWithAi(plans, states, skin, cleansers);
    } catch (error) {
      // AI가 안 되어도 규칙으로 고른 루틴은 보여 준다
      console.error("AI 추천 실패, 규칙으로 대신함:", error);
    }

    return {
      result: {
        routines: plans.map((plan, i) => {
          const steps = stepsOf(plan, choices[i]?.picks ?? plan.picks, states, skin);
          const recordedIds = uses
            .filter(({ date, time }) => date === plan.date && time === plan.time)
            .flatMap(({ product_id }) => product_id ?? []);
          return {
            date: plan.date,
            time: plan.time,
            isToday: plan.date === today,
            steps: steps.map(({ product, how }) => ({
              id: product.id,
              name: product.name,
              category: product.category,
              look: lookOf(product),
              actives: product.actives,
              daily: dailyActivesOf(product),
              texture: textureOf(product),
              estimated: product.estimated,
              how,
            })),
            focus: focusOf(plan, steps, states),
            reason: choices[i]?.reason ?? reasonOf(plan, steps, states, skin, cleansers),
            papers: papersFor(
              steps.map(({ product }) => product),
              INGREDIENTS,
              concernsOf(states, skin),
            ),
            byAi: Boolean(choices[i]),
            resting: plan.resting,
            usedIds: [
              ...(plan.time === "pm" ? cleansers : []),
              ...steps.map(({ product }) => product),
            ].map(({ id }) => id),
            recordedIds,
            recorded: products.some(
              (product) =>
                recordedIds.includes(product.id) &&
                product.actives.length === 0 &&
                !isMedicine(product),
            ),
            notes: plan.notes,
          };
        }),
        states,
        medicines: products
          .filter(isMedicine)
          .map(({ id, name, actives }) => ({
            id,
            name,
            actives,
            hasInterval: settings.some(({ active_name }) => actives.includes(active_name)),
          })),
        expired: products
          .filter(({ expires_on }) => expiryOf(expires_on, today)?.state === "expired")
          .map(({ name }) => name),
      },
    };
  } catch (error) {
    console.error("루틴 추천 실패:", error);
    return { error: "루틴을 짜지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }
}

/**
 * 홈에서 고르지 않고 바로 왔으면 여기서 고른 상태를 오늘의 피드백으로 남긴다.
 * 이미 남긴 것이 있으면 그대로 둔다. 저장하지 못해도 추천은 계속한다.
 */
async function keepFirstFeedback(states: SkinState[]) {
  const { date } = currentSlot();
  await save(async () => {
    const store = await dailyLogStore();
    const log = (await store.list()).find((log) => log.date === date);
    if (!log?.feedback.length) await store.update(date, { feedback: states });
  });
}
