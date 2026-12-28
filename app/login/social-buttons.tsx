import type { PROVIDERS, ProviderId } from "@/lib/login";
import { startLogin } from "./actions";

/** 회사마다 정해 둔 버튼 색과 로고 */
const STYLE: Record<ProviderId, { className: string; logo: React.ReactNode }> = {
  kakao: {
    className: "bg-[#fee500] text-black/85",
    logo: (
      <path
        fill="#000"
        d="M12 3.5C6.8 3.5 2.6 6.8 2.6 10.9c0 2.6 1.7 4.9 4.4 6.2l-.9 3.3c-.1.3.3.6.6.4l4-2.6c.4 0 .9.1 1.3.1 5.2 0 9.4-3.3 9.4-7.4S17.2 3.5 12 3.5Z"
      />
    ),
  },
  naver: {
    className: "bg-[#03c75a] text-white",
    logo: <path fill="#fff" d="M14.9 12.7 8.9 4H4v16h5.1v-8.7l6 8.7H20V4h-5.1z" />,
  },
  google: {
    className: "border border-[#747775] bg-white text-[#1f1f1f]",
    logo: (
      <>
        <path fill="#4285f4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.8 3.3-8.2Z" />
        <path fill="#34a853" d="M12 23c3 0 5.5-1 7.3-2.6l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2V17A11 11 0 0 0 12 23Z" />
        <path fill="#fbbc05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.2a11 11 0 0 0 0 10z" />
        <path fill="#ea4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.1A11 11 0 0 0 2.2 7l3.6 2.9C6.7 7.3 9.1 5.4 12 5.4Z" />
      </>
    ),
  },
};

export function SocialButtons({ providers }: { providers: (typeof PROVIDERS)[number][] }) {
  return (
    <div className="space-y-3">
      {providers.map(({ id, name }) => (
        <form key={id} action={startLogin.bind(null, id)}>
          <button
            type="submit"
            className={`emph relative flex h-14 w-full items-center justify-center rounded-full text-[17px] ${STYLE[id].className}`}
          >
            {/* 스타일을 못 불러와도 로고가 화면을 덮지 않게 크기를 직접 적는다 */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width={20}
              height={20}
              className="absolute left-6"
            >
              {STYLE[id].logo}
            </svg>
            {name}로 시작하기
          </button>
        </form>
      ))}
    </div>
  );
}
