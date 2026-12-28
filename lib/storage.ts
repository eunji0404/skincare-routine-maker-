import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { currentUser, inExample, isOwner } from "./access";
import { fileTable, supabase, type JsonTable } from "./db";
import { exampleTable } from "./example-storage";

export type Mine = [column: "user_id", operator: "eq" | "is", value: string];

type Storage = {
  /** Supabase 연결. null이면 table을 쓴다. */
  client: SupabaseClient | null;
  /** 이 화장대 주인의 번호. 소셜 로그인을 켜지 않았으면 null */
  userId: string | null;
  /**
   * Supabase에서 이 사람의 줄만 고르는 조건. 읽거나 고치거나 지울 때마다
   * `.filter(...mine)`을 붙인다. 빠뜨리면 다른 사람의 기록이 섞인다.
   */
  mine: Mine;
  table<Row>(name: TableName): JsonTable<Row>;
};

/** 사람마다 따로 저장하는 표 */
export const TABLES = [
  "products",
  "product_uses",
  "active_settings",
  "daily_logs",
  "agent_runs",
] as const;

export type TableName = (typeof TABLES)[number];

/**
 * 지금 화면이 쓸 저장소를 연다. 서버에서만 쓸 수 있다.
 *
 * 로그인하지 않았으면 로그인 화면으로 보낸다.
 * 예시 화장대를 보고 있으면 예시 저장소를 열어서 내 기록과 섞이지 않는다.
 * 내 화장대는 .env.local 에 Supabase 값이 있으면 Supabase에, 없으면 이
 * 컴퓨터의 .data 폴더에 저장한다 (연습용).
 */
export async function openStorage(): Promise<Storage> {
  if (!(await isOwner())) redirect("/login");
  const example = await inExample();
  const userId = example ? null : ((await currentUser())?.id ?? null);
  return {
    client: example ? null : supabase(),
    userId,
    mine: userId ? ["user_id", "eq", userId] : ["user_id", "is", "null"],
    table: example ? exampleTable : (name) => fileTable(fileOf(name, userId)),
  };
}

/** 이 컴퓨터에 저장할 때 쓰는 파일 이름 */
export function fileOf(name: TableName, userId: string | null): string {
  return userId ? `${name}-${userId}` : name;
}
