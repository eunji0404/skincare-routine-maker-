import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { SafetyNotice } from "@/components/safety-notice";
import { SourceLinks } from "@/components/source-links";
import { Shelf, Wall } from "@/components/wall";
import { TIMES, type Use } from "@/lib/actives";
import { loadBoard } from "@/lib/board";
import { currentHour, formatDay, todayIso } from "@/lib/date";
import { lookOf } from "@/lib/product";
import { IntervalForm } from "./interval-form";
import { RecordForm } from "./record-form";
import { RemoveUseButton } from "./remove-use-button";

export const metadata: Metadata = { title: "액티브 기록" };

/** 화면에 보여 줄 지난 기록 수 */
const SHOWN_USES = 14;

export default async function ActivePage({
  params,
}: PageProps<"/actives/[name]">) {
  await connection();
  const name = decodeURIComponent((await params).name);
  const item = (await loadBoard()).find(({ active }) => active === name);
  if (!item) notFound();
  const { active, products, setting, start, medicine, status, uses } = item;

  return (
    <>
      <Wall>
        <Link
          href="/"
          className="-mt-3 -ml-2 inline-flex h-11 items-center px-2 text-[15px] text-sub"
        >
          홈으로
        </Link>
        {products.length > 0 && (
          <div className="relative z-10 mt-4 flex h-40 items-end justify-center">
            {products.slice(0, 3).map((product) => (
              <Bottle
                key={product.id}
                look={lookOf(product)}
                className="h-auto max-h-38 max-w-1/3"
              />
            ))}
          </div>
        )}
      </Wall>
      {products.length > 0 && (
        <div className="-mt-3">
          <Shelf />
        </div>
      )}

      <div className="bg-wall px-6 pt-8 pb-7">
        <p className="text-[15px] text-sub">{active}</p>
        <h1 className="title mt-1 text-2xl leading-snug">
          {status.state === "unset" ? "간격을 정해 주세요" : status.label}
        </h1>
        {status.reasons.map((reason) => (
          <p key={reason} className="mt-2 leading-relaxed">
            {reason}
          </p>
        ))}
        {status.sources.length > 0 && (
          <div className="mt-3">
            <p className="text-sm text-sub">조합을 판단한 근거</p>
            <SourceLinks urls={status.sources} />
          </div>
        )}
        <p className="mt-2 text-[15px] text-sub">
          {status.lastUsed
            ? `마지막 사용 ${status.lastUsed}, 최근 7일 동안 ${status.weekCount}번`
            : "아직 쓴 기록이 없어요."}
        </p>
      </div>

      <div className="px-6">
        {products.length > 0 && (
          <RecordForm
            products={products.map(({ id, name }) => ({ id, name }))}
            today={todayIso()}
            defaultTime={currentHour() < 12 ? "am" : "pm"}
          />
        )}

        <IntervalForm
          // 저장한 값이 바뀌면 입력칸도 새 값으로 다시 채운다
          key={JSON.stringify(setting)}
          active={active}
          setting={setting}
          start={start}
          medicine={medicine}
        />

        {uses.length > 0 && (
          <section className="mt-10">
            <h2 className="emph text-lg">지난 기록</h2>
            <ul className="mt-2">
              {uses.slice(0, SHOWN_USES).map((use) => (
                <UseRow key={use.id} use={use} />
              ))}
            </ul>
          </section>
        )}
        <SafetyNotice />
      </div>
    </>
  );
}

function UseRow({ use }: { use: Use }) {
  const when = `${formatDay(use.date)} ${TIMES.find(({ key }) => key === use.time)?.label}`;
  return (
    <li className="flex items-center gap-3 border-b border-line">
      <span className="shrink-0 text-[15px] text-sub">{when}</span>
      <span className="min-w-0 flex-1 truncate">{use.product_name}</span>
      <RemoveUseButton id={use.id} label={`${when} ${use.product_name}`} />
    </li>
  );
}
