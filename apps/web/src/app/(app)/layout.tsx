import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <Suspense
        fallback={<aside className="h-screen w-64 shrink-0 border-r border-[var(--line)] bg-[var(--surface)]" />}
      >
        <Sidebar />
      </Suspense>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}