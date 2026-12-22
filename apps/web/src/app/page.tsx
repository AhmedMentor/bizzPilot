import Link from "next/link";

const AGENTS = [
  {
    name: "Customer Support",
    text: "Answers customer questions from your documents and points them to your team when unsure.",
    live: true,
  },
  {
    name: "Marketing",
    text: "Writes posts, ad copy and campaign ideas, with a matching image idea for each.",
    live: true,
  },
  { name: "Sales", text: "Scores leads and drafts sales proposals.", live: false },
  { name: "Email and CRM", text: "Drafts outbound sequences and follow-ups.", live: false },
  { name: "Data Analysis", text: "Turns uploaded data into insights and reports.", live: false },
];

const STEPS = [
  { n: "1", title: "Upload your documents", text: "Add FAQs, policies or brand notes as text files." },
  { n: "2", title: "Pick an agent", text: "Start from a ready-made agent and adjust its prompt." },
  { n: "3", title: "Embed the chat widget", text: "Paste one script tag on your website and go live." },
];

const FACTS = [
  { title: "Open-weight Llama", text: "Runs on Llama models, so your costs stay low." },
  { title: "Private by design", text: "Every business has its own isolated data." },
  { title: "Usage you can see", text: "Tokens and cost are tracked for every request." },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="serif text-2xl">bizzPilot</span>
        <nav className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2 text-sm text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Sign up
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16 pt-14 sm:pt-24">
        <p className="mb-4 text-sm uppercase tracking-widest text-[var(--muted)]">
          AI agents for small and medium businesses
        </p>
        <h1 className="serif max-w-3xl text-4xl leading-tight sm:text-6xl">
          Ready-made AI agents for your business.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-[var(--muted)]">
          Support, marketing and more, trained on your own documents and ready to
          answer customers in minutes.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="rounded-xl bg-[var(--accent)] px-6 py-3 font-medium text-white hover:opacity-90"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-6 py-3 font-medium hover:bg-[var(--sand)]"
          >
            Log in
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="serif mb-8 text-3xl">Your team of agents</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((a) => (
            <div
              key={a.name}
              className={`rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 ${
                a.live ? "" : "opacity-70"
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="serif text-xl">{a.name}</h3>
                <span
                  className={`rounded-full px-3 py-1 text-xs ${
                    a.live
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--sand)] text-[var(--muted)]"
                  }`}
                >
                  {a.live ? "Live" : "Coming soon"}
                </span>
              </div>
              <p className="text-sm text-[var(--muted)]">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="serif mb-8 text-3xl">How it works</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n}>
              <div className="serif mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sand)] text-lg">
                {s.n}
              </div>
              <h3 className="mb-1 font-medium">{s.title}</h3>
              <p className="text-sm text-[var(--muted)]">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-6 rounded-2xl bg-[var(--sand)] p-8 sm:grid-cols-3">
          {FACTS.map((f) => (
            <div key={f.title}>
              <h3 className="serif mb-1 text-lg">{f.title}</h3>
              <p className="text-sm text-[var(--muted)]">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--muted)]">
        bizzPilot · Final year project, IIUI
      </footer>
    </main>
  );
}