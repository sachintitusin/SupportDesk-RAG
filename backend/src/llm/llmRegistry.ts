import type { LlmClient } from "./types.js";

// Swappable so tests can inject a fake client without calling OpenAI.
let client: LlmClient | null = null;

export function setLlmClient(next: LlmClient): void {
  client = next;
}

export function getLlmClient(): LlmClient {
  if (!client) {
    throw new Error("LLM client is not configured");
  }
  return client;
}

export function clearLlmClient(): void {
  client = null;
}
