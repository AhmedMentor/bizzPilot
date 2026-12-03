"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, clearToken } from "@/lib/api";

type Agent = { id: string; name: string };
type Me = { name: string; email: string };

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    const load = () => apiFetch("/agents").then(setAgents).catch(() => {});
    apiFetch("/auth/me").then(setMe).catch(() => {});
    load();
    window.addEventListener("agents-changed", load);
    return () => window.removeEventListener("agents-changed", load);
  }, []);

  function logout() {
    clearToken();
    router.replace("/login");
  }

  const item = (active: boolean) =>
    `block truncate rounded-lg px-3 py-2 text-[15px] transition-colors ${
      active ? "bg-[var(--sand)] font-medium" : "text-[var(--muted)] hover:bg-[var(--sand)]"
    }`;

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)]">
      <div className="px-5 pb-4 pt-6">
        <Link href="/agents" className="serif text-2xl font-medium tracking-tight">
          bizzPilot
        </Link>
      </div>
           <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        <Link href="/agents" className={item(pathname === "/agents")}>
          All agents
        </Link>
        <Link href="/usage" className={item(pathname === "/usage")}>
          Usage
        </Link>
        {agents.length > 0 && (
          <p className="px-3 pb-1 pt-5 text-xs font-medium text-[var(--muted)]">Your agents</p>
        )}
        {agents.map((a) => (
          <Link key={a.id} href={`/agents/${a.id}`} className={item(pathname === `/agents/${a.id}`)}>
            {a.name}
          </Link>
        ))}
      </nav>
      <div className="border-t border-[var(--line)] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-medium text-white">
            {me ? me.name.charAt(0).toUpperCase() : ""}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{me?.name}</p>
            <p className="truncate text-xs text-[var(--muted)]">{me?.email}</p>
          </div>
        </div>
        <button onClick={logout} className="mt-3 text-sm text-[var(--muted)] hover:text-[var(--ink)]">
          Log out
        </button>
      </div>
    </aside>
  );
}