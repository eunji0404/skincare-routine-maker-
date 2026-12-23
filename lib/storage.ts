import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 저장할 곳을 정한다. 서버에서만 쓸 수 있다.
 *
 * .env.local 에 Supabase 값이 있으면 Supabase에 저장하고,
 * 없으면 이 컴퓨터의 .data 폴더에 저장한다 (연습용).
 */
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
export function localTable<Row>(name: string) {
  const file = path.join(process.cwd(), ".data", `${name}.json`);
  return {
    async readAll(): Promise<Row[]> {
      try {
        return JSON.parse(await readFile(file, "utf8"));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw error;
      }
    },
    async writeAll(rows: Row[]): Promise<void> {
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, JSON.stringify(rows, null, 2));
    },
  };
}

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}
