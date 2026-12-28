/** 가운데 피부를 루틴이 감싸 도는 앱 아이콘 (app/icon.svg와 같은 그림) */
export function Logo({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      <rect width="100" height="100" rx="23" className="fill-cocoa" />
      <circle cx="50" cy="50" r="19" fill="#f5e9e0" />
      <g fill="none" stroke="#f5e9e0" strokeWidth="6" strokeLinecap="round">
        <path d="M56 16A34.5 34.5 0 0 1 83.2 59.5" />
        <path d="M76.4 72.2A34.5 34.5 0 0 1 25.2 74" opacity=".72" />
        <path d="M17.6 61.8A34.5 34.5 0 0 1 41.7 16.5" opacity=".45" />
      </g>
    </svg>
  );
}
