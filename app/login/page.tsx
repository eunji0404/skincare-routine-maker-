import type { Metadata } from "next";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { Orb } from "@/components/orb";
import { Wall } from "@/components/wall";
import { usesSocialLogin } from "@/lib/access";
import { APP_LINE, APP_NAME } from "@/lib/brand";
import { loginProblem, readyProviders } from "@/lib/login";
import { PasswordForm } from "./password-form";
import { SocialButtons } from "./social-buttons";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // 배포한 뒤에 넣은 키도 읽는다
  await connection();
  if (!usesSocialLogin()) {
    return (
      <>
        <Wall>
          <h1 className="title text-[29px]">내 화장대 열기</h1>
          <p className="mt-2 pb-7 leading-relaxed text-sub">
            화장대 주인만 열 수 있어요. 예시 화장대는 비밀번호 없이 쓸 수 있어요.
          </p>
        </Wall>
        <div className="px-6 pt-7">
          <PasswordForm />
        </div>
      </>
    );
  }

  const { error } = await searchParams;
  const problem = loginProblem(Array.isArray(error) ? error[0] : error);
  return (
    <>
      <div className="overflow-hidden px-6 pt-[calc(2.5rem+env(safe-area-inset-top))]">
        <Logo className="size-12" />
        <h1 className="title mt-4 text-[38px] leading-tight">{APP_NAME}</h1>
        <p className="mt-2 text-lg text-sub">{APP_LINE}</p>
        <Orb states={["괜찮음"]} className="mx-auto mt-8 w-52" />
        <p className="relative mt-9 leading-relaxed">
          로그인하면 내 화장대가 생겨요. 처음이면 가입도 함께 돼요. 제품과 기록은 나만 볼 수 있어요.
        </p>
      </div>
      <div className="px-6 pt-5">
        {problem && (
          <p role="alert" className="mb-5 text-rest">
            {problem}
          </p>
        )}
        <SocialButtons providers={readyProviders(process.env)} />
        <p className="mt-6 text-[13px] leading-relaxed text-sub">
          로그인한 회사에서 회원 번호와 별명만 받아 저장해요. 이메일과 비밀번호는
          저장하지 않아요. 다음에도 같은 버튼으로 로그인해 주세요. 다른 버튼을 누르면
          새 화장대가 만들어져요.
        </p>
      </div>
    </>
  );
}
