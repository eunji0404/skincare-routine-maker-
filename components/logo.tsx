import Image from "next/image";

/** 진주 유리 구슬을 루틴 궤도가 감싸 도는 앱 아이콘 (app/apple-icon.png와 같은 그림) */
export function Logo({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[23%] border border-[#e6d9cd] bg-linear-to-br from-[#fffdf9] via-[#faf5ef] to-[#f1e5da] shadow-[0_1px_2px_rgba(71,53,43,0.08)] ${className}`}
    >
      <span className="absolute inset-0 bg-radial from-[#f7d4da]/60 to-transparent to-70%" />
      <Image
        src="/orbs/good.webp"
        alt=""
        width={64}
        height={64}
        unoptimized
        className="relative size-[58%] drop-shadow-[0_1px_2px_rgba(196,134,146,0.3)]"
      />
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full">
        <g fill="none" stroke="#5c473d" strokeLinecap="round">
          <path d="M 82.2 32.9 A 36.5 36.5 0 0 1 32.9 82.2" strokeWidth="2.4" opacity="0.72" />
          <path d="M 19.7 70.4 A 36.5 36.5 0 0 1 67.1 17.8" strokeWidth="2" opacity="0.38" />
        </g>
        <path
          d="M 75.8 19.4 L 77 23 L 80.6 24.2 L 77 25.4 L 75.8 29 L 74.6 25.4 L 71 24.2 L 74.6 23 Z"
          fill="#5c473d"
          opacity="0.88"
        />
      </svg>
    </span>
  );
}
