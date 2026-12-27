import { isIsoDate } from "./date.ts";
import { parseLook, type Look, type Shape } from "./look.ts";
import { ACTIVE_NAMES, activesOf } from "./understand.ts";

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

/** 제품이 광고에서 앞세우는 성분 */
export type Concept = {
  name: string;
  /** 공개된 함량을 적힌 그대로 (예: "2,000ppm"). 공개되지 않았으면 null */
  amount: string | null;
  /** 성분이 아니라 추출물이나 원료 기준으로 적힌 수치인지 */
  per_extract: boolean;
  /** 함량이 적혀 있던 웹 페이지 */
  url: string | null;
};

/** 등록 화면에서 저장하는 값 */
export type ProductInput = {
  name: string;
  brand: string;
  category: Category;
  cleanser_type: CleanserType | null;
  ingredients: string[];
  viscosity: number | null;
  moisture: number | null;
  weight: number | null;
  /** 점수가 AI의 짐작이면 true. 사용자가 점수를 고치면 false가 된다. */
  estimated: boolean;
  /** AI가 정보를 찾은 웹 페이지 주소 */
  source_urls: string[];
  concepts: Concept[];
  /** 성분표에서 찾거나 사용자가 고른 액티브 (lib/understand.ts) */
  actives: string[];
  /** 선반에 그릴 용기 모습. 모르면 null이고 종류별 기본 그림을 쓴다. */
  look: Look | null;
  /** 유통기한 (예: 2027-03-01). 모르면 null */
  expires_on: string | null;
};

export type Product = ProductInput & {
  id: string;
  image_urls: string[];
  created_at: string;
};

/** AI가 찾은 결과. 사용자가 확인하고 저장하기 전의 값이다. */
export type FoundProduct = Omit<
  ProductInput,
  "category" | "actives" | "expires_on"
> & {
  category: Category | null;
  ingredients_from: "photo" | "web" | null;
  ingredients_complete: boolean;
  /** 어느 제품인지 알아냈는지. 아니면 사용자에게 이름을 다시 묻는다. */
  identified: boolean;
  /** 이 제품이 아닐 때 고를 수 있는 비슷한 제품 이름 */
  candidates: string[];
};

/** 한 번에 AI에게 보낼 수 있는 사진 조각 수와 전체 크기 (Vercel 한도 4.5MB) */
export const MAX_PHOTO_PARTS = 8;
export const MAX_PHOTO_BYTES = 4_000_000;

/** 성분표 글을 성분 하나씩으로 나눈다. "1,2-헥산다이올"처럼 숫자 사이 쉼표는 그대로 둔다. */
export function splitIngredients(text: string): string[] {
  return text
    .split(/\n|(?<!\d),|,(?!\d)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function parseConcepts(json: string): Concept[] {
  const list = parseJson(json);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => typeof item?.name === "string" && item.name)
    .slice(0, 5)
    .map((item) => ({
      name: item.name.slice(0, 50),
      amount: typeof item.amount === "string" ? item.amount.slice(0, 50) : null,
      per_extract: item.per_extract === true,
      url: /^https?:\/\//.test(item.url) ? String(item.url) : null,
    }));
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

  const expiresOn = text("expires_on");
  if (expiresOn && !isIsoDate(expiresOn)) {
    return { error: "유통기한 날짜를 다시 확인해 주세요." };
  }

  const cleansing = category === "클렌징";
  const cleanserType = oneOf(CLEANSER_TYPES, text("cleanser_type"));
  if (cleansing && !cleanserType) {
    return { error: "클렌징 종류를 골라 주세요." };
  }

  // 씻어 내는 제품에는 제형 점수를 쓰지 않는다
  const scores = {
    viscosity: cleansing ? null : score("viscosity"),
    moisture: cleansing ? null : score("moisture"),
    weight: cleansing ? null : score("weight"),
  };

  const ingredients = splitIngredients(text("ingredients"));
  const concepts = parseConcepts(text("concepts"));
  // 사용자가 액티브를 직접 고쳤을 때만 값이 온다
  const picked = parseJson(text("actives"));

  return {
    input: {
      name,
      brand: text("brand").slice(0, 100),
      category,
      cleanser_type: cleansing ? cleanserType : null,
      ingredients,
      actives: Array.isArray(picked)
        ? ACTIVE_NAMES.filter((active) => picked.includes(active))
        : activesOf({ name, ingredients, concepts }),
      ...scores,
      estimated:
        text("estimated") === "true" &&
        Object.values(scores).some((value) => value !== null),
      source_urls: form
        .getAll("source_url")
        .map(String)
        .filter((url) => /^https?:\/\//.test(url))
        .slice(0, 10),
      concepts,
      look: parseLook(parseJson(text("look"))),
      expires_on: expiresOn || null,
    },
  };
}

const CATEGORY_LOOK: Record<Category, Pick<Look, "shape" | "body" | "material">> = {
  클렌징: { shape: "pump", body: "#c9dae8", material: "opaque" },
  토너: { shape: "bottle", body: "#f0b9c8", material: "clear" },
  세럼: { shape: "dropper", body: "#d98f3c", material: "tinted" },
  로션: { shape: "pump", body: "#f3e3d3", material: "opaque" },
  크림: { shape: "jar", body: "#f3edf4", material: "opaque" },
  선크림: { shape: "tube", body: "#f7dc8e", material: "opaque" },
  기타: { shape: "tube", body: "#e9e2ec", material: "opaque" },
};

const CLEANSER_SHAPE: Partial<Record<CleanserType, Shape>> = {
  밤: "jar",
  폼: "tube",
  워터: "bottle",
};

/** 용기 생김새를 모를 때 종류에 맞춰 그리는 기본 그림 */
export function defaultLook(
  category: Category,
  cleanserType: CleanserType | null = null,
): Look {
  const base = CATEGORY_LOOK[category];
  return {
    ...base,
    shape: (cleanserType && CLEANSER_SHAPE[cleanserType]) ?? base.shape,
    build: "normal",
    cap: "#e4d8dc",
    label: null,
    ink: "#7a4a5c",
    text: "",
  };
}

/** 선반에 그릴 모습 */
export function lookOf(
  product: Pick<Product, "look" | "category" | "cleanser_type">,
): Look {
  return (
    parseLook(product.look) ??
    defaultLook(product.category, product.cleanser_type)
  );
}

/** 비슷한 제품끼리 구분하는 짧은 특징 (예: "AHA", "쫀쫀") */
export function traitsOf(product: Product): string[] {
  const texture = textureOf(product);
  return [...product.actives.slice(0, 2), ...(texture ? [texture] : [])];
}

/** 발림감을 한 낱말로 (예: "쫀쫀"). 점수를 모르거나 중간이면 null */
export function textureOf({
  category,
  viscosity,
  weight,
}: Pick<Product, "category" | "viscosity" | "weight">): string | null {
  const byViscosity = wordFor(viscosity, "물처럼", "쫀쫀");
  const byWeight = wordFor(weight, "가벼움", "묵직");
  // 크림 종류는 점성보다 무게감이 더 와닿는다
  return ["로션", "크림", "선크림"].includes(category)
    ? (byWeight ?? (byViscosity === "쫀쫀" ? byViscosity : null))
    : (byViscosity ?? byWeight);
}

function wordFor(score: number | null, low: string, high: string): string | null {
  if (score === null) return null;
  return score >= 4 ? high : score <= 2 ? low : null;
}
