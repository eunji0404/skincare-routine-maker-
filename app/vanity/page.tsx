import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { primaryButton } from "@/components/button-style";
import { ShelfBoard, Wall } from "@/components/wall";
import type { Look } from "@/lib/look";
import {
  CATEGORIES,
  defaultLook,
  lookOf,
  traitOf,
  type Category,
  type Product,
} from "@/lib/product";
import { productStore, usesLocalFile } from "@/lib/products-db";

export const metadata: Metadata = { title: "내 화장대" };

/** 선반 한 칸에 놓는 제품 수. 넘치면 같은 종류의 선반을 한 칸 더 놓는다. */
const PER_SHELF = 4;

export default async function VanityPage() {
  await connection();
  const products = await productStore().list();
  // 제품이 하나라도 있으면 빈 선반은 숨긴다
  const shelves = CATEGORIES.map((category) => ({
    category,
    items: products.filter((p) => p.category === category),
  })).filter(({ items }) => products.length === 0 || items.length > 0);

  return (
    <div className="min-h-dvh bg-wall">
      <Wall>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="emph text-[29px] tracking-tight">내 화장대</h1>
            <p className="mt-1 text-[15px] text-sub">
              {products.length > 0
                ? `제품 ${products.length}개`
                : "아직 올려 둔 제품이 없어요."}
            </p>
          </div>
          <Link
            href="/vanity/new"
            className="mt-1 flex h-11 items-center rounded-full bg-ink px-5 text-white"
          >
            제품 추가
          </Link>
        </div>
        {usesLocalFile() && (
          <p className="mt-4 text-[13px] leading-relaxed text-rest">
            아직 Supabase를 연결하지 않아서 이 컴퓨터에만 저장돼요.
          </p>
        )}
      </Wall>

      {shelves.map(({ category, items }) =>
        items.length > 0 ? (
          <Shelf key={category} category={category} items={items} />
        ) : (
          <EmptyShelf key={category} category={category} />
        ),
      )}

      {products.length === 0 && (
        <div className="px-6 pt-7 pb-8">
          <Link href="/vanity/new" className={primaryButton}>
            첫 제품 추가하기
          </Link>
        </div>
      )}
    </div>
  );
}

function Shelf({ category, items }: { category: Category; items: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += PER_SHELF) {
    rows.push(items.slice(i, i + PER_SHELF));
  }

  return (
    <section className="pt-8">
      <div className="flex items-center justify-between pl-6">
        <h2 className="emph text-lg">
          {category} <span className="text-sub">{items.length}</span>
        </h2>
        <Link
          href={`/vanity/new?category=${encodeURIComponent(category)}`}
          aria-label={`${category} 추가`}
          className="flex h-11 items-center px-6 text-[15px] text-sub"
        >
          추가
        </Link>
      </div>
      {rows.map((row) => (
        <div key={row[0].id} className="relative">
          {/* 병이 서 있는 높이(h-28)에 맞춰 선반 판을 뒤에 깐다 */}
          <div className="absolute inset-x-0 top-28">
            <ShelfBoard />
          </div>
          <ul className="relative grid grid-cols-4 px-3">
            {row.map((product) => (
              <li key={product.id} className="min-w-0">
                <Link href={`/vanity/${product.id}`} className="block px-1 pb-3">
                  <span className="flex h-28 items-end justify-center">
                    <ShelfBottle look={lookOf(product)} />
                  </span>
                  <span className="mt-4 line-clamp-2 text-center text-[13px] leading-snug">
                    {product.name}
                  </span>
                  <span className="mt-0.5 block text-center text-xs text-sub">
                    {traitOf(product)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function EmptyShelf({ category }: { category: Category }) {
  return (
    <section>
      <div className="flex h-29 items-end justify-between px-6">
        <div className="pb-4">
          <h2 className="emph text-lg">{category}</h2>
          <p className="text-sm text-sub">비어 있어요</p>
        </div>
        <div className="flex w-24 justify-center opacity-35">
          <ShelfBottle look={defaultLook(category)} />
        </div>
      </div>
      <ShelfBoard />
    </section>
  );
}

/** 선반 한 칸 높이에 맞춘 크기. 단지는 실제처럼 낮게 그린다. */
function ShelfBottle({ look }: { look: Look }) {
  return (
    <Bottle
      look={look}
      className={look.shape === "jar" ? "h-13 w-auto" : "h-24 w-auto"}
    />
  );
}
