import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyLog } from "./daily-log";
import { openStorage, type JsonTable } from "./storage";

/** 날마다 한 줄인 피부 기록을 읽고 쓰는 곳 */
type Store = {
  /** 최근 날짜부터 */
  list(): Promise<DailyLog[]>;
  /** 그날 기록에서 넘긴 값만 바꾼다. 없으면 새로 만든다. */
  update(date: string, change: Partial<Omit<DailyLog, "date">>): Promise<void>;
};

export async function dailyLogStore(): Promise<Store> {
  const { client, table } = await openStorage();
  return client ? supabaseStore(client) : jsonStore(table("daily_logs"));
}

/** Supabase에 표를 아직 만들지 않았을 때의 오류 번호 */
const NO_TABLE = "PGRST205";

function supabaseStore(client: SupabaseClient): Store {
  return {
    async list() {
      const { data, error } = await client
        .from("daily_logs")
        .select("date, skin_states, morning")
        .order("date", { ascending: false })
        .limit(1000);
      if (error?.code === NO_TABLE) {
        // 표가 없어도 다른 화면은 열리게 한다. 저장할 때 안내 문구가 나온다.
        console.error("daily_logs 표가 없습니다. supabase/schema.sql을 다시 실행하세요.");
        return [];
      }
      if (error) throw new Error(error.message);
      return data as DailyLog[];
    },
    async update(date, change) {
      const { error } = await client.from("daily_logs").upsert({ date, ...change });
      if (error) throw new Error(error.message);
    },
  };
}

function jsonStore(table: JsonTable<DailyLog>): Store {
  return {
    async list() {
      return (await table.readAll()).sort((a, b) => b.date.localeCompare(a.date));
    },
    async update(date, change) {
      const logs = await table.readAll();
      const old = logs.find((log) => log.date === date);
      await table.writeAll([
        ...logs.filter((log) => log.date !== date),
        { date, skin_states: [], morning: null, ...old, ...change },
      ]);
    },
  };
}
