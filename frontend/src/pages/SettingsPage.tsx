import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  ApiError,
  getCustomPrompt,
  resetCustomPrompt,
  saveCustomPrompt,
} from "@/lib/api";

const MAX_CUSTOM_PROMPT_LENGTH = 5000;

export function SettingsPage() {
  const { token } = useAuth();
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      const result = await getCustomPrompt(token);
      setDraft(result.customPrompt);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load custom prompt",
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!token) return;

    if (draft.trim().length > MAX_CUSTOM_PROMPT_LENGTH) {
      setError(`Custom prompt must be at most ${MAX_CUSTOM_PROMPT_LENGTH} characters.`);
      return;
    }

    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      const result = await saveCustomPrompt(token, draft);
      setDraft(result.customPrompt);
      setStatus("Custom prompt saved.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save custom prompt",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onReset() {
    if (!token) return;
    setResetting(true);
    setError(null);
    setStatus(null);
    try {
      const result = await resetCustomPrompt(token);
      setDraft(result.customPrompt);
      setStatus("Custom prompt cleared. Asks now use the product default only.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not reset custom prompt",
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Optional custom prompt for tone, hardness, and phrasing. Product
          safety, format, and document-only grounding always apply and are not
          editable here. Edits apply only after Save. Reset clears the custom
          prompt immediately.
        </p>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {status ? (
        <p className="text-sm text-muted-foreground" role="status">
          {status}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <form className="space-y-4" onSubmit={onSave}>
          <div className="space-y-2">
            <Label htmlFor="custom-prompt">Custom prompt</Label>
            <textarea
              id="custom-prompt"
              className="flex min-h-40 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Prefer a concise tone. When related content exists, say so clearly."
              disabled={saving || resetting}
            />
            <p className="text-xs text-muted-foreground">
              {draft.trim().length} / {MAX_CUSTOM_PROMPT_LENGTH} characters
              (after trim on save)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving || resetting}>
              {saving ? "Saving…" : "Save"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void onReset()}
              disabled={saving || resetting}
            >
              {resetting ? "Resetting…" : "Reset"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
