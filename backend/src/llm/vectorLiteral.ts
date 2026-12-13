/** Format a float vector for PostgreSQL `pgvector` literals. */
export function formatVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}
