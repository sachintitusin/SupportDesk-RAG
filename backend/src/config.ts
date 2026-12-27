import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalNumber(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }
  return Number(value);
}

export type RetrievalConfig = {
  retrievalCandidateLimit: number;
  retrievalRrfK: number;
  retrievalBm25Weight: number;
  retrievalSemanticWeight: number;
  retrievalTopK: number;
  retrievalMinSimilarity: number;
  retrievalMinBm25: number | undefined;
};

export function loadRetrievalConfig(
  env: NodeJS.ProcessEnv = process.env,
): RetrievalConfig {
  return {
    retrievalCandidateLimit: Number(env.RETRIEVAL_CANDIDATE_LIMIT ?? 20),
    retrievalRrfK: Number(env.RETRIEVAL_RRF_K ?? 60),
    retrievalBm25Weight: Number(env.RETRIEVAL_BM25_WEIGHT ?? 1),
    retrievalSemanticWeight: Number(env.RETRIEVAL_SEMANTIC_WEIGHT ?? 1),
    retrievalTopK: Number(env.RETRIEVAL_TOP_K ?? 5),
    retrievalMinSimilarity: Number(env.RETRIEVAL_MIN_SIMILARITY ?? 0.35),
    retrievalMinBm25: optionalNumber(env.RETRIEVAL_MIN_BM25),
  };
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  adminEmail: process.env.ADMIN_EMAIL ?? "admin@example.com",
  adminPassword: process.env.ADMIN_PASSWORD ?? "AdminPassword123!",
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  embeddingModel: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
  chatModel: process.env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini",
  ...loadRetrievalConfig(),
};
