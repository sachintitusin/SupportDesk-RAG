import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  deleteDocument,
  getDocument,
  replaceDocument,
  type DocumentSummary,
} from "@/lib/api";

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [document, setDocument] = useState<DocumentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError(null);
    try {
      setDocument(await getDocument(token, id));
    } catch (err) {
      setDocument(null);
      setError(err instanceof ApiError ? err.message : "Failed to load document");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onReplace(file: File | undefined) {
    if (!file || !token || !id) return;
    setBusy(true);
    setError(null);
    try {
      setDocument(await replaceDocument(token, id, file));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Replace failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onRemove() {
    if (!token || !id) return;
    if (!window.confirm("Remove this document? This cannot be undone.")) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteDocument(token, id);
      navigate("/documents", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Remove failed");
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-muted-foreground">Loading document…</p>;
  }

  if (!document) {
    return (
      <div className="space-y-3">
        <p className="text-destructive" role="alert">
          {error ?? "Document not found"}
        </p>
        <Button asChild variant="outline">
          <Link to="/documents">Back to documents</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/documents">← Documents</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight break-all">
          {document.originalFilename}
        </h1>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <dl className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <StatusBadge status={document.status} />
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Content type</dt>
          <dd>{document.contentType}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Size</dt>
          <dd>{formatBytes(document.sizeBytes)}</dd>
        </div>
        {document.status === "FAILED" && document.failureReason ? (
          <div className="space-y-1 pt-2 border-t border-border">
            <dt className="text-muted-foreground">Failure reason</dt>
            <dd className="text-status-failed">{document.failureReason}</dd>
          </div>
        ) : null}
        {document.status === "READY" ? (
          <p className="text-xs text-muted-foreground pt-2 border-t border-border">
            This document is ready for agent answers.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground pt-2 border-t border-border">
            Not used for answers until status is READY.
          </p>
        )}
      </dl>

      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
          className="hidden"
          onChange={(e) => void onReplace(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          Replace file
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={busy}
          onClick={() => void onRemove()}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
