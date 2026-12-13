import { Suspense } from "react";
import { Welcome } from "@/components/Welcome";
import { PersonaForm } from "@/components/PersonaForm";

// PersonaForm reads the URL id with useParams, so it needs a Suspense boundary under
// cacheComponents (node_modules/next/dist/docs/messages/next-prerender-client-hook.md).
export default function PersonaPage() {
  return (
    <Suspense>
      <Welcome>
        <PersonaForm />
      </Welcome>
    </Suspense>
  );
}
