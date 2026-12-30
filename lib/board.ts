import "server-only";

import { statusOf, type ActiveSetting, type ActiveStatus, type Use } from "./actives";
import { activeStore } from "./actives-db";
import { daysBetween, todayIso } from "./date";
import type { Product } from "./product";
import { mySkinType } from "./access";
import { productStore } from "./products-db";
import type { SkinType } from "./skin-type";
import { settingFor, startOf, type Start } from "./start";
import { ACTIVE_NAMES, isMedicine } from "./understand";

export type BoardItem = {
  active: string;
  /** 이 액티브가 든 제품. 가장 최근에 쓴 것부터 */
  products: Product[];
  /** 사용자가 정한 간격 */
  setting: ActiveSetting | null;
  /** 앱이 제안하는 시작 간격. 약에는 없다. */
  start: Start | null;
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
  const [products, uses, settings, skin] = await Promise.all([
    productStore().then((store) => store.list()),
    store.uses(),
    store.settings(),
    mySkinType(),
  ]);
  return boardOf({ products, uses, settings, skin, today: todayIso() });
}

export function boardOf({
  products,
  uses,
  settings,
  skin,
  today,
}: {
  products: Product[];
  uses: Use[];
  settings: ActiveSetting[];
  skin: SkinType | null;
  today: string;
}): BoardItem[] {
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
        start: startOf(active, skin, medicine),
        medicine,
        status: statusOf({
          active,
          uses,
          setting: settingFor(active, settings, skin, medicine),
          medicine,
          today,
        }),
        uses: mine,
      },
    ];
  });
}
