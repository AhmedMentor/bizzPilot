import { Suspense } from "react";
import ChatClient from "./ChatClient";

export default function AgentPage() {
  return (
    <Suspense fallback={null}>
      <ChatClient />
    </Suspense>
  );
}