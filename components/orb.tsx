"use client";

import { useState } from "react";
import Image from "next/image";
import { ORB_ORDER, orbImageOf } from "@/lib/orb";
import type { SkinState } from "@/lib/skin-states";
import { OrbMotion } from "./orb-motion";

/** 순서는 셰이더(orb-shader.ts)의 kind와 같다 */
const ORBS = {
  none: { src: "/orbs/none.webp", shadow: "bg-[#cdbbac]" },
  괜찮음: { src: "/orbs/good.webp", shadow: "bg-[#d9a8ac]" },
  건조: { src: "/orbs/dry.webp", shadow: "bg-[#d6c2ae]" },
  번들거림: { src: "/orbs/oily.webp", shadow: "bg-[#d3b06a]" },
  예민: { src: "/orbs/red.webp", shadow: "bg-[#d99490]" },
  트러블: { src: "/orbs/spot.webp", shadow: "bg-[#a996c4]" },
};
type Kind = keyof typeof ORBS;
const KINDS = Object.keys(ORBS) as Kind[];

const GLOWS: Record<Kind, string> = {
  none: "from-glow-none",
  괜찮음: "from-glow-good",
  건조: "from-glow-dry",
  번들거림: "from-glow-oily",
  예민: "from-glow-red",
  트러블: "from-glow-spot",
};

/** 피부 상태를 보여 주는 유리 구슬. 아직 고르지 않았으면 빈 유리, 둘을 고르면 한 구슬 안에서 합쳐진다. */
export function Orb({ states, className }: { states: SkinState[]; className: string }) {
  const picked = ORB_ORDER.filter((state) => states.includes(state)).slice(0, 2);
  const first: Kind = picked[0] ?? "none";
  const second: Kind | null = picked[1] ?? null;
  const fallbackSrc = orbImageOf(states) ?? ORBS.none.src;
  const [drawing, setDrawing] = useState(false);

  return (
    <div aria-hidden="true" className={`relative aspect-square ${className}`}>
      {/* 고르자마자 바뀌도록 겹쳐 두고 고른 상태의 빛만 보인다 */}
      {KINDS.map((key) => {
        const isFirst = key === first;
        const isSecond = key === second;
        const active = isFirst || isSecond;
        return (
          <div
            key={key}
            className={`absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none ${
              active ? (isSecond ? "opacity-65" : "") : "opacity-0"
            }`}
          >
            <div className={`absolute -inset-1/2 bg-radial to-transparent to-65% ${GLOWS[key]}`} />
            {isFirst && (
              <div
                className={`absolute inset-x-[14%] -bottom-[3%] h-[11%] rounded-[50%] opacity-50 blur-[6px] ${ORBS[key].shadow}`}
              />
            )}
          </div>
        );
      })}
      {/* 움직이는 구슬이 나오기 전이나 나올 수 없을 때 보이는 그림 */}
      <Image
        src={fallbackSrc}
        alt=""
        fill
        sizes="300px"
        unoptimized
        loading="eager"
        className={drawing ? "invisible" : ""}
      />
      <OrbMotion
        kind={KINDS.indexOf(first)}
        second={second ? KINDS.indexOf(second) : 0}
        onDrawing={setDrawing}
      />
    </div>
  );
}
