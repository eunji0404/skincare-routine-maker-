import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bottle } from "@/components/bottle";
import { secondaryButton } from "@/components/button-style";
import { PaperItem } from "@/components/paper-item";
import { SourceLinks } from "@/components/source-links";
import { Shelf, Wall } from "@/components/wall";
import { formatIsoDate, todayIso } from "@/lib/date";
import { expiryOf } from "@/lib/expiry";
import { knownIngredients } from "@/lib/ingredients";
import { lookOf, TEXTURES } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { isMedicine, understand } from "@/lib/understand";
import { UnderstandingView } from "../understanding-view";
import { DeleteButton } from "./delete-button";

export const metadata: Metadata = { title: "제품 상세" };

export default async function ProductPage({
  params,
}: PageProps<"/vanity/[id]">) {
  const { id } = await params;
  const store = await productStore();
  const product = await store.get(id);
  if (!product) notFound();

  const expiry = expiryOf(product.expires_on, todayIso());
  const understanding = understand(product);
  // 약은 설명서와 처방이 기준이라 성분 설명을 붙이지 않는다
  const known = isMedicine(product) ? [] : knownIngredients(product.ingredients);
  const studied = known.filter(({ papers }) => papers.length > 0);
  const others = known.filter(({ papers }) => papers.length === 0);
  const sameRoleCount = (await store.list()).filter(
    (other) =>
      other.id !== id && understand(other).role === understanding.role,
  ).length;

  const kind = product.cleanser_type
    ? `${product.category} · ${product.cleanser_type}`
    : product.category;

  return (
    <>
      <Wall>
        <Link
          href="/vanity"
          className="-mt-3 -ml-2 inline-flex h-11 items-center px-2 text-[15px] text-sub"
        >
          내 화장대로
        </Link>
        <div className="relative z-10 mt-6 flex justify-center">
          <Bottle look={lookOf(product)} />
        </div>
      </Wall>
      <div className="-mt-3">
        <Shelf />
      </div>

      <div className="bg-wall px-6 pt-8 pb-7">
        <p className="text-[15px] text-sub">
          {[product.brand, kind].filter(Boolean).join(" · ")}
        </p>
        <h1 className="title mt-1 text-2xl leading-snug">{product.name}</h1>
        {product.actives.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {product.actives.map((active) => (
              <li key={active}>
                <Link
                  href={`/actives/${encodeURIComponent(active)}`}
                  className="flex h-11 items-center rounded-full border border-line bg-paper px-4 text-[15px]"
                >
                  {active} 기록
                </Link>
              </li>
            ))}
          </ul>
        )}
        {product.expires_on && expiry && (
          <p
            className={`mt-2 text-[15px] ${
              expiry.state === "ok" ? "text-sub" : "text-rest"
            }`}
          >
            유통기한 {formatIsoDate(product.expires_on)}, {expiry.label}
          </p>
        )}

      </div>

      <div className="px-6">
        {(understanding.role || understanding.verdicts.length > 0) && (
          <div className="-mx-6 border-b-12 border-wall px-6 py-7">
            <UnderstandingView
              understanding={understanding}
              sameRoleCount={sameRoleCount}
            />
          </div>
        )}

        {product.category !== "클렌징" && (
          <section className="mt-9">
            <h2 className="emph text-lg">
              발림감
              {product.estimated && (
                <span className="ml-2 text-sm text-rest">추정</span>
              )}
            </h2>
            <dl className="mt-4 space-y-5">
              {TEXTURES.map(({ key, label, low, high }) => {
                const score = product[key];
                return (
                  <div key={key}>
                    <div className="flex justify-between">
                      <dt>{label}</dt>
                      <dd className={score ? "" : "text-sub"}>
                        {score ? `5점 중 ${score}점` : "아직 안 적었어요"}
                      </dd>
                    </div>
                    <div aria-hidden="true" className="mt-2 grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`h-2 rounded-full ${
                            score && n <= score ? "bg-cocoa" : "bg-blush"
                          }`}
                        />
                      ))}
                    </div>
                    <p
                      aria-hidden="true"
                      className="mt-1.5 flex justify-between text-[13px] text-sub"
                    >
                      <span>{low}</span>
                      <span>{high}</span>
                    </p>
                  </div>
                );
              })}
            </dl>
          </section>
        )}

        <section className="mt-9">
          <h2 className="emph text-lg">성분</h2>
          <p className="mt-2 leading-relaxed text-sub">
            {product.ingredients.length > 0
              ? product.ingredients.join(", ")
              : "정보 없음"}
          </p>
          {studied.length > 0 && (
            <>
              <p className="mt-5 text-[13px] leading-relaxed text-sub">
                미리 모아 둔 성분 설명이에요. 논문은 이 제품이 아니라 성분을 시험한 연구라,
                제품에 든 양과 다를 수 있어요.
              </p>
              <ul className="mt-1">
                {studied.map(({ ingredient, about, papers }) => (
                  <li key={ingredient} className="border-b border-line py-4">
                    <h3 className="emph">{ingredient}</h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed">{about}</p>
                    <details>
                      <summary className="flex min-h-11 cursor-pointer items-center text-[15px] text-sub underline underline-offset-4">
                        논문 {papers.length}편 보기
                      </summary>
                      {papers.map((paper) => (
                        <PaperItem key={paper.pmid} paper={paper} />
                      ))}
                    </details>
                  </li>
                ))}
              </ul>
            </>
          )}
          {others.length > 0 && (
            <details className="border-b border-line py-2">
              <summary className="flex min-h-11 cursor-pointer items-center text-[15px] text-sub underline underline-offset-4">
                {studied.length > 0 ? "다른 " : ""}성분 {others.length}개가 하는 일 보기
              </summary>
              <dl className="pb-3">
                {others.map(({ ingredient, about }) => (
                  <div key={ingredient} className="py-2 text-[15px] leading-relaxed">
                    <dt className="emph">{ingredient}</dt>
                    <dd className="text-sub">{about}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          {known.length > 0 && product.ingredients.length > known.length && (
            <p className="mt-3 text-[15px] text-sub">
              나머지 {product.ingredients.length - known.length}개는 정보 없음이에요.
            </p>
          )}
        </section>

        {product.source_urls.length > 0 && (
          <section className="mt-9">
            <h2 className="emph text-lg">출처</h2>
            <SourceLinks urls={product.source_urls} />
          </section>
        )}

        <Link
          href={`/vanity/${product.id}/edit`}
          className={`mt-10 ${secondaryButton}`}
        >
          수정하기
        </Link>
        <DeleteButton id={product.id} />
      </div>
    </>
  );
}
