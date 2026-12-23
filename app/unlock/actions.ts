"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isOwner, showExample, unlock } from "@/lib/access";
import { resetExample } from "@/lib/example-storage";

/** 비밀번호가 맞으면 내 화장대를 연다 */
export async function openMine(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  // 여러 번 찍어 보기 어렵게 조금 기다린다
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (!(await unlock(String(form.get("password") ?? "")))) {
    return { error: "비밀번호가 맞지 않아요." };
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function enterExample(): Promise<void> {
  await showExample(true);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function leaveExample(): Promise<void> {
  if (!(await isOwner())) redirect("/unlock");
  await showExample(false);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function restartExample(): Promise<void> {
  await resetExample();
  revalidatePath("/", "layout");
  redirect("/");
}
