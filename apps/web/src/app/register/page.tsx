"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL, setToken } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ org_name: orgName, name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof data.detail === "string" ? data.detail : "Sign up failed";
        throw new Error(detail);
      }
      const login = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username: email, password }),
      });
      const tokenData = await login.json();
      if (!login.ok) throw new Error(tokenData.detail || "Login failed");
      setToken(tokenData.access_token);
      router.push("/agents");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  const input =
    "w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5 text-[15px] placeholder:text-[var(--muted)]";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <h1 className="serif text-4xl font-medium tracking-tight">bizzPilot</h1>
        <p className="mt-2 text-[var(--muted)]">Create your business account.</p>
        <form
          onSubmit={handleRegister}
          className="mt-8 space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6"
        >
          <div>
            <label htmlFor="org" className="mb-1.5 block text-sm font-medium">
              Business name
            </label>
            <input id="org" className={input} value={orgName}
              onChange={(e) => setOrgName(e.target.value)} minLength={2} required />
          </div>
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
              Your name
            </label>
            <input id="name" className={input} value={name}
              onChange={(e) => setName(e.target.value)} minLength={2} required />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <input id="email" className={input} type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <input id="password" className={input} type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} minLength={8} required />
            <p className="mt-1 text-xs text-[var(--muted)]">At least 8 characters.</p>
          </div>
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] py-2.5 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}