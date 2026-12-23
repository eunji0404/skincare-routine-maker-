"use server";

import { MAX_INTERVAL_DAYS, TIMES } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { isIsoDate, todayIso } from "@/lib/date";
import { productStore } from "@/lib/products-db";
import { save, type SaveResult } from "@/lib/save";
import { ACTIVE_NAMES } from "@/lib/understand";

export async function recordUse(input: {
  productId: string;
  date: string;
  time: string;
}): Promise<SaveResult> {
  const { productId, date } = input;
  const time = TIMES.find(({ key }) => key === input.time)?.key;
  if (!time || !isIsoDate(date)) return { error: "날짜를 다시 확인해 주세요." };
  if (date > todayIso()) return { error: "오늘까지만 기록할 수 있어요." };

  return save(async () => {
    const product = await (await productStore()).get(productId);
    if (!product) throw new Error("없는 제품입니다.");
    await (await activeStore()).addUse({
      date,
      time,
      product_id: product.id,
      product_name: product.name,
      actives: product.actives,
    });
  });
}

export async function removeUse(id: string): Promise<SaveResult> {
  return save(async () => (await activeStore()).removeUse(id));
}

/** 간격을 비우면 설정을 지운다 */
export async function saveInterval(input: {
  active: string;
  days: string;
  note: string;
}): Promise<SaveResult> {
  const { active, days } = input;
  if (!ACTIVE_NAMES.includes(active)) return { error: "없는 액티브예요." };
  if (!days.trim()) return save(async () => (await activeStore()).removeSetting(active));

  const interval = Number(days);
  if (!Number.isInteger(interval) || interval < 1 || interval > MAX_INTERVAL_DAYS) {
    return { error: `1부터 ${MAX_INTERVAL_DAYS}까지 숫자로 적어 주세요.` };
  }
  return save(async () =>
    (await activeStore()).saveSetting({
      active_name: active,
      min_interval_days: interval,
      note: input.note.trim().slice(0, 100),
    }),
  );
}
