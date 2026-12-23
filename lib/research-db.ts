import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { plain, type Evidence, type Run } from "./research";
import { NO_TABLE, openStorage, type JsonTable } from "./storage";

/** 성분별 논문 근거와 조사 기록을 읽고 쓰는 곳 */
type Store = {
  evidence(): Promise<Evidence[]>;
  /** 같은 성분은 새로 찾은 것으로 바꾼다 */
  saveEvidence(items: Evidence[]): Promise<void>;
  /** 최근 조사부터 */
  runs(): Promise<Run[]>;
  addRun(run: Run): Promise<void>;
};

const MAX_RUNS = 30;

export async function researchStore(): Promise<Store> {
  const { client, table } = await openStorage();
  return client
    ? supabaseStore(client)
    : jsonStore(table("ingredient_evidence"), table("agent_runs"));
}

function supabaseStore(client: SupabaseClient): Store {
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
    async evidence() {
      return rows<Evidence>(await client.from("ingredient_evidence").select("*").order("ingredient"));
    },
    async saveEvidence(items) {
      if (items.length === 0) return;
      const { error } = await client.from("ingredient_evidence").upsert(items);
      if (error) throw new Error(error.message);
    },
    async runs() {
      return rows<Run>(
        await client
          .from("agent_runs")
          .select("*")
          .order("started_at", { ascending: false })
          .limit(MAX_RUNS),
      );
    },
    async addRun(run) {
      const { error } = await client.from("agent_runs").insert(run);
      if (error) throw new Error(error.message);
    },
  };
}

function jsonStore(evidenceTable: JsonTable<Evidence>, runTable: JsonTable<Run>): Store {
  return {
    evidence: evidenceTable.readAll,
    async saveEvidence(items) {
      if (items.length === 0) return;
      const names = new Set(items.map(({ ingredient }) => plain(ingredient)));
      const others = (await evidenceTable.readAll()).filter(
        ({ ingredient }) => !names.has(plain(ingredient)),
      );
      await evidenceTable.writeAll([...others, ...items]);
    },
    async runs() {
      return (await runTable.readAll()).reverse();
    },
    async addRun(run) {
      await runTable.writeAll([...(await runTable.readAll()), run].slice(-MAX_RUNS));
    },
  };
}
