"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isOwner, showExample, unlock } from "@/lib/access";
import { signIn } from "@/lib/auth";
import { resetExample } from "@/lib/example-storage";
import { readyProviders } from "@/lib/login";

/** 고른 회사의 로그인 화면으로 보낸다. 처음이면 가입도 함께 된다. */
export async function startLogin(provider: string): Promise<void> {
  const ready = readyProviders(process.env).find(({ id }) => id === provider);
  if (!ready) redirect("/login");
  await showExample(false);
  await signIn(ready.id, { redirectTo: "/" });
}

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
  if (!(await isOwner())) redirect("/login");
  await showExample(false);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function restartExample(): Promise<void> {
  await resetExample();
  revalidatePath("/", "layout");
  redirect("/");
}
