import Link from "next/link";
import { currentUser } from "@/lib/access";

/** 로그인한 사람에게만 보이는 내 계정 링크 */
export async function AccountLink() {
  if (!(await currentUser())) return null;
  return (
    <Link
      href="/account"
      className="-my-3 flex h-11 items-center text-[15px] underline underline-offset-4"
    >
      내 계정
    </Link>
  );
}
