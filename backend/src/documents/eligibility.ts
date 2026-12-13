import type { DocumentStatus } from "@prisma/client";

// Only READY docs may be searched or cited. PROCESSING and FAILED stay out.
export function isRetrievalEligible(status: DocumentStatus | string): boolean {
  return status === "READY";
}
