import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { SafetyNotice } from "@/components/safety-notice";
import { SkinPicker } from "@/components/skin-picker";
import { Shelf, Wall } from "@/components/wall";
import { TIMES, type Use } from "@/lib/actives";
import { activeStore } from "@/lib/actives-db";
import type { DailyLog } from "@/lib/daily-log";
import { dailyLogStore } from "@/lib/daily-logs-db";
import { formatDay, isIsoDate, monthDays, shiftMonth, todayIso } from "@/lib/date";
import {
  goodDaysOf,
  MIN_GOOD_DAYS,
  MIN_SYMPTOM_DAYS,
  symptomDaysOf,
  type Combo,
  type GoodDays,
  type SymptomDays,
} from "@/lib/good-days";
import { CATEGORIES, defaultLook, lookOf, type Product } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { labelsOf, SKIN_STATES, SKIN_WORDS, type SkinState } from "@/lib/skin-states";
import { isMedicine } from "@/lib/understand";
import { SlotLog } from "./slot-log";

export const metadata: Metadata = { title: "기록" };

export default async function LogsPage({ searchParams }: PageProps<"/logs">) {
  await connection();
  const { day: asked } = await searchParams;
  const today = todayIso();
  const day =
    typeof asked === "string" && isIsoDate(asked) && asked <= today ? asked : today;

  const [products, uses, logs] = await Promise.all([
    productStore().then((store) => store.list()),
    activeStore().then((store) => store.uses()),
    dailyLogStore().then((store) => store.list()),
  ]);
  const productOf = (id: string | null) => products.find((p) => p.id === id);
  /** 바르는 순서. 화장대에서 뺀 제품은 맨 뒤 */
  const order = (id: string | null) => {
    const product = productOf(id);
    return product ? CATEGORIES.indexOf(product.category) : CATEGORIES.length;
  };
  const log = logs.find(({ date }) => date === day);
  const choices = products.map(({ id, name, category }) => ({ id, name, category }));
  // 약은 치료 효과가 있다는 말로 읽힐 수 있어서 조합에 넣지 않는다
  const cosmetics = uses.filter(
    ({ product_id, product_name }) =>
      !isMedicine({
        name: product_name,
        ingredients: productOf(product_id)?.ingredients ?? [],
      }),
  );

  return (
    <>
      <Wall>
        <h1 className="title text-[29px]">기록</h1>
        <Calendar day={day} today={today} logs={logs} uses={uses} />
      </Wall>

      <div className="px-6 pt-7">
        <h2 className="title text-2xl">
          {formatDay(day)}
          {day === today && " 오늘"}
        </h2>
        <h3 className="emph mt-5 text-lg">피부 상태</h3>
        <SkinPicker
          key={day}
          date={day}
          states={log?.feedback ?? []}
          label={`${formatDay(day)} 피부 상태`}
        />
        {TIMES.map(({ key }) => (
          <SlotLog
            key={`${day} ${key}`}
            date={day}
            time={key}
            used={uses
              .filter(({ date, time }) => date === day && time === key)
              .sort((a, b) => order(a.product_id) - order(b.product_id))
              .map(({ product_id, product_name }) => ({
                id: product_id,
                name: product_name,
              }))}
            products={choices}
          />
        ))}
        {log && log.skin_states.length > 0 && labelsOf(log.skin_states) !== labelsOf(log.feedback) && (
          <p className="mt-6 text-[15px] text-sub">
            루틴을 고를 때 피부 상태: {labelsOf(log.skin_states)}
          </p>
        )}
      </div>

      <GoodDaysSection
        result={goodDaysOf(logs, cosmetics)}
        productOf={productOf}
        order={order}
      />
      <SymptomDaysSection result={symptomDaysOf(logs, cosmetics)} />
    </>
  );
}

/** 피부 상태별 구슬 그림. components/orb.tsx의 정지 그림과 같다. */
const ORB_SRC: Record<SkinState, string> = {
  괜찮음: "/orbs/good.webp",
  건조: "/orbs/dry.webp",
  번들거림: "/orbs/oily.webp",
  예민: "/orbs/red.webp",
  트러블: "/orbs/spot.webp",
};

/** 여러 상태를 골랐으면 홈 구슬처럼 가장 조심해야 하는 것을 보여 준다 */
const ORB_ORDER: SkinState[] = ["예민", "트러블", "건조", "번들거림", "괜찮음"];

function Calendar({
  day,
  today,
  logs,
  uses,
}: {
  day: string;
  today: string;
  logs: DailyLog[];
  uses: Use[];
}) {
  const previous = shiftMonth(day, -1);
  const next = shiftMonth(day, 1);
  const [year, month] = day.split("-").map(Number);
  const used = new Set(uses.map(({ date }) => date));
  const logOf = new Map(logs.map((log) => [log.date, log]));

  return (
    <div className="-mx-3 mt-4 pb-5">
      <div className="flex items-center justify-between">
        <MonthLink href={`/logs?day=${previous}`} label="지난달" path="M14.5 6 8.5 12l6 6" />
        <p className="emph">
          {year}년 {month}월
        </p>
        {next <= today ? (
          <MonthLink href={`/logs?day=${next}`} label="다음 달" path="M9.5 6l6 6-6 6" />
        ) : (
          <span className="size-11" />
        )}
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 text-center text-[13px] text-sub">
        {[..."일월화수목금토"].map((weekday) => (
          <span key={weekday} className="py-1">
            {weekday}
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-7 text-center">
        {monthDays(day).map((date, i) => {
          if (!date) return <li key={`빈칸 ${i}`} aria-hidden="true" />;
          const states = logOf.get(date)?.feedback ?? [];
          const orbState = ORB_ORDER.find((state) => states.includes(state));
          const number = (
            <span
              className={`mx-auto flex size-8 items-center justify-center rounded-full text-[15px] ${
                date === day ? "bg-cocoa text-white" : date === today ? "border border-cocoa" : ""
              }`}
            >
              {Number(date.slice(-2))}
            </span>
          );
          if (date > today) {
            return (
              <li key={date} className="pt-1 text-sub/60">
                {number}
              </li>
            );
          }
          return (
            <li key={date}>
              <Link
                href={`/logs?day=${date}`}
                scroll={false}
                aria-current={date === day ? "date" : undefined}
                aria-label={[
                  formatDay(date),
                  states.length > 0 && `피부 상태 ${labelsOf(states)}`,
                  used.has(date) && "바른 기록 있음",
                ]
                  .filter(Boolean)
                  .join(", ")}
                className="block h-16 pt-1"
              >
                {number}
                <span className="mt-0.5 flex h-6 items-center justify-center">
                  {orbState ? (
                    <Image
                      src={ORB_SRC[orbState]}
                      alt=""
                      width={24}
                      height={24}
                      unoptimized
                      className="size-6 drop-shadow-[0_1px_1.5px_rgba(71,53,43,0.16)]"
                    />
                  ) : (
                    used.has(date) && <span className="size-1 rounded-full bg-sub" />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <ul
        aria-hidden="true"
        className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 text-xs text-sub"
      >
        {SKIN_STATES.map((state) => (
          <li key={state} className="flex items-center gap-1">
            <Image
              src={ORB_SRC[state]}
              alt=""
              width={16}
              height={16}
              unoptimized
              className="size-4 drop-shadow-[0_1px_1px_rgba(71,53,43,0.14)]"
            />
            <span>{SKIN_WORDS[state].short}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MonthLink({ href, label, path }: { href: string; label: string; path: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={label}
      className="flex size-11 items-center justify-center"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d={path} />
      </svg>
    </Link>
  );
}

function GoodDaysSection({
  result,
  productOf,
  order,
}: {
  result: GoodDays;
  productOf: (id: string | null) => Product | undefined;
  order: (id: string | null) => number;
}) {
  const { goodDays, otherDays, combos } = result;
  return (
    <section className="mt-10 bg-wall pt-8 pb-7">
      <div className="px-6">
        <h2 className="title text-2xl leading-snug">
          피부가 좋았던 날
          <br />
          자주 쓴 조합
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-sub">
          {goodDays < MIN_GOOD_DAYS
            ? `전날 저녁 기록이 있는 "좋음"인 날이 ${MIN_GOOD_DAYS}번 모이면 보여 드려요. 지금은 ${goodDays}번이에요.`
            : combos.length === 0
              ? "좋았던 날마다 바른 제품이 달라서 자주 겹친 조합이 아직 없어요."
              : "좋았던 날의 전날 저녁에 함께 쓴 제품이에요."}
        </p>
      </div>
      {combos.map((combo) => (
        <ComboShelf
          key={combo.products.map(({ id, name }) => id ?? name).join()}
          combo={{
            ...combo,
            products: combo.products.toSorted((a, b) => order(a.id) - order(b.id)),
          }}
          goodDays={goodDays}
          otherDays={otherDays}
          productOf={productOf}
        />
      ))}
      <div className="px-6">
        {combos.length > 0 && (
          <p className="mt-6 text-[15px] leading-relaxed text-sub">
            기록에서 함께 나온 횟수만 센 거예요. 피부가 좋았던 이유가 이
            조합이라는 뜻은 아니에요.
          </p>
        )}
      </div>
    </section>
  );
}

function SymptomDaysSection({
  result: { withSymptoms, without, products },
}: {
  result: SymptomDays;
}) {
  return (
    <section className="px-6 pt-9">
      <h2 className="title text-2xl leading-snug">
        뭔가 났던 날
        <br />
        전날 더 자주 쓴 제품
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-sub">
        {withSymptoms < MIN_SYMPTOM_DAYS
          ? `전날 기록이 있고 "붉음·따가움"이나 "뾰루지"를 고른 날이 ${MIN_SYMPTOM_DAYS}번 모이면 보여 드려요. 지금은 ${withSymptoms}번이에요.`
          : without === 0
            ? "비교할 수 있게 다른 날의 피부 상태도 남겨 주세요."
            : products.length === 0
              ? "다른 날보다 더 자주 쓴 제품은 없어요."
              : '"붉음·따가움"이나 "뾰루지"를 고른 날과 아닌 날을 비교했어요.'}
      </p>
      {products.length > 0 && (
        <>
          <ul className="mt-3">
            {products.map((product) => (
              <li key={product.id ?? product.name} className="border-b border-line py-3">
                <p className="emph">{product.name}</p>
                <p className="mt-0.5 text-[15px] leading-relaxed text-sub">
                  뭔가 난 날 {withSymptoms}번 중 {product.withSymptoms}번, 아닌 날{" "}
                  {without}번 중 {product.without}번
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] leading-relaxed text-sub">
            기록에서 나온 횟수만 센 거예요. 이 제품 때문이라는 뜻은 아니에요. 며칠 전에
            바른 것이나 잠, 생리 주기처럼 다른 이유일 수도 있어요.
          </p>
        </>
      )}
      <SafetyNotice />
    </section>
  );
}

function ComboShelf({
  combo,
  goodDays,
  otherDays,
  productOf,
}: {
  combo: Combo;
  goodDays: number;
  otherDays: number;
  productOf: (id: string | null) => Product | undefined;
}) {
  return (
    <div className="mt-6">
      <div className="relative">
        <div className="absolute inset-x-0 top-25">
          <Shelf />
        </div>
        <ul className="relative flex justify-center px-3">
          {combo.products.map(({ id, name }) => {
            const product = productOf(id);
            const look = product ? lookOf(product) : defaultLook("기타");
            return (
              <li key={id ?? name} className="w-1/3 px-1 text-center">
                <span className="flex h-28 items-end justify-center">
                  <Bottle
                    look={look}
                    className={look.shape === "jar" ? "h-12 w-auto" : "h-26 w-auto"}
                  />
                </span>
                <span className="mt-6 block text-[15px] leading-snug">{name}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-3 px-6 text-center leading-relaxed">
        <span className="emph">
          좋았던 날 {goodDays}번 중 {combo.good}번
        </span>
        {otherDays > 0 && (
          <span className="block text-[15px] text-sub">
            좋지 않았던 날은 {otherDays}번 중 {combo.other}번
          </span>
        )}
      </p>
    </div>
  );
}
