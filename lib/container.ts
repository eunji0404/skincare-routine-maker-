import type { Build, Look, Shape } from "./look";

/**
 * 용기의 치수와 윤곽선. 가운데가 x=0, 뚜껑 위가 y=0이고 아래로 갈수록 커진다.
 * 색과 빛은 components/bottle.tsx 가 입힌다.
 */
export type Container = {
  width: number;
  height: number;
  /** 몸통 윤곽. inset만큼 안쪽으로 들어간 윤곽도 그릴 수 있다. */
  body: (inset?: number) => string;
  /** 몸통이 시작하는 높이와 어깨가 끝나는 높이 */
  bodyTop: number;
  shoulder: number;
  /** 뚜껑 조각들. 위에 있는 조각부터 */
  caps: { path: string; left: number; right: number }[];
  label: { y: number; height: number };
};

/** 용기마다 [가느다란, 보통, 통통한] 몸통의 너비와 전체 높이 */
const SIZE: Record<Shape, Record<Build, [width: number, height: number]>> = {
  bottle: { slim: [62, 214], normal: [78, 214], wide: [92, 222] },
  pump: { slim: [68, 212], normal: [82, 212], wide: [96, 212] },
  dropper: { slim: [66, 196], normal: [80, 194], wide: [96, 194] },
  tube: { slim: [58, 196], normal: [70, 196], wide: [84, 196] },
  jar: { slim: [96, 78], normal: [110, 74], wide: [124, 70] },
};

export function containerOf({ shape, build }: Pick<Look, "shape" | "build">): Container {
  const [width, height] = SIZE[shape][build];
  const w = width / 2;

  switch (shape) {
    case "bottle": {
      const cap = build === "slim" ? w * 0.72 : w * 0.5;
      return {
        width,
        height,
        ...shouldered({ w, neck: cap - 2, top: 46, shoulder: w * 0.78, height, corner: 13 }),
        caps: [part(cap, 0, 46, 7)],
        label: { y: 110, height: 78 },
      };
    }
    case "dropper":
      return {
        width,
        height,
        ...shouldered({ w, neck: 19, top: 64, shoulder: w * 0.52, height, corner: 14 }),
        caps: [
          { path: "M-10.5 35C-9.4 26-10 17-10 10A10 10 0 0 1 10 10C10 17 9.4 26 10.5 35Z", left: -10, right: 10 },
          part(21, 34, 64, 2),
        ],
        label: { y: 114, height: 52 },
      };
    case "pump":
      return {
        width,
        height,
        ...shouldered({ w, neck: w * 0.48, top: 56, shoulder: w * 0.42, height, corner: 12 }),
        caps: [
          { path: "M-5 10H5V34H-5Z", left: -5, right: 5 },
          { path: "M-38 8C-37 3-30 1-22 1H12A6 6 0 0 1 18 7V12H-20C-28 12-32 12-36 15Z", left: -38, right: 18 },
          part(w * 0.52, 30, 56, 3),
        ],
        label: { y: 104, height: 70 },
      };
    case "tube": {
      const foot = w * 0.8;
      return {
        width,
        height,
        body: (inset = 0) => {
          const [a, b] = [w - inset, foot - inset];
          return `M${-a} ${inset}H${a}V8C${a} 60 ${b + 1} 120 ${b} 168H${-b}C${-b - 1} 120 ${-a} 60 ${-a} 8Z`;
        },
        bodyTop: 0,
        shoulder: 10,
        caps: [part(foot - 1.5, 168, height, 1.5)],
        label: { y: 48, height: 78 },
      };
    }
    case "jar":
      return {
        width,
        height,
        body: (inset = 0) => {
          const a = w - 1.5 - inset;
          const bottom = height - inset;
          return `M${-a} 27H${a}V${bottom - 18}C${a} ${bottom - 5} ${a - 7} ${bottom} ${a - 19} ${bottom}H${19 - a}C${7 - a} ${bottom} ${-a} ${bottom - 5} ${-a} ${bottom - 18}Z`;
        },
        bodyTop: 27,
        shoulder: 27,
        caps: [part(w, 0, 28, 4)],
        label: { y: 32, height: height - 38 },
      };
  }
}

/** 목에서 둥근 어깨로 넓어지는 몸통. 바닥은 살짝 둥글다. */
function shouldered({
  w,
  neck,
  top,
  shoulder,
  height,
  corner,
}: {
  w: number;
  neck: number;
  top: number;
  shoulder: number;
  height: number;
  corner: number;
}) {
  // 목 아래에서 오목하게 벌어졌다가 볼록한 어깨로 이어진다
  const start = top + 7;
  const y1 = start + shoulder;
  return {
    bodyTop: top,
    shoulder: y1,
    body: (inset = 0) => {
      const a = w - inset;
      const n = Math.min(neck, a - 4);
      const y0 = start + inset * 0.8;
      const bottom = height - inset * 0.8;
      const c = corner - inset * 0.4;
      const run = a - n - 3;
      return [
        `M${-n} ${top}H${n}C${n} ${y0 - 3} ${n} ${y0 - 1} ${n + 3} ${y0}`,
        `C${n + 3 + run * 0.6} ${y0 + shoulder * 0.12} ${a} ${y0 + shoulder * 0.45} ${a} ${y1}V${bottom - c}`,
        `C${a} ${bottom - c * 0.35} ${a - c * 0.5} ${bottom - 2} ${a - c} ${bottom - 1.6}Q0 ${bottom + 1.6} ${c - a} ${bottom - 1.6}`,
        `C${c * 0.5 - a} ${bottom - 2} ${-a} ${bottom - c * 0.35} ${-a} ${bottom - c}V${y1}`,
        `C${-a} ${y0 + shoulder * 0.45} ${-n - 3 - run * 0.6} ${y0 + shoulder * 0.12} ${-n - 3} ${y0}`,
        `C${-n} ${y0 - 1} ${-n} ${y0 - 3} ${-n} ${top}Z`,
      ].join("");
    },
  };
}

/** 위 모서리가 둥근 원통 */
function part(w: number, top: number, bottom: number, corner: number) {
  return {
    path: `M${-w} ${top + corner}Q${-w} ${top} ${corner - w} ${top}H${w - corner}Q${w} ${top} ${w} ${top + corner}V${bottom - 1}Q0 ${bottom + 1.4} ${-w} ${bottom - 1}Z`,
    left: -w,
    right: w,
  };
}
