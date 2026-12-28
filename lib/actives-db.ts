import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActiveSetting, Time, Use } from "./actives";
import { isUuid, type JsonTable } from "./db";
import { openStorage, type Mine } from "./storage";

/** 사용 기록과 액티브 간격 설정을 읽고 쓰는 곳 */
type Store = {
  /** 최근 기록부터 */
  uses(): Promise<Use[]>;
  /** 같은 날 같은 때 같은 제품을 두 번 기록하면 하나만 남긴다 */
  addUse(use: Omit<Use, "id">): Promise<void>;
  removeUse(id: string): Promise<void>;
  /** 그날 그때의 기록에서 이 제품들만 남기고 지운다. 화장대에서 뺀 제품의 기록은 둔다. */
  keepOnly(date: string, time: Time, productIds: string[]): Promise<void>;
  settings(): Promise<ActiveSetting[]>;
  saveSetting(setting: ActiveSetting): Promise<void>;
  removeSetting(activeName: string): Promise<void>;
};

export async function activeStore(): Promise<Store> {
  const { client, userId, mine, table } = await openStorage();
  return client
    ? supabaseStore(client, userId, mine)
    : jsonStore(table("product_uses"), table("active_settings"));
}

/** 화면에 쓸 만큼만 읽는다 */
const MAX_USES = 1000;

function supabaseStore(
  client: SupabaseClient,
  user_id: string | null,
  mine: Mine,
): Store {
  const check = ({ error }: { error: { message: string } | null }) => {
    if (error) throw new Error(error.message);
  };
  return {
    async uses() {
      const result = await client
        .from("product_uses")
        .select("id, date, time, product_id, product_name, actives")
        .filter(...mine)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(MAX_USES);
      check(result);
      return result.data as Use[];
    },
    async addUse(use) {
      check(
        await client.from("product_uses").upsert({ ...use, user_id }, {
          onConflict: "date,time,product_id",
          ignoreDuplicates: true,
        }),
      );
    },
    async removeUse(id) {
      if (!isUuid(id)) return;
      check(await client.from("product_uses").delete().filter(...mine).eq("id", id));
    },
    async keepOnly(date, time, productIds) {
      // 비교하는 값은 형식이 맞는 id만 넣는다
      const ids = productIds.filter(isUuid);
      const slot = client
        .from("product_uses")
        .delete()
        .filter(...mine)
        .eq("date", date)
        .eq("time", time)
        .not("product_id", "is", null);
      check(await (ids.length > 0 ? slot.not("product_id", "in", `(${ids.join(",")})`) : slot));
    },
    async settings() {
      const result = await client
        .from("active_settings")
        .select("active_name, min_interval_days, note")
        .filter(...mine);
      check(result);
      return result.data as ActiveSetting[];
    },
    async saveSetting(setting) {
      check(
        await client
          .from("active_settings")
          .upsert({ ...setting, user_id }, { onConflict: "user_id,active_name" }),
      );
    },
    async removeSetting(activeName) {
      check(
        await client
          .from("active_settings")
          .delete()
          .filter(...mine)
          .eq("active_name", activeName),
      );
    },
  };
}

function jsonStore(
  useTable: JsonTable<Use>,
  settingTable: JsonTable<ActiveSetting>,
): Store {
  return {
    async uses() {
      // 나중에 적은 것이 앞에 오게 뒤집은 뒤 날짜순으로 놓는다
      const uses = (await useTable.readAll()).reverse();
      return uses.sort((a, b) => b.date.localeCompare(a.date));
    },
    async addUse(use) {
      const uses = await useTable.readAll();
      const same = uses.some(
        ({ date, time, product_id }) =>
          date === use.date && time === use.time && product_id === use.product_id,
      );
      if (!same) await useTable.writeAll([...uses, { ...use, id: randomUUID() }]);
    },
    async removeUse(id) {
      await useTable.writeAll((await useTable.readAll()).filter((u) => u.id !== id));
    },
    async keepOnly(date, time, productIds) {
      await useTable.writeAll(
        (await useTable.readAll()).filter(
          (use) =>
            use.date !== date ||
            use.time !== time ||
            use.product_id === null ||
            productIds.includes(use.product_id),
        ),
      );
    },
    settings: settingTable.readAll,
    async saveSetting(setting) {
      const others = (await settingTable.readAll()).filter(
        ({ active_name }) => active_name !== setting.active_name,
      );
      await settingTable.writeAll([...others, setting]);
    },
    async removeSetting(activeName) {
      await settingTable.writeAll(
        (await settingTable.readAll()).filter(
          ({ active_name }) => active_name !== activeName,
        ),
      );
    },
  };
}
