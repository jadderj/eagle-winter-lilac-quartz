import { createFileRoute } from "@tanstack/react-router";
import { Remote } from "@/components/acionador/remote";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <Remote />;
}
