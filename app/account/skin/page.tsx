import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { SkinForm } from "./skin-form";

export const metadata: Metadata = { title: "내 피부타입" };

export default async function SkinTypePage({ searchParams }: PageProps<"/account/skin">) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { first } = await searchParams;
  return <SkinForm saved={user.skin_type} first={first !== undefined && !user.skin_type} />;
}
