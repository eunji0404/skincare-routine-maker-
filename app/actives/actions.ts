"use server";

import { revalidatePath } from "next/cache";
import { MAX_INTERVAL_DAYS, TIMES } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { isIsoDate, todayIso } from "@/lib/date";
import { productStore } from "@/lib/products-db";
import { ACTIVE_NAMES } from "@/lib/understand";

type Result = { error?: string };

/** 저장하다 실패하면 안내 문구를 돌려준다 */
async function save(work: () => Promise<void>): Promise<Result> {
  try {
    await work();
  } catch (error) {
    console.error("액티브 기록 저장 실패:", error);
    return { error: "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function recordUse(input: {
  productId: string;
  date: string;
  time: string;
}): Promise<Result> {
  const { productId, date } = input;
  const time = TIMES.find(({ key }) => key === input.time)?.key;
  if (!time || !isIsoDate(date)) return { error: "날짜를 다시 확인해 주세요." };
  if (date > todayIso()) return { error: "오늘까지만 기록할 수 있어요." };

  return save(async () => {
    const product = await productStore().get(productId);
    if (!product) throw new Error("없는 제품입니다.");
    await activeStore().addUse({
      date,
      time,
      product_id: product.id,
      product_name: product.name,
      actives: product.actives,
    });
  });
}

export async function removeUse(id: string): Promise<Result> {
  return save(() => activeStore().removeUse(id));
}

/** 간격을 비우면 설정을 지운다 */
export async function saveInterval(input: {
  active: string;
  days: string;
  note: string;
}): Promise<Result> {
  const { active, days } = input;
  if (!ACTIVE_NAMES.includes(active)) return { error: "없는 액티브예요." };
  if (!days.trim()) return save(() => activeStore().removeSetting(active));

  const interval = Number(days);
  if (!Number.isInteger(interval) || interval < 1 || interval > MAX_INTERVAL_DAYS) {
    return { error: `1부터 ${MAX_INTERVAL_DAYS}까지 숫자로 적어 주세요.` };
  }
  return save(() =>
    activeStore().saveSetting({
      active_name: active,
      min_interval_days: interval,
      note: input.note.trim().slice(0, 100),
    }),
  );
}
