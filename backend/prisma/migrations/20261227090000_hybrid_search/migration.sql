CREATE EXTENSION IF NOT EXISTS pg_search;

CREATE INDEX "DocumentChunk_paradedb_idx"
  ON "DocumentChunk"
  USING paradedb (id, content);
