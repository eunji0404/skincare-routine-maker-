/** 선반에 그릴 용기의 생김새. AI가 사진에서 읽거나 사용자가 고른다. */
export const SHAPES = [
  { key: "bottle", label: "병" },
  { key: "pump", label: "펌프" },
  { key: "dropper", label: "스포이드" },
  { key: "tube", label: "튜브" },
  { key: "jar", label: "단지" },
] as const;
export type Shape = (typeof SHAPES)[number]["key"];

export const BUILDS = ["slim", "normal", "wide"] as const;
export type Build = (typeof BUILDS)[number];

export const MATERIALS = [
  /** 색 없이 투명한 용기. body는 내용물 색이다. */
  { key: "clear", label: "투명" },
  /** 파란 유리처럼 색이 들어간 채로 속이 비치는 용기 */
  { key: "tinted", label: "색유리" },
  /** 속이 비치지 않는 용기 */
  { key: "opaque", label: "불투명" },
] as const;
export type Material = (typeof MATERIALS)[number]["key"];

export type Look = {
  shape: Shape;
  /** 몸통이 가느다란지 통통한지 */
  build: Build;
  material: Material;
  /** 색은 모두 #rrggbb */
  body: string;
  cap: string;
  /** 라벨 종이 색. 몸통에 바로 인쇄했으면 null */
  label: string | null;
  /** 글자 색 */
  ink: string;
  /** 용기에서 가장 크게 보이는 글자 (20자까지) */
  text: string;
};

const COLOR = /^#[0-9a-f]{6}$/i;

/** 밖에서 들어온 값이 그릴 수 있는 모양인지 검사한다. 아니면 null */
export function parseLook(value: unknown): Look | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const color = (key: string) =>
    typeof v[key] === "string" && COLOR.test(v[key]) ? v[key] : null;

  const shape = SHAPES.find(({ key }) => key === v.shape)?.key;
  const body = color("body");
  if (!shape || !body) return null;

  return {
    shape,
    build: BUILDS.find((build) => build === v.build) ?? "normal",
    material:
      MATERIALS.find(({ key }) => key === v.material)?.key ??
      // 예전에 저장한 제품은 투명한지만 적혀 있다
      (v.clear === true ? "clear" : "opaque"),
    body,
    cap: color("cap") ?? "#e4d8dc",
    label: color("label"),
    ink: color("ink") ?? "#4a2b38",
    text: typeof v.text === "string" ? v.text.trim().slice(0, 20) : "",
  };
}

/** 두 색을 섞는다. amount가 1이면 b가 된다. */
export function mix(a: string, b: string, amount: number): string {
  return `#${channels(a)
    .map((value, i) => value + (channels(b)[i] - value) * amount)
    .map((value) => Math.round(value).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** 사람 눈에 보이는 밝기. 0(검정)부터 1(하양)까지 */
export function brightness(color: string): number {
  const [r, g, b] = channels(color);
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255;
}

function channels(color: string): number[] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
}
