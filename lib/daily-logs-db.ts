import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { readLog, type DailyLog } from "./daily-log";
import { NO_TABLE, type JsonTable } from "./db";
import { openStorage, type Mine } from "./storage";

/** 날마다 한 줄인 피부 기록을 읽고 쓰는 곳 */
type Store = {
  /** 최근 날짜부터 */
  list(): Promise<DailyLog[]>;
  /** 그날 기록에서 넘긴 값만 바꾼다. 없으면 새로 만든다. */
  update(date: string, change: Partial<Omit<DailyLog, "date">>): Promise<void>;
};

export async function dailyLogStore(): Promise<Store> {
  const { client, userId, mine, table } = await openStorage();
  return client ? supabaseStore(client, userId, mine) : jsonStore(table("daily_logs"));
}

function supabaseStore(
  client: SupabaseClient,
  user_id: string | null,
  mine: Mine,
): Store {
  return {
    async list() {
      const { data, error } = await client
        .from("daily_logs")
        .select("*")
        .filter(...mine)
        .order("date", { ascending: false })
        .limit(1000);
      if (error?.code === NO_TABLE) {
        // 표가 없어도 다른 화면은 열리게 한다. 저장할 때 안내 문구가 나온다.
        console.error("daily_logs 표가 없습니다. supabase/schema.sql을 다시 실행하세요.");
        return [];
      }
      if (error) throw new Error(error.message);
      return data.map(readLog);
    },
    async update(date, change) {
      const { error } = await client
        .from("daily_logs")
        .upsert({ user_id, date, ...change }, { onConflict: "user_id,date" });
      if (error) throw new Error(error.message);
    },
  };
}

function jsonStore(table: JsonTable<DailyLog>): Store {
  return {
    async list() {
      return (await table.readAll())
        .map(readLog)
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    async update(date, change) {
      const logs = await table.readAll();
      const old = logs.find((log) => log.date === date);
      await table.writeAll([
        ...logs.filter((log) => log.date !== date),
        { date, skin_states: [], feedback: [], ...(old && readLog(old)), ...change },
      ]);
    },
  };
}
