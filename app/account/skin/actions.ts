"use server";

import { redirect } from "next/navigation";
import { currentUser, postponeSkinChoice } from "@/lib/access";
import { save, type SaveResult } from "@/lib/save";
import { readSkinType, type SkinType } from "@/lib/skin-type";
import { setSkinType } from "@/lib/users-db";

export async function saveSkinType(answer: SkinType, first: boolean): Promise<SaveResult> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const skin = readSkinType(answer);
  if (!skin) return { error: "답을 다시 골라 주세요." };
  const result = await save(() => setSkinType(user.id, skin));
  if (result.error) return result;
  redirect(first ? "/" : "/account");
}

export async function answerLater(): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  await postponeSkinChoice(user.id);
  redirect("/");
}
