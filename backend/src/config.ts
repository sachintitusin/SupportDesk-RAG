import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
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
  retrievalTopK: Number(process.env.RETRIEVAL_TOP_K ?? 5),
  retrievalMinSimilarity: Number(process.env.RETRIEVAL_MIN_SIMILARITY ?? 0.35),
};
