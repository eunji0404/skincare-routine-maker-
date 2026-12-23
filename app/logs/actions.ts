"use server";

import { TIMES } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { MORNINGS, SYMPTOMS } from "@/lib/daily-log";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { isIsoDate, todayIso } from "@/lib/date";
import { productStore } from "@/lib/products-db";
import { save, type SaveResult } from "@/lib/save";
import { SKIN_STATES } from "@/lib/skin-states";

/** 저장하기 전에 날짜를 확인한다. 문제가 있으면 안내 문구 */
function checkDate(date: string): string | null {
  if (!isIsoDate(date)) return "날짜를 다시 확인해 주세요.";
  return date > todayIso() ? "오늘까지만 기록할 수 있어요." : null;
}

/** 아침이나 저녁 한때에 바른 제품을 한꺼번에 기록한다 */
export async function recordRoutine(input: {
  date: string;
  time: string;
  productIds: string[];
  /** true면 넘긴 제품만 남기고, false면 이미 있는 기록에 더한다 */
  replace: boolean;
  /** 루틴을 고를 때의 피부 상태. 모르면 비운다. */
  states?: string[];
}): Promise<SaveResult> {
  const { date, productIds, replace } = input;
  const time = TIMES.find(({ key }) => key === input.time)?.key;
  const problem = time ? checkDate(date) : "아침인지 저녁인지 골라 주세요.";
  if (!time || problem) return { error: problem ?? undefined };
  const states = SKIN_STATES.filter((state) => input.states?.includes(state));

  return save(async () => {
    const store = await activeStore();
    const products = await (await productStore()).list();
    const used = products.filter(({ id }) => productIds.includes(id));
    for (const product of used) {
      await store.addUse({
        date,
        time,
        product_id: product.id,
        product_name: product.name,
        actives: product.actives,
      });
    }
    if (replace) await store.keepOnly(date, time, used.map(({ id }) => id));
    if (states.length > 0) {
      await (await dailyLogStore()).update(date, { skin_states: states });
    }
  });
}

/** 그날 아침 피부와 난 것을 기록한다. morning이 null이고 symptoms가 비면 지운 것이다. */
export async function recordMorning(input: {
  date: string;
  morning: string | null;
  symptoms: string[];
}): Promise<SaveResult> {
  const problem = checkDate(input.date);
  if (problem) return { error: problem };
  const morning = MORNINGS.find(({ key }) => key === input.morning)?.key ?? null;
  const symptoms = SYMPTOMS.map(({ name }) => name).filter((name) =>
    input.symptoms.includes(name),
  );
  return save(async () => (await dailyLogStore()).update(input.date, { morning, symptoms }));
}
