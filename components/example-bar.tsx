import { leaveExample, restartExample } from "@/app/unlock/actions";
import { inExample, isOwner } from "@/lib/access";

/** 예시 화장대를 보는 동안 모든 화면 위에 붙어 있는 띠 */
export async function ExampleBar() {
  if (!(await inExample())) return null;
  const owner = await isOwner();

  return (
    <aside
      data-example
      aria-label="예시 화장대 안내"
      className="sticky top-0 z-20 bg-ink pt-[env(safe-area-inset-top)] text-paper"
    >
      <div className="flex min-h-11 items-center gap-1 pr-2 pl-4 text-[13px]">
        <p className="flex-1 leading-snug">지어낸 예시 제품과 기록이에요</p>
        <BarButton action={restartExample}>처음으로</BarButton>
        <BarButton action={leaveExample}>{owner ? "나가기" : "로그인"}</BarButton>
      </div>
    </aside>
  );
}

function BarButton({
  action,
  children,
}: {
  action: () => Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <button type="submit" className="h-11 px-2 underline underline-offset-4">
        {children}
      </button>
    </form>
  );
}
