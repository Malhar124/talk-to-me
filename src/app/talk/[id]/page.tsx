import { Suspense } from "react";
import { Welcome } from "@/components/Welcome";
import { TalkScreen } from "@/components/TalkScreen";

// TalkScreen reads the URL id with useParams, so it needs a Suspense boundary under
// cacheComponents (node_modules/next/dist/docs/messages/next-prerender-client-hook.md).
export default function TalkPage() {
  return (
    <Suspense>
      <Welcome>
        <TalkScreen />
      </Welcome>
    </Suspense>
  );
}
