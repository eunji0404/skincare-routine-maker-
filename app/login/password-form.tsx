"use client";

import { useActionState } from "react";
import { primaryButton } from "@/components/button-style";
import { openMine } from "./actions";

export function PasswordForm() {
  const [{ error }, action, pending] = useActionState(openMine, {});

  return (
    <form action={action}>
      <label className="block">
        <span className="emph">비밀번호</span>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          className="mt-1 w-full border-b border-line bg-transparent py-2 text-lg focus:border-cocoa focus:outline-none"
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-rest">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`mt-6 ${primaryButton}`}>
        {pending ? "여는 중" : "열기"}
      </button>
    </form>
  );
}
