import type { Metadata } from "next";
import { Bottle, type BottleShape } from "@/components/bottle";
import { pendingButton } from "@/components/button-style";
import { ShelfBoard, Wall } from "@/components/wall";

export const metadata: Metadata = { title: "내 화장대" };

const SHELVES: { category: string; shape: BottleShape }[] = [
  { category: "클렌징", shape: "pump" },
  { category: "토너", shape: "toner" },
  { category: "세럼", shape: "dropper" },
  { category: "크림", shape: "jar" },
  { category: "선크림", shape: "tube" },
];

export default function VanityPage() {
  return (
    <>
      <Wall>
        <h1 className="emph text-[29px] tracking-tight">내 화장대</h1>
        <p className="mt-1 text-[15px] text-sub">아직 올려 둔 제품이 없어요.</p>
      </Wall>

      <ul className="bg-wall pt-2">
        {SHELVES.map(({ category, shape }) => (
          <li key={category}>
            <div className="flex h-29 items-end justify-between px-6">
              <div className="pb-4">
                <h2 className="emph text-lg">{category}</h2>
                <p className="text-sm text-sub">비어 있어요</p>
              </div>
              {/* 빈 자리 표시: 제품을 등록하면 진하게 바뀐다 */}
              <div className="flex w-24 justify-center opacity-35">
                <Bottle
                  shape={shape}
                  className={shape === "jar" ? "h-12 w-auto" : "h-23 w-auto"}
                />
              </div>
            </div>
            <ShelfBoard />
          </li>
        ))}
      </ul>

      {/* 2단계에서 제품 등록 화면으로 연결한다 */}
      <div className="px-6 pt-7">
        <button type="button" disabled className={pendingButton}>
          제품 추가 (준비 중)
        </button>
      </div>
    </>
  );
}
