import { useId } from "react";
import { containerOf, type Container } from "@/lib/container";
import { brightness, mix, type Look } from "@/lib/look";

/** 용기 둘레에 그림자가 번질 자리 */
const PAD = { left: 32, right: 32, top: 2, bottom: 5 };

const DARK = "#1d1420";
const LIGHT = "#ffffff";

/**
 * 선반에 놓는 화장품 용기 그림. 모양과 색은 Look을 따르고, 빛과 그림자는
 * 모든 용기가 같은 규칙을 쓴다. 그래서 어떤 제품이든 같은 그림체로 나온다.
 * PAD.bottom만큼 아래로 내려 놓으면 바닥이 선반에 닿는다.
 */
export function Bottle({ look, className }: { look: Look; className?: string }) {
  const id = useId();
  const container = containerOf(look);
  const { width, height, caps } = container;
  const box = {
    x: -width / 2 - PAD.left,
    y: -PAD.top,
    width: width + PAD.left + PAD.right,
    height: height + PAD.top + PAD.bottom,
  };
  const outline = [container.body(), ...caps.map(({ path }) => path)].join("");
  const tint = mix(look.body, "#8d6470", 0.45);

  return (
    <svg
      aria-hidden="true"
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      width={box.width}
      height={box.height}
      className={className}
    >
      <defs>
        <clipPath id={`${id}body`}>
          <path d={container.body()} />
        </clipPath>
        <filter id={`${id}far`} x="-30%" y="-10%" width="170%" height="125%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={`${id}near`} x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
        <filter id={`${id}soft`} x="-40%" y="-10%" width="180%" height="120%">
          <feGaussianBlur stdDeviation=".7" />
        </filter>
      </defs>

      {/* 벽에 비스듬히 지는 그림자와 바닥에 닿은 그림자 */}
      <path
        d={outline}
        transform={`translate(12 ${height * 0.05}) scale(1 .95)`}
        fill={tint}
        opacity=".34"
        filter={`url(#${id}far)`}
      />
      <ellipse
        cx="4"
        cy={height - 1}
        rx={width * 0.5}
        ry="3"
        fill={mix(tint, DARK, 0.45)}
        opacity=".5"
        filter={`url(#${id}near)`}
      />

      {look.material === "opaque" ? (
        <OpaqueBody id={id} look={look} container={container} />
      ) : (
        <GlassBody id={id} look={look} container={container} />
      )}
      <Label look={look} container={container} />
      <Shine id={id} look={look} container={container} />
      {caps.map((cap, i) => (
        <Cap key={i} id={`${id}cap${i}`} color={look.cap} {...cap} />
      ))}
      {look.shape === "bottle" && look.build !== "slim" && (
        <FlipCap color={look.cap} right={caps[0].right} />
      )}
    </svg>
  );
}

type PartProps = { id: string; look: Look; container: Container };

/** 속이 비치는 용기: 가장자리는 진하고 가운데는 밝으며, 내용물 높이가 보인다 */
function GlassBody({ id, look, container }: PartProps) {
  const { width, height, body, bodyTop, shoulder } = container;
  const w = width / 2;
  const clear = look.material === "clear";
  const dark = brightness(look.body) < 0.45;
  const liquid = look.body;
  const edge = clear
    ? mix(liquid, "#8f8a92", 0.45)
    : mix(liquid, dark ? "#04140c" : mix(liquid, "#1c3f86", 0.75), dark ? 0.68 : 0.42);
  const core = mix(liquid, LIGHT, dark ? 0.09 : 0.34);
  const level = look.shape === "tube" ? 0 : (bodyTop + shoulder) / 2 + 3;
  // 두꺼운 유리 바닥
  const base = height - (look.shape === "dropper" ? 19 : 9);

  return (
    <g>
      <linearGradient id={`${id}glass`} x2="1">
        <stop offset="0" stopColor={edge} />
        <stop offset=".06" stopColor={mix(edge, liquid, 0.5)} />
        <stop offset=".18" stopColor={mix(liquid, core, 0.1)} />
        <stop offset=".36" stopColor={mix(liquid, core, 0.6)} />
        <stop offset=".56" stopColor={core} />
        <stop offset=".74" stopColor={mix(liquid, core, 0.55)} />
        <stop offset=".87" stopColor={liquid} />
        <stop offset=".95" stopColor={mix(edge, liquid, 0.45)} />
        <stop offset="1" stopColor={edge} />
      </linearGradient>
      <linearGradient id={`${id}depth`} x2="0" y2="1">
        <stop offset=".45" stopColor={edge} stopOpacity="0" />
        <stop offset="1" stopColor={edge} stopOpacity=".5" />
      </linearGradient>

      <path d={body()} fill={`url(#${id}glass)`} />
      <g clipPath={`url(#${id}body)`}>
        <rect x={-w} y={bodyTop} width={width} height={height} fill={`url(#${id}depth)`} />

        {/* 내용물이 없는 윗부분 */}
        <rect
          x={-w}
          y={bodyTop}
          width={width}
          height={level - bodyTop}
          fill={dark ? mix(liquid, LIGHT, 0.12) : LIGHT}
          opacity={clear ? 0.72 : dark ? 0.25 : 0.42}
        />
        <ellipse
          cy={level}
          rx={w - 5}
          ry="2.6"
          fill={mix(liquid, edge, 0.35)}
          opacity=".55"
        />
        <path
          d={`M${5 - w} ${level}A${w - 5} 2.6 0 0 0 ${w - 5} ${level}`}
          fill="none"
          stroke={mix(edge, DARK, dark ? 0.5 : 0.1)}
          strokeWidth="1"
          opacity=".75"
        />

        {look.shape === "dropper" && (
          // 병 속에 비치는 스포이드 관
          <path
            d={`M-5 ${bodyTop}V${height * 0.68}M5 ${bodyTop}V${height * 0.68}`}
            stroke={edge}
            strokeWidth="1.3"
            opacity=".4"
            filter={`url(#${id}soft)`}
          />
        )}
        {look.shape === "pump" && (
          <path
            d={`M0 ${bodyTop}C0 ${height * 0.6} 3 ${height * 0.8} 12 ${height - 8}`}
            fill="none"
            stroke={edge}
            strokeWidth="4"
            opacity=".22"
          />
        )}

        <g opacity=".7">
          <path
            d={`M${-w} ${base - 3}Q0 ${base + 5} ${w} ${base - 3}`}
            fill="none"
            stroke={mix(edge, DARK, dark ? 0.55 : 0)}
            strokeWidth="1.6"
          />
          <path
            d={`M${-w} ${base - 1}Q0 ${base + 7} ${w} ${base - 1}V${height + 3}H${-w}Z`}
            fill={dark ? mix(liquid, LIGHT, 0.14) : edge}
            opacity=".4"
          />
        </g>
        {/* 유리 두께를 나타내는 안쪽 벽 */}
        <path
          d={body(4.5)}
          fill="none"
          stroke={edge}
          strokeWidth="2.6"
          opacity={dark ? 0.75 : 0.45}
          filter={`url(#${id}soft)`}
        />
      </g>
      <path
        d={body(0.4)}
        fill="none"
        stroke={mix(edge, DARK, 0.18)}
        strokeWidth=".8"
        opacity=".6"
      />
    </g>
  );
}

/** 속이 비치지 않는 용기: 색은 그대로 두고 둥근 느낌만 준다 */
function OpaqueBody({ id, look, container }: PartProps) {
  const { width, body, bodyTop } = container;
  const w = width / 2;
  const shade = mix(look.body, "#6b4038", 0.3);

  return (
    <g>
      <linearGradient id={`${id}solid`} x2="1">
        <stop offset="0" stopColor={mix(look.body, shade, 0.7)} />
        <stop offset=".08" stopColor={mix(look.body, shade, 0.34)} />
        <stop offset=".2" stopColor={mix(look.body, LIGHT, 0.08)} />
        <stop offset=".38" stopColor={mix(look.body, LIGHT, 0.24)} />
        <stop offset=".58" stopColor={mix(look.body, LIGHT, 0.12)} />
        <stop offset=".78" stopColor={mix(look.body, shade, 0.18)} />
        <stop offset=".92" stopColor={mix(look.body, shade, 0.6)} />
        <stop offset="1" stopColor={shade} />
      </linearGradient>
      <linearGradient id={`${id}ground`} x2="0" y2="1">
        <stop offset=".8" stopColor={shade} stopOpacity="0" />
        <stop offset="1" stopColor={shade} stopOpacity=".55" />
      </linearGradient>
      <path d={body()} fill={`url(#${id}solid)`} />
      <path d={body()} fill={`url(#${id}ground)`} />
      <g clipPath={`url(#${id}body)`}>
        {look.shape === "tube" ? (
          <>
            {/* 납작하게 눌러 붙인 끝 */}
            <rect x={-w} width={width} height="9" fill={shade} opacity=".22" />
            {[2.4, 4.8, 7.2].map((y) => (
              <rect key={y} x={-w} y={y} width={width} height=".7" fill={LIGHT} opacity=".5" />
            ))}
          </>
        ) : (
          // 뚜껑 아래에 지는 그늘
          <rect x={-w} y={bodyTop} width={width} height="4" fill={shade} opacity=".35" filter={`url(#${id}soft)`} />
        )}
      </g>
      <path d={body(0.3)} fill="none" stroke={shade} strokeWidth=".6" opacity=".55" />
    </g>
  );
}

/** 왼쪽 창에서 들어온 듯한 부드러운 빛 */
function Shine({ id, look, container }: PartProps) {
  const { width, height, shoulder, bodyTop } = container;
  const w = width / 2;
  const glass = look.material !== "opaque";
  const strength = glass ? (brightness(look.body) < 0.45 ? 0.4 : 0.62) : 0.28;
  const top = look.shape === "jar" ? bodyTop + 5 : Math.max(shoulder - w * 0.32, bodyTop + 12);
  const [x0, x1] = [-w * 0.72, -w * 0.36];
  const curve = Math.min(w * 0.42, height * 0.12);

  return (
    <g clipPath={`url(#${id}body)`}>
      <linearGradient id={`${id}shine`} x2="0" y2="1">
        <stop offset="0" stopColor={LIGHT} stopOpacity={strength} />
        <stop offset=".3" stopColor={LIGHT} stopOpacity={strength * 0.42} />
        <stop offset="1" stopColor={LIGHT} stopOpacity={strength * 0.12} />
      </linearGradient>
      <path
        d={`M${x0} ${top + curve}C${x0} ${top + curve * 0.4} ${x0 + (x1 - x0) * 0.4} ${top} ${x1} ${top}V${height - 12}H${x0}Z`}
        fill={`url(#${id}shine)`}
        filter={`url(#${id}soft)`}
      />
      {glass && (
        <rect
          x={w * 0.76}
          y={shoulder}
          width={w * 0.08}
          height={height - shoulder - 16}
          fill={LIGHT}
          opacity=".22"
          filter={`url(#${id}soft)`}
        />
      )}
    </g>
  );
}

function Cap({
  id,
  color,
  path,
  left,
  right,
}: { id: string; color: string } & Container["caps"][number]) {
  const shade = mix(color, brightness(color) > 0.8 ? "#7c7078" : DARK, 0.38);
  return (
    <g>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={left} x2={right}>
        <stop offset="0" stopColor={mix(color, shade, 0.65)} />
        <stop offset=".14" stopColor={mix(color, shade, 0.12)} />
        <stop offset=".34" stopColor={mix(color, LIGHT, 0.26)} />
        <stop offset=".62" stopColor={color} />
        <stop offset="1" stopColor={mix(color, shade, 0.85)} />
      </linearGradient>
      <path d={path} fill={`url(#${id})`} stroke={shade} strokeWidth=".5" strokeOpacity=".55" />
    </g>
  );
}

/** 병뚜껑이 열리는 금 */
function FlipCap({ color, right }: { color: string; right: number }) {
  return (
    <g fill="none" stroke={mix(color, DARK, 0.4)} strokeWidth=".7" opacity=".45">
      <path d={`M${-right} 13Q0 15 ${right} 13M${-right} 40Q0 42 ${right} 40`} />
      <path
        d="M-10 14.3C-10 23-8 25 0 25S10 23 10 14.3"
        fill={LIGHT}
        fillOpacity=".3"
      />
    </g>
  );
}

/** 글자가 길면 두 줄로 나누고, 라벨 너비에 맞춰 줄인다 */
function Label({ look, container }: { look: Look; container: Container }) {
  const { width, label } = container;
  const half = width * 0.37;
  const paper = look.label && (
    <rect
      x={-half}
      y={label.y}
      width={half * 2}
      height={label.height}
      rx="2.5"
      fill={look.label}
      opacity={look.material === "opaque" ? 1 : labelOpacity(look)}
    />
  );
  if (!look.text) return paper;

  const words = look.text.split(/\s+/);
  const lines =
    words.length > 1 ? [words[0], words.slice(1).join(" ")] : [look.text];
  // 한글은 글자 하나가 글자 크기만큼, 영문은 그 0.62배쯤 차지한다
  const units = Math.max(
    ...lines.map((line) =>
      [...line].reduce((sum, c) => sum + (/[ -~]/.test(c) ? 0.62 : 1), 0),
    ),
  );
  const size = Math.min(17, (width * 0.6) / units, label.height / lines.length / 1.3);
  const middle = label.y + label.height / 2;

  return (
    <>
      {paper}
      <text textAnchor="middle" fill={look.ink} fontSize={size} fontWeight="500">
        {lines.map((line, i) => (
          <tspan
            key={i}
            x="0"
            y={middle + size * 0.35 + (i - (lines.length - 1) / 2) * size * 1.3}
          >
            {line}
          </tspan>
        ))}
      </text>
    </>
  );
}

/** 병과 비슷한 색의 라벨은 반투명 필름, 다른 색이면 종이로 본다 */
function labelOpacity({ label, body }: Look): number {
  if (!label) return 0;
  return Math.abs(brightness(label) - brightness(body)) < 0.25 ? 0.34 : 0.96;
}
