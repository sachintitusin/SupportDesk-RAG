import { config } from "../config.js";
import {
  INSUFFICIENT_EVIDENCE_MESSAGE,
  type AnswerCompletion,
  type LlmClient,
} from "./types.js";

const SYSTEM_PROMPT = `You answer support-agent questions using ONLY the provided company document excerpts.
If the excerpts do not contain enough information to answer, respond with insufficient evidence.
Do not use general knowledge outside the excerpts.
Return JSON only with one of these shapes:
{"status":"answered","answer":"..."}
{"status":"insufficient_evidence","message":"Cannot answer from available company documents."}`;

function parseCompletion(raw: string): AnswerCompletion {
  try {
    const parsed = JSON.parse(raw) as {
      status?: string;
      answer?: string;
      message?: string;
    };

    if (parsed.status === "answered" && typeof parsed.answer === "string" && parsed.answer.trim()) {
      return { status: "answered", answer: parsed.answer.trim() };
    }

    return {
      status: "insufficient_evidence",
      message:
        typeof parsed.message === "string" && parsed.message.trim()
          ? parsed.message.trim()
          : INSUFFICIENT_EVIDENCE_MESSAGE,
    };
  } catch {
    return {
      status: "insufficient_evidence",
      message: INSUFFICIENT_EVIDENCE_MESSAGE,
    };
  }
}

async function openaiJson<T>(
  apiKey: string,
  path: string,
  body: unknown,
): Promise<T> {
  const response = await fetch(`https://api.openai.com/v1${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${detail}`);
  }

  return (await response.json()) as T;
}

export function createOpenAiLlmClient(apiKey = config.openaiApiKey): LlmClient {
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required");
  }

  return {
    async embed(texts: string[]): Promise<number[][]> {
      if (texts.length === 0) {
        return [];
      }

      const response = await openaiJson<{
        data: Array<{ embedding: number[]; index: number }>;
      }>(apiKey, "/embeddings", {
        model: config.embeddingModel,
        input: texts,
      });

      return response.data
        .slice()
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding);
    },

    async completeAnswer({ question, excerpts }): Promise<AnswerCompletion> {
      const excerptBlock = excerpts
        .map(
          (excerpt, index) =>
            `[${index + 1}] (chunk ${excerpt.chunkId})\n${excerpt.text}`,
        )
        .join("\n\n");

      const response = await openaiJson<{
        choices: Array<{ message?: { content?: string | null } }>;
      }>(apiKey, "/chat/completions", {
        model: config.chatModel,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Question:\n${question}\n\nCompany document excerpts:\n${excerptBlock}`,
          },
        ],
      });

      const raw = response.choices[0]?.message?.content ?? "";
      return parseCompletion(raw);
    },
  };
}
