import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** 파일이나 칸 하나에 통째로 읽고 쓰는 작은 표 */
export type JsonTable<Row> = {
  readAll(): Promise<Row[]>;
  writeAll(rows: Row[]): Promise<void>;
};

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

/** 고칠 방법을 알려 줄 수 있게 오류 번호를 남긴다 */
export class DbError extends Error {
  readonly code: string;
  constructor({ message, code }: { message: string; code: string }) {
    super(message);
    this.code = code;
  }
}

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}
