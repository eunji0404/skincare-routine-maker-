import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

const MODEL = "claude-opus-5-6";

/** AI 답을 쓸 수 없을 때 (중간에 끊김, 거절 등) */
export class UnusableAnswerError extends Error {}

type Request = Pick<
  Anthropic.Beta.MessageCreateParamsNonStreaming,
  "system" | "messages" | "tools"
>;

/** 답을 정해진 모양(schema)으로 받고, 그때 실제로 본 웹 주소도 함께 돌려준다 */
export async function ask<T extends z.ZodType>(
  client: Anthropic,
  schema: T,
  request: Request,
): Promise<{ answer: z.infer<T>; seenUrls: Set<string> }> {
  const messages = [...request.messages];
  const seenUrls = new Set<string>();

  // 검색이 길어지면 pause_turn으로 멈추므로, 받은 답을 붙여 이어서 요청한다
  for (let turn = 0; turn < 4; turn++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: request.system,
      tools: request.tools,
      messages,
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      // 성분 이름 때문에 안전 필터가 잘못 거절하면 다른 모델이 이어서 답한다
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    for (const block of response.content) {
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        block.content.forEach((result) => seenUrls.add(result.url));
      }
      if (
        block.type === "web_fetch_tool_result" &&
        block.content.type === "web_fetch_result"
      ) {
        seenUrls.add(block.content.url);
      }
    }

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason !== "end_turn") {
      throw new UnusableAnswerError(`stop_reason: ${response.stop_reason}`);
    }

    const text = response.content.findLast((block) => block.type === "text");
    try {
      return { answer: schema.parse(JSON.parse(text?.text ?? "")), seenUrls };
    } catch {
      throw new UnusableAnswerError("답의 모양이 맞지 않음");
    }
  }
  throw new UnusableAnswerError("검색이 끝나지 않음");
}
