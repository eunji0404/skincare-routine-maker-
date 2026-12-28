import { inExample, isOwner, takeAiTurn } from "@/lib/access";
import { aiErrorMessage } from "@/lib/ai";
import { openSpace } from "@/lib/example-storage";
import { findProduct, PHOTO_TYPES, type Photo } from "@/lib/product-finder";
import { MAX_PHOTO_PARTS } from "@/lib/product";
import type { SearchEvent } from "@/lib/research";
import { failedRun, newLog } from "@/lib/research-agent";
import { researchStore } from "@/lib/research-db";

// 보통 20초 안에 끝나지만, AI가 붐비면 다시 부르느라 길어질 수 있다
export const maxDuration = 120;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/**
 * 제품을 찾는 동안 한 일을 한 줄에 하나씩 JSON으로 보낸다 (lib/research.ts의 SearchEvent).
 * 마지막 줄이 결과나 오류다.
 */
export async function POST(request: Request) {
  if (!(await isOwner())) {
    return fail(403, "AI로 찾기는 로그인한 뒤에 쓸 수 있어요. 직접 입력해 주세요.");
  }
  if (!process.env.GEMINI_API_KEY) {
    return fail(503, "AI 키가 아직 없어요. 아래에서 직접 입력해 주세요.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "보낸 내용을 읽지 못했어요. 다시 시도해 주세요.");
  }
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const files = form.getAll("photo").filter((f) => f instanceof File);
  if (!name && files.length === 0) {
    return fail(400, "제품 이름을 적거나 사진을 골라 주세요.");
  }
  if (files.length > MAX_PHOTO_PARTS) {
    return fail(400, "사진이 너무 많거나 길어요. 나눠서 올려 주세요.");
  }

  const photos: Photo[] = [];
  for (const file of files) {
    const mediaType = PHOTO_TYPES.find((type) => type === file.type);
    if (!mediaType) return fail(400, "JPG, PNG, WEBP 사진만 읽을 수 있어요.");
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    photos.push({ mediaType, data });
  }

  try {
    if (!(await takeAiTurn())) {
      return fail(429, "오늘 AI를 쓸 수 있는 횟수를 다 썼어요. 직접 입력하거나 내일 다시 찾아 주세요.");
    }
  } catch (error) {
    console.error("AI 쓴 횟수 세기 실패:", error);
    return fail(500, "AI를 부르지 못했어요. 잠시 뒤 다시 눌러 주세요.");
  }

  if (await inExample()) await openSpace();
  const store = await researchStore();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: SearchEvent) => {
        // 화면을 닫았으면 보낼 곳이 없다. 조사는 끝까지 하고 기록을 남긴다.
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {}
      };
      const log = newLog((step) => send({ type: "step", step }));
      try {
        const { product, run } = await findProduct(
          name,
          photos,
          log,
          form.has("corrected"),
        );
        try {
          await store.addRun(run);
        } catch (error) {
          // 기록을 못 남겨도 찾은 결과는 보여 준다
          console.error("조사 기록 저장 실패:", error);
        }
        send({ type: "done", product, run });
      } catch (error) {
        console.error("제품 찾기 실패:", error);
        const message = aiErrorMessage(error);
        await store
          .addRun(failedRun(log, name, message))
          .catch((e) => console.error("조사 기록 저장 실패:", e));
        send({ type: "error", error: message });
      }
      try {
        controller.close();
      } catch {}
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
