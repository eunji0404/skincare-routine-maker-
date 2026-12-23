import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bottle } from "@/components/bottle";
import { secondaryButton } from "@/components/button-style";
import { SourceLinks } from "@/components/source-links";
import { ShelfBoard, Wall } from "@/components/wall";
import { lookOf, TEXTURES } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { understand } from "@/lib/understand";
import { UnderstandingView } from "../understanding-view";
import { DeleteButton } from "./delete-button";

export const metadata: Metadata = { title: "제품 상세" };

export default async function ProductPage({
  params,
}: PageProps<"/vanity/[id]">) {
  const { id } = await params;
  const store = productStore();
  const product = await store.get(id);
  if (!product) notFound();

  const understanding = understand(product);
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
        <div className="mt-6 flex justify-center">
          <Bottle look={lookOf(product)} />
        </div>
      </Wall>
      <ShelfBoard />

      <div className="px-6 pt-7">
        <p className="text-[15px] text-sub">
          {[product.brand, kind].filter(Boolean).join(" · ")}
        </p>
        <h1 className="emph mt-1 text-2xl leading-snug">{product.name}</h1>

        {(understanding.role || understanding.verdicts.length > 0) && (
          <div className="-mx-6 mt-6 bg-wall px-6 py-6">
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
                            score && n <= score ? "bg-ink" : "bg-wall"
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
