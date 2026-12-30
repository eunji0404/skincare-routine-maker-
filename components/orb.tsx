"use client";

import { useState } from "react";
import Image from "next/image";
import type { SkinState } from "@/lib/skin-states";
import { OrbMotion } from "./orb-motion";

/** 순서는 셰이더(orb-shader.ts)의 kind와 같다 */
const ORBS = {
  none: { src: "/orbs/none.webp", shadow: "bg-[#cdbbac]" },
  괜찮음: { src: "/orbs/good.webp", shadow: "bg-[#d9a8ac]" },
  건조: { src: "/orbs/dry.webp", shadow: "bg-[#c7a582]" },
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

/** 여러 상태를 골랐으면 가장 조심해야 하는 것을 보여 준다 */
const ORDER: SkinState[] = ["예민", "트러블", "건조", "번들거림", "괜찮음"];

/** 피부 상태를 보여 주는 유리 구슬. 아직 고르지 않았으면 빈 유리이다. */
export function Orb({ states, className }: { states: SkinState[]; className: string }) {
  const kind: Kind = ORDER.find((state) => states.includes(state)) ?? "none";
  const [drawing, setDrawing] = useState(false);
  return (
    <div aria-hidden="true" className={`relative aspect-square ${className}`}>
      {/* 고르자마자 바뀌도록 겹쳐 두고 하나만 보인다 */}
      {KINDS.map((key) => (
        <div
          key={key}
          className={`absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none ${
            key === kind ? "" : "opacity-0"
          }`}
        >
          <div className={`absolute -inset-1/2 bg-radial to-transparent to-65% ${GLOWS[key]}`} />
          <div
            className={`absolute inset-x-[14%] -bottom-[3%] h-[11%] rounded-[50%] opacity-50 blur-[6px] ${ORBS[key].shadow}`}
          />
          {/* 움직이는 구슬이 나오기 전이나 나올 수 없을 때 보이는 그림 */}
          <Image
            src={ORBS[key].src}
            alt=""
            fill
            sizes="300px"
            unoptimized
            loading="eager"
            className={drawing ? "invisible" : ""}
          />
        </div>
      ))}
      <OrbMotion kind={KINDS.indexOf(kind)} onDrawing={setDrawing} />
    </div>
  );
}
