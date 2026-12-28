import "server-only";

import { randomUUID } from "node:crypto";
import { DbError, fileTable, isUuid, supabase } from "./db";
import type { ProviderId } from "./login";
import { readSkinType, type SkinType } from "./skin-type";

/** 가입한 사람. 이메일이나 비밀번호는 저장하지 않는다. */
export type User = {
  id: string;
  provider: ProviderId;
  /** 카카오나 네이버, 구글이 정한 이 사람의 번호 */
  provider_id: string;
  /** 별명. 받지 못했으면 null */
  name: string | null;
  /** 평소 피부타입. 아직 설문을 하지 않았으면 null */
  skin_type: SkinType | null;
};

const file = () => fileTable<User>("users");

/** 처음 온 사람이면 가입시키고, 온 적이 있으면 그 사람의 번호를 돌려준다 */
export async function signUp(
  provider: ProviderId,
  provider_id: string,
  name: string | null,
): Promise<string> {
  const client = supabase();
  if (client) {
    const { data, error } = await client
      .from("users")
      .upsert({ provider, provider_id, name }, { onConflict: "provider,provider_id" })
      .select("id")
      .single();
    if (error) throw new DbError(error);
    return data.id;
  }
  const users = await file().readAll();
  const old = users.find((u) => u.provider === provider && u.provider_id === provider_id);
  const user: User = {
    id: old?.id ?? randomUUID(),
    provider,
    provider_id,
    name,
    skin_type: old?.skin_type ?? null,
  };
  await file().writeAll([...users.filter((u) => u !== old), user]);
  return user.id;
}

export async function findUser(id: string): Promise<User | null> {
  if (!isUuid(id)) return null;
  const client = supabase();
  if (!client) return readUser((await file().readAll()).find((u) => u.id === id));
  const { data, error } = await client
    .from("users")
    // skin_type 칸을 아직 만들지 않았어도 앱이 열리게 칸 이름을 적지 않는다
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return readUser(data);
}

function readUser(row: User | null | undefined): User | null {
  return row ? { ...row, skin_type: readSkinType(row.skin_type) } : null;
}

export async function setSkinType(id: string, skin_type: SkinType): Promise<void> {
  const client = supabase();
  if (client) {
    const { error } = await client.from("users").update({ skin_type }).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const users = await file().readAll();
  await file().writeAll(users.map((u) => (u.id === id ? { ...u, skin_type } : u)));
}

/** 탈퇴. Supabase에서는 그 사람의 제품과 기록도 함께 지워진다. */
export async function deleteUser(id: string): Promise<void> {
  const client = supabase();
  if (client) {
    const { error } = await client.from("users").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  await file().writeAll((await file().readAll()).filter((u) => u.id !== id));
}
