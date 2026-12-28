"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canMoveOld, currentUser } from "@/lib/access";
import { deleteAccount, moveOldRows } from "@/lib/account-data";
import { signOut } from "@/lib/auth";

export async function logOut(): Promise<void> {
  await signOut({ redirect: false });
  revalidatePath("/", "layout");
  redirect("/");
}

/** 로그인을 켜기 전에 저장한 제품과 기록을 내 계정으로 옮긴다 */
export async function moveOld(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const user = await currentUser();
  if (!user) redirect("/login");
  // 여러 번 찍어 보기 어렵게 조금 기다린다
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (!canMoveOld(String(form.get("password") ?? ""))) {
    return { error: "비밀번호가 맞지 않아요." };
  }
  try {
    await moveOldRows(user.id);
  } catch (error) {
    console.error("전에 쓰던 화장대 옮기기 실패:", error);
    return { error: "옮기지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }
  revalidatePath("/", "layout");
  redirect("/vanity");
}

export async function leave(): Promise<{ error: string }> {
  const user = await currentUser();
  if (!user) redirect("/login");
  try {
    await deleteAccount(user.id);
  } catch (error) {
    console.error("탈퇴 실패:", error);
    return { error: "탈퇴하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  }
  await signOut({ redirect: false });
  revalidatePath("/", "layout");
  redirect("/");
}
