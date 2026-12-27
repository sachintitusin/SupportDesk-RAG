import { composeAnswerSystemPrompt } from "../llm/answerSystemPrompt.js";
import { getLlmClient } from "../llm/llmRegistry.js";
import { INSUFFICIENT_EVIDENCE_MESSAGE } from "../llm/types.js";
import { getCustomPrompt } from "../settings/settingsService.js";
import { retrieveHybridChunks } from "./retrieval.js";

export class AnswerServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export type AnswerSource = {
  documentId: string;
  originalFilename: string;
  chunkId: string;
  chunkIndex: number;
  excerpt: string;
};

export type AnswerResponse =
  | {
      status: "answered";
      answer: string;
      sources: AnswerSource[];
    }
  | {
      status: "insufficient_evidence";
      message: string;
      sources: AnswerSource[];
    };

const MAX_QUESTION_LENGTH = 2000;

export function validateQuestion(question: unknown): string {
  if (typeof question !== "string") {
    throw new AnswerServiceError("Question is required", 400);
  }

  const trimmed = question.trim();
  if (!trimmed) {
    throw new AnswerServiceError("Question is required", 400);
  }

  if (trimmed.length > MAX_QUESTION_LENGTH) {
    throw new AnswerServiceError("Question is too long", 400);
  }

  return trimmed;
}

function toSources(
  chunks: Array<{
    documentId: string;
    originalFilename: string;
    chunkId: string;
    chunkIndex: number;
    excerpt: string;
  }>,
): AnswerSource[] {
  return chunks.map((chunk) => ({
    documentId: chunk.documentId,
    originalFilename: chunk.originalFilename,
    chunkId: chunk.chunkId,
    chunkIndex: chunk.chunkIndex,
    excerpt: chunk.excerpt,
  }));
}

// Embed question, retrieve eligible READY chunks, then answer only from those excerpts.
export async function askQuestion(rawQuestion: unknown): Promise<AnswerResponse> {
  const question = validateQuestion(rawQuestion);
  const llm = getLlmClient();

  const [queryEmbedding] = await llm.embed([question]);
  if (!queryEmbedding) {
    throw new AnswerServiceError("Failed to embed question", 502);
  }

  const retrieved = await retrieveHybridChunks(question, queryEmbedding);
  const sources = toSources(retrieved);

  // No usable hits means we must not invent an answer.
  if (retrieved.length === 0) {
    return {
      status: "insufficient_evidence",
      message: INSUFFICIENT_EVIDENCE_MESSAGE,
      sources: [],
    };
  }

  const { customPrompt } = await getCustomPrompt();
  const systemPrompt = composeAnswerSystemPrompt(customPrompt);

  const completion = await llm.completeAnswer({
    question,
    excerpts: retrieved.map((chunk) => ({
      chunkId: chunk.chunkId,
      text: chunk.excerpt,
    })),
    systemPrompt,
  });

  if (completion.status === "answered") {
    return {
      status: "answered",
      answer: completion.answer,
      sources,
    };
  }

  return {
    status: "insufficient_evidence",
    message: completion.message || INSUFFICIENT_EVIDENCE_MESSAGE,
    sources,
  };
}
