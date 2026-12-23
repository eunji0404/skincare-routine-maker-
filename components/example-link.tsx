import { enterExample } from "@/app/unlock/actions";
import { inExample } from "@/lib/access";

/** 내 화장대에서 예시 화장대로 가는 버튼 */
export async function ExampleLink() {
  if (await inExample()) return null;
  return (
    <form action={enterExample} className="mt-6 text-center">
      <button type="submit" className="min-h-11 text-[15px] underline underline-offset-4">
        예시 화장대 구경하기
      </button>
    </form>
  );
}
