import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Run } from "./research";
import { NO_TABLE, type JsonTable } from "./db";
import { openStorage, type Mine } from "./storage";

/** 조사 기록을 읽고 쓰는 곳 */
type Store = {
  /** 최근 조사부터 */
  runs(): Promise<Run[]>;
  addRun(run: Run): Promise<void>;
};

const MAX_RUNS = 30;

export async function researchStore(): Promise<Store> {
  const { client, userId, mine, table } = await openStorage();
  return client
    ? supabaseStore(client, userId, mine)
    : jsonStore(table("agent_runs"));
}

function supabaseStore(
  client: SupabaseClient,
  user_id: string | null,
  mine: Mine,
): Store {
  /** 표를 아직 안 만들었어도 다른 화면은 열리게 한다 */
  const rows = <T>({ data, error }: { data: unknown; error: { code: string; message: string } | null }) => {
    if (error?.code === NO_TABLE) {
      console.error("조사 표가 없습니다. supabase/schema.sql을 다시 실행하세요.");
      return [];
    }
    if (error) throw new Error(error.message);
    return data as T[];
  };
  return {
    async runs() {
      return rows<Run>(
        await client
          .from("agent_runs")
          .select("*")
          .filter(...mine)
          .order("started_at", { ascending: false })
          .limit(MAX_RUNS),
      );
    },
    async addRun(run) {
      const { error } = await client.from("agent_runs").insert({ ...run, user_id });
      if (error) throw new Error(error.message);
    },
  };
}

function jsonStore(runTable: JsonTable<Run>): Store {
  return {
    async runs() {
      return (await runTable.readAll()).reverse();
    },
    async addRun(run) {
      await runTable.writeAll([...(await runTable.readAll()), run].slice(-MAX_RUNS));
    },
  };
}
