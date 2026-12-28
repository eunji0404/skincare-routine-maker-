import "server-only";

import { fileTable, supabase } from "./db";
import { fileOf, TABLES, type TableName } from "./storage";
import { deleteUser } from "./users-db";

/**
 * 소셜 로그인을 켜기 전에 저장한 제품과 기록은 주인이 적혀 있지 않다.
 * 비밀번호를 아는 사람이 자기 계정으로 한 번 옮길 수 있다.
 */
export async function hasOldRows(): Promise<boolean> {
  const client = supabase();
  if (!client) return (await fileTable("products").readAll()).length > 0;
  const { count, error } = await client
    .from("products")
    .select("id", { count: "exact", head: true })
    .is("user_id", null);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

/** 하루나 액티브마다 한 줄인 표에서 같은 줄인지 가리는 칸 */
const ONE_PER: Partial<Record<TableName, string>> = {
  active_settings: "active_name",
  daily_logs: "date",
};

/** 이미 내 계정에 있는 날짜와 설정은 내 것을 남긴다 */
export async function moveOldRows(userId: string): Promise<void> {
  const client = supabase();
  if (client) {
    const { error } = await client.rpc("move_old_rows", { new_owner: userId });
    if (error) throw new Error(error.message);
    return;
  }
  for (const name of TABLES) {
    type Row = Record<string, unknown>;
    const from = fileTable<Row>(name);
    const to = fileTable<Row>(fileOf(name, userId));
    const [old, mine] = [await from.readAll(), await to.readAll()];
    const key = ONE_PER[name];
    const stays = (row: Row) => key !== undefined && mine.some((m) => m[key] === row[key]);
    await to.writeAll([...old.filter((row) => !stays(row)), ...mine]);
    await from.writeAll(old.filter(stays));
  }
}

/** 탈퇴하면서 제품과 기록을 모두 지운다 */
export async function deleteAccount(userId: string): Promise<void> {
  if (!supabase()) {
    for (const name of TABLES) await fileTable(fileOf(name, userId)).writeAll([]);
  }
  await deleteUser(userId);
}
