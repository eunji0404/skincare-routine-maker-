import "server-only";

import { statusOf, type ActiveSetting, type ActiveStatus, type Use } from "./actives";
import { activeStore } from "./actives-db";
import { daysBetween, todayIso } from "./date";
import type { Product } from "./product";
import { productStore } from "./products-db";
import { ACTIVE_NAMES, isMedicine } from "./understand";

export type BoardItem = {
  active: string;
  /** 이 액티브가 든 제품. 가장 최근에 쓴 것부터 */
  products: Product[];
  setting: ActiveSetting | null;
  medicine: boolean;
  status: ActiveStatus;
  /** 이 액티브를 쓴 기록. 최근 것부터 */
  uses: Use[];
};

/**
 * 홈 기록판. 화장대에 든 제품의 액티브와, 제품은 뺐지만 최근 7일 안에 쓴
 * 액티브를 보여 준다.
 */
export async function loadBoard(): Promise<BoardItem[]> {
  const store = await activeStore();
  const [products, uses, settings] = await Promise.all([
    productStore().then((store) => store.list()),
    store.uses(),
    store.settings(),
  ]);
  const today = todayIso();

  return ACTIVE_NAMES.flatMap((active) => {
    const mine = uses.filter(({ actives }) => actives.includes(active));
    const recency = ({ id }: Product) => {
      const index = mine.findIndex(({ product_id }) => product_id === id);
      return index === -1 ? mine.length : index;
    };
    const owned = products
      .filter(({ actives }) => actives.includes(active))
      .sort((a, b) => recency(a) - recency(b));
    const recent = mine.some(({ date }) => daysBetween(date, today) < 7);
    if (owned.length === 0 && !recent) return [];

    const setting = settings.find(({ active_name }) => active_name === active) ?? null;
    const medicine = owned.some(isMedicine);
    return [
      {
        active,
        products: owned,
        setting,
        medicine,
        status: statusOf({ active, uses, setting, medicine, today }),
        uses: mine,
      },
    ];
  });
}
