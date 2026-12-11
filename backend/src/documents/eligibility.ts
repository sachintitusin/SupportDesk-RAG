import type { DocumentStatus } from "@prisma/client";

export function isRetrievalEligible(status: DocumentStatus | string): boolean {
  return status === "READY";
}
