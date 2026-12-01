"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, TYPE_LABELS } from "@/lib/api";

type Agent = { id: string; name: string; type: string; status: string };
type Template = { id: string; type: string; name: string; description: string };

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [creating, setCreating] = useState(false);
  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setAgents(await apiFetch("/agents"));
  }

    useEffect(() => {
    let cancelled = false;
    apiFetch("/agents")
      .then((data) => {
        if (!cancelled) setAgents(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    apiFetch("/templates")
      .then((data) => {
        if (!cancelled) setTemplates(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiFetch("/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template_id: templateId, name }),
      });
      setName("");
      setTemplateId("");
      setCreating(false);
      await load();
      window.dispatchEvent(new Event("agents-changed"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the agent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-8 py-12">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="serif text-3xl font-medium tracking-tight">Your agents</h1>
          <p className="mt-2 max-w-md text-[var(--muted)]">
            Open an agent to chat with it, add its documents and see what it has done.
          </p>
        </div>
        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="shrink-0 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
          >
            New agent
          </button>
        )}
      </div>

      {creating && (
        <form
          onSubmit={create}
          className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6"
        >
          <h2 className="serif text-xl font-medium">Choose a template</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {templates.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  templateId === t.id
                    ? "border-[var(--accent)] bg-white"
                    : "border-[var(--line)] hover:bg-white"
                }`}
              >
                <p className="font-medium">{t.name}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{t.description}</p>
              </button>
            ))}
          </div>
          <label htmlFor="agent-name" className="mb-1.5 mt-6 block text-sm font-medium">
            Agent name
          </label>
          <input
            id="agent-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            required
            className="w-full max-w-sm rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5"
          />
          {error && <p className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={busy || !templateId}
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Creating..." : "Create agent"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-lg border border-[var(--line)] px-4 py-2.5 text-sm hover:bg-white"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!creating && error && <p className="mt-6 text-[var(--danger)]">{error}</p>}

      {agents === null && !error && (
        <div className="mt-10 space-y-3">
          <div className="h-20 animate-pulse rounded-xl bg-[var(--sand)]" />
          <div className="h-20 animate-pulse rounded-xl bg-[var(--sand)]" />
        </div>
      )}

      {agents && agents.length === 0 && !creating && (
        <div className="mt-10 rounded-2xl border border-dashed border-[var(--line)] p-10 text-center">
          <p className="serif text-xl">No agents yet</p>
          <p className="mt-1 text-[var(--muted)]">Create your first agent from a template to get started.</p>
        </div>
      )}

      {agents && agents.length > 0 && (
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {agents.map((a) => (
            <Link
              key={a.id}
              href={`/agents/${a.id}`}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 transition-colors hover:bg-white"
            >
              <div className="flex items-center justify-between">
                <p className="serif text-lg font-medium">{a.name}</p>
                <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                  {a.status === "active" ? "Active" : a.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">{TYPE_LABELS[a.type] ?? a.type}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}