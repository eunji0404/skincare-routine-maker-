"use client";

import { useActionState } from "react";
import { primaryButton } from "@/components/button-style";
import { moveOld } from "./actions";

/** 로그인을 켜기 전에 쓰던 화장대를 내 계정으로 옮긴다 */
export function MoveForm({ locked }: { locked: boolean }) {
  const [{ error }, action, pending] = useActionState(moveOld, {});

  return (
    <form action={action} className="mb-8 border-b border-line pb-8">
      <h2 className="emph text-lg">전에 쓰던 화장대가 있어요</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-sub">
        로그인을 넣기 전에 저장한 제품과 기록을 이 계정으로 옮겨요. 한 계정으로만 옮길
        수 있어요.
      </p>
      {locked && (
        <label className="mt-5 block">
          <span className="emph">전에 쓰던 비밀번호</span>
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full border-b border-line bg-transparent py-2 text-lg focus:border-cocoa focus:outline-none"
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-3 text-rest">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`mt-6 ${primaryButton}`}>
        {pending ? "옮기는 중" : "내 계정으로 옮기기"}
      </button>
    </form>
  );
}
