"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type Run = {
  id: string;
  agent_id: string;
  input: string;
  status: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  created_at: string | null;
  finished_at: string | null;
  started_at: string | null;
};
type Agent = { id: string; name: string };

function seconds(run: Run): number | null {
  const start = run.started_at ?? run.created_at;
  if (!start || !run.finished_at) return null;
  return (new Date(run.finished_at).getTime() - new Date(start).getTime()) / 1000;
}

export default function UsagePage() {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([apiFetch("/runs"), apiFetch("/agents")])
      .then(([r, a]) => {
        if (cancelled) return;
        setRuns(r);
        setAgents(a);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const list = runs ?? [];
  const done = list.filter((r) => r.status === "done");
  const failed = list.filter((r) => r.status === "failed");
  const finished = done.length + failed.length;
  const successRate = finished ? Math.round((done.length / finished) * 100) : 0;
  const tokens = list.reduce((sum, r) => sum + r.input_tokens + r.output_tokens, 0);
  const cost = list.reduce((sum, r) => sum + r.cost, 0);
  const times = done
    .filter((r) => r.started_at)
    .map(seconds)
    .filter((s): s is number => s !== null);  const avgTime = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;

  const agentName = (id: string) => agents.find((a) => a.id === id)?.name ?? "Unknown";
  const statusColor = (s: string) =>
    s === "done" ? "text-[var(--accent)]" : s === "failed" ? "text-[var(--danger)]" : "text-[var(--muted)]";

  const stats = [
    { label: "Requests", value: String(list.length) },
    { label: "Success rate", value: `${successRate}%` },
    { label: "Average response", value: `${avgTime.toFixed(1)} s` },
    { label: "Total tokens", value: tokens.toLocaleString() },
    { label: "Total cost", value: `$${cost.toFixed(5)}` },
    { label: "Cost per request", value: `$${(list.length ? cost / list.length : 0).toFixed(6)}` },
  ];

  return (
    <div className="mx-auto max-w-5xl px-8 py-12">
      <h1 className="serif text-3xl font-medium tracking-tight">Usage</h1>
      <p className="mt-2 text-[var(--muted)]">Every request your agents have handled, with tokens and cost.</p>
      {error && <p className="mt-6 text-[var(--danger)]">{error}</p>}

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="text-sm text-[var(--muted)]">{s.label}</p>
            <p className="serif mt-1 text-2xl font-medium">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--line)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Request</th>
              <th className="px-4 py-3 font-medium">Agent</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Tokens</th>
              <th className="px-4 py-3 text-right font-medium">Cost</th>
              <th className="px-4 py-3 text-right font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => {
              const t = seconds(r);
              return (
                <tr key={r.id} className="border-b border-[var(--line)] last:border-0">
                  <td className="max-w-[240px] truncate px-4 py-3">{r.input}</td>
                  <td className="px-4 py-3">{agentName(r.agent_id)}</td>
                  <td className={`px-4 py-3 ${statusColor(r.status)}`}>{r.status}</td>
                  <td className="px-4 py-3 text-right">{r.input_tokens + r.output_tokens}</td>
                  <td className="px-4 py-3 text-right">${r.cost.toFixed(6)}</td>
                  <td className="px-4 py-3 text-right">{t !== null ? `${t.toFixed(1)} s` : "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {runs !== null && list.length === 0 && (
          <p className="p-6 text-center text-[var(--muted)]">No requests yet.</p>
        )}
      </div>
    </div>
  );
}