import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { primaryButton } from "@/components/button-style";
import { ExampleLink } from "@/components/example-link";
import { Logo } from "@/components/logo";
import { SafetyNotice } from "@/components/safety-notice";
import { SkinPicker } from "@/components/skin-picker";
import { mySkinType, needsSkinChoice } from "@/lib/access";
import { TIMES } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import { boardOf } from "@/lib/board";
import { APP_NAME } from "@/lib/brand";
import { statesNow } from "@/lib/daily-log";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { addDays, currentSlot, formatToday } from "@/lib/date";
import { homeOf, type HomeRow } from "@/lib/home";
import { defaultLook, lookOf } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { planRoutines } from "@/lib/routine";

export default async function HomePage() {
  // 빌드한 날이 아니라 접속한 날의 날짜가 나오게 한다
  await connection();
  // 로그인하면 이 화면으로 온다. 피부타입을 아직 모르면 먼저 묻는다.
  if (await needsSkinChoice()) redirect("/account/skin?first=1");
  // 새벽 4시까지는 전날로 본다. 오늘의 조합과 같은 날에 남겨야 한다.
  const { date: today, time } = currentSlot();
  const yesterday = addDays(today, -1);
  const actives = await activeStore();
  const [products, uses, settings, skin, logs] = await Promise.all([
    productStore().then((store) => store.list()),
    actives.uses(),
    actives.settings(),
    mySkinType(),
    dailyLogStore().then((store) => store.list()),
  ]);
  const log = logs.find(({ date }) => date === today);
  const states = statesNow(log, time);
  const plans =
    states.length > 0
      ? planRoutines({
          products,
          uses,
          settings,
          states,
          skin,
          cleanserIds: [],
          waterOnly: false,
          today,
          now: time,
        })
      : [];
  const { title, why, rows } = homeOf({
    board: boardOf({ products, uses, settings, skin, today }),
    products,
    uses,
    plans,
    states,
    skin,
    today,
    time,
  });
  const usedYesterday = TIMES.map(({ key, label }) => ({
    label,
    names: uses
      .filter((use) => use.date === yesterday && use.time === key)
      .map(({ product_name }) => product_name)
      // 최근 것부터 오므로 바른 순서로 되돌린다
      .reverse(),
  })).filter(({ names }) => names.length > 0);

  return (
    <div className="overflow-hidden px-6 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <Logo className="size-7" />
        <p className="title text-lg">{APP_NAME}</p>
        <p className="ml-auto text-[13px] text-sub">{formatToday()}</p>
      </div>

      <div aria-live="polite">
        <h1 className="title mt-7 text-[29px] leading-snug">
          {title[0]}
          <br />
          {title[1]}
        </h1>
        {/* 문장 길이가 달라도 구슬이 움직이지 않게 두 줄 자리를 비워 둔다 */}
        <p className="relative z-10 mt-2 min-h-[3.25em] text-[15px] leading-relaxed text-sub">{why}</p>
      </div>

      <div className="mt-6">
        <SkinPicker
          key={today}
          date={today}
          states={states}
          label="오늘 피부 상태"
          later={time === "pm" && Boolean(log?.feedback.length)}
          orb
        />
      </div>

      <h2 className="sr-only">내 액티브</h2>
      {rows.length > 0 ? (
        <ul className="relative mt-5 border-t border-line">
          {rows.map((row) => (
            <ActiveRow key={row.name} row={row} />
          ))}
        </ul>
      ) : (
        <EmptyBoard />
      )}

      {products.length > 0 && (
        <Link href="/today" className={`mt-6 ${primaryButton}`}>
          오늘 루틴 보기
        </Link>
      )}

      <div className="mt-6 text-[15px] leading-relaxed text-sub">
        {usedYesterday.length > 0 ? (
          <>
            <p>오늘 처음 고른 피부 상태는 어제 바른 제품의 피드백으로도 남아요.</p>
            <dl className="mt-1">
              {usedYesterday.map(({ label, names }) => (
                <div key={label} className="flex gap-3">
                  <dt className="shrink-0">어제 {label}</dt>
                  <dd className="text-ink">{names.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          products.length > 0 && (
            <p>
              어제 바른 기록이 없어요.{" "}
              <Link
                href={`/logs?day=${yesterday}`}
                className="text-ink underline underline-offset-4"
              >
                어제 바른 것 적기
              </Link>
            </p>
          )
        )}
      </div>
      <SafetyNotice />
    </div>
  );
}

const TONES: Record<HomeRow["tone"], string> = {
  now: "border-cocoa bg-cocoa text-white",
  care: "border-rest text-rest",
  quiet: "border-line text-sub",
};

function ActiveRow({ row }: { row: HomeRow }) {
  const { name, href, product, medicine, detail, badge, tone } = row;
  return (
    <li className="border-b border-line">
      <Link href={href} className="flex min-h-21 items-center gap-3 py-2.5">
        <span className="flex h-16 w-12 shrink-0 items-end justify-center">
          <Bottle
            look={product ? lookOf(product) : defaultLook("기타")}
            className="h-auto max-h-16 max-w-14"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="emph text-[17px]">{name}</span>
          {medicine && (
            <span className="ml-1.5 rounded-full border border-line px-2 py-0.5 text-xs text-sub">
              약
            </span>
          )}
          <span className="mt-0.5 block text-[13px] text-sub">{detail}</span>
        </span>
        <span
          className={`shrink-0 rounded-full border px-3 py-1 text-[13px] whitespace-nowrap ${TONES[tone]}`}
        >
          {badge}
        </span>
      </Link>
    </li>
  );
}

function EmptyBoard() {
  return (
    <div className="relative mt-6 border-t border-line pt-6">
      <p className="leading-relaxed text-sub">
        제품을 등록하면 오늘 쓸 액티브와 쉴 액티브를 여기에서 알려 드려요.
      </p>
      <Link href="/vanity/new" className={`mt-5 ${primaryButton}`}>
        내 액티브 등록하기
      </Link>
      <ExampleLink />
    </div>
  );
}
