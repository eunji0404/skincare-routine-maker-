import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyLog } from "./daily-log";
import { NO_TABLE, openStorage, type JsonTable } from "./storage";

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

function supabaseStore(client: SupabaseClient): Store {
  return {
    async list() {
      const { data, error } = await client
        .from("daily_logs")
        .select("*")
        .order("date", { ascending: false })
        .limit(1000);
      if (error?.code === NO_TABLE) {
        // 표가 없어도 다른 화면은 열리게 한다. 저장할 때 안내 문구가 나온다.
        console.error("daily_logs 표가 없습니다. supabase/schema.sql을 다시 실행하세요.");
        return [];
      }
      if (error) throw new Error(error.message);
      // symptoms 칸을 아직 만들지 않았어도 읽을 수 있게 한다
      return data.map((log) => ({ symptoms: [], ...log })) as DailyLog[];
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
      return (await table.readAll())
        // 증상을 남기기 전에 저장한 기록에는 symptoms가 없다
        .map((log) => ({ ...log, symptoms: log.symptoms ?? [] }))
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    async update(date, change) {
      const logs = await table.readAll();
      const old = logs.find((log) => log.date === date);
      await table.writeAll([
        ...logs.filter((log) => log.date !== date),
        { date, skin_states: [], morning: null, symptoms: [], ...old, ...change },
      ]);
    },
  };
}
