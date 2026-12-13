import { Suspense } from "react";
import { Gated } from "@/components/Gated";
import { PersonaForm } from "@/components/PersonaForm";

// PersonaForm reads the URL id with useParams, so it needs a Suspense boundary under
// cacheComponents (node_modules/next/dist/docs/messages/next-prerender-client-hook.md).
export default function PersonaPage() {
  return (
    <Suspense>
      <Gated>
        <PersonaForm />
      </Gated>
    </Suspense>
  );
}
