import { useId } from "react";
import type { Build, Look, Shape } from "@/lib/look";

/**
 * 선반에 놓는 화장품 용기 그림. 모양과 색은 Look을 따른다.
 * 바닥이 그림의 맨 아래에 맞춰져 있어서 아래쪽 정렬(items-end)만 하면
 * 선반 위에 서 있는 것처럼 보인다.
 */
export function Bottle({ look, className }: { look: Look; className?: string }) {
  const id = useId();
  const { height, body, cap, label } = GEOMETRY[look.shape];
  const width = BASE_WIDTH[look.shape] * BUILD_SCALE[look.build];
  // 모든 좌표는 너비 100 기준으로 적고, 가로만 늘이거나 줄인다
  const stretch = `scale(${width / 100} 1)`;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
    >
      <defs>
        {/* 어떤 색 위에도 얹을 수 있는 빛과 그늘 */}
        <linearGradient id={`${id}shade`} x2="1">
          <stop offset="0" stopColor="#3a1c28" stopOpacity=".2" />
          <stop offset=".12" stopColor="#3a1c28" stopOpacity=".04" />
          <stop offset=".28" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".78" stopColor="#3a1c28" stopOpacity=".05" />
          <stop offset="1" stopColor="#3a1c28" stopOpacity=".28" />
        </linearGradient>
        <clipPath id={`${id}body`}>
          <path d={body} transform={stretch} />
        </clipPath>
        <clipPath id={`${id}label`}>
          <rect x={width * 0.1} y={label.y} width={width * 0.8} height={label.h} />
        </clipPath>
      </defs>

      <g transform={stretch}>
        {look.shape === "dropper" && (
          <path d="M39 22C39 6 44 0 50 0s11 6 11 22z" fill={look.cap} />
        )}
        {[look.cap, `url(#${id}shade)`].map((fill) => (
          <path key={fill} d={cap} fill={fill} />
        ))}
      </g>

      {look.clear ? (
        <>
          <path d={body} transform={stretch} fill="#fff" opacity=".7" />
          <g clipPath={`url(#${id}body)`}>
            <rect
              x={4}
              y={label.y - 34}
              width={width - 8}
              height={height - label.y + 30}
              rx="8"
              fill={look.body}
            />
          </g>
        </>
      ) : (
        <path d={body} transform={stretch} fill={look.body} />
      )}

      {look.label && (
        <rect
          x={width * 0.14}
          y={label.y}
          width={width * 0.72}
          height={label.h}
          fill={look.label}
        />
      )}
      <LabelText look={look} width={width} y={label.y} h={label.h} clip={`url(#${id}label)`} />

      <path d={body} transform={stretch} fill={`url(#${id}shade)`} />
      {/* 흰 용기도 벽과 구분되게 얇은 테두리를 둔다 */}
      <path
        d={body}
        transform={stretch}
        fill="none"
        stroke="#4a2b38"
        strokeOpacity=".14"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** 글자가 길면 두 줄로 나누고, 라벨 너비에 맞춰 줄인다. 글자가 없으면 줄무늬로 대신한다. */
function LabelText({
  look,
  width,
  y,
  h,
  clip,
}: {
  look: Look;
  width: number;
  y: number;
  h: number;
  clip: string;
}) {
  if (!look.text) {
    return (
      <g fill={look.ink}>
        <rect x={width / 2 - 14} y={y + h / 2 - 6} width="28" height="2.5" />
        <rect x={width / 2 - 14} y={y + h / 2 + 3} width="18" height="2.5" opacity=".5" />
      </g>
    );
  }
  const words = look.text.split(/\s+/);
  const lines =
    words.length > 1 ? [words[0], words.slice(1).join(" ")] : [look.text];
  // 한글은 글자 하나가 글자 크기만큼, 영문은 그 0.62배쯤 차지한다
  const units = Math.max(
    ...lines.map((line) =>
      [...line].reduce((sum, c) => sum + (/[ -~]/.test(c) ? 0.62 : 1), 0),
    ),
  );
  const size = Math.min(20, (width * 0.66) / units, h / lines.length / 1.2);

  return (
    <text
      clipPath={clip}
      textAnchor="middle"
      fill={look.ink}
      stroke={look.ink}
      strokeWidth=".4"
      fontSize={size}
    >
      {lines.map((line, i) => (
        <tspan
          key={i}
          x={width / 2}
          y={y + h / 2 + size * 0.35 + (i - (lines.length - 1) / 2) * size * 1.2}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
}

const BUILD_SCALE: Record<Build, number> = { slim: 0.78, normal: 1, wide: 1.2 };

const BASE_WIDTH: Record<Shape, number> = {
  bottle: 84,
  pump: 84,
  dropper: 84,
  tube: 76,
  jar: 100,
};

const GEOMETRY: Record<
  Shape,
  { height: number; body: string; cap: string; label: { y: number; h: number } }
> = {
  bottle: {
    height: 240,
    cap: "M28 0h44a5 5 0 0 1 5 5v41H23V5a5 5 0 0 1 5-5z",
    body: "M30 46h40v8c20 4 30 14 30 30v142a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14V84c0-16 10-26 30-30z",
    label: { y: 118, h: 84 },
  },
  pump: {
    height: 232,
    cap: "M16 0h46a8 8 0 0 1 8 8v7H56v22h16v25H28V37h16V15H16A7.5 7.5 0 0 1 16 0z",
    body: "M16 62h68a16 16 0 0 1 16 16v140a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14V78a16 16 0 0 1 16-16z",
    label: { y: 104, h: 90 },
  },
  dropper: {
    height: 206,
    cap: "M31 22h38v30H31z",
    body: "M33 52h34v7c23 3 33 12 33 26v107a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14V85c0-14 10-23 33-26z",
    label: { y: 112, h: 66 },
  },
  tube: {
    height: 226,
    cap: "M14 178h72v44a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z",
    body: "M0 0h100v12h-3l-10 166H13L3 12H0z",
    label: { y: 44, h: 96 },
  },
  jar: {
    height: 88,
    cap: "M5 0h90a4 4 0 0 1 4 4v27H1V4a4 4 0 0 1 4-4z",
    body: "M0 33h100v37a18 18 0 0 1-18 18H18A18 18 0 0 1 0 70z",
    label: { y: 42, h: 34 },
  },
};
