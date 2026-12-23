/** 아직 보여줄 데이터가 없을 때 쓰는 카드 */
export function EmptyCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-sub">{children}</p>
    </div>
  );
}
