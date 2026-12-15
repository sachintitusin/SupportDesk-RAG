import { useState, type FormEvent } from "react";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ApiError,
  askQuestion,
  type AnswerSource,
  type AskResult,
} from "@/lib/api";

export function AskPage() {
  const { token } = useAuth();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    const trimmed = question.trim();
    if (!trimmed) {
      setError("Enter a question.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await askQuestion(token, trimmed));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not get an answer");
    } finally {
      setLoading(false);
    }
  }

  function onClear() {
    setQuestion("");
    setResult(null);
    setError(null);
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ask</h1>
        <p className="text-muted-foreground">
          Ask using company documents. Review sources before helping a customer.
        </p>
      </div>

      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="space-y-2">
          <Label htmlFor="question">Question</Label>
          <textarea
            id="question"
            className="flex min-h-28 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="What does the policy say about…?"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? "Asking…" : "Ask"}
          </Button>
          <Button type="button" variant="outline" onClick={onClear}>
            Clear
          </Button>
        </div>
      </form>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {!result && !loading && !error ? (
        <p className="text-muted-foreground text-sm">
          Answers are grounded only in ready company documents.
        </p>
      ) : null}

      {result?.status === "answered" ? (
        <section className="space-y-4">
          <div className="space-y-2 rounded-md border border-border bg-card p-4">
            <h2 className="text-lg font-medium">Answer</h2>
            <p className="whitespace-pre-wrap leading-relaxed">{result.answer}</p>
          </div>
          <Sources sources={result.sources} />
        </section>
      ) : null}

      {result?.status === "insufficient_evidence" ? (
        <section className="space-y-4">
          <div className="space-y-2 rounded-md border border-border bg-card p-4">
            <h2 className="text-lg font-medium">Cannot answer</h2>
            <p>{result.message}</p>
          </div>
          {result.sources.length > 0 ? <Sources sources={result.sources} /> : null}
        </section>
      ) : null}
    </div>
  );
}

function Sources({ sources }: { sources: AnswerSource[] }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-medium">Sources</h2>
      <ul className="space-y-3">
        {sources.map((source) => (
          <li
            key={source.chunkId}
            className="rounded-md border border-border bg-card p-3 space-y-1"
          >
            <p className="font-medium">{source.originalFilename}</p>
            <p className="text-xs text-muted-foreground">
              Chunk {source.chunkIndex}
            </p>
            <p className="text-muted-foreground whitespace-pre-wrap">
              {source.excerpt}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
