import { useId } from "react";

export type BottleTint = "rose" | "amber" | "mist" | "pearl";

export type BottleShape = "tube" | "toner" | "dropper" | "jar" | "pump";

/**
 * 선반에 놓는 화장품 그림. 바닥이 그림의 맨 아래에 맞춰져 있어서
 * 아래쪽 정렬(items-end)만 하면 선반 위에 서 있는 것처럼 보인다.
 */
export function Bottle({
  shape,
  tint = DEFAULT_TINT[shape],
  className,
}: {
  shape: BottleShape;
  tint?: BottleTint;
  className?: string;
}) {
  const id = useId();
  const fill = (name: string) => `url(#${id}${name})`;
  const { width, height } = SIZE[shape];

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
    >
      <defs>
        {(["cap", tint] as const).map((name) => (
          <linearGradient key={name} id={id + name} x2="1">
            {GRADIENTS[name].map((color, i) => (
              <stop key={color} offset={[0, 0.28, 0.75, 1][i]} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>

      {shape === "tube" && (
        <>
          <path d="M2 10h70l-7 168H9z" fill={fill(tint)} />
          <path d="M0 0h74v12H0z" fill={fill(tint)} />
          <path d="M2 4h70M2 8h70" stroke="#cdbfce" strokeWidth=".8" />
          <rect x="10" y="178" width="54" height="48" rx="4" fill={fill("cap")} />
          <Label x={24} y={66} color="#8a6270" />
        </>
      )}

      {shape === "toner" && (
        <>
          <rect x="21" width="42" height="44" rx="5" fill={fill("cap")} />
          <path
            d="M24 44h36v10c18 4 24 14 24 30v144a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12V84c0-16 6-26 24-30z"
            fill="#fff"
            opacity=".65"
          />
          <path
            d="M4 106h76v120a10 10 0 0 1-10 10H14a10 10 0 0 1-10-10z"
            fill={fill(tint)}
          />
          <rect x="12" y="74" width="5" height="148" rx="2.5" fill="#fff" opacity=".75" />
          <Label x={28} y={146} color="#8a6270" />
        </>
      )}

      {shape === "dropper" && (
        <>
          <path d="M33 20C33 6 37 0 42 0s9 6 9 20z" fill="#6b4352" />
          <rect x="26" y="20" width="32" height="30" rx="3" fill={fill("cap")} />
          <path
            d="M28 50h28v8c20 3 28 12 28 26v110a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12V84c0-14 8-23 28-26z"
            fill={fill(tint)}
          />
          <rect x="40" y="58" width="4" height="62" fill="#fff" opacity=".4" />
          <rect x="8" y="84" width="5" height="100" rx="2.5" fill="#fff" opacity=".55" />
          <rect x="22" y="120" width="40" height="52" fill="#fff6ea" />
          <Label x={29} y={132} color="#8a6270" />
        </>
      )}

      {shape === "pump" && (
        <>
          <path d="M14 0h38a6 6 0 0 1 6 6v8H46v24h-8V14H14a7 7 0 0 1 0-14z" fill={fill("cap")} />
          <rect x="24" y="36" width="36" height="24" rx="4" fill={fill("cap")} />
          <path
            d="M14 60h56a14 14 0 0 1 14 14v144a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12V74a14 14 0 0 1 14-14z"
            fill={fill(tint)}
          />
          <rect x="8" y="78" width="5" height="136" rx="2.5" fill="#fff" opacity=".6" />
          <Label x={29} y={130} color="#8a6270" />
        </>
      )}

      {shape === "jar" && (
        <>
          <rect x="2" width="92" height="30" rx="5" fill={fill("cap")} />
          <path d="M0 32h96v36a18 18 0 0 1-18 18H18A18 18 0 0 1 0 68z" fill={fill(tint)} />
          <Label x={35} y={52} color="#8a6270" />
        </>
      )}
    </svg>
  );
}

const SIZE: Record<BottleShape, { width: number; height: number }> = {
  tube: { width: 74, height: 226 },
  toner: { width: 84, height: 240 },
  dropper: { width: 84, height: 206 },
  jar: { width: 96, height: 86 },
  pump: { width: 84, height: 230 },
};

const DEFAULT_TINT: Record<BottleShape, BottleTint> = {
  tube: "pearl",
  toner: "rose",
  dropper: "amber",
  jar: "pearl",
  pump: "mist",
};

const GRADIENTS = {
  cap: ["#bfa9b2", "#ffffff", "#dccdd3", "#b49da7"],
  pearl: ["#e6dde7", "#fefefe", "#ece4ec", "#d3c6d4"],
  rose: ["#e3a9b9", "#fbdde4", "#efbccb", "#d997aa"],
  mist: ["#a9bfd2", "#e3edf5", "#c3d4e2", "#97afc4"],
  amber: ["#e7a24d", "#f6cd8c", "#e9a953", "#cf8737"],
};

function Label({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <>
      <rect x={x} y={y} width="26" height="2" fill={color} />
      <rect x={x} y={y + 8} width="18" height="2" fill={color} opacity=".55" />
    </>
  );
}
