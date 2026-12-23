import type { Metadata } from "next";
import { ShelfBoard, Wall } from "@/components/wall";
import { CATEGORIES } from "@/lib/product";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "제품 추가" };

export default async function NewProductPage({
  searchParams,
}: PageProps<"/vanity/new">) {
  const { category } = await searchParams;

  return (
    <>
      <Wall>
        <h1 className="emph pb-6 text-[29px] tracking-tight">제품 추가</h1>
      </Wall>
      <ShelfBoard />
      <ProductForm initialCategory={CATEGORIES.find((c) => c === category)} />
    </>
  );
}
