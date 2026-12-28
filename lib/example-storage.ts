import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { addDays, todayIso } from "./date";
import { fileTable, isUuid, supabase, type JsonTable } from "./db";
import { exampleData } from "./example-data";
import type { TableName } from "./storage";

/**
 * 예시 화장대에서 바꾼 내용을 두는 곳.
 *
 * 처음에는 아무것도 저장하지 않고 lib/example-data.ts 의 예시를 보여 준다.
 * 무언가 바꾸면 브라우저마다 따로 저장하므로 보는 사람끼리도 섞이지 않는다.
 * 날짜가 바뀌면 오늘에 맞춘 새 예시로 다시 시작한다.
 */
type Row = {
  /** 브라우저마다 하나씩 주는 번호 */
  space_id: string;
  table_name: string;
  date: string;
  rows: unknown[];
};

const COOKIE = "example_space";
/** 한 표에 저장할 수 있는 글자 수. 아무나 쓰는 곳이라 크기를 막아 둔다. */
const MAX_LENGTH = 300_000;

export function exampleTable<T>(name: TableName): JsonTable<T> {
  return {
    async readAll() {
      const today = todayIso();
      const id = await spaceId();
      const saved = id && (await load(id, name));
      return (
        saved && saved.date === today ? saved.rows : exampleData(today)[name]
      ) as T[];
    },
    async writeAll(rows) {
      if (JSON.stringify(rows).length > MAX_LENGTH) {
        throw new Error("예시 화장대에 저장할 수 있는 크기를 넘었습니다.");
      }
      await store({ space_id: await openSpace(), table_name: name, date: todayIso(), rows });
    },
  };
}

/** 이 브라우저의 번호. 없으면 새로 만든다. 답을 보내기 시작하면 쿠키를 만들 수 없으니 그 전에 부른다. */
export async function openSpace(): Promise<string> {
  const saved = await spaceId();
  if (saved) return saved;
  const id = randomUUID();
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
  });
  return id;
}

/** 예시에서 바꾼 것을 모두 지우고 처음 상태로 돌린다 */
export async function resetExample(): Promise<void> {
  const id = await spaceId();
  if (!id) return;
  const client = supabase();
  if (client) {
    const { error } = await client.from("example_rows").delete().eq("space_id", id);
    if (error) throw new Error(error.message);
  } else {
    const file = fileTable<Row>("example_rows");
    await file.writeAll((await file.readAll()).filter((row) => row.space_id !== id));
  }
  (await cookies()).delete(COOKIE);
}

async function spaceId(): Promise<string | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  return id && isUuid(id) ? id : null;
}

async function load(id: string, name: string): Promise<Row | undefined> {
  const client = supabase();
  if (!client) {
    return (await fileTable<Row>("example_rows").readAll()).find(
      (row) => row.space_id === id && row.table_name === name,
    );
  }
  const { data, error } = await client
    .from("example_rows")
    .select("*")
    .eq("space_id", id)
    .eq("table_name", name)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? undefined;
}

async function store(row: Row): Promise<void> {
  // 지난 예시는 다시 볼 일이 없으니 저장할 때마다 치운다
  const old = addDays(row.date, -1);
  const client = supabase();
  if (!client) {
    const file = fileTable<Row>("example_rows");
    const others = (await file.readAll()).filter(
      (other) =>
        other.date >= old &&
        !(other.space_id === row.space_id && other.table_name === row.table_name),
    );
    return file.writeAll([...others, row]);
  }
  const { error } = await client.from("example_rows").upsert(row);
  if (error) throw new Error(error.message);
  await client.from("example_rows").delete().lt("date", old);
}
