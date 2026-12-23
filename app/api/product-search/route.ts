import { inExample, isOwner } from "@/lib/access";
import { AiBusyError, AiKeyError, UnusableAnswerError } from "@/lib/ai";
import { openSpace } from "@/lib/example-storage";
import { findProduct, PHOTO_TYPES, type Photo } from "@/lib/product-finder";
import { MAX_PHOTO_PARTS } from "@/lib/product";
import type { SearchEvent } from "@/lib/research";
import { failedRun, newLog } from "@/lib/research-agent";
import { researchStore } from "@/lib/research-db";

// 여러 번 찾아보느라 몇 분 걸릴 수 있다 (Vercel 무료 요금제의 최대값)
export const maxDuration = 300;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

/**
 * 제품을 찾는 동안 한 일을 한 줄에 하나씩 JSON으로 보낸다 (lib/research.ts의 SearchEvent).
 * 마지막 줄이 결과나 오류다.
 */
export async function POST(request: Request) {
  if (!(await isOwner())) {
    return fail(403, "AI로 찾기는 화장대 주인만 쓸 수 있어요. 직접 입력해 주세요.");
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

  if (await inExample()) await openSpace();
  const store = await researchStore();
  const known = await store.evidence();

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
        const { product, evidence, run } = await findProduct(name, photos, known, log);
        try {
          // 예시 화장대는 한 파일에 같이 저장하므로 하나씩 쓴다
          await store.saveEvidence(evidence);
          await store.addRun(run);
        } catch (error) {
          // 기록을 못 남겨도 찾은 결과는 보여 준다
          console.error("조사 기록 저장 실패:", error);
        }
        send({ type: "done", product, evidence, run });
      } catch (error) {
        console.error("제품 찾기 실패:", error);
        const message = messageOf(error);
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

function messageOf(error: unknown): string {
  if (error instanceof AiKeyError) {
    return "AI 키가 맞지 않아요. GEMINI_API_KEY 값을 확인해 주세요.";
  }
  if (error instanceof AiBusyError) {
    return "AI 무료 한도에 걸렸거나 지금 붐벼요. 1분 뒤에도 안 되면 내일 다시 해 주세요.";
  }
  if (error instanceof UnusableAnswerError) {
    return "정보를 정리하지 못했어요. 이름을 적거나 더 또렷한 사진으로 다시 찾아 주세요.";
  }
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return "너무 오래 걸려서 멈췄어요. 다시 찾거나 직접 입력해 주세요.";
  }
  return "AI에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.";
}
