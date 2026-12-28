import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { secondaryButton } from "@/components/button-style";
import { Wall } from "@/components/wall";
import { currentUser } from "@/lib/access";
import { hasOldRows } from "@/lib/account-data";
import { PROVIDERS } from "@/lib/login";
import { logOut } from "./actions";
import { LeaveButton } from "./leave-button";
import { MoveForm } from "./move-form";

export const metadata: Metadata = { title: "내 계정" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const provider = PROVIDERS.find(({ id }) => id === user.provider)?.name;
  // 배포한 앱에서 비밀번호를 정하지 않았으면 옮길 수 있는 사람이 없다
  const locked = Boolean(process.env.APP_PASSWORD);
  const movable = (locked || !process.env.VERCEL) && (await hasOldRows());

  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">
          {user.name ? `${user.name} 님` : "내 계정"}
        </h1>
        <p className="mt-1 pb-6 text-[15px] text-sub">{provider}로 로그인했어요.</p>
      </Wall>
      <div className="px-6 pt-7">
        {movable && <MoveForm locked={locked} />}
        <form action={logOut}>
          <button type="submit" className={secondaryButton}>
            로그아웃
          </button>
        </form>
        <LeaveButton />
      </div>
    </>
  );
}
