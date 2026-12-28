"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { parseProductForm } from "@/lib/product";
import { productStore } from "@/lib/products-db";

/** 새 제품을 저장하거나(id 없음) 기존 제품을 고친다. 실패하면 안내 문구를 돌려준다. */
export async function saveProduct(
  id: string | null,
  form: FormData,
): Promise<{ error: string }> {
  const parsed = parseProductForm(form);
  if ("error" in parsed) return parsed;

  let savedId = id;
  try {
    const store = await productStore();
    if (savedId) await store.update(savedId, parsed.input);
    else savedId = await store.create(parsed.input);
  } catch (error) {
    // 로그인이 풀렸으면 로그인 화면으로 간다
    unstable_rethrow(error);
    console.error("제품 저장 실패:", error);
    return { error: "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }

  revalidatePath("/", "layout");
  redirect(id ? `/vanity/${savedId}` : "/vanity");
}

export async function deleteProduct(id: string): Promise<{ error: string }> {
  try {
    await (await productStore()).remove(id);
  } catch (error) {
    // 로그인이 풀렸으면 로그인 화면으로 간다
    unstable_rethrow(error);
    console.error("제품 삭제 실패:", error);
    return { error: "삭제하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }

  revalidatePath("/", "layout");
  redirect("/vanity");
}
