"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { API_URL, apiFetch, TYPE_LABELS } from "@/lib/api";

type Agent = { id: string; name: string; type: string };
type Run = {
  id: string;
  input: string;
  output: string | null;
  status: string;
  error: string | null;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  image_url: string | null;
};
type Doc = { id: string; filename: string; chunks: number };

export default function AgentChatPage() {
  const { id } = useParams<{ id: string }>();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showKnowledge, setShowKnowledge] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageBusy, setImageBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch(`/agents/${id}`),
      apiFetch(`/runs?agent_id=${id}`),
      apiFetch(`/agents/${id}/documents`),
    ])
      .then(([a, r, d]) => {
        if (cancelled) return;
        setAgent(a);
        setRuns([...r].reverse());
        setDocs(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const active = runs.some((r) => r.status === "queued" || r.status === "running");

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      apiFetch(`/runs?agent_id=${id}`)
        .then((data: Run[]) => setRuns([...data].reverse()))
        .catch(() => {});
    }, 2000);
    return () => clearInterval(timer);
  }, [active, id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [runs.length, active]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      const run: Run = await apiFetch(`/agents/${id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: text }),
      });
      setInput("");
      setRuns((prev) => [...prev, run]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message");
    } finally {
      setSending(false);
    }
  }
  
  async function generateImage(runId: string) {
    setImageBusy(runId);
    setError("");
    try {
      const data = await apiFetch(`/runs/${runId}/image`, { method: "POST" });
      setRuns((prev) =>
        prev.map((r) => (r.id === runId ? { ...r, image_url: data.image_url } : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the image");
    } finally {
      setImageBusy(null);
    }
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      await apiFetch(`/agents/${id}/documents`, { method: "POST", body: form });
      setDocs(await apiFetch(`/agents/${id}/documents`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the file");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex h-screen">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--line)] px-8 py-4">
          <div>
            <h1 className="serif text-xl font-medium">{agent?.name ?? "Agent"}</h1>
            <p className="text-sm text-[var(--muted)]">
              {agent ? TYPE_LABELS[agent.type] ?? agent.type : ""}
            </p>
          </div>
          <button
            onClick={() => setShowKnowledge((v) => !v)}
            className="rounded-lg border border-[var(--line)] px-3.5 py-2 text-sm hover:bg-[var(--sand)]"
          >
            Knowledge ({docs.length})
          </button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
            {runs.length === 0 && (
              <div className="pt-16 text-center">
                <p className="serif text-3xl font-medium">How can {agent?.name ?? "this agent"} help?</p>
                <p className="mt-3 text-[var(--muted)]">
                  Ask a question below. Add documents under Knowledge so it can answer from your own information.
                </p>
              </div>
            )}
            {runs.map((run) => (
              <div key={run.id} className="space-y-4">
                <div className="flex justify-end">
                  <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-[var(--sand)] px-4 py-3">
                    {run.input}
                  </p>
                </div>
                <div className="flex gap-3">
                  <div className="serif mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm text-white">
                    b
                  </div>
                  <div className="min-w-0 flex-1">
                    {(run.status === "queued" || run.status === "running") && (
                      <p className="animate-pulse text-[var(--muted)]">
                        {run.status === "queued" ? "Waiting in line..." : "Working on it..."}
                      </p>
                    )}
                    {run.status === "done" && (
                      <>
                        <p className="whitespace-pre-wrap leading-7">{run.output}</p>
                        <p className="mt-2 flex gap-4 text-xs text-[var(--muted)]">
                          <span>{run.input_tokens + run.output_tokens} tokens</span>
                          <span>${run.cost.toFixed(6)}</span>
                        </p>
                                                {run.image_url && (
                          <img
                            src={`${API_URL}${run.image_url}`}
                            alt="Generated for this post"
                            className="mt-4 w-full max-w-md rounded-xl border border-[var(--line)]"
                          />
                        )}
                        {agent?.type === "marketing" && !run.image_url && (
                          <button
                            onClick={() => generateImage(run.id)}
                            disabled={imageBusy === run.id}
                            className="mt-3 rounded-lg border border-[var(--line)] px-3.5 py-2 text-sm hover:bg-[var(--sand)] disabled:opacity-50"
                          >
                            {imageBusy === run.id ? "Generating image..." : "Generate image"}
                          </button>
                        )}
                      </>
                    )}
                    {run.status === "failed" && (
                      <p className="text-[var(--danger)]">
                        This request failed after several attempts. {run.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="px-6 pb-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--line)] bg-white p-3 shadow-sm focus-within:border-[var(--accent)]">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={`Message ${agent?.name ?? "the agent"}`}
              className="w-full resize-none bg-transparent px-2 py-1 outline-none placeholder:text-[var(--muted)]"
            />
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[var(--muted)]">Enter to send, Shift+Enter for a new line</span>
              <button
                onClick={send}
                disabled={sending || !input.trim()}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
          {error && <p className="mx-auto mt-3 max-w-3xl text-sm text-[var(--danger)]">{error}</p>}
        </div>
      </section>

      {showKnowledge && (
        <aside className="w-80 shrink-0 overflow-y-auto border-l border-[var(--line)] bg-[var(--surface)] p-6">
          <h2 className="serif text-xl font-medium">Knowledge</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Upload text files this agent can answer from, such as FAQs and policies.
          </p>
          <input ref={fileRef} type="file" accept=".txt,text/plain" onChange={upload} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="mt-5 w-full rounded-lg bg-[var(--accent)] py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? "Adding..." : "Add a text file"}
          </button>
          <ul className="mt-6 space-y-2">
            {docs.map((d) => (
              <li key={d.id} className="rounded-lg border border-[var(--line)] bg-white p-3">
                <p className="truncate text-sm font-medium">{d.filename}</p>
                <p className="text-xs text-[var(--muted)]">
                  {d.chunks} {d.chunks === 1 ? "section" : "sections"}
                </p>
              </li>
            ))}
          </ul>
          {docs.length === 0 && <p className="mt-6 text-sm text-[var(--muted)]">No documents yet.</p>}
        </aside>
      )}
    </div>
  );
}