/** 화면 윗부분의 바탕. 제목과 선반 위 물건이 이 안에 놓인다. */
export function Wall({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-wall px-6 pt-[calc(2.75rem+env(safe-area-inset-top))]">
      {children}
    </div>
  );
}

/**
 * 벽에 달린 나무 선반. 윗면, 앞면, 벽에 지는 그림자로 이루어진다.
 * 물건을 윗면 가운데에 세우려면 선반을 물건 쪽으로 3(12px)만큼 올린다.
 */
export function Shelf({ ends = false }: { ends?: boolean }) {
  return (
    <div aria-hidden="true" className="relative">
      <div className="absolute inset-x-[4%] top-6 h-7 bg-linear-to-b from-[#a08672]/30 to-transparent blur-[5px]" />
      <div
        className="h-5 bg-linear-to-b from-[#f8f1ea] to-shelf"
        // 양 끝이 보이는 선반은 뒤로 갈수록 좁아 보이게 한다
        style={
          ends ? { clipPath: "polygon(3.5% 0, 96.5% 0, 100% 100%, 0 100%)" } : undefined
        }
      />
      <div className="relative h-2 border-b border-[#cdbbac] bg-linear-to-b from-[#e6d9cd] to-[#dccbbc]" />
    </div>
  );
}
