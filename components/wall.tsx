/** 화면 윗부분의 분홍 벽. 제목과 선반 위 물건이 이 안에 놓인다. */
export function Wall({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-wall px-6 pt-[calc(2.75rem+env(safe-area-inset-top))]">
      {children}
    </div>
  );
}

/** 선반 판. 바로 위에 놓인 물건이 서 있는 것처럼 보이게 한다. */
export function ShelfBoard() {
  return <div aria-hidden="true" className="h-2 bg-shelf" />;
}
