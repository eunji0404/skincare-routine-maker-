import Link from "next/link";
import { primaryButton } from "@/components/button-style";

export default function NotFound() {
  return (
    <div className="px-6 pt-24">
      <h1 className="title text-2xl">찾는 화면이 없어요</h1>
      <p className="mt-2 text-sub">이미 뺀 제품일 수 있어요.</p>
      <Link href="/vanity" className={`mt-8 ${primaryButton}`}>
        내 화장대로 가기
      </Link>
    </div>
  );
}
