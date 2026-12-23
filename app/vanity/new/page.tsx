import type { Metadata } from "next";
import { ShelfBoard, Wall } from "@/components/wall";
import { CATEGORIES } from "@/lib/product";
import { productStore } from "@/lib/products-db";
import { understand } from "@/lib/understand";
import { ProductFinder } from "./product-finder";

export const metadata: Metadata = { title: "제품 추가" };

export default async function NewProductPage({
  searchParams,
}: PageProps<"/vanity/new">) {
  const { category } = await searchParams;
  const products = await productStore().list();
  const ownedRoles = products
    .map((product) => understand(product).role)
    .filter((role) => role !== null);

  return (
    <>
      <Wall>
        <h1 className="emph pb-6 text-[29px] tracking-tight">제품 추가</h1>
      </Wall>
      <ShelfBoard />
      <ProductFinder
        initialCategory={CATEGORIES.find((c) => c === category)}
        ownedRoles={ownedRoles}
        aiReady={Boolean(process.env.ANTHROPIC_API_KEY)}
      />
    </>
  );
}
