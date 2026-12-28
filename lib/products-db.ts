import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid, type JsonTable } from "./db";
import type { Product, ProductInput } from "./product";
import { openStorage, type Mine } from "./storage";

/** 제품을 읽고 쓰는 곳. 어디에 저장할지는 lib/storage.ts 가 정한다. */
type Store = {
  list(): Promise<Product[]>;
  get(id: string): Promise<Product | null>;
  create(input: ProductInput): Promise<string>;
  update(id: string, input: ProductInput): Promise<void>;
  remove(id: string): Promise<void>;
};

export async function productStore(): Promise<Store> {
  const { client, userId, mine, table } = await openStorage();
  return client ? supabaseStore(client, userId, mine) : jsonStore(table("products"));
}

function supabaseStore(
  client: SupabaseClient,
  user_id: string | null,
  mine: Mine,
): Store {
  const table = client.from("products");

  return {
    async list() {
      const { data, error } = await table.select("*").filter(...mine).order("created_at");
      if (error) throw new Error(error.message);
      return data as Product[];
    },
    async get(id) {
      if (!isUuid(id)) return null;
      const { data, error } = await table
        .select("*")
        .filter(...mine)
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as Product | null;
    },
    async create(input) {
      const { data, error } = await table
        .insert({ ...input, user_id })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    async update(id, input) {
      const { error } = await table
        .update(input)
        .filter(...mine)
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
    },
    async remove(id) {
      const { error } = await table.delete().filter(...mine).eq("id", id);
      if (error) throw new Error(error.message);
    },
  };
}

function jsonStore({ readAll, writeAll }: JsonTable<Product>): Store {
  return {
    list: readAll,
    async get(id) {
      return (await readAll()).find((p) => p.id === id) ?? null;
    },
    async create(input) {
      const id = randomUUID();
      const product: Product = {
        ...input,
        id,
        image_urls: [],
        created_at: new Date().toISOString(),
      };
      await writeAll([...(await readAll()), product]);
      return id;
    },
    async update(id, input) {
      const products = await readAll();
      if (!products.some((p) => p.id === id)) throw new Error("없는 제품입니다.");
      await writeAll(products.map((p) => (p.id === id ? { ...p, ...input } : p)));
    },
    async remove(id) {
      await writeAll((await readAll()).filter((p) => p.id !== id));
    },
  };
}
