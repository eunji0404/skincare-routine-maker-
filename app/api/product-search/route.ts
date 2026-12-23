import Anthropic from "@anthropic-ai/sdk";
import { isOwner } from "@/lib/access";
import { UnusableAnswerError } from "@/lib/ai";
import { findProduct, type Photo } from "@/lib/product-finder";
import { MAX_PHOTO_PARTS } from "@/lib/product";

// 웹 검색은 1분 넘게 걸릴 수 있다 (Vercel 무료 요금제의 최대값)
export const maxDuration = 300;

const PHOTO_TYPES: Photo["mediaType"][] = ["image/jpeg", "image/png", "image/webp"];

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (!(await isOwner())) {
    return fail(403, "AI로 찾기는 화장대 주인만 쓸 수 있어요. 직접 입력해 주세요.");
  }
  if (!process.env.ANTHROPIC_API_KEY) {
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
    return Response.json(await findProduct(name, photos));
  } catch (error) {
    console.error("제품 찾기 실패:", error);
    if (
      error instanceof Anthropic.AuthenticationError ||
      error instanceof Anthropic.PermissionDeniedError
    ) {
      return fail(502, "AI 키가 맞지 않아요. .env.local의 키를 확인해 주세요.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return fail(502, "지금 요청이 많아요. 1분쯤 뒤에 다시 눌러 주세요.");
    }
    if (error instanceof Anthropic.BadRequestError) {
      return fail(502, "AI가 요청을 받지 않았어요. API 크레딧이 남아 있는지 확인해 주세요.");
    }
    if (error instanceof UnusableAnswerError) {
      return fail(502, "정보를 정리하지 못했어요. 다시 찾거나 직접 입력해 주세요.");
    }
    return fail(502, "AI에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
  }
}
