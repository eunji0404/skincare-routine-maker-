import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Wall } from "@/components/wall";
import { isOwner, usesSocialLogin } from "@/lib/access";
import { loginProblem, readyProviders } from "@/lib/login";
import { PasswordForm } from "./password-form";
import { SocialButtons } from "./social-buttons";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // 배포한 뒤에 넣은 키도 읽는다
  await connection();
  if (await isOwner()) redirect("/");
  if (!usesSocialLogin()) {
    return (
      <>
        <Wall>
          <h1 className="emph text-[29px] tracking-tight">내 화장대 열기</h1>
          <p className="mt-2 pb-7 leading-relaxed text-sub">
            화장대 주인만 열 수 있어요.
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
      <Wall>
        <h1 className="emph text-[29px] leading-snug tracking-tight">
          로그인하고
          <br />내 화장대 만들기
        </h1>
        <p className="mt-2 pb-7 leading-relaxed text-sub">
          처음이면 가입도 함께 돼요. 제품과 기록은 나만 볼 수 있어요.
        </p>
      </Wall>
      <div className="px-6 pt-7">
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
