import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ApiError,
  createAgent,
  listAgents,
  removeAgent,
  type Agent,
} from "@/lib/api";

export function AgentsPage() {
  const { token } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setAgents(await listAgents(token));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load agents");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      await createAgent(token, email.trim(), password);
      setEmail("");
      setPassword("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create agent");
    } finally {
      setSubmitting(false);
    }
  }

  async function onRemove(agent: Agent) {
    if (!token) return;
    if (
      !window.confirm(
        `Remove support agent ${agent.email}? They will no longer be able to sign in.`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await removeAgent(token, agent.id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove agent");
    }
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <section className="space-y-4 rounded-md border border-border bg-card p-4">
        <h2 className="text-lg font-medium">Add support agent</h2>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onCreate}>
          <div className="space-y-2">
            <Label htmlFor="agent-email">Email</Label>
            <Input
              id="agent-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agent-password">Password</Label>
            <Input
              id="agent-password"
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create agent"}
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Current agents</h2>
        {loading ? (
          <p className="text-muted-foreground">Loading agents…</p>
        ) : agents.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-6 text-center space-y-1">
            <p className="font-medium">No support agents yet</p>
            <p className="text-muted-foreground">
              Add an agent so they can sign in and ask questions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr
                    key={agent.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-2">{agent.email}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {agent.role}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => void onRemove(agent)}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
