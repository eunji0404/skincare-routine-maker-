import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { inExample } from "./access";
import { exampleTable } from "./example-storage";

/** 파일이나 칸 하나에 통째로 읽고 쓰는 작은 표 */
export type JsonTable<Row> = {
  readAll(): Promise<Row[]>;
  writeAll(rows: Row[]): Promise<void>;
};

type Storage = {
  /** Supabase 연결. null이면 table을 쓴다. */
  client: SupabaseClient | null;
  table<Row>(name: TableName): JsonTable<Row>;
};

export type TableName =
  | "products"
  | "product_uses"
  | "active_settings"
  | "daily_logs"
  | "ingredient_evidence"
  | "agent_runs";

/**
 * 지금 화면이 쓸 저장소를 연다. 서버에서만 쓸 수 있다.
 *
 * 예시 화장대를 보고 있으면 예시 저장소를 열어서 내 기록과 섞이지 않는다.
 * 내 화장대는 .env.local 에 Supabase 값이 있으면 Supabase에, 없으면 이
 * 컴퓨터의 .data 폴더에 저장한다 (연습용).
 */
export async function openStorage(): Promise<Storage> {
  if (await inExample()) return { client: null, table: exampleTable };
  return { client: supabase(), table: fileTable };
}

export function usesLocalFile(): boolean {
  return !process.env.SUPABASE_URL && !process.env.SUPABASE_SECRET_KEY;
}

/** Supabase 연결. 이 컴퓨터에 저장할 때는 null */
export function supabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) {
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  if (usesLocalFile() && !process.env.VERCEL) return null;
  throw new Error(
    "SUPABASE_URL 과 SUPABASE_SECRET_KEY 를 둘 다 설정해야 합니다.",
  );
}

/** .data 폴더의 파일 하나를 표처럼 읽고 쓴다 */
export function fileTable<Row>(name: string): JsonTable<Row> {
  const file = path.join(process.cwd(), ".data", `${name}.json`);
  return {
    async readAll() {
      try {
        return JSON.parse(await readFile(file, "utf8"));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw error;
      }
    },
    async writeAll(rows) {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(rows, null, 2));
    },
  };
}

/** Supabase에 표를 아직 만들지 않았을 때의 오류 번호 */
export const NO_TABLE = "PGRST205";

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}
