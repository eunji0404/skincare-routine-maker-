import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";

export type SaveResult = { error?: string };

/** 저장하고 모든 화면을 새로 고친다. 실패하면 안내 문구를 돌려준다. */
export async function save(work: () => Promise<void>): Promise<SaveResult> {
  try {
    await work();
  } catch (error) {
    // 로그인이 풀렸으면 로그인 화면으로 간다
    unstable_rethrow(error);
    console.error("기록 저장 실패:", error);
    return {
      error: String(error).includes("schema cache")
        ? "Supabase에 새 표가 없어요. supabase/schema.sql을 다시 실행해 주세요."
        : "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.",
    };
  }
  revalidatePath("/", "layout");
  return {};
}
