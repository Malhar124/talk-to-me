import { Gated } from "@/components/Gated";
import { PersonaList } from "@/components/PersonaList";

export default function HomePage() {
  return (
    <Gated>
      <PersonaList />
    </Gated>
  );
}
