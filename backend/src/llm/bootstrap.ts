import { config } from "../config.js";
import { createOpenAiLlmClient } from "./openaiLlmClient.js";
import { getLlmClient, setLlmClient } from "./llmRegistry.js";

/** Ensure a production OpenAI client is registered when none is set (e.g. server start). */
export function ensureLlmClient(): void {
  try {
    getLlmClient();
  } catch {
    setLlmClient(createOpenAiLlmClient(config.openaiApiKey));
  }
}
