import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Product, ProductInput } from "./product";

/**
 * 제품을 읽고 쓰는 곳. 서버에서만 쓸 수 있다.
 *
 * .env.local 에 Supabase 값이 있으면 Supabase에 저장하고,
 * 없으면 이 컴퓨터의 .data/products.json 파일에 저장한다 (연습용).
 */
type Store = {
  list(): Promise<Product[]>;
  get(id: string): Promise<Product | null>;
  create(input: ProductInput): Promise<string>;
  update(id: string, input: ProductInput): Promise<void>;
  remove(id: string): Promise<void>;
};

export function usesLocalFile(): boolean {
  return !process.env.SUPABASE_URL && !process.env.SUPABASE_SECRET_KEY;
}

export function productStore(): Store {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) return supabaseStore(url, key);
  if (usesLocalFile() && !process.env.VERCEL) return localStore;
  throw new Error(
    "SUPABASE_URL 과 SUPABASE_SECRET_KEY 를 둘 다 설정해야 합니다.",
  );
}

function supabaseStore(url: string, key: string): Store {
  const table = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).from("products");

  return {
    async list() {
      const { data, error } = await table.select("*").order("created_at");
      if (error) throw new Error(error.message);
      return data as Product[];
    },
    async get(id) {
      if (!isUuid(id)) return null;
      const { data, error } = await table.select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data as Product | null;
    },
    async create(input) {
      const { data, error } = await table.insert(input).select("id").single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    async update(id, input) {
      const { error } = await table.update(input).eq("id", id).select("id").single();
      if (error) throw new Error(error.message);
    },
    async remove(id) {
      const { error } = await table.delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
  };
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}

const FILE = path.join(process.cwd(), ".data", "products.json");

async function readAll(): Promise<Product[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(products: Product[]): Promise<void> {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(products, null, 2));
}

const localStore: Store = {
  list: readAll,
  async get(id) {
    return (await readAll()).find((p) => p.id === id) ?? null;
  },
  async create(input) {
    const id = randomUUID();
    const product: Product = {
      ...input,
      id,
      actives: [],
      estimated: false,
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
