export type AnswerCompletion =
  | { status: "answered"; answer: string }
  | { status: "insufficient_evidence"; message: string };

export type AnswerExcerpt = {
  chunkId: string;
  text: string;
};

export interface LlmClient {
  embed(texts: string[]): Promise<number[][]>;
  completeAnswer(input: {
    question: string;
    excerpts: AnswerExcerpt[];
    systemPrompt: string;
  }): Promise<AnswerCompletion>;
}

export const EMBEDDING_DIMENSIONS = 1536;

export const INSUFFICIENT_EVIDENCE_MESSAGE =
  "Cannot answer from available company documents.";
