import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShelfBoard, Wall } from "@/components/wall";
import { productStore } from "@/lib/products-db";
import { ProductForm } from "../../product-form";

export const metadata: Metadata = { title: "제품 수정" };

export default async function EditProductPage({
  params,
}: PageProps<"/vanity/[id]/edit">) {
  const { id } = await params;
  const product = await productStore().get(id);
  if (!product) notFound();

  return (
    <>
      <Wall>
        <h1 className="emph pb-6 text-[29px] tracking-tight">제품 수정</h1>
      </Wall>
      <ShelfBoard />
      <ProductForm id={product.id} initial={product} />
    </>
  );
}
