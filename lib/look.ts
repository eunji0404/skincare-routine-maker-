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

export type Look = {
  shape: Shape;
  /** 몸통이 가느다란지 통통한지 */
  build: Build;
  /** 색은 모두 #rrggbb */
  body: string;
  cap: string;
  /** 색 없는 투명 용기인지. 그러면 body는 내용물 색이고, 위쪽 빈 부분이 보인다. */
  clear: boolean;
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
    body,
    cap: color("cap") ?? "#e4d8dc",
    clear: v.clear === true,
    label: color("label"),
    ink: color("ink") ?? "#4a2b38",
    text: typeof v.text === "string" ? v.text.trim().slice(0, 20) : "",
  };
}
