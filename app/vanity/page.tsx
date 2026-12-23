import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Bottle } from "@/components/bottle";
import { primaryButton } from "@/components/button-style";
import { ExampleLink } from "@/components/example-link";
import { Shelf, Wall } from "@/components/wall";
import { inExample } from "@/lib/access";
import { todayIso } from "@/lib/date";
import { expiryOf } from "@/lib/expiry";
import type { Look } from "@/lib/look";
import {
  CATEGORIES,
  defaultLook,
  lookOf,
  traitsOf,
  type Category,
  type Product,
} from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { usesLocalFile } from "@/lib/storage";

export const metadata: Metadata = { title: "내 화장대" };

/** 선반 한 칸에 놓는 제품 수. 넘치면 같은 종류의 선반을 한 칸 더 놓는다. */
const PER_SHELF = 4;

export default async function VanityPage() {
  await connection();
  const products = await (await productStore()).list();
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
            className="emph mt-1 flex h-11 items-center gap-2 rounded-full bg-rose pr-5 pl-4 text-white"
          >
            <PlusIcon />
            제품 추가
          </Link>
        </div>
        {usesLocalFile() && !(await inExample()) && (
          <p className="mt-4 text-[13px] leading-relaxed text-rest">
            아직 Supabase를 연결하지 않아서 이 컴퓨터에만 저장돼요.
          </p>
        )}
      </Wall>

      {shelves.map(({ category, items }) =>
        items.length > 0 ? (
          <CategoryShelf key={category} category={category} items={items} />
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
      <ExampleLink />
    </div>
  );
}

function CategoryShelf({ category, items }: { category: Category; items: Product[] }) {
  const rows: Product[][] = [];
  for (let i = 0; i < items.length; i += PER_SHELF) {
    rows.push(items.slice(i, i + PER_SHELF));
  }

  // 단지만 있으면 선반 사이를 좁힌다
  const low = items.every((product) => lookOf(product).shape === "jar");

  return (
    <section className="pt-8">
      <div className="flex items-center justify-between pl-6">
        <h2 className="emph text-lg">
          {category} <span className="text-sub">{items.length}</span>
        </h2>
        <Link
          href={`/vanity/new?category=${encodeURIComponent(category)}`}
          aria-label={`${category} 추가`}
          className="flex h-11 items-center gap-1.5 px-6 text-[15px] text-sub"
        >
          <PlusIcon />
          추가
        </Link>
      </div>
      {rows.map((row) => (
        <div key={row[0].id} className="relative">
          {/* 물건 바닥이 선반 윗면에 오도록 물건 높이보다 3만큼 위에 깐다 */}
          <div className={`absolute inset-x-3 ${low ? "top-13" : "top-25"}`}>
            <Shelf ends />
          </div>
          <ul className="relative grid grid-cols-4 px-3">
            {row.map((product) => (
              <li key={product.id} className="min-w-0">
                <Link href={`/vanity/${product.id}`} className="block px-1 pb-3">
                  <span
                    className={`flex items-end justify-center ${low ? "h-16" : "h-28"}`}
                  >
                    <ShelfBottle look={lookOf(product)} />
                  </span>
                  <span className="mt-6 line-clamp-2 text-center text-[13px] leading-snug">
                    {product.name}
                  </span>
                  <Traits items={traitsOf(product)} />
                  <ExpiryNote expiresOn={product.expires_on} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Traits({ items }: { items: string[] }) {
  return (
    <span className="mt-1.5 flex flex-wrap justify-center gap-1 empty:hidden">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-line bg-paper/60 px-2 py-0.5 text-xs text-sub"
        >
          {item}
        </span>
      ))}
    </span>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M8 2v12M2 8h12" />
    </svg>
  );
}

/** 유통기한이 가깝거나 지난 제품에만 표시한다 */
function ExpiryNote({ expiresOn }: { expiresOn: string | null }) {
  const expiry = expiryOf(expiresOn, todayIso());
  if (!expiry || expiry.state === "ok") return null;
  return (
    <span className="mt-0.5 block text-center text-xs text-rest">
      <span className="sr-only">유통기한 </span>
      {expiry.label}
    </span>
  );
}

function EmptyShelf({ category }: { category: Category }) {
  return (
    <section>
      <div className="flex h-29 items-end justify-between px-6">
        <div className="pb-6">
          <h2 className="emph text-lg">{category}</h2>
          <p className="text-sm text-sub">비어 있어요</p>
        </div>
        <div className="relative z-10 flex w-24 justify-center opacity-45">
          <ShelfBottle look={defaultLook(category)} />
        </div>
      </div>
      <div className="-mt-3 px-3">
        <Shelf ends />
      </div>
    </section>
  );
}

/** 선반 한 칸 높이에 맞춘 크기. 단지는 실제처럼 낮게 그린다. */
function ShelfBottle({ look }: { look: Look }) {
  return (
    <Bottle
      look={look}
      className={look.shape === "jar" ? "h-12 w-auto" : "h-27 w-auto"}
    />
  );
}
