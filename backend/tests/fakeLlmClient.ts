import {
  INSUFFICIENT_EVIDENCE_MESSAGE,
  type AnswerCompletion,
  type AnswerExcerpt,
  type LlmClient,
} from "../src/llm/types.js";
import { deterministicEmbed } from "./deterministicEmbed.js";

export type FakeLlmOptions = {
  embedError?: Error;
  complete?: (input: {
    question: string;
    excerpts: AnswerExcerpt[];
    systemPrompt: string;
  }) => Promise<AnswerCompletion> | AnswerCompletion;
};

export function createFakeLlmClient(options: FakeLlmOptions = {}): LlmClient {
  return {
    async embed(texts: string[]): Promise<number[][]> {
      if (options.embedError) {
        throw options.embedError;
      }
      return texts.map((text) => deterministicEmbed(text));
    },

    async completeAnswer(input): Promise<AnswerCompletion> {
      if (options.complete) {
        return options.complete(input);
      }

      if (input.excerpts.length === 0) {
        return {
          status: "insufficient_evidence",
          message: INSUFFICIENT_EVIDENCE_MESSAGE,
        };
      }

      const haystack = input.excerpts.map((excerpt) => excerpt.text).join(" ").toLowerCase();
      const words = input.question
        .toLowerCase()
        .split(/\W+/)
        .filter((word) => word.length > 3);

      const supported = words.some((word) => haystack.includes(word));
      if (!supported) {
        return {
          status: "insufficient_evidence",
          message: INSUFFICIENT_EVIDENCE_MESSAGE,
        };
      }

      return {
        status: "answered",
        answer: `Based on company documents: ${input.excerpts[0]!.text}`,
      };
    },
  };
}
