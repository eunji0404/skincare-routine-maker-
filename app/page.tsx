import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { primaryButton, secondaryButton } from "@/components/button-style";
import { ExampleLink } from "@/components/example-link";
import { SafetyNotice } from "@/components/safety-notice";
import { SkinPicker } from "@/components/skin-picker";
import { Shelf, Wall } from "@/components/wall";
import { needsSkinChoice } from "@/lib/access";
import { TIMES, type ActiveStatus } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { loadBoard, type BoardItem } from "@/lib/board";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { addDays, currentSlot, formatToday } from "@/lib/date";
import { defaultLook, lookOf } from "@/lib/product";

const PER_SHELF = 3;

export default async function HomePage() {
  // 빌드한 날이 아니라 접속한 날의 날짜가 나오게 한다
  await connection();
  // 로그인하면 이 화면으로 온다. 피부타입을 아직 모르면 먼저 묻는다.
  if (await needsSkinChoice()) redirect("/account/skin?first=1");
  // 새벽 4시까지는 전날로 본다. 오늘의 조합과 같은 날에 남겨야 한다.
  const { date: today, time } = currentSlot();
  const yesterday = addDays(today, -1);
  const [board, logs, uses] = await Promise.all([
    loadBoard(),
    dailyLogStore().then((store) => store.list()),
    activeStore().then((store) => store.uses()),
  ]);
  const log = logs.find(({ date }) => date === today);
  const usedYesterday = TIMES.map(({ key, label }) => ({
    label,
    names: uses
      .filter(({ date, time }) => date === yesterday && time === key)
      .map(({ product_name }) => product_name)
      // 최근 것부터 오므로 바른 순서로 되돌린다
      .reverse(),
  })).filter(({ names }) => names.length > 0);
  const rows: BoardItem[][] = [];
  for (let i = 0; i < board.length; i += PER_SHELF) {
    rows.push(board.slice(i, i + PER_SHELF));
  }

  return (
    <>
      <div className="bg-wall pb-6">
        <Wall>
          <p className="text-[15px] text-sub">{formatToday()}</p>
          <h1 className="emph mt-2 text-[29px] leading-snug tracking-tight">
            오늘은
            <br />
            무엇을 바를까요?
          </h1>
        </Wall>
        <h2 className="sr-only">액티브 기록판</h2>
        {rows.map((row) => (
          <BoardShelf key={row[0].active} items={row} />
        ))}
        {board.length === 0 && <EmptyBoard />}
      </div>

      <div className="px-6 pt-7">
        <h2 className="emph text-2xl tracking-tight">오늘 피부 어때요?</h2>
        {usedYesterday.length > 0 ? (
          <>
            <p className="mt-1 text-[15px] leading-relaxed text-sub">
              어제 바른 제품의 피드백으로도 남겨 둘게요.
            </p>
            <dl className="mt-2 text-[15px] leading-relaxed">
              {usedYesterday.map(({ label, names }) => (
                <div key={label} className="flex gap-3">
                  <dt className="shrink-0 text-sub">어제 {label}</dt>
                  <dd>{names.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="mt-1 text-[15px] leading-relaxed text-sub">
            여러 개를 골라도 돼요. 어제 바른 기록이 없어요.{" "}
            <Link
              href={`/logs?day=${yesterday}`}
              className="text-ink underline underline-offset-4"
            >
              어제 바른 것 적기
            </Link>
          </p>
        )}
        <SkinPicker
          key={today}
          date={today}
          states={log?.feedback ?? []}
          label="오늘 피부 상태"
          settled={time === "pm"}
        />
        <Link href="/today" className={`mt-6 ${primaryButton}`}>
          오늘의 조합 보기
        </Link>
        <SafetyNotice />
      </div>
    </>
  );
}

function BoardShelf({ items }: { items: BoardItem[] }) {
  return (
    <div className="relative mt-9">
      <div className="absolute inset-x-0 top-37">
        <Shelf />
      </div>
      <ul className="relative grid grid-cols-3 px-2">
        {items.map(({ active, products, status }) => (
          <li key={active} className="min-w-0">
            <Link
              href={`/actives/${encodeURIComponent(active)}`}
              className="block pb-2 text-center"
            >
              <span className="flex h-40 items-end justify-center">
                <Bottle
                  look={products[0] ? lookOf(products[0]) : defaultLook("기타")}
                  className="h-auto max-h-38 max-w-full"
                />
              </span>
              <span className="emph mt-7 block text-[15px]">{active}</span>
              <StatusBadge status={status} />
              <span className="mt-1.5 block text-[13px] leading-snug text-sub">
                {status.lastUsed ? (
                  <>
                    마지막 {status.lastUsed}
                    <br />
                    7일 동안 {status.weekCount}번
                  </>
                ) : (
                  "아직 기록 없음"
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const BADGE: Record<ActiveStatus["state"], string> = {
  rest: "bg-rest text-white",
  care: "border border-rest text-rest",
  used: "bg-blush",
  ok: "border border-line bg-paper",
  unset: "text-sub underline underline-offset-4",
};

function StatusBadge({ status }: { status: ActiveStatus }) {
  return (
    <span className="mt-1.5 flex justify-center">
      <span
        className={`rounded-full px-2.5 py-0.5 text-[13px] ${BADGE[status.state]}`}
      >
        {status.label}
      </span>
    </span>
  );
}

function EmptyBoard() {
  return (
    <div className="px-6 pt-10">
      <p className="leading-relaxed text-sub">
        레티놀, AHA, 비타민C처럼 쉬는 날이 필요한 액티브만 여기에 모아요.
        제품을 등록하면 마지막으로 쓴 날을 알려 드려요.
      </p>
      <Link href="/vanity/new" className={`mt-6 ${secondaryButton}`}>
        제품 추가하기
      </Link>
      <ExampleLink />
    </div>
  );
}
