import type { BottleShape, BottleTint } from "@/components/bottle";

/** 바르는 순서에 가깝게 늘어놓은 제품 종류. supabase/schema.sql 과 같아야 한다. */
export const CATEGORIES = [
  "클렌징",
  "토너",
  "세럼",
  "로션",
  "크림",
  "선크림",
  "기타",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CLEANSER_TYPES = ["오일", "밤", "폼", "젤", "워터", "밀크"] as const;
export type CleanserType = (typeof CLEANSER_TYPES)[number];

/** 제형 점수 항목과 1점, 5점의 뜻 */
export const TEXTURES = [
  { key: "viscosity", label: "점성", low: "물 같아요", high: "쫀쫀해요" },
  { key: "moisture", label: "보습감", low: "산뜻해요", high: "촉촉해요" },
  { key: "weight", label: "무게감", low: "가벼워요", high: "무거워요" },
] as const;

/** 사용자가 직접 입력하는 값 */
export type ProductInput = {
  name: string;
  brand: string;
  category: Category;
  cleanser_type: CleanserType | null;
  ingredients: string[];
  viscosity: number | null;
  moisture: number | null;
  weight: number | null;
};

export type Product = ProductInput & {
  id: string;
  actives: string[];
  estimated: boolean;
  image_urls: string[];
  created_at: string;
};

/** 성분표 글을 성분 하나씩으로 나눈다. "1,2-헥산다이올"처럼 숫자 사이 쉼표는 그대로 둔다. */
export function splitIngredients(text: string): string[] {
  return text
    .split(/\n|(?<!\d),|,(?!\d)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 등록 화면에서 받은 값을 검사한다. 문제가 있으면 안내 문구를 돌려준다. */
export function parseProductForm(
  form: FormData,
): { input: ProductInput } | { error: string } {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const oneOf = <T extends string>(list: readonly T[], value: string) =>
    list.find((item) => item === value) ?? null;
  const score = (key: string) => {
    const n = Number(text(key));
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
  };

  const name = text("name");
  const category = oneOf(CATEGORIES, text("category"));
  if (!name) return { error: "제품 이름을 적어 주세요." };
  if (name.length > 100) return { error: "제품 이름은 100자까지 적을 수 있어요." };
  if (!category) return { error: "제품 종류를 골라 주세요." };

  const cleansing = category === "클렌징";
  const cleanserType = oneOf(CLEANSER_TYPES, text("cleanser_type"));
  if (cleansing && !cleanserType) {
    return { error: "클렌징 종류를 골라 주세요." };
  }

  return {
    input: {
      name,
      brand: text("brand").slice(0, 100),
      category,
      cleanser_type: cleansing ? cleanserType : null,
      ingredients: splitIngredients(text("ingredients")),
      // 씻어 내는 제품에는 제형 점수를 쓰지 않는다
      viscosity: cleansing ? null : score("viscosity"),
      moisture: cleansing ? null : score("moisture"),
      weight: cleansing ? null : score("weight"),
    },
  };
}

const CATEGORY_SHAPE: Record<Category, BottleShape> = {
  클렌징: "pump",
  토너: "toner",
  세럼: "dropper",
  로션: "pump",
  크림: "jar",
  선크림: "tube",
  기타: "tube",
};

const CLEANSER_SHAPE: Partial<Record<CleanserType, BottleShape>> = {
  밤: "jar",
  폼: "tube",
  워터: "toner",
};

const TINTS: BottleTint[] = ["rose", "amber", "mist", "pearl"];

/** 제품을 선반에 그릴 때의 병 모양과 색. 같은 제품은 항상 같은 색이다. */
export function bottleFor(
  product: Pick<Product, "id" | "category" | "cleanser_type">,
): { shape: BottleShape; tint: BottleTint } {
  const sum = [...product.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  return {
    shape:
      (product.cleanser_type && CLEANSER_SHAPE[product.cleanser_type]) ??
      CATEGORY_SHAPE[product.category],
    tint: TINTS[sum % TINTS.length],
  };
}
