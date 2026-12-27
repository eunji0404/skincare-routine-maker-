import "server-only";

import {
  ApiError,
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
  type Part,
} from "@google/genai";
import { z } from "zod";

/**
 * Google Gemini를 부르는 곳. 키는 GEMINI_API_KEY 에서만 읽는다.
 *
 * 무료 등급에서는 모델마다 하루에 부를 수 있는 횟수가 다르다. Flash-Lite가 가장
 * 넉넉해서 기본으로 쓴다. 내 한도는 https://aistudio.google.com/rate-limit 에 나온다.
 */
export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

/** AI 답을 쓸 수 없을 때 (중간에 끊김, 거절 등) */
export class UnusableAnswerError extends Error {}
/** 키가 틀렸거나 쓸 수 없을 때 */
export class AiKeyError extends Error {}
/** 무료 한도를 다 썼거나 AI가 붐빌 때 */
export class AiBusyError extends Error {}

/** zod로 적은 모양을 Gemini가 받는 JSON Schema로 바꾼다 */
export function jsonSchema(schema: z.ZodType): unknown {
  const json = z.toJSONSchema(schema);
  delete json.$schema;
  return json;
}

/** 붐비거나 1분 한도에 걸리면 잠깐 기다렸다가 다시 부른다. signal이 끝나면 그만둔다. */
export async function generate(
  request: Omit<GenerateContentParameters, "model">,
  signal: AbortSignal,
): Promise<GenerateContentResponse> {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const waits = [5_000, 20_000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.models.generateContent({
        ...request,
        model: MODEL,
        config: { ...request.config, abortSignal: signal },
      });
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof ApiError)) throw error;
      if ([401, 403].includes(error.status) || /api key/i.test(error.message)) {
        throw new AiKeyError(error.message);
      }
      if (![429, 500, 503].includes(error.status)) throw error;
      if (attempt === waits.length) throw new AiBusyError(error.message);
      await sleep(waits[attempt], signal);
    }
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/** 한 번 물어보고 답을 정해진 모양(schema)으로 받는다 */
export async function ask<T extends z.ZodType>(
  schema: T,
  { system, parts, signal }: { system: string; parts: Part[]; signal: AbortSignal },
): Promise<z.infer<T>> {
  const response = await generate(
    {
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema(schema),
      },
    },
    signal,
  );
  try {
    return schema.parse(JSON.parse(response.text ?? ""));
  } catch {
    throw new UnusableAnswerError(
      `답의 모양이 맞지 않음 (${response.candidates?.[0]?.finishReason})`,
    );
  }
}

/** 오류를 화면에 보여 줄 쉬운 말로 바꾼다 */
export function aiErrorMessage(error: unknown): string {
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
